-- Looker / Data Studio–ready queries for PAUSE
-- These measure engagement AND information-evaluation habits.

-- 1. Daily completion (retention)
SELECT
  play_date,
  COUNT(DISTINCT player_id) AS players_completed
FROM pause_mil.plays
GROUP BY play_date
ORDER BY play_date;

-- 2. Action mix by theme (are people sharing unsourced health rumors?)
SELECT
  s.theme,
  p.action_id,
  COUNT(*) AS plays
FROM pause_mil.plays p
JOIN pause_mil.scenarios s ON s.scenario_id = p.scenario_id
GROUP BY 1, 2
ORDER BY 1, 3 DESC;

-- 3. Unverified share rate (MIL outcome proxy — not "truth accuracy")
SELECT
  COUNTIF(p.action_id = "share" AND s.sharing_is_reasonable = FALSE)
    / COUNT(*) AS unverified_share_rate,
  COUNTIF(p.action_id IN ("check_source", "compare", "wait"))
    / COUNT(*) AS evidence_seeking_rate
FROM pause_mil.plays p
JOIN pause_mil.scenarios s ON s.scenario_id = p.scenario_id;

-- 4. Time-sensitive official warnings: did players share a cited primary source?
SELECT
  p.action_id,
  COUNT(*) AS n
FROM pause_mil.plays p
JOIN pause_mil.scenarios s ON s.scenario_id = p.scenario_id
WHERE s.time_sensitive_verified = TRUE
GROUP BY 1;

-- 5. Speed vs trust (the game's intended trade-off, not a moral score)
SELECT
  APPROX_QUANTILES(speed_after, 4) AS speed_quartiles,
  AVG(trust_after) AS avg_trust
FROM pause_mil.plays;
