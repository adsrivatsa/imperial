package game

import (
	"testing"
)

func TestDrawBalancedDice(t *testing.T) {
	g := &Game{}

	// First 30 draws come from a single shuffled 36-card deck with no duplicate (red, white) pairs.
	seen := make(map[dicePair]bool)
	for i := 0; i < 30; i++ {
		r, w := g.drawBalancedDice()
		if r < 1 || r > 6 || w < 1 || w > 6 {
			t.Fatalf("draw %d out of range: (%d, %d)", i, r, w)
		}
		p := dicePair{red: r, white: w}
		if seen[p] {
			t.Fatalf("duplicate pair %v within single deck cycle at draw %d", p, i)
		}
		seen[p] = true
	}

	if len(g.diceDeck) != diceDeckReshuffleThreshold {
		t.Fatalf("expected %d cards left before reshuffle, got %d", diceDeckReshuffleThreshold, len(g.diceDeck))
	}

	// Next draw should trigger a fresh 36-card reshuffle leaving 35 cards.
	r, w := g.drawBalancedDice()
	if r < 1 || r > 6 || w < 1 || w > 6 {
		t.Fatalf("post-reshuffle draw out of range: (%d, %d)", r, w)
	}
	if len(g.diceDeck) != 35 {
		t.Fatalf("expected 35 cards after reshuffle + 1 draw, got %d", len(g.diceDeck))
	}
}

func TestDrawBalancedEventDie(t *testing.T) {
	g := &Game{}

	counts := make(map[int]int)
	// First 14 draws come from a single 18-card deck (3 copies of each face 1..6).
	for i := 0; i < 14; i++ {
		roll := g.drawBalancedEventDie()
		if roll < 1 || roll > 6 {
			t.Fatalf("event draw %d out of range: %d", i, roll)
		}
		counts[roll]++
		if counts[roll] > 3 {
			t.Fatalf("face %d appeared %d times in single 18-card cycle", roll, counts[roll])
		}
	}

	if len(g.eventDiceDeck) != eventDeckReshuffleThreshold {
		t.Fatalf("expected %d event cards left before reshuffle, got %d", eventDeckReshuffleThreshold, len(g.eventDiceDeck))
	}

	// Next draw triggers a fresh 18-card reshuffle leaving 17 cards.
	roll := g.drawBalancedEventDie()
	if roll < 1 || roll > 6 {
		t.Fatalf("post-reshuffle event draw out of range: %d", roll)
	}
	if len(g.eventDiceDeck) != 17 {
		t.Fatalf("expected 17 event cards after reshuffle + 1 draw, got %d", len(g.eventDiceDeck))
	}
}
