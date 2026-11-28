package pgstore

import (
	"context"
	"encoding/base64"
	"encoding/json"
	"errors"
	"imperials/game"
	"time"

	"github.com/google/uuid"
	"github.com/jackc/pgx/v5"
	"github.com/vmihailenco/msgpack/v5"
)

type ServerInfo struct {
	URL       string    `json:"url"`
	CreatedAt time.Time `json:"createdAt"`
	UpdatedAt time.Time `json:"updatedAt"`
}

type GameListItem struct {
	ID            string  `json:"id"`
	ActivePlayers int     `json:"active_players"`
	Players       int     `json:"players"`
	Private       bool    `json:"private"`
	Server        string  `json:"server"`
	Stage         int     `json:"stage"`
	Settings      *string `json:"settings"`
	Host          string  `json:"host"`
}

type GameDetail struct {
	ID            string    `json:"id"`
	Stage         int       `json:"stage"`
	Players       int       `json:"players"`
	ActivePlayers int       `json:"active_players"`
	Host          string    `json:"host"`
	Server        string    `json:"server"`
	Private       bool      `json:"private"`
	Settings      *string   `json:"settings"`
	StateID       *string   `json:"state_id"`
	CreatedAt     time.Time `json:"createdAt"`
	UpdatedAt     time.Time `json:"updatedAt"`
}

type MapListEntry struct {
	Name string `json:"name"`
}

type MapRow struct {
	Name     string          `json:"name"`
	Creator  string          `json:"creator"`
	Official bool            `json:"official"`
	Map      json.RawMessage `json:"map"`
}

type UserProfile struct {
	ID        string                `json:"id"`
	Username  string                `json:"username"`
	Started   int                   `json:"started"`
	Finished  int                   `json:"finished"`
	CreatedAt time.Time             `json:"createdAt"`
	UpdatedAt time.Time             `json:"updatedAt"`
	Games     []game.StoreGameState `json:"games"`
}

func ListServers() ([]ServerInfo, error) {
	p := MustPool()
	rows, err := p.Query(context.Background(), `
		SELECT url, created_at, updated_at
		FROM servers
		WHERE updated_at >= NOW() - INTERVAL '30 seconds'
	`)
	if err != nil {
		return nil, err
	}
	defer rows.Close()

	result := make([]ServerInfo, 0)
	for rows.Next() {
		var s ServerInfo
		if err := rows.Scan(&s.URL, &s.CreatedAt, &s.UpdatedAt); err != nil {
			return nil, err
		}
		result = append(result, s)
	}
	return result, nil
}

func ListGames(stage string) ([]GameListItem, error) {
	qStage := 0
	if stage == "playing" {
		qStage = 1
	}

	p := MustPool()
	rows, err := p.Query(context.Background(), `
		SELECT id, active_players, players, private, server, stage, settings, host
		FROM games
		WHERE stage = $1
		  AND private = FALSE
		  AND updated_at >= NOW() - INTERVAL '5 minutes'
	`, qStage)
	if err != nil {
		return nil, err
	}
	defer rows.Close()

	result := make([]GameListItem, 0)
	for rows.Next() {
		var item GameListItem
		var settingsBytes []byte
		if err := rows.Scan(
			&item.ID,
			&item.ActivePlayers,
			&item.Players,
			&item.Private,
			&item.Server,
			&item.Stage,
			&settingsBytes,
			&item.Host,
		); err != nil {
			return nil, err
		}
		if len(settingsBytes) > 0 {
			encoded := base64.StdEncoding.EncodeToString(settingsBytes)
			item.Settings = &encoded
		}
		result = append(result, item)
	}
	return result, nil
}

func GetGameDetail(gameID string) (*GameDetail, error) {
	p := MustPool()
	var g GameDetail
	var settingsBytes []byte
	err := p.QueryRow(context.Background(), `
		SELECT id, stage, players, active_players, host, server, private, settings, state_id, created_at, updated_at
		FROM games
		WHERE id = $1
	`, gameID).Scan(
		&g.ID,
		&g.Stage,
		&g.Players,
		&g.ActivePlayers,
		&g.Host,
		&g.Server,
		&g.Private,
		&settingsBytes,
		&g.StateID,
		&g.CreatedAt,
		&g.UpdatedAt,
	)
	if err != nil {
		if errors.Is(err, pgx.ErrNoRows) {
			return nil, nil
		}
		return nil, err
	}
	if len(settingsBytes) > 0 {
		encoded := base64.StdEncoding.EncodeToString(settingsBytes)
		g.Settings = &encoded
	}
	return &g, nil
}

func GetUserIDFromEmail(email string) (string, error) {
	if email == "" {
		return "", nil
	}
	p := MustPool()
	var id string
	err := p.QueryRow(context.Background(), `SELECT id FROM users WHERE email = $1`, email).Scan(&id)
	if err != nil {
		if errors.Is(err, pgx.ErrNoRows) {
			return "", nil
		}
		return "", err
	}
	return id, nil
}

