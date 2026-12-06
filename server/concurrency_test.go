package server

import (
	"imperials/entities"
	"imperials/game"
	"sync"
	"testing"
	"time"
)

type noopStore struct{}

func (n *noopStore) Init(id string) error                                            { return nil }
func (n *noopStore) CreateGameIfNotExists(id string) error                           { return nil }
func (n *noopStore) CreateGameStateIfNotExists(id string, state []byte) error        { return nil }
func (n *noopStore) WriteGameServer(id string) error                                 { return nil }
func (n *noopStore) WriteGameStarted(id string) error                                { return nil }
func (n *noopStore) WriteGameFinished(id string) error                               { return nil }
func (n *noopStore) WriteGameCompletedForUser(id string) error                       { return nil }
func (n *noopStore) WriteGamePlayers(id string, numPlayers int32) error              { return nil }
func (n *noopStore) WriteGameActivePlayers(id string, numPlayers int32, host string) error {
	return nil
}
func (n *noopStore) WriteGamePrivacy(id string, private bool) error                  { return nil }
func (n *noopStore) WriteGameSettings(id string, settings []byte) error              { return nil }
func (n *noopStore) WriteJournalEntries(id string, entries [][]byte) error           { return nil }
func (n *noopStore) WriteGameState(id string, state []byte) error                    { return nil }
func (n *noopStore) WriteGameIdForUser(gameId, userId string, s *entities.GameSettings) error {
	return nil
}
func (n *noopStore) ReadJournal(id string) ([][]byte, error)                     { return nil, nil }
func (n *noopStore) ReadGamePlayers(id string) (int, error)                      { return 0, nil }
func (n *noopStore) ReadUser(id string) (map[string]interface{}, error)          { return nil, nil }
func (n *noopStore) GetOfficalMapNames() []string                                { return nil }
func (n *noopStore) GetAllMapNamesForUser(userId string, exclude bool) ([]string, error) {
	return nil, nil
}
func (n *noopStore) GetMap(name string) *entities.MapDefinition { return nil }
func (n *noopStore) CheckIfJournalExists(id string) (bool, error) {
	return false, nil
}
func (n *noopStore) TerminateGame(id string) error { return nil }

func newTestHub(t *testing.T) (*WsHub, *entities.Player) {
	t.Helper()
	p, err := entities.NewPlayer(entities.Base, "user-1", "Alice", 0)
	if err != nil {
		t.Fatalf("NewPlayer: %v", err)
	}
	p.Initialized = true

	srv := &Server{}
	hub := &WsHub{
		Server: srv,
		Game: game.Game{
			ID:                 "TEST",
			Initialized:        true,
			Store:              &noopStore{},
			Players:            []*entities.Player{p},
			CurrentPlayer:      p,
			TickerStop:         make(chan bool),
			ExtraVictoryPoints: &entities.ExtraVictoryPoints{},
			Graph:              &entities.Graph{},
		},
	}
	srv.hubs.Store("TEST", hub)
	return hub, p
}

// INV-1 & INV-2: Tick() -> Terminate() must not deadlock with StartWs (hub.Mutex -> g.Lock)
// or with a game ticker waiting on g.Lock() when Terminate() stops TickerStop.
func TestTickTerminateNoDeadlock(t *testing.T) {
	for iter := 0; iter < 50; iter++ {
		hub, p := newTestHub(t)

		done := make(chan struct{})
		var wg sync.WaitGroup
		wg.Add(3)

		// Actor 1: WsHub.Tick triggering Terminate()
		go func() {
			defer wg.Done()
			hub.inactiveSeconds = MAX_INACTIVE_HUB_SEC
			hub.Tick(5)
		}()

		// Actor 2: StartWs path acquiring hub.Mutex then ReplacePlayer (g.Lock)
		go func() {
			defer wg.Done()
			hub.Mutex.Lock()
			defer hub.Mutex.Unlock()
			_, _ = hub.Game.ReplacePlayer(p)
		}()

		// Actor 3: GameTicker path acquiring g.Lock and selecting on TickerStop
		go func() {
			defer wg.Done()
			if hub.Game.Lock() {
				hub.Game.Unlock()
			} else {
				hub.Game.Unlock()
			}
			select {
			case <-hub.Game.TickerStop:
			case <-time.After(500 * time.Millisecond):
			}
		}()

		go func() {
			wg.Wait()
			close(done)
		}()

		select {
		case <-done:
		case <-time.After(2 * time.Second):
			t.Fatalf("deadlock detected on iteration %d", iter)
		}
	}
}

