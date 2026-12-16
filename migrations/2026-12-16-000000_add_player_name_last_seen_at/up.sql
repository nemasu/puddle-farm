SET LOCAL lock_timeout = '1s';

ALTER TABLE player_names ADD COLUMN last_seen_at TIMESTAMP;
