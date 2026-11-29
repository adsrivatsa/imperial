package server

import (
	"imperials/entities"
	"testing"
)

func TestLobbySetColorAndUniqueness(t *testing.T) {
	hub := &WsHub{
		ColorOrder: []string{"#ff0000", "#00ff00", "#0000ff", "#ffff00", "#fc41ec", "#26eded", "#ffffff", "#000000"},
	}

	p1, err := entities.NewPlayer(entities.Base, "u1", "Alice", 0)
	if err != nil {
		t.Fatalf("NewPlayer: %v", err)
	}
	p1.Color = hub.GetAvailableColor(0)
	c1 := &WsClient{Hub: hub, Player: p1}
	hub.Clients.Store(c1, true)

	p2, err := entities.NewPlayer(entities.Base, "u2", "Bob", 1)
	if err != nil {
		t.Fatalf("NewPlayer: %v", err)
	}
	p2.Color = hub.GetAvailableColor(1)
	c2 := &WsClient{Hub: hub, Player: p2}
	hub.Clients.Store(c2, true)

	// Alice switches to Black (#000000) — succeeds
	c1.handleLobby(map[string]interface{}{
		"t":     WsLobbyRequestTypeSetColor,
		"color": "#000000",
	})
	if c1.Player.Color != "#000000" {
		t.Fatalf("expected Alice to switch to #000000, got %q", c1.Player.Color)
	}

	// Bob tries to take Black (#000000) — rejected, stays #00ff00
	c2.handleLobby(map[string]interface{}{
		"t":     WsLobbyRequestTypeSetColor,
		"color": "#000000",
	})
	if c2.Player.Color != "#00ff00" {
		t.Fatalf("expected Bob to be blocked from taking #000000, got %q", c2.Player.Color)
	}

	// Bob tries an invalid color — rejected
	c2.handleLobby(map[string]interface{}{
		"t":     WsLobbyRequestTypeSetColor,
		"color": "#123456",
	})
	if c2.Player.Color != "#00ff00" {
		t.Fatalf("expected invalid color to be rejected, got %q", c2.Player.Color)
	}

	// Next joining player must never collide with Alice's manually picked #000000
	nextColor := hub.GetAvailableColor(7)
	if nextColor == "#000000" || nextColor == "#00ff00" {
		t.Fatalf("GetAvailableColor returned already-taken color %q", nextColor)
	}
}
