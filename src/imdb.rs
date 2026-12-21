use std::collections::HashMap;

use bb8_redis::redis;
use chrono::NaiveDateTime;
use tracing::warn;

use crate::{CHAR_NAMES, DistributionEntry};

pub const UPDATE_TIMESTAMP_FORMAT: &str = "%Y-%m-%d %H:%M:%S";

pub fn update_timestamp() -> String {
    chrono::Utc::now()
        .format(UPDATE_TIMESTAMP_FORMAT)
        .to_string()
}

pub async fn get_last_update(
    redis: &mut crate::RedisConnection<'_>,
    key: &str,
) -> redis::RedisResult<Option<String>> {
    redis::cmd("GET").arg(key).query_async(&mut **redis).await
}

pub async fn set_last_update(
    redis: &mut crate::RedisConnection<'_>,
    key: &str,
) -> redis::RedisResult<()> {
    redis::cmd("SET")
        .arg(key)
        .arg(update_timestamp())
        .query_async(&mut **redis)
        .await
}

/// Copy the legacy combined-job timestamps once, before any new stats job updates
/// them. The marker prevents future stats runs from masquerading as leaderboard refreshes.
pub async fn seed_leaderboard_timestamps(
    redis: &mut crate::RedisConnection<'_>,
) -> redis::RedisResult<()> {
    redis::cmd("EVAL")
        .arg(
            r#"
        if redis.call('EXISTS', KEYS[1]) == 1 then return 0 end
        for i = 2, 4, 2 do
            local value = redis.call('GET', KEYS[i])
            if value then redis.call('SET', KEYS[i + 1], value, 'NX') end
        end
        redis.call('SET', KEYS[1], '1')
        return 1
    "#,
        )
        .arg(5)
        .arg("leaderboard_timestamps_seeded_v1")
        .arg("last_update_hourly")
        .arg("last_update_legend")
        .arg("last_update_daily")
        .arg("last_update_leaderboards")
        .query_async::<i64>(&mut **redis)
        .await?;
    Ok(())
}

async fn get_string(key: &str, redis: &mut crate::RedisConnection<'_>) -> Result<String, String> {
    match redis::cmd("GET").arg(key).query_async(&mut **redis).await {
        Ok(v) => Ok(v),
        Err(_) => Err(format!("Key {} not found", key)),
    }
}

async fn get_int(key: &str, redis: &mut crate::RedisConnection<'_>) -> Result<i64, String> {
    match redis::cmd("GET").arg(key).query_async(&mut **redis).await {
        Ok(v) => Ok(v),
        Err(_) => Err(format!("Key {} not found", key)),
    }
}

pub struct Stats {
    pub timestamp: String,
    pub total_games: i64,
    pub one_month_games: i64,
    pub one_week_games: i64,
    pub one_day_games: i64,
    pub one_hour_games: i64,
    pub total_players: i64,
    pub one_month_players: i64,
    pub one_week_players: i64,
    pub one_day_players: i64,
    pub one_hour_players: i64,
}
pub async fn get_stats(redis: &mut crate::RedisConnection<'_>) -> Result<Stats, String> {
    let timestamp = match get_string("last_update_hourly", redis).await {
        Ok(ts) => ts,
        Err(_) => {
            return Err("Stats (last_update_hourly) not found".to_string());
        }
    };

    let total_games = get_int("total_games", redis).await?;
    let one_month_games = get_int("one_month_games", redis).await?;
    let one_week_games = get_int("one_week_games", redis).await?;
    let one_day_games = get_int("one_day_games", redis).await?;
    let one_hour_games = get_int("one_hour_games", redis).await?;
    let total_players = get_int("total_players", redis).await?;
    let one_month_players = get_int("one_month_players", redis).await?;
    let one_week_players = get_int("one_week_players", redis).await?;
    let one_day_players = get_int("one_day_players", redis).await?;
    let one_hour_players = get_int("one_hour_players", redis).await?;

    Ok(Stats {
        timestamp,
        total_games,
        one_month_games,
        one_week_games,
        one_day_games,
        one_hour_games,
        total_players,
        one_month_players,
        one_week_players,
        one_day_players,
        one_hour_players,
    })
}

