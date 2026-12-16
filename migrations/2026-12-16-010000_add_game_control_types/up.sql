SET LOCAL lock_timeout = '1s';

-- 0 = Classic, 1 = Nexus. Games played before Nexus existed are Classic.
ALTER TABLE games ADD COLUMN control_a SMALLINT NOT NULL DEFAULT 0;
ALTER TABLE games ADD COLUMN control_b SMALLINT NOT NULL DEFAULT 0;
