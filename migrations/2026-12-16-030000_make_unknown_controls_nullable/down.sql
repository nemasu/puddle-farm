UPDATE games
SET control_a = COALESCE(control_a, 0),
    control_b = COALESCE(control_b, 0)
WHERE control_a IS NULL OR control_b IS NULL;

UPDATE player_ratings
SET control = 0
WHERE control IS NULL;

ALTER TABLE games
    ALTER COLUMN control_a SET DEFAULT 0,
    ALTER COLUMN control_a SET NOT NULL,
    ALTER COLUMN control_b SET DEFAULT 0,
    ALTER COLUMN control_b SET NOT NULL;

ALTER TABLE player_ratings
    ALTER COLUMN control SET DEFAULT 0,
    ALTER COLUMN control SET NOT NULL;