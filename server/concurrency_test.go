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

// DestroyOffer must not panic when CurrentOffers is already empty or when rejecting all offers.
func TestDestroyOfferEmptySliceNoPanic(t *testing.T) {
	hub, p := newTestHub(t)
	offer := &entities.TradeOffer{
		Id:            42,
		CreatedBy:     p.Order,
		CurrentPlayer: p.Order,
		Acceptances:   []int{0},
	}

	// Previously make([]*entities.TradeOffer, len(g.CurrentOffers)-1) panicked when CurrentOffers was empty.
	hub.Game.CurrentOffers = make([]*entities.TradeOffer, 0)
	hub.Game.DestroyOffer(offer)
	if !offer.Destroyed {
		t.Fatal("expected offer.Destroyed to be true")
	}

	// Rejecting an active offer owned by current player should remove it cleanly.
	offer2 := &entities.TradeOffer{
		Id:            43,
		CreatedBy:     p.Order,
		CurrentPlayer: p.Order,
		Acceptances:   []int{0},
	}
	hub.Game.CurrentOffers = []*entities.TradeOffer{offer2}
	if _, err := hub.Game.RejectOffer(offer2.Id, p); err != nil {
		t.Fatalf("RejectOffer: %v", err)
	}
	if len(hub.Game.CurrentOffers) != 0 || !offer2.Destroyed {
		t.Fatalf("expected CurrentOffers empty and offer2 destroyed, got len=%d destroyed=%v", len(hub.Game.CurrentOffers), offer2.Destroyed)
	}
}
