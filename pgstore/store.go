package pgstore

import (
	"context"
	"encoding/json"
	"errors"
	"imperials/entities"
	"os"

	"github.com/google/uuid"
	"github.com/jackc/pgx/v5"
)

type PostgresStore struct{}

func (s *PostgresStore) Init(id string) error {
	return s.CreateGameIfNotExists(id)
}

func (s *PostgresStore) CreateGameIfNotExists(id string) error {
	p := MustPool()
	_, err := p.Exec(context.Background(), `
		INSERT INTO games (id, stage, players, active_players, server, journal, private, created_at, updated_at)
		VALUES ($1, 0, 0, 0, $2, '{}', FALSE, NOW(), NOW())
		ON CONFLICT (id) DO NOTHING
	`, id, os.Getenv("SERVER_URL"))
	return err
}

func (s *PostgresStore) TerminateGame(id string) error {
	p := MustPool()
	_, err := p.Exec(context.Background(), `DELETE FROM games WHERE id = $1`, id)
	return err
}

func (s *PostgresStore) WriteGameServer(id string) error {
	p := MustPool()
	_, err := p.Exec(context.Background(), `
		UPDATE games SET server = $2 WHERE id = $1
	`, id, os.Getenv("SERVER_URL"))
	return err
}

func (s *PostgresStore) WriteGameStarted(id string) error {
	p := MustPool()
	_, err := p.Exec(context.Background(), `
		UPDATE games SET stage = 1, updated_at = NOW() WHERE id = $1
	`, id)
	return err
}

func (s *PostgresStore) WriteGameFinished(id string) error {
	p := MustPool()
	_, err := p.Exec(context.Background(), `
		UPDATE games SET stage = 2, updated_at = NOW() WHERE id = $1
	`, id)
	return err
}

func (s *PostgresStore) WriteGameActivePlayers(id string, numPlayers int32, host string) error {
	p := MustPool()
	if host != "" {
		_, err := p.Exec(context.Background(), `
			UPDATE games SET active_players = $2, host = $3, updated_at = NOW() WHERE id = $1
		`, id, numPlayers, host)
		return err
	}
	_, err := p.Exec(context.Background(), `
		UPDATE games SET active_players = $2, updated_at = NOW() WHERE id = $1
	`, id, numPlayers)
	return err
}

func (s *PostgresStore) WriteGamePlayers(id string, numPlayers int32) error {
	p := MustPool()
	_, err := p.Exec(context.Background(), `
		UPDATE games SET players = $2, updated_at = NOW() WHERE id = $1 AND stage = 0
	`, id, numPlayers)
	return err
}

func (s *PostgresStore) WriteGamePrivacy(id string, private bool) error {
	p := MustPool()
	_, err := p.Exec(context.Background(), `
		UPDATE games SET private = $2, updated_at = NOW() WHERE id = $1
	`, id, private)
	return err
}

func (s *PostgresStore) WriteGameSettings(id string, settings []byte) error {
	p := MustPool()
	_, err := p.Exec(context.Background(), `
		UPDATE games SET settings = $2, updated_at = NOW() WHERE id = $1 AND stage = 0
	`, id, settings)
	return err
}

func (s *PostgresStore) WriteJournalEntries(id string, entries [][]byte) error {
	if len(entries) == 0 {
		return nil
	}
	p := MustPool()
	_, err := p.Exec(context.Background(), `
		UPDATE games SET journal = journal || $2::bytea[], updated_at = NOW() WHERE id = $1
	`, id, entries)
	return err
}

func (s *PostgresStore) ReadJournal(id string) ([][]byte, error) {
	p := MustPool()
	var journal [][]byte
	err := p.QueryRow(context.Background(), `
		SELECT journal FROM games WHERE id = $1
	`, id).Scan(&journal)
	if err != nil {
		if errors.Is(err, pgx.ErrNoRows) {
			return nil, errors.New("database entry for journal not found")
		}
		return nil, err
	}
	if journal == nil {
		journal = make([][]byte, 0)
	}
	return journal, nil
}

func (s *PostgresStore) ReadGamePlayers(id string) (int, error) {
	p := MustPool()
	var players int
	err := p.QueryRow(context.Background(), `
		SELECT players FROM games WHERE id = $1
	`, id).Scan(&players)
	if err != nil {
		return 0, errors.New("database entry for game not found")
	}
	return players, nil
}

func (s *PostgresStore) CheckIfJournalExists(id string) (bool, error) {
	p := MustPool()
	var length int
	err := p.QueryRow(context.Background(), `
		SELECT COALESCE(array_length(journal, 1), 0) FROM games WHERE id = $1
	`, id).Scan(&length)
	if err != nil {
		return false, err
	}
	return length > 0, nil
}

func (s *PostgresStore) getStateIdFromGameId(id string) (string, error) {
	p := MustPool()
	var stateId *string
	err := p.QueryRow(context.Background(), `
		SELECT state_id FROM games WHERE id = $1
	`, id).Scan(&stateId)
	if err != nil || stateId == nil || *stateId == "" {
		return "", errors.New("no state id found")
	}
	return *stateId, nil
}