pub struct Popularity {
    pub per_player: Vec<(String, i64)>,
    pub per_character: Vec<(String, i64)>,
    pub per_player_total: i64,
    pub per_character_total: i64,
    pub last_update: String,
}
pub async fn get_popularity(redis: &mut crate::RedisConnection<'_>) -> Result<Popularity, String> {
    let mut per_player: Vec<(String, i64)> = vec![];

    for e in CHAR_NAMES.iter() {
        let key = format!("popularity_per_player_{}", e.0);

        let value: i64 = match get_int(&key, redis).await {
            Ok(v) => v,
            Err(_) => {
                return Err("Popularity not found".to_string());
            }
        };

        per_player.push((e.1.to_string(), value));
    }

    let mut per_character: Vec<(String, i64)> = vec![];

    for e in CHAR_NAMES.iter() {
        let key = format!("popularity_per_character_{}", e.0);
        let value: i64 = get_int(&key, redis).await?;
        per_character.push((e.1.to_string(), value));
    }

    let per_player_total = get_int("popularity_per_player_total", redis).await?;
    let per_character_total = get_int("one_month_games", redis).await?;
    let last_update = get_string("last_update_daily", redis).await?;

    Ok(Popularity {
        per_player,
        per_character,
        per_player_total,
        per_character_total,
        last_update,
    })
}

pub struct MatchupChar {
    pub char_name: String,
    pub char_short: String,
    pub matchups: Vec<MatchupEntry>, //Wins, Total Games
}

pub struct MatchupEntry {
    pub char_name: String,
    pub char_short: String,
    pub wins: i64,
    pub total_games: i64,
}

fn matchup_table(
    values: &mut impl Iterator<Item = Option<String>>,
) -> Result<Vec<MatchupChar>, String> {
    let mut matchups = Vec::with_capacity(CHAR_NAMES.len());

    for &(char_short, char_name) in CHAR_NAMES {
        let value = values
            .next()
            .flatten()
            .ok_or_else(|| "Matchup not found".to_string())?;
        let matchups_data: Vec<crate::stats::Matchup> = serde_json::from_str(&value).unwrap();

        let matchup = MatchupChar {
            char_name: char_name.to_string(),
            char_short: char_short.to_string(),
            matchups: CHAR_NAMES
                .iter()
                .enumerate()
                .map(|(i, char_info)| {
                    // Look for an entry in matchups_data for this character index
                    let matchup_entry =
                        matchups_data.iter().find(|m| m.opponent_char as usize == i);

                    match matchup_entry {
                        Some(m) => MatchupEntry {
                            char_name: char_info.1.to_string(),
                            char_short: char_info.0.to_string(),
                            wins: m.wins,
                            total_games: m.total_games,
                        },
                        None => MatchupEntry {
                            char_name: char_info.1.to_string(),
                            char_short: char_info.0.to_string(),
                            wins: 0,
                            total_games: 0,
                        },
                    }
                })
                .collect(),
        };
        matchups.push(matchup);
    }
    Ok(matchups)
}

pub struct Matchups {
    pub last_update: String,
    pub matchups: HashMap<String, Vec<MatchupChar>>,
}
pub async fn get_matchups(redis: &mut crate::RedisConnection<'_>) -> Result<Matchups, String> {
    let prefixes = ["matchup", "matchup_vanq"];
    let timestamp_key = "last_update_daily";
    // MGET returns values in key order, with nil placeholders for missing keys.
    let keys: Vec<_> = prefixes
        .iter()
        .flat_map(|prefix| (0..CHAR_NAMES.len()).map(move |index| format!("{prefix}_{index}")))
        .chain(std::iter::once(timestamp_key.to_string()))
        .collect();
    let values: Vec<Option<String>> = redis::cmd("MGET")
        .arg(keys)
        .query_async(&mut **redis)
        .await
        .map_err(|_| "Matchup not found".to_string())?;
    let mut values = values.into_iter();

    let mut matchups = HashMap::new();
    for prefix in prefixes {
        matchups.insert(prefix.to_string(), matchup_table(&mut values)?);
    }

    let last_update = values
        .next()
        .flatten()
        .ok_or_else(|| format!("Key {timestamp_key} not found"))?;

    Ok(Matchups {
        last_update,
        matchups,
    })
}

