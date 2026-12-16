SET LOCAL lock_timeout = '1s';

-- Control type of the player's latest game with this character.
-- 0 = Classic, 1 = Nexus. Rows pulled before Nexus existed stay Classic.
ALTER TABLE player_ratings ADD COLUMN control SMALLINT NOT NULL DEFAULT 0;
