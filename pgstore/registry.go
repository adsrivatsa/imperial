package pgstore

import (
	"context"
	"errors"

	"github.com/jackc/pgx/v5"
)

type PostgresRegistry struct{}

func (r *PostgresRegistry) Init() {}

func (r *PostgresRegistry) Register(url, region string) error {
	if err := EnsureSchema(); err != nil {
		return err
	}
	return r.Heartbeat(url)
}

func (r *PostgresRegistry) Heartbeat(url string) error {
	p := MustPool()
	ctx := context.Background()

	_, err := p.Exec(ctx, `
		INSERT INTO servers (url, created_at, updated_at)
		VALUES ($1, NOW(), NOW())
		ON CONFLICT (url) DO UPDATE SET updated_at = NOW()
	`, url)
	if err != nil {
		return err
	}

	// Clean up stale server registrations (>60s) and expired games (>24h),
	// replacing MongoDB TTL indexes.
	_, _ = p.Exec(ctx, `DELETE FROM servers WHERE updated_at < NOW() - INTERVAL '60 seconds'`)
	_, _ = p.Exec(ctx, `DELETE FROM games WHERE updated_at < NOW() - INTERVAL '24 hours'`)
	return nil
}

func (r *PostgresRegistry) CreateUser(id, username string) error {
	return r.CreateUserWithEmail(id, username, username+"@imperials.app")
}

func (r *PostgresRegistry) CreateUserWithEmail(id, username, email string) error {
	p := MustPool()
	_, err := p.Exec(context.Background(), `
		INSERT INTO users (id, username, email, games, started, finished, created_at, updated_at)
		VALUES ($1, $2, $3, '{}', 0, 0, NOW(), NOW())
	`, id, username, email)
	return err
}

func (r *PostgresRegistry) CheckIfUserExists(id string) (bool, error) {
	p := MustPool()
	var exists bool
	err := p.QueryRow(context.Background(), `SELECT EXISTS(SELECT 1 FROM users WHERE id = $1)`, id).Scan(&exists)
	if err != nil {
		return false, err
	}
	if !exists {
		return false, pgx.ErrNoRows
	}
	return true, nil
}

func (r *PostgresRegistry) CheckIfUserEmailExists(email string) (map[string]interface{}, error) {
	p := MustPool()
	var id, username, userEmail string
	var started, finished int32

	err := p.QueryRow(context.Background(), `
		SELECT id, username, email, started, finished
		FROM users
		WHERE email = $1
	`, email).Scan(&id, &username, &userEmail, &started, &finished)
	if err != nil {
		if errors.Is(err, pgx.ErrNoRows) {
			return nil, errors.New("email not found")
		}
		return nil, err
	}

	return map[string]interface{}{
		"id":       id,
		"username": username,
		"email":    userEmail,
		"started":  started,
		"finished": finished,
	}, nil
}

func (r *PostgresRegistry) UpdateUsername(id, username string) error {
	p := MustPool()
	_, err := p.Exec(context.Background(), `
		UPDATE users SET username = $2, updated_at = NOW() WHERE id = $1
	`, id, username)
	return err
}

func (r *PostgresRegistry) UpdateEmail(id, email string) error {
	p := MustPool()
	_, err := p.Exec(context.Background(), `
		UPDATE users SET email = $2, updated_at = NOW() WHERE id = $1
	`, id, email)
	return err
}
