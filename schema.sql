CREATE TABLE IF NOT EXISTS leaderboard (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  run_id TEXT NOT NULL UNIQUE,
  nickname TEXT NOT NULL CHECK(length(nickname) BETWEEN 2 AND 14),
  wave INTEGER NOT NULL CHECK(wave >= 1),
  kills INTEGER NOT NULL CHECK(kills >= 0),
  score INTEGER NOT NULL CHECK(score >= 0),
  elapsed INTEGER NOT NULL CHECK(elapsed >= 0),
  created_at TEXT NOT NULL,
  hour_key TEXT
);
CREATE INDEX IF NOT EXISTS leaderboard_score ON leaderboard(score DESC, id ASC);
CREATE INDEX IF NOT EXISTS leaderboard_hour ON leaderboard(hour_key);
