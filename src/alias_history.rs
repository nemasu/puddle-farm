use diesel::{prelude::*, query_dsl::methods::FilterDsl};
use diesel_async::{AsyncPgConnection, RunQueryDsl};

use crate::{
    models::{Game, PlayerName},
    schema::player_names,
};

pub async fn record_game_names(
    connection: &mut AsyncPgConnection,
    game: &Game,
) -> Result<(), diesel::result::Error> {
    let seen_at = game.real_timestamp.unwrap_or(game.timestamp);
    for (id, name) in [(game.id_a, &game.name_a), (game.id_b, &game.name_b)] {
        diesel::insert_into(player_names::table)
            .values(PlayerName {
                id,
                name: name.clone(),
                last_seen_at: Some(seen_at),
            })
            .on_conflict((player_names::id, player_names::name))
            .do_update()
            .set(player_names::last_seen_at.eq(seen_at))
            .filter(
                player_names::last_seen_at
                    .is_null()
                    .or(player_names::last_seen_at.lt(seen_at)),
            )
            .execute(connection)
            .await?;
    }
    Ok(())
}

#[cfg(test)]
mod tests {
    use super::*;
    use diesel_async::{SimpleAsyncConnection, pooled_connection::AsyncDieselConnectionManager};

    #[tokio::test]
    #[ignore = "requires a PostgreSQL TEST_DATABASE_URL"]
    async fn player_names_sort_by_latest_sighting_and_keep_undated_aliases() {
        let manager = AsyncDieselConnectionManager::<AsyncPgConnection>::new(
            std::env::var("TEST_DATABASE_URL").unwrap(),
        );
        let pool = bb8::Pool::builder()
            .max_size(1)
            .build(manager)
            .await
            .unwrap();
        let mut connection = pool.get().await.unwrap();
        connection
            .batch_execute(
                "CREATE TEMP TABLE player_names (
                    id bigint, name text, last_seen_at timestamp, PRIMARY KEY (id, name)
                );
                INSERT INTO player_names (id, name, last_seen_at) VALUES
                    (1, 'Zeta', NULL), (1, 'Bravo', '2026-12-15 11:00'),
                    (1, 'Charlie', '2026-12-15 11:00'), (1, 'A-undated', NULL);",
            )
            .await
            .unwrap();

        let timestamp = |hour| {
            chrono::NaiveDate::from_ymd_opt(2026, 12, 15)
                .unwrap()
                .and_hms_opt(hour, 0, 0)
                .unwrap()
        };
        let mut live_game = Game {
            timestamp: timestamp(13),
            real_timestamp: None,
            control_type_a: None,
            control_type_b: None,
            id_a: 1,
            name_a: "Zeta".to_owned(),
            char_a: 0,
            platform_a: 0,
            id_b: 2,
            name_b: "Opponent".to_owned(),
            char_b: 0,
            platform_b: 0,
            winner: 1,
            game_floor: 0,
            value_a: 0,
            value_b: 0,
        };
        record_game_names(&mut connection, &live_game)
            .await
            .unwrap();
        live_game.timestamp = timestamp(9);
        record_game_names(&mut connection, &live_game)
            .await
            .unwrap();

        assert_eq!(
            crate::db::get_aliases(1, &mut connection).await.unwrap(),
            ["Zeta", "Bravo", "Charlie", "A-undated"]
        );
        assert_eq!(
            crate::db::get_aliases(2, &mut connection).await.unwrap(),
            ["Opponent"]
        );
    }
}
