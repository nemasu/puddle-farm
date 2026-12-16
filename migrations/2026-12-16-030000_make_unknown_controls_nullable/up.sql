SET LOCAL lock_timeout = '1s';

ALTER TABLE games
    ALTER COLUMN control_a DROP NOT NULL,
    ALTER COLUMN control_a DROP DEFAULT,
    ALTER COLUMN control_b DROP NOT NULL,
    ALTER COLUMN control_b DROP DEFAULT;

ALTER TABLE player_ratings
    ALTER COLUMN control DROP NOT NULL,
    ALTER COLUMN control DROP DEFAULT;

-- NEXUS was added in Ver. 2.04 on December 11, 2026. Older matches are
-- definitively Classic. After that date, only stored Nexus values are
-- trustworthy: zero may have come from the old column default.
UPDATE games
SET control_a = CASE
        WHEN timestamp < TIMESTAMP '2026-12-11 00:00:00' THEN 0
        WHEN control_a = 1 THEN 1
        ELSE NULL
    END,
    control_b = CASE
        WHEN timestamp < TIMESTAMP '2026-12-11 00:00:00' THEN 0
        WHEN control_b = 1 THEN 1
        ELSE NULL
    END
WHERE control_a IS DISTINCT FROM CASE
        WHEN timestamp < TIMESTAMP '2026-12-11 00:00:00' THEN 0
        WHEN control_a = 1 THEN 1
        ELSE NULL
    END
    OR control_b IS DISTINCT FROM CASE
        WHEN timestamp < TIMESTAMP '2026-12-11 00:00:00' THEN 0
        WHEN control_b = 1 THEN 1
        ELSE NULL
    END;

-- Rebuild the per-player/character value from the latest stored game, rather
-- than carrying forward the old default or a potentially stale rating value.
WITH latest_controls AS (
    SELECT rating.id,
           rating.char_id,
           (
               SELECT CASE
                   WHEN latest.timestamp < TIMESTAMP '2026-12-11 00:00:00' THEN 0
                   WHEN latest.control = 1 THEN 1
                   ELSE NULL
               END
               FROM (
                   SELECT timestamp, control_a AS control
                   FROM games
                   WHERE id_a = rating.id AND char_a = rating.char_id
                   UNION ALL
                   SELECT timestamp, control_b AS control
                   FROM games
                   WHERE id_b = rating.id AND char_b = rating.char_id
               ) AS latest
               ORDER BY latest.timestamp DESC
               LIMIT 1
           ) AS control
    FROM player_ratings AS rating
)
UPDATE player_ratings AS rating
SET control = latest_controls.control
FROM latest_controls
WHERE rating.id = latest_controls.id
  AND rating.char_id = latest_controls.char_id
  AND rating.control IS DISTINCT FROM latest_controls.control;