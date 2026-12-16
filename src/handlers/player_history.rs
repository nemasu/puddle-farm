use std::collections::HashMap;

use chrono::{NaiveDate, NaiveDateTime};
use serde::{Deserialize, Serialize, Serializer};

#[derive(Debug, Deserialize)]
pub struct PlayerHistoryQuery {
    pub count: Option<usize>,
    pub offset: Option<usize>,
    pub from: Option<String>,
    pub to: Option<String>,
}

#[derive(Debug, Default, PartialEq)]
pub struct MatchDateRange {
    pub from: Option<NaiveDateTime>,
    pub to_exclusive: Option<NaiveDateTime>,
}

impl PlayerHistoryQuery {
    pub fn date_range(&self) -> Result<MatchDateRange, String> {
        fn parse_date(value: &str, name: &str) -> Result<NaiveDate, String> {
            let date = NaiveDate::parse_from_str(value, "%Y-%m-%d")
                .map_err(|_| format!("{name} must be a valid date in YYYY-MM-DD format"))?;
            if date.format("%Y-%m-%d").to_string() != value || value.len() != 10 {
                return Err(format!("{name} must be a valid date in YYYY-MM-DD format"));
            }
            Ok(date)
        }

        let from = self.from.as_deref().map(|s| parse_date(s, "from")).transpose()?;
        let to = self.to.as_deref().map(|s| parse_date(s, "to")).transpose()?;
        if let (Some(from), Some(to)) = (from, to) {
            if from > to {
                return Err("from must be on or before to".to_string());
            }
        }

        Ok(MatchDateRange {
            from: from.map(|date| date.and_hms_opt(0, 0, 0).unwrap()),
            // Use the following midnight so every match on `to` is included.
            to_exclusive: to.map(|date| date.succ_opt().unwrap().and_hms_opt(0, 0, 0).unwrap()),
        })
    }
}

fn serialize_i64_as_string<S: Serializer>(v: &i64, s: S) -> Result<S::Ok, S::Error> {
    s.serialize_str(&v.to_string())
}

use crate::{models, CHAR_NAMES};

use super::common::TagResponse;

#[derive(Serialize)]
pub struct PlayerGamesResponse {
    history: Vec<PlayerSet>,
    tags: HashMap<String, Vec<TagResponse>>, //player_id to tags
}

#[derive(Serialize)]
struct PlayerSet {
    timestamp: String,
    own_rating_value: i64,
    floor: String,
    opponent_name: String,
    opponent_platform: &'static str,
    opponent_control: &'static str,
    #[serde(serialize_with = "serialize_i64_as_string")]
    opponent_id: i64,
    opponent_character: &'static str,
    opponent_character_short: &'static str,
    opponent_rating_value: i64,
    result_win: bool,
    opponent_is_legend: bool,
}

