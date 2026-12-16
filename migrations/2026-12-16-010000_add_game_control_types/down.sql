SET LOCAL lock_timeout = '1s';

ALTER TABLE games DROP COLUMN control_b;
ALTER TABLE games DROP COLUMN control_a;
