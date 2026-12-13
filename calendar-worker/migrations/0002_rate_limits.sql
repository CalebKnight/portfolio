-- Recent attempts per hashed IP, for simple rate limits on bookings and admin sign-in.
CREATE TABLE attempts (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  key TEXT NOT NULL,
  created_at TEXT NOT NULL
);

CREATE INDEX idx_attempts_key_created ON attempts (key, created_at);
