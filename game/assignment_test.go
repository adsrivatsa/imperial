package game

import (
	"encoding/json"
	"imperials/entities"
	"imperials/maps"
	"os"
	"path/filepath"
	"testing"
)

func TestAssignNumbersNoAdjacent(t *testing.T) {
	testMaps := []struct {
		name string
		defn *entities.MapDefinition
	}{
		{"Base", maps.GetBaseMap()},
	}

	jsonFiles, _ := filepath.Glob("../maps/*.json")
	for _, f := range jsonFiles {
		raw, err := os.ReadFile(f)
		if err != nil {
			continue
		}
		var defn entities.MapDefinition
		if err := json.Unmarshal(raw, &defn); err != nil || len(defn.Numbers) == 0 {
			continue
		}
		testMaps = append(testMaps, struct {
			name string
			defn *entities.MapDefinition
		}{filepath.Base(f), &defn})
	}

	for _, tm := range testMaps {
		t.Run(tm.name, func(t *testing.T) {
			for run := 0; run < 50; run++ {
				g := &Game{
					Settings: entities.GameSettings{
						Mode:     entities.Base,
						MapName:  tm.name,
						MapDefn:  tm.defn,
						Advanced: true,
					},
					AdvancedSettings: entities.AdvancedSettings{
						NoAdjacentNumbers: true,
					},
				}
				g.InitGraph()
				g.j.Init()
				g.j.g = g

				if err := generateNewMap(g); err != nil {
					t.Fatalf("generateNewMap failed: %v", err)
				}

				for c, tile := range g.Tiles {
					if tile.Number == 0 {
						continue
					}
					for _, off := range hexNeighborOffsets {
						n := entities.Coordinate{X: c.X + off.X, Y: c.Y + off.Y}
						other, ok := g.Tiles[n]
						if !ok || other.Number == 0 {
							continue
						}
						if tile.Number == other.Number {
							t.Fatalf("run %d: adjacent tiles %v and %v share number %d", run, c, n, tile.Number)
						}
						if isRedNumber(tile.Number) && isRedNumber(other.Number) {
							t.Fatalf("run %d: adjacent red numbers %d and %d at %v and %v", run, tile.Number, other.Number, c, n)
						}
					}
				}
			}
		})
	}
}
