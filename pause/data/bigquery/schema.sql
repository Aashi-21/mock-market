-- PAUSE warehouse (BigQuery)
-- Load CSVs from pause/data/bigquery/ with:
--   bq load --source_format=CSV --skip_leading_rows=1 pause_mil.scenarios scenarios.csv
-- Synthetic and gameplay events only. No personal work data.

CREATE SCHEMA IF NOT EXISTS pause_mil OPTIONS (
  description = "PAUSE media and information literacy gameplay events",
  location = "asia-south1"
);

CREATE TABLE IF NOT EXISTS pause_mil.scenarios (
  scenario_id STRING NOT NULL,
  locale STRING,
  theme STRING,
  channel STRING,
  uncertainty STRING,
  sharing_is_reasonable BOOL,
  time_sensitive_verified BOOL,
  techniques ARRAY<STRING>,
  headline STRING
);

CREATE TABLE IF NOT EXISTS pause_mil.players (
  player_id STRING NOT NULL,
  display_name STRING,
  created_at TIMESTAMP,
  is_synthetic BOOL
);

CREATE TABLE IF NOT EXISTS pause_mil.plays (
  play_id STRING NOT NULL,
  player_id STRING NOT NULL,
  scenario_id STRING NOT NULL,
  action_id STRING NOT NULL,
  play_date DATE,
  elapsed_ms INT64,
  speed_after INT64,
  influence_after INT64,
  trust_after INT64,
  created_at TIMESTAMP
);