// INV-3: Concurrent SendBytes while ReplacePlayer resets MessageChannel must never panic or race.
func TestReplacePlayerConcurrentSendNoPanic(t *testing.T) {
	hub, p := newTestHub(t)

	var wg sync.WaitGroup
	stop := make(chan struct{})

	for i := 0; i < 8; i++ {
		wg.Add(1)
		go func() {
			defer wg.Done()
			for {
				select {
				case <-stop:
					return
				default:
					p.SendBytes([]byte("hello"))
				}
			}
		}()
	}

	for i := 0; i < 100; i++ {
		if _, err := hub.Game.ReplacePlayer(p); err != nil {
			t.Fatalf("ReplacePlayer failed: %v", err)
		}
	}

	close(stop)
	wg.Wait()
}

// INV-4: Cancelable BlockForAction(timeout=0) must unblock cleanly on client Unregister and Game.Terminate().
func TestBlockForActionUnblocksOnDisconnect(t *testing.T) {
	hub, p := newTestHub(t)
	client := &WsClient{
		Hub:            hub,
		Player:         p,
		Disconnect:     make(chan bool, 1),
		MessageChannel: p.MessageChannel,
	}
	hub.Register(client)

	done := make(chan struct{})
	go func() {
		defer close(done)
		if !hub.Game.Lock() {
			hub.Game.Unlock()
			return
		}
		defer hub.Game.Unlock()
		_, _ = hub.Game.BlockForAction(p, 0, &entities.PlayerAction{
			Type:      entities.PlayerActionTypeChooseVertex,
			Message:   "Choose location",
			CanCancel: true,
		})
	}()

	// Wait briefly until PendingAction is set, then disconnect client
	time.Sleep(30 * time.Millisecond)
	hub.Unregister(client)

	select {
	case <-done:
	case <-time.After(2 * time.Second):
		t.Fatal("BlockForAction(timeout=0) leaked after client Unregister")
	}
}

// Verify Disconnect channel is buffered (never drops signal) and DisconnectOtherClientsByIDOrUsername matches by ID.
func TestDisconnectByIDAndBufferedChannel(t *testing.T) {
	hub, p := newTestHub(t)
	client := &WsClient{
		Hub:            hub,
		Player:         p,
		Disconnect:     make(chan bool, 1),
		MessageChannel: p.MessageChannel,
	}
	hub.Register(client)

	// Reconnect with same user ID but a newly renamed username
	order := hub.DisconnectOtherClientsByIDOrUsername("user-1", "AliceRenamed", "reconnected")
	if order != 0 {
		t.Fatalf("expected order 0, got %d", order)
	}

	select {
	case <-client.Disconnect:
	default:
		t.Fatal("expected buffered Disconnect signal to be delivered")
	}
}

// Superseded BlockForAction must not clear the newer PendingAction (e.g. Knight robber ChooseTile).
func TestBlockForActionSupersededDoesNotClearNewPendingAction(t *testing.T) {
	hub, p := newTestHub(t)

	oldDone := make(chan struct{})
	go func() {
		defer close(oldDone)
		if !hub.Game.Lock() {
			hub.Game.Unlock()
			return
		}
		defer hub.Game.Unlock()
		_, _ = hub.Game.BlockForAction(p, 0, &entities.PlayerAction{
			Type:      entities.PlayerActionTypeChooseEdge,
			Message:   "Choose location for road",
			CanCancel: true,
		})
	}()

	time.Sleep(30 * time.Millisecond)

	robberAction := &entities.PlayerAction{
		Type:    entities.PlayerActionTypeChooseTile,
		Message: "Choose a position for the robber",
	}
	newDone := make(chan interface{}, 1)
	go func() {
		if !hub.Game.Lock() {
			hub.Game.Unlock()
			return
		}
		defer hub.Game.Unlock()
		exp, _ := hub.Game.BlockForAction(p, 15, robberAction)
		newDone <- exp
	}()

	select {
	case <-oldDone:
	case <-time.After(2 * time.Second):
		t.Fatal("superseded BlockForAction did not unblock")
	}

	// Give the superseded goroutine a moment to finish its cleanup path
	time.Sleep(30 * time.Millisecond)

	if !hub.Game.Lock() {
		t.Fatal("failed to lock game")
	}
	pending := p.PendingAction
	hub.Game.Unlock()

	if pending != robberAction {
		t.Fatalf("expected PendingAction to remain robber ChooseTile, got %+v", pending)
	}

	// Now respond to the robber ChooseTile action and verify it succeeds
	want := map[string]interface{}{"x": 2, "y": 4}
	p.SendExpect(want)

	select {
	case got := <-newDone:
		if got == nil {
			t.Fatal("expected robber action response, got nil")
		}
	case <-time.After(2 * time.Second):
		t.Fatal("robber BlockForAction did not complete after response")
	}
}