pub async fn handle_get_player_history(
    player_id: i64,
    games: Vec<models::Game>,
    player_tags: HashMap<i64, Vec<(String, String)>>,
    legend_keys: std::collections::HashSet<(i64, i64)>,
) -> Result<PlayerGamesResponse, String> {
    let mut response: PlayerGamesResponse = PlayerGamesResponse {
        history: vec![],
        tags: HashMap::new(),
    };

    for game in games {
        let own_rating_value = if game.id_a == player_id {
            game.value_a
        } else {
            game.value_b
        };

        let opponent_id = if game.id_a == player_id {
            game.id_b
        } else {
            game.id_a
        };

        let opponent_name = if game.id_a == player_id {
            game.name_b.clone()
        } else {
            game.name_a.clone()
        };

        let opponent_platform = if game.id_a == player_id {
            game.platform_b
        } else {
            game.platform_a
        };

        let opponent_control = if game.id_a == player_id {
            game.control_b
        } else {
            game.control_a
        };

        let opponent_character = if game.id_a == player_id {
            CHAR_NAMES[game.char_b as usize].1
        } else {
            CHAR_NAMES[game.char_a as usize].1
        };

        let opponent_character_short = if game.id_a == player_id {
            CHAR_NAMES[game.char_b as usize].0
        } else {
            CHAR_NAMES[game.char_a as usize].0
        };

        let opponent_rating_value = if game.id_a == player_id {
            game.value_b
        } else {
            game.value_a
        };

        let opponent_char_id = if game.id_a == player_id {
            game.char_b
        } else {
            game.char_a
        };

        let timestamp = match game.real_timestamp {
            Some(ts) => ts.to_string(),
            None => game.timestamp.to_string(),
        };

        let floor = game.game_floor.to_string();

        let result_win = if game.id_a == player_id && game.winner == 1
            || game.id_b == player_id && game.winner == 2
        {
            true
        } else {
            false
        };

        response.history.push(PlayerSet {
            timestamp,
            own_rating_value: own_rating_value,
            floor,
            opponent_name,
            opponent_platform: match opponent_platform {
                1 => "PS",
                2 => "XB",
                3 => "PC",
                _ => "??",
            },
            opponent_control: match opponent_control {
                0 => "Classic",
                1 => "Nexus",
                _ => "Unknown",
            },
            opponent_id: opponent_id,
            opponent_character,
            opponent_character_short,
            opponent_rating_value: opponent_rating_value,
            result_win,
            opponent_is_legend: legend_keys.contains(&(opponent_id, opponent_char_id as i64)),
        });

        if opponent_id != 0 && player_tags.contains_key(&opponent_id) {
            let tags: Vec<TagResponse> = player_tags
                .get(&opponent_id)
                .unwrap()
                .iter()
                .filter_map(|(tag, style)| {
                    if !style.is_empty() {
                        Some(TagResponse {
                            tag: tag.clone(),
                            style: style.clone(),
                        })
                    } else {
                        None
                    }
                })
                .collect();

            if tags.len() > 0 {
                response.tags.insert(opponent_id.to_string(), tags);
            }
        }
    }
    Ok(response)
}

#[cfg(test)]
mod tests {
    use super::*;
    use chrono;
    use std::collections::HashSet;

    fn history_query(query: &str) -> PlayerHistoryQuery {
        let uri = format!("/api/player/1/SO/history{query}").parse().unwrap();
        axum::extract::Query::<PlayerHistoryQuery>::try_from_uri(&uri).unwrap().0
    }

    #[test]
    fn date_filter_is_optional_and_preserves_pagination() {
        let query = history_query("?count=25&offset=50");
        assert_eq!(query.count, Some(25));
        assert_eq!(query.offset, Some(50));
        assert_eq!(query.date_range().unwrap(), MatchDateRange::default());
        assert_eq!(history_query("").date_range().unwrap(), MatchDateRange::default());
    }

    #[test]
    fn date_filter_includes_the_whole_end_date() {
        let range = history_query("?from=2024-02-29&to=2024-02-29").date_range().unwrap();
        assert_eq!(range.from.unwrap().to_string(), "2024-02-29 00:00:00");
        assert_eq!(range.to_exclusive.unwrap().to_string(), "2024-03-01 00:00:00");

        let range = history_query("?to=2025-12-31").date_range().unwrap();
        assert_eq!(range.from, None);
        assert_eq!(range.to_exclusive.unwrap().to_string(), "2026-01-01 00:00:00");

        let range = history_query("?from=2026-09-01").date_range().unwrap();
        assert_eq!(range.from.unwrap().to_string(), "2026-09-01 00:00:00");
        assert_eq!(range.to_exclusive, None);
    }

    #[test]
    fn date_filter_rejects_invalid_or_reversed_dates() {
        for query in [
            "?from=2026-02-29",
            "?to=2026-09-31",
            "?from=2026-9-01",
            "?to=2026-09-1",
            "?from=invalid",
            "?to=",
            "?from=2026-09-01T00:00:00Z",
            "?from=2026-09-10&to=2026-09-01",
        ] {
            assert!(history_query(query).date_range().is_err(), "{query}");
        }
    }

    #[tokio::test]
    async fn get_player_history_platform_pc() {

      let player_id = 1;
      let (mut games, player_tags) = get_test_player_history_data();
      games[0].platform_b = 3;

      let response = handle_get_player_history(player_id, games, player_tags, HashSet::new())
      .await
      .unwrap();

      assert_eq!(response.history[0].opponent_platform, "PC");
    }

