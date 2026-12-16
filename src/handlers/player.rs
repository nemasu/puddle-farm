use std::collections::HashMap;

use serde::{Serialize, Serializer};

fn serialize_i64_as_string<S: Serializer>(v: &i64, s: S) -> Result<S::Ok, S::Error> {
    s.serialize_str(&v.to_string())
}

use crate::{models::{Player, PlayerRating}, CHAR_NAMES};

use super::common::TagResponse;

#[derive(Serialize)]
pub struct PlayerResponse {
    #[serde(serialize_with = "serialize_i64_as_string")]
    id: i64,
    name: String,
    ratings: Vec<PlayerResponsePlayer>,
    platform: String,
    top_global: i32,
    tags: Vec<TagResponse>,
}

#[derive(Serialize)]
struct PlayerResponsePlayer {
    rating: i64,
    char_short: String,
    character: String,
    match_count: i32,
    top_char: i32,
    top_defeated: TopDefeated,
    top_rating: TopRating,
    is_legend: bool,
    control: String,
}

pub fn control_label(control: Option<i16>) -> &'static str {
    match control {
        Some(0) => "Classic",
        Some(1) => "Nexus",
        _ => "Unknown",
    }
}

#[derive(Serialize, Clone)]
pub struct TopDefeated {
    pub timestamp: String,
    #[serde(serialize_with = "serialize_i64_as_string")]
    pub id: i64,
    pub name: String,
    pub char_short: String,
    pub value: i64,
    pub control: String,
}

#[derive(Serialize, Clone)]
pub struct TopRating {
    pub timestamp: String,
    pub value: i64,
    pub control: String,
}

pub async fn handle_get_player(
    player_char: Vec<(Player, PlayerRating)>,
    match_counts: HashMap<i16, i32>,
    top_chars: HashMap<i16, i32>,
    top_defeated: HashMap<i16, TopDefeated>,
    top_rating: HashMap<i16, TopRating>,
    top_global: i32,
    tags: Vec<(String, String)>,
    legend_keys: std::collections::HashSet<(i64, i64)>,
) -> Result<PlayerResponse, String> {
    let ratings: Vec<PlayerResponsePlayer> = player_char
        .iter()
        .map(|p| PlayerResponsePlayer {
            rating: p.1.value,
            char_short: CHAR_NAMES[p.1.char_id as usize].0.to_string(),
            character: CHAR_NAMES[p.1.char_id as usize].1.to_string(),
            match_count: match_counts.get(&p.1.char_id).unwrap().clone(),
            top_char: top_chars.get(&p.1.char_id).unwrap().clone(),
            top_defeated: top_defeated
                .get(&p.1.char_id)
                .unwrap_or(&TopDefeated {
                    timestamp: "N/A".to_string(),
                    id: 0,
                    name: "N/A".to_string(),
                    char_short: "N/A".to_string(),
                    value: 0,
                    control: "Unknown".to_string(),
                })
                .clone(),
            top_rating: top_rating
                .get(&p.1.char_id)
                .unwrap_or(&TopRating {
                    timestamp: "N/A".to_string(),
                    value: 0,
                    control: "Unknown".to_string(),
                })
                .clone(),
            is_legend: legend_keys.contains(&(p.0.id, p.1.char_id as i64)),
            control: control_label(p.1.control).to_string(),
        })
        .collect();

    Ok(PlayerResponse {
        id: player_char[0].0.id,
        name: player_char[0].0.name.clone(),
        ratings,
        platform: match player_char[0].0.platform {
            1 => "PS".to_string(),
            2 => "XB".to_string(),
            3 => "PC".to_string(),
            _ => "???".to_string(),
        },
        top_global,
        tags: tags
            .iter()
            .map(|(tag, style)| TagResponse {
                tag: tag.clone(),
                style: style.clone(),
            })
            .collect(),
    })
}

#[cfg(test)]
mod tests {
    use std::collections::HashSet;

use super::*;

    #[tokio::test]
    async fn get_player_empty_top_defeated() {
        let (player_char, match_counts, top_chars, _top_defeated, top_rating, top_global, tags) =
            get_test_player_data();

        let top_defeated = HashMap::new();

        let response = handle_get_player(
            player_char,
            match_counts,
            top_chars,
            top_defeated,
            top_rating,
            top_global,
            tags,
            HashSet::new(),
        )
        .await
        .unwrap();

        assert_eq!(response.ratings[0].top_defeated.name, "N/A");
        assert_eq!(response.ratings[0].top_defeated.id, 0);
    }

    #[tokio::test]
    async fn get_player_empty_top_rating() {
        let (player_char, match_counts, top_chars, top_defeated, _top_rating, top_global, tags) =
            get_test_player_data();

        let top_rating = HashMap::new();

        let response = handle_get_player(
            player_char,
            match_counts,
            top_chars,
            top_defeated,
            top_rating,
            top_global,
            tags,
            HashSet::new(),
        )
        .await
        .unwrap();

        assert_eq!(response.ratings[0].top_rating.timestamp, "N/A");
        assert_eq!(response.ratings[0].top_rating.value, 0);
    }

