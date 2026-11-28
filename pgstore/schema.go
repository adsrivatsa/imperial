package pgstore

import (
	"context"
	"log"
)

const schemaSQL = `
CREATE TABLE IF NOT EXISTS servers (
	url TEXT PRIMARY KEY,
	created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
	updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_servers_updated_at ON servers (updated_at);

CREATE TABLE IF NOT EXISTS users (
	id TEXT PRIMARY KEY,
	username TEXT NOT NULL UNIQUE,
	email TEXT NOT NULL UNIQUE,
	games TEXT[] NOT NULL DEFAULT '{}',
	started INTEGER NOT NULL DEFAULT 0,
	finished INTEGER NOT NULL DEFAULT 0,
	created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
	updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS game_states (
	id TEXT PRIMARY KEY,
	state BYTEA NOT NULL,
	created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS games (
	id TEXT PRIMARY KEY,
	stage SMALLINT NOT NULL DEFAULT 0,
	players INTEGER NOT NULL DEFAULT 0,
	active_players INTEGER NOT NULL DEFAULT 0,
	host TEXT NOT NULL DEFAULT '',
	server TEXT NOT NULL DEFAULT '',
	private BOOLEAN NOT NULL DEFAULT FALSE,
	settings BYTEA,
	journal BYTEA[] NOT NULL DEFAULT '{}',
	state_id TEXT REFERENCES game_states(id) ON DELETE SET NULL,
	created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
	updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_games_stage_updated ON games (stage, updated_at);

CREATE TABLE IF NOT EXISTS maps (
	name TEXT PRIMARY KEY,
	creator TEXT NOT NULL DEFAULT '',
	official BOOLEAN NOT NULL DEFAULT FALSE,
	map JSONB NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_maps_creator ON maps (creator);
CREATE INDEX IF NOT EXISTS idx_maps_official ON maps (official);
`

func EnsureSchema() error {
	p := MustPool()
	if _, err := p.Exec(context.Background(), schemaSQL); err != nil {
		return err
	}
	log.Println("Ensured PostgreSQL schema")
	return nil
}
