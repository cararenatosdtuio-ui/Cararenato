PRAGMA foreign_keys = ON;
CREATE TABLE IF NOT EXISTS users (
 id TEXT PRIMARY KEY, username TEXT NOT NULL UNIQUE COLLATE NOCASE,
 password_hash TEXT NOT NULL, password_salt TEXT NOT NULL,
 canato INTEGER NOT NULL DEFAULT 500, canto INTEGER NOT NULL DEFAULT 0,
 created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE TABLE IF NOT EXISTS user_badges (
 user_id TEXT PRIMARY KEY,
 role TEXT NOT NULL CHECK(role IN ('owner','developer','verified')),
 updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
 FOREIGN KEY(user_id) REFERENCES users(id) ON DELETE CASCADE
);
INSERT OR IGNORE INTO user_badges(user_id,role)
 SELECT id,'owner' FROM users ORDER BY created_at ASC,rowid ASC LIMIT 1;
CREATE TABLE IF NOT EXISTS worlds (
 id TEXT PRIMARY KEY, owner_id TEXT NOT NULL, title TEXT NOT NULL,
 description TEXT NOT NULL DEFAULT '', project_json TEXT NOT NULL,
 visibility TEXT NOT NULL DEFAULT 'private', created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
 FOREIGN KEY(owner_id) REFERENCES users(id)
);
CREATE TABLE IF NOT EXISTS groups (
 id TEXT PRIMARY KEY, owner_id TEXT NOT NULL, name TEXT NOT NULL,
 description TEXT NOT NULL DEFAULT '', created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
 FOREIGN KEY(owner_id) REFERENCES users(id)
);
CREATE TABLE IF NOT EXISTS inventory (
 user_id TEXT NOT NULL, item_id TEXT NOT NULL, acquired_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
 PRIMARY KEY(user_id,item_id), FOREIGN KEY(user_id) REFERENCES users(id)
);
CREATE TABLE IF NOT EXISTS daily_claims (
 user_id TEXT NOT NULL, claim_date TEXT NOT NULL,
 PRIMARY KEY(user_id,claim_date), FOREIGN KEY(user_id) REFERENCES users(id)
);
CREATE INDEX IF NOT EXISTS worlds_owner_idx ON worlds(owner_id);
CREATE INDEX IF NOT EXISTS groups_owner_idx ON groups(owner_id);
CREATE TABLE IF NOT EXISTS market_items (
 id TEXT PRIMARY KEY, name TEXT NOT NULL, description TEXT NOT NULL DEFAULT '',
 item_type TEXT NOT NULL, price INTEGER NOT NULL CHECK(price >= 0),
 icon TEXT NOT NULL DEFAULT '◆', active INTEGER NOT NULL DEFAULT 1
);
INSERT OR IGNORE INTO market_items(id,name,description,item_type,price,icon) VALUES
 ('halo','오로라 헤일로','빛나는 머리 장식','머리 장식',120,'✨'),
 ('wings','네온 윙','네온 등 장식','등 장식',250,'🪽'),
 ('crown','크리스탈 크라운','크리스탈 왕관','머리 장식',400,'👑'),
 ('sword','스타라이트 소드','별빛 검 장식','등 장식',180,'⚔️'),
 ('hood','미드나잇 후드','어두운 후드','의상',90,'🧥'),
 ('pet','미니 별 정령','작은 별 펫','펫',300,'🌟');

CREATE TABLE IF NOT EXISTS avatar_profiles (
 user_id TEXT PRIMARY KEY, avatar_json TEXT NOT NULL DEFAULT '{}',
 updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
 FOREIGN KEY(user_id) REFERENCES users(id)
);

CREATE TABLE IF NOT EXISTS world_players (
 world_id TEXT NOT NULL, user_id TEXT NOT NULL, username TEXT NOT NULL,
 x REAL NOT NULL DEFAULT 0, y REAL NOT NULL DEFAULT 1.7, z REAL NOT NULL DEFAULT 0,
 yaw REAL NOT NULL DEFAULT 0, updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
 PRIMARY KEY(world_id,user_id),
 FOREIGN KEY(world_id) REFERENCES worlds(id) ON DELETE CASCADE,
 FOREIGN KEY(user_id) REFERENCES users(id) ON DELETE CASCADE
);
CREATE INDEX IF NOT EXISTS world_players_updated_idx ON world_players(world_id,updated_at);

CREATE TABLE IF NOT EXISTS world_messages (
 id TEXT PRIMARY KEY, world_id TEXT NOT NULL, user_id TEXT NOT NULL,
 username TEXT NOT NULL, message TEXT NOT NULL,
 created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
 FOREIGN KEY(world_id) REFERENCES worlds(id) ON DELETE CASCADE,
 FOREIGN KEY(user_id) REFERENCES users(id) ON DELETE CASCADE
);
CREATE INDEX IF NOT EXISTS world_messages_recent_idx ON world_messages(world_id,created_at);

CREATE TABLE IF NOT EXISTS group_members (
 group_id TEXT NOT NULL, user_id TEXT NOT NULL,
 joined_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
 PRIMARY KEY(group_id,user_id),
 FOREIGN KEY(group_id) REFERENCES groups(id) ON DELETE CASCADE,
 FOREIGN KEY(user_id) REFERENCES users(id) ON DELETE CASCADE
);
CREATE INDEX IF NOT EXISTS group_members_user_idx ON group_members(user_id);