pub async fn get_distribution(
    redis: &mut crate::RedisConnection<'_>,
) -> Result<(String, DistributionEntry), String> {
    let distribution_rating = get_string("distribution_rating", redis).await?;

    //Deserialize distribution_rating
    let distribution_rating: Vec<crate::stats::DistributionResult> =
        serde_json::from_str(&distribution_rating).unwrap();

    //Get one_month_players
    let one_month_players = get_int("one_month_players", redis).await?;

    let timestamp = get_string("last_update_daily", redis).await?;

    Ok((
        timestamp,
        DistributionEntry {
            distribution_rating,
            one_month_players,
        },
    ))
}

pub async fn get_controls(
    redis: &mut crate::RedisConnection<'_>,
) -> redis::RedisResult<Option<String>> {
    redis::cmd("GET")
        .arg(crate::stats::CONTROLS_CACHE_KEY)
        .query_async(&mut **redis)
        .await
}

pub async fn set_latest_game_time(
    timestamp: NaiveDateTime,
    redis: &mut crate::RedisConnection<'_>,
) -> Result<(), String> {
    match redis::cmd("SET")
        .arg("latest_game_time")
        .arg(timestamp.to_string())
        .query_async::<String>(&mut **redis)
        .await
    {
        Ok(_) => Ok(()),
        Err(_) => Err("Failed to set latest_game_time".to_string()),
    }
}

pub async fn get_last_successful_replay_pull(
    redis: &mut crate::RedisConnection<'_>,
) -> Result<i64, String> {
    get_int("last_successful_replay_pull", redis).await
}

pub async fn set_last_successful_replay_pull(
    redis: &mut crate::RedisConnection<'_>,
) -> Result<(), String> {
    let timestamp = chrono::Utc::now().timestamp();

    match redis::cmd("SET")
        .arg("last_successful_replay_pull")
        .arg(timestamp)
        .query_async::<String>(&mut **redis)
        .await
    {
        Ok(_) => Ok(()),
        Err(error) => Err(format!(
            "Failed to set last_successful_replay_pull: {error}"
        )),
    }
}

pub async fn check_rating_sync_rate_limit(
    player_id: i64,
    redis: &mut crate::RedisConnection<'_>,
) -> Result<bool, String> {
    let rate_limit_key = format!("rating_sync:{}", player_id);

    match redis::cmd("EXISTS")
        .arg(&rate_limit_key)
        .query_async::<i32>(&mut **redis)
        .await
    {
        Ok(exists) => Ok(exists == 1),
        Err(_) => {
            warn!("Failed to check rate limit for player {}", player_id);
            Ok(false) // Allow on Redis error
        }
    }
}

pub async fn set_rating_sync_rate_limit(
    player_id: i64,
    redis: &mut crate::RedisConnection<'_>,
) -> Result<(), String> {
    let rate_limit_key = format!("rating_sync:{}", player_id);

    match redis::cmd("SETEX")
        .arg(&rate_limit_key)
        .arg(60)
        .arg("1")
        .query_async::<()>(&mut **redis)
        .await
    {
        Ok(_) => Ok(()),
        Err(_) => {
            warn!("Failed to set rate limit for player {}", player_id);
            Err("Failed to set rate limit".to_string())
        }
    }
}

#[cfg(test)]
mod tests {
    use super::{CHAR_NAMES, matchup_table};

    #[test]
    fn matchup_table_preserves_character_order_and_missing_opponents() {
        let mut values = (0..CHAR_NAMES.len()).map(|index| {
            Some(format!(
                r#"[{{"opponent_char":1,"wins":{index},"total_games":40}}]"#
            ))
        });

        let table = matchup_table(&mut values).unwrap();

        assert_eq!(table.len(), CHAR_NAMES.len());
        for (index, row) in table.iter().enumerate() {
            assert_eq!(row.char_short, CHAR_NAMES[index].0);
            assert_eq!(row.matchups[1].wins, index as i64);
            assert_eq!(row.matchups[1].total_games, 40);
            assert_eq!(row.matchups[0].total_games, 0);
        }
    }

    #[test]
    fn matchup_table_rejects_missing_redis_values() {
        let mut values = (0..CHAR_NAMES.len()).map(|index| (index != 1).then(|| "[]".to_string()));

        assert_eq!(
            matchup_table(&mut values).err().as_deref(),
            Some("Matchup not found")
        );
    }
}
