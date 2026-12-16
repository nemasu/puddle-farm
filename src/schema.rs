// @generated automatically by Diesel CLI.

diesel::table! {
    games (timestamp, id_a, id_b) {
        timestamp -> Timestamp,
        real_timestamp -> Nullable<Timestamp>,
        id_a -> Int8,
        name_a -> Text,
        char_a -> Int2,
        platform_a -> Int2,
        control_a -> Nullable<Int2>,
        id_b -> Int8,
        name_b -> Text,
        char_b -> Int2,
        platform_b -> Int2,
        control_b -> Nullable<Int2>,
        winner -> Int2,
        game_floor -> Int2,
        value_a -> Int8,
        value_b -> Int8,
    }
}

diesel::table! {
    hourly_player_counts (bucket_start) {
        bucket_start -> Int8,
        player_count -> Int8,
        updated_at -> Timestamptz,
    }
}

diesel::table! {
    player_names (id, name) {
        id -> Int8,
        name -> Text,
        last_seen_at -> Nullable<Timestamp>,
    }
}

diesel::table! {
    player_profile_refreshes (player_id) {
        player_id -> Int8,
        requested_at -> Timestamptz,
    }
}

diesel::table! {
    player_profile_values (player_id, kind) {
        player_id -> Int8,
        kind -> Text,
        payload -> Nullable<Bytea>,
        fetched_at -> Nullable<Timestamptz>,
        fetch_id -> Nullable<Text>,
        fetch_until -> Nullable<Timestamptz>,
    }
}

diesel::table! {
    player_ratings (id, char_id) {
        id -> Int8,
        char_id -> Int2,
        value -> Int8,
        control -> Nullable<Int2>,
    }
}

diesel::table! {
    players (id) {
        id -> Int8,
        name -> Text,
        platform -> Int2,
        api_key -> Nullable<Varchar>,
        rcode_check_code -> Nullable<Varchar>,
    }
}

diesel::table! {
    tags (id) {
        id -> Int4,
        player_id -> Int8,
        tag -> Text,
        style -> Text,
    }
}

diesel::joinable!(player_names -> players (id));
diesel::joinable!(player_profile_refreshes -> players (player_id));
diesel::joinable!(player_profile_values -> players (player_id));
diesel::joinable!(player_ratings -> players (id));

diesel::allow_tables_to_appear_in_same_query!(
    games,
    hourly_player_counts,
    player_names,
    player_profile_refreshes,
    player_profile_values,
    player_ratings,
    players,
    tags,
);
