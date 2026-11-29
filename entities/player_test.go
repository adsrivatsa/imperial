package entities

import "testing"

func TestShuffledColorsAndGetNewPlayers(t *testing.T) {
	valid := make(map[string]bool, len(PlayerColors))
	for _, c := range PlayerColors {
		valid[c] = true
	}

	// Verify ShuffledColors returns all 8 unique valid colors
	got := ShuffledColors()
	if len(got) != len(PlayerColors) {
		t.Fatalf("expected %d colors, got %d", len(PlayerColors), len(got))
	}
	seen := make(map[string]bool, len(got))
	for _, c := range got {
		if !valid[c] {
			t.Fatalf("unexpected color %q", c)
		}
		if seen[c] {
			t.Fatalf("duplicate color %q in ShuffledColors", c)
		}
		seen[c] = true
	}

	// Verify GetNewPlayers assigns unique colors and varies across calls
	sawDifferent := false
	var firstOrder []string
	for trial := 0; trial < 20; trial++ {
		players, err := GetNewPlayers(Base, 4)
		if err != nil {
			t.Fatalf("GetNewPlayers failed: %v", err)
		}
		used := make(map[string]bool, len(players))
		curr := make([]string, len(players))
		for i, p := range players {
			if !valid[p.Color] {
				t.Fatalf("invalid player color %q", p.Color)
			}
			if used[p.Color] {
				t.Fatalf("duplicate player color %q in same game", p.Color)
			}
			used[p.Color] = true
			curr[i] = p.Color
		}
		if trial == 0 {
			firstOrder = curr
		} else {
			for i := range curr {
				if curr[i] != firstOrder[i] {
					sawDifferent = true
					break
				}
			}
		}
	}
	if !sawDifferent {
		t.Fatalf("expected randomized player colors across 20 games, got identical order %v every time", firstOrder)
	}
}