    #[tokio::test]
    async fn get_player_platform_ps() {
        let (mut player_char, match_counts, top_chars, top_defeated, top_rating, top_global, tags) =
            get_test_player_data();

        player_char[0].0.platform = 1;

        let response = handle_get_player(
            player_char,
            match_counts,
            top_chars,
            top_defeated,
            top_rating,
            top_global,
            tags,
            HashSet::new(),
        )
        .await
        .unwrap();

        assert_eq!(response.platform, "PS");
    }

    #[tokio::test]
    async fn get_player_platform_xb() {
        let (mut player_char, match_counts, top_chars, top_defeated, top_rating, top_global, tags) =
            get_test_player_data();

        player_char[0].0.platform = 2;

        let response = handle_get_player(
            player_char,
            match_counts,
            top_chars,
            top_defeated,
            top_rating,
            top_global,
            tags,
            HashSet::new(),
        )
        .await
        .unwrap();

        assert_eq!(response.platform, "XB");
    }

    #[tokio::test]
    async fn get_player_platform_pc() {
        let (mut player_char, match_counts, top_chars, top_defeated, top_rating, top_global, tags) =
            get_test_player_data();

        player_char[0].0.platform = 3;

        let response = handle_get_player(
            player_char,
            match_counts,
            top_chars,
            top_defeated,
            top_rating,
            top_global,
            tags,
            HashSet::new(),
        )
        .await
        .unwrap();

        assert_eq!(response.platform, "PC");
    }

    #[test]
    fn control_label_maps_known_and_unknown_values() {
        assert_eq!(control_label(Some(0)), "Classic");
        assert_eq!(control_label(Some(1)), "Nexus");
        assert_eq!(control_label(Some(2)), "Unknown");
        assert_eq!(control_label(Some(-1)), "Unknown");
        assert_eq!(control_label(None), "Unknown");
    }

    #[tokio::test]
    async fn get_player_control_comes_from_rating_row() {
        for (stored, expected) in [
            (Some(0), "Classic"),
            (Some(1), "Nexus"),
            (Some(7), "Unknown"),
            (None, "Unknown"),
        ] {
            let (mut player_char, match_counts, top_chars, top_defeated, top_rating, top_global, tags) =
                get_test_player_data();

            player_char[0].1.control = stored;

            let response = handle_get_player(
                player_char,
                match_counts,
                top_chars,
                top_defeated,
                top_rating,
                top_global,
                tags,
                HashSet::new(),
            )
            .await
            .unwrap();

            assert_eq!(response.ratings[0].control, expected);
        }
    }

    #[tokio::test]
    async fn get_player_missing_top_entries_have_unknown_control() {
        let (player_char, match_counts, top_chars, _top_defeated, _top_rating, top_global, tags) =
            get_test_player_data();

        let response = handle_get_player(
            player_char,
            match_counts,
            top_chars,
            HashMap::new(),
            HashMap::new(),
            top_global,
            tags,
            HashSet::new(),
        )
        .await
        .unwrap();

        assert_eq!(response.ratings[0].top_defeated.control, "Unknown");
        assert_eq!(response.ratings[0].top_rating.control, "Unknown");
    }

    #[tokio::test]
    async fn get_player_keeps_top_entry_controls() {
        let (player_char, match_counts, top_chars, _top_defeated, _top_rating, top_global, tags) =
            get_test_player_data();

        let mut top_defeated = HashMap::new();
        top_defeated.insert(
            0,
            TopDefeated {
                timestamp: "2026-12-16 00:00:00".to_string(),
                id: 2,
                name: "Other".to_string(),
                char_short: "SO".to_string(),
                value: 1200,
                control: "Nexus".to_string(),
            },
        );
        let mut top_rating = HashMap::new();
        top_rating.insert(
            0,
            TopRating {
                timestamp: "2026-12-16 00:00:00".to_string(),
                value: 1100,
                control: "Classic".to_string(),
            },
        );

        let response = handle_get_player(
            player_char,
            match_counts,
            top_chars,
            top_defeated,
            top_rating,
            top_global,
            tags,
            HashSet::new(),
        )
        .await
        .unwrap();

        assert_eq!(response.ratings[0].top_defeated.control, "Nexus");
        assert_eq!(response.ratings[0].top_rating.control, "Classic");
    }

    fn get_test_player_data() -> (
        Vec<(Player, PlayerRating)>,
        HashMap<i16, i32>,
        HashMap<i16, i32>,
        HashMap<i16, TopDefeated>,
        HashMap<i16, TopRating>,
        i32,
        Vec<(String, String)>,
    ) {
        let player_char = vec![(
            Player {
                id: 1,
                name: "Test".to_string(),
                platform: 1,
                api_key: None,
                rcode_check_code: None,
            },
            PlayerRating {
                char_id: 0,
                value: 1000,
                id: 1,
                control: Some(0),
            },
        )];
        let mut match_counts = HashMap::new();
        match_counts.insert(0, 10);

        let mut top_chars = HashMap::new();
        top_chars.insert(0, 0);

        let top_defeated = HashMap::new();
        let top_rating = HashMap::new();
        let top_global = 0;
        let tags = vec![];

        (
            player_char,
            match_counts,
            top_chars,
            top_defeated,
            top_rating,
            top_global,
            tags,
        )
    }
}