func ListMapsForAPI(uID string) ([]MapListEntry, error) {
	p := MustPool()
	ctx := context.Background()

	result := make([]MapListEntry, 0)
	if uID != "" {
		rows, err := p.Query(ctx, `SELECT name FROM maps WHERE creator = $1 ORDER BY name ASC`, uID)
		if err != nil {
			return nil, err
		}
		for rows.Next() {
			var name string
			if err := rows.Scan(&name); err == nil {
				result = append(result, MapListEntry{Name: name})
			}
		}
		rows.Close()
	}

	result = append(result, MapListEntry{Name: ""}, MapListEntry{Name: "--- Community Maps ---"})

	rows, err := p.Query(ctx, `SELECT name FROM maps WHERE creator <> $1 ORDER BY name ASC`, uID)
	if err != nil {
		return nil, err
	}
	defer rows.Close()
	for rows.Next() {
		var name string
		if err := rows.Scan(&name); err == nil {
			result = append(result, MapListEntry{Name: name})
		}
	}
	return result, nil
}

func GetMapRow(name string) (*MapRow, error) {
	p := MustPool()
	var m MapRow
	err := p.QueryRow(context.Background(), `
		SELECT name, creator, official, map FROM maps WHERE name = $1
	`, name).Scan(&m.Name, &m.Creator, &m.Official, &m.Map)
	if err != nil {
		if errors.Is(err, pgx.ErrNoRows) {
			return nil, nil
		}
		return nil, err
	}
	return &m, nil
}

func SetMap(name, userID string, rawMap []byte) error {
	if len(rawMap) > 8000 {
		return errors.New("Map is too large")
	}

	existing, err := GetMapRow(name)
	if err != nil {
		return err
	}
	if existing != nil && existing.Creator != userID {
		return errors.New("Another map with this name already exists")
	}

	p := MustPool()
	ctx := context.Background()
	if existing == nil {
		var count int
		if err := p.QueryRow(ctx, `SELECT COUNT(*) FROM maps WHERE creator = $1`, userID).Scan(&count); err != nil {
			return err
		}
		if count >= 20 {
			return errors.New("You have too many maps")
		}
	}

	_, err = p.Exec(ctx, `
		INSERT INTO maps (name, creator, map)
		VALUES ($1, $2, $3::jsonb)
		ON CONFLICT (name) DO UPDATE SET creator = EXCLUDED.creator, map = EXCLUDED.map
	`, name, userID, rawMap)
	return err
}

func GetUserProfile(idOrUsername string) (*UserProfile, error) {
	p := MustPool()
	ctx := context.Background()

	query := `SELECT id, username, games, started, finished, created_at, updated_at FROM users WHERE username = $1`
	if _, err := uuid.Parse(idOrUsername); err == nil {
		query = `SELECT id, username, games, started, finished, created_at, updated_at FROM users WHERE id = $1`
	}

	var profile UserProfile
	var gameIDs []string
	err := p.QueryRow(ctx, query, idOrUsername).Scan(
		&profile.ID,
		&profile.Username,
		&gameIDs,
		&profile.Started,
		&profile.Finished,
		&profile.CreatedAt,
		&profile.UpdatedAt,
	)
	if err != nil {
		if errors.Is(err, pgx.ErrNoRows) {
			return nil, nil
		}
		return nil, err
	}

	profile.Games = make([]game.StoreGameState, 0)
	if len(gameIDs) == 0 {
		return &profile, nil
	}

	rows, err := p.Query(ctx, `SELECT state FROM game_states WHERE id = ANY($1::text[])`, gameIDs)
	if err != nil {
		return nil, err
	}
	defer rows.Close()

	userIDSet := make(map[string]struct{})
	for rows.Next() {
		var raw []byte
		if err := rows.Scan(&raw); err != nil {
			continue
		}
		var gs game.StoreGameState
		if err := msgpack.Unmarshal(raw, &gs); err != nil {
			continue
		}
		for _, ps := range gs.PlayerStates {
			if ps != nil && !ps.IsBot && ps.Id != "" {
				userIDSet[ps.Id] = struct{}{}
			}
		}
		profile.Games = append(profile.Games, gs)
	}

	if len(userIDSet) > 0 {
		ids := make([]string, 0, len(userIDSet))
		for id := range userIDSet {
			ids = append(ids, id)
		}
		uRows, err := p.Query(ctx, `SELECT id, username FROM users WHERE id = ANY($1::text[])`, ids)
		if err == nil {
			userMap := make(map[string]string)
			for uRows.Next() {
				var uid, uname string
				if err := uRows.Scan(&uid, &uname); err == nil {
					userMap[uid] = uname
				}
			}
			uRows.Close()

			for i := range profile.Games {
				for _, ps := range profile.Games[i].PlayerStates {
					if ps != nil && !ps.IsBot {
						if uname, ok := userMap[ps.Id]; ok {
							ps.Username = uname
						}
					}
				}
			}
		}
	}

	return &profile, nil
}