func (s *PostgresStore) CreateGameStateIfNotExists(id string, state []byte) error {
	p := MustPool()
	ctx := context.Background()

	if _, err := s.getStateIdFromGameId(id); err == nil {
		return errors.New("game state already created")
	}

	sid := uuid.New().String()
	tx, err := p.Begin(ctx)
	if err != nil {
		return err
	}
	defer tx.Rollback(ctx)

	if _, err := tx.Exec(ctx, `
		INSERT INTO game_states (id, state, created_at) VALUES ($1, $2, NOW())
	`, sid, state); err != nil {
		return err
	}

	if _, err := tx.Exec(ctx, `
		UPDATE games SET state_id = $2 WHERE id = $1
	`, id, sid); err != nil {
		return err
	}

	return tx.Commit(ctx)
}

func (s *PostgresStore) WriteGameState(id string, state []byte) error {
	sid, err := s.getStateIdFromGameId(id)
	if err != nil {
		return errors.New("game state not created")
	}

	p := MustPool()
	_, err = p.Exec(context.Background(), `
		UPDATE game_states SET state = $2 WHERE id = $1
	`, sid, state)
	return err
}

func (s *PostgresStore) ReadGameState(id string) ([]byte, error) {
	sid, err := s.getStateIdFromGameId(id)
	if err != nil {
		return nil, errors.New("game state not created")
	}

	p := MustPool()
	var state []byte
	err = p.QueryRow(context.Background(), `
		SELECT state FROM game_states WHERE id = $1
	`, sid).Scan(&state)
	if err != nil {
		return nil, errors.New("database entry for state not found")
	}
	return state, nil
}

func (s *PostgresStore) WriteGameIdForUser(id string, userId string, settings *entities.GameSettings) error {
	sid, err := s.getStateIdFromGameId(id)
	if err != nil {
		return errors.New("game state not created")
	}

	startedInc := 1
	if !settings.EnableKarma {
		startedInc = 0
	}

	p := MustPool()
	_, err = p.Exec(context.Background(), `
		UPDATE users
		SET games = array_append(games, $2),
		    started = started + $3,
		    updated_at = NOW()
		WHERE id = $1
	`, userId, sid, startedInc)
	return err
}

func (s *PostgresStore) WriteGameCompletedForUser(id string) error {
	p := MustPool()
	_, err := p.Exec(context.Background(), `
		UPDATE users
		SET finished = finished + 1,
		    updated_at = NOW()
		WHERE id = $1
	`, id)
	return err
}

func (s *PostgresStore) ReadUser(id string) (map[string]interface{}, error) {
	p := MustPool()
	var uid, username, email string
	var started, finished int32

	err := p.QueryRow(context.Background(), `
		SELECT id, username, email, started, finished
		FROM users
		WHERE id = $1
	`, id).Scan(&uid, &username, &email, &started, &finished)
	if err != nil {
		if errors.Is(err, pgx.ErrNoRows) {
			return nil, errors.New("database entry for user not found")
		}
		return nil, err
	}

	return map[string]interface{}{
		"id":       uid,
		"username": username,
		"email":    email,
		"started":  started,
		"finished": finished,
	}, nil
}

func (s *PostgresStore) GetOfficalMapNames() []string {
	p := MustPool()
	rows, err := p.Query(context.Background(), `
		SELECT name FROM maps WHERE official = TRUE ORDER BY name ASC
	`)
	if err != nil {
		return make([]string, 0)
	}
	defer rows.Close()

	names := make([]string, 0)
	for rows.Next() {
		var name string
		if err := rows.Scan(&name); err == nil && name != "" {
			names = append(names, name)
		}
	}
	return names
}

// Get all maps excluding user maps if exclude
func (s *PostgresStore) GetAllMapNamesForUser(userId string, exclude bool) ([]string, error) {
	p := MustPool()
	var (
		rows pgx.Rows
		err  error
	)
	if !exclude {
		rows, err = p.Query(context.Background(), `
			SELECT name FROM maps WHERE creator = $1 ORDER BY name ASC
		`, userId)
	} else {
		rows, err = p.Query(context.Background(), `
			SELECT name FROM maps WHERE creator <> $1 AND official IS NOT TRUE ORDER BY name ASC
		`, userId)
	}
	if err != nil {
		return nil, errors.New("could not get maps")
	}
	defer rows.Close()

	var names []string
	for rows.Next() {
		var name string
		if err := rows.Scan(&name); err == nil && name != "" {
			names = append(names, name)
		}
	}
	return names, nil
}

func (s *PostgresStore) GetMap(name string) *entities.MapDefinition {
	p := MustPool()
	var raw []byte
	err := p.QueryRow(context.Background(), `
		SELECT map FROM maps WHERE name = $1
	`, name).Scan(&raw)
	if err != nil {
		return nil
	}

	var ans *entities.MapDefinition
	if err := json.Unmarshal(raw, &ans); err != nil {
		return nil
	}
	return ans
}
