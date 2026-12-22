CREATE TABLE IF NOT EXISTS trainetic.records (
  owner_id text NOT NULL REFERENCES trainetic."user"(id) ON DELETE CASCADE,
  kind text NOT NULL CHECK (kind IN ('routines','exercises','workouts','proposals')),
  id text NOT NULL,
  position bigint GENERATED ALWAYS AS IDENTITY,
  data jsonb NOT NULL,
  PRIMARY KEY (owner_id, kind, id)
);

CREATE UNIQUE INDEX IF NOT EXISTS exercise_name_per_owner
  ON trainetic.records (owner_id, lower(data ->> 'name')) WHERE kind = 'exercises';

ALTER TABLE trainetic.records ENABLE ROW LEVEL SECURITY;
ALTER TABLE trainetic.records FORCE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS own_training_records ON trainetic.records;
CREATE POLICY own_training_records ON trainetic.records
  USING (owner_id = current_setting('trainetic.account', true))
  WITH CHECK (owner_id = current_setting('trainetic.account', true));