    #[tokio::test]
    async fn get_player_history_platform_xb() {

      let player_id = 1;
      let (mut games, player_tags) = get_test_player_history_data();
      games[0].platform_b = 2;

      let response = handle_get_player_history(player_id, games, player_tags, HashSet::new())
      .await
      .unwrap();

      assert_eq!(response.history[0].opponent_platform, "XB");
    }

    #[tokio::test]
    async fn get_player_history_platform_ps() {

      let player_id = 1;
      let (mut games, player_tags) = get_test_player_history_data();
      games[0].platform_b = 1;

      let response = handle_get_player_history(player_id, games, player_tags, HashSet::new())
      .await
      .unwrap();

      assert_eq!(response.history[0].opponent_platform, "PS");
    }

    #[tokio::test]
    async fn get_player_history_control_type() {

      let (mut games, player_tags) = get_test_player_history_data();
      games[0].control_a = 1;
      games[0].control_b = 0;

      let as_a = handle_get_player_history(1, games, player_tags, HashSet::new())
      .await
      .unwrap();
      assert_eq!(as_a.history[0].opponent_control, "Classic");

      let (mut games, player_tags) = get_test_player_history_data();
      games[0].control_a = 1;
      let as_b = handle_get_player_history(2, games, player_tags, HashSet::new())
      .await
      .unwrap();
      assert_eq!(as_b.history[0].opponent_control, "Nexus");

      let (mut games, player_tags) = get_test_player_history_data();
      games[0].control_b = 7;
      let unknown = handle_get_player_history(1, games, player_tags, HashSet::new())
      .await
      .unwrap();
      assert_eq!(unknown.history[0].opponent_control, "Unknown");
    }

    #[tokio::test]
    async fn get_player_history_win_rate_a() {

      let player_id = 1;
      let (games, player_tags) = get_test_player_history_data();

      let response = handle_get_player_history(player_id, games, player_tags, HashSet::new())
      .await
      .unwrap();

      assert_eq!(response.history[0].result_win, true);
    }

    #[tokio::test]
    async fn get_player_history_win_rate_b() {

      let player_id = 2;
      let (games, player_tags) = get_test_player_history_data();

      let response = handle_get_player_history(player_id, games, player_tags, HashSet::new())
      .await
      .unwrap();

      assert_eq!(response.history[0].result_win, false);
    }

    #[tokio::test]
    async fn get_player_history_winner_b() {

      let player_id = 2;
      let (games, player_tags) = get_test_player_history_data();

      let response = handle_get_player_history(player_id, games, player_tags, HashSet::new())
      .await
      .unwrap();

      assert_eq!(response.history[1].result_win, true);
    }

    fn get_test_player_history_data()
    -> (Vec<models::Game>, HashMap<i64, Vec<(String,String)>>) {
      let games = vec![
        models::Game {
          id_a: 1,
          id_b: 2,
          name_a: "Test".to_string(),
          name_b: "Test2".to_string(),
          platform_a: 1,
          platform_b: 1,
          control_a: 0,
          control_b: 0,
          char_a: 0,
          char_b: 0,
          value_a: 1000,
          value_b: 2000,
          timestamp: chrono::DateTime::from_timestamp(0, 0).unwrap().naive_utc(),
          real_timestamp: None,
          game_floor: 1,
          winner: 1,
        },
        models::Game {
          id_a: 1,
          id_b: 2,
          name_a: "Test".to_string(),
          name_b: "Test2".to_string(),
          platform_a: 1,
          platform_b: 1,
          control_a: 0,
          control_b: 0,
          char_a: 0,
          char_b: 0,
          value_a: 1500,
          value_b: 2000,
          timestamp: chrono::DateTime::from_timestamp(0, 0).unwrap().naive_utc(),
          real_timestamp: None,
          game_floor: 1,
          winner: 2,
        },
      ];

      let player_tags = HashMap::new();

      (
        games,
        player_tags
      )
    }
}
