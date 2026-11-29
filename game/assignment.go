package game

import (
	"imperials/entities"
	"math/rand"
	"reflect"
	"sort"
	"time"
)

var hexNeighborOffsets = [6]entities.Coordinate{
	{X: 2, Y: -4},
	{X: 4, Y: 0},
	{X: 2, Y: 4},
	{X: -2, Y: 4},
	{X: -4, Y: 0},
	{X: -2, Y: -4},
}

func isRedNumber(num uint16) bool {
	return num == 6 || num == 8
}

func countNeighborConflicts(assigned map[entities.Coordinate]uint16, c entities.Coordinate, num uint16) int {
	conflicts := 0
	for _, off := range hexNeighborOffsets {
		n := entities.Coordinate{X: c.X + off.X, Y: c.Y + off.Y}
		other, ok := assigned[n]
		if !ok {
			continue
		}
		if (isRedNumber(num) && isRedNumber(other)) || other == num {
			conflicts++
		}
	}
	return conflicts
}

func countTileNeighborConflicts(assigned map[entities.Coordinate]entities.TileType, c entities.Coordinate, tt entities.TileType) int {
	conflicts := 0
	for _, off := range hexNeighborOffsets {
		n := entities.Coordinate{X: c.X + off.X, Y: c.Y + off.Y}
		other, ok := assigned[n]
		if !ok {
			continue
		}
		if other == tt {
			conflicts++
		}
	}
	return conflicts
}

func (g *Game) assignTileTypes(types []entities.TileType) {
	rand.Seed(time.Now().UnixNano())
	if g.Settings.Advanced && g.AdvancedSettings.NoAdjacentTiles {
		g.assignTileTypesNoAdjacent(types)
		return
	}

	for i := range types {
		j := rand.Intn(i + 1)
		types[i], types[j] = types[j], types[i]
	}

	i := 0
	for _, t := range g.Tiles {
		if t.Type == entities.TileTypeRandom || t.Type == entities.TileTypeFog {
			if len(types) > i {
				t.Type = types[i]
				i++
			} else {
				t.Type = entities.TileTypeDesert
			}
		}
	}
}

func (g *Game) assignTileTypesNoAdjacent(types []entities.TileType) {
	fixed := make(map[entities.Coordinate]entities.TileType)
	slots := make([]entities.Coordinate, 0, len(g.Tiles))
	for c, t := range g.Tiles {
		if t.Type == entities.TileTypeRandom || t.Type == entities.TileTypeFog {
			slots = append(slots, c)
		} else if t.Type != entities.TileTypeSea {
			fixed[c] = t.Type
		}
	}
	if len(slots) == 0 {
		return
	}

	pool := make([]entities.TileType, len(slots))
	for i := range slots {
		if i < len(types) {
			pool[i] = types[i]
		} else {
			pool[i] = entities.TileTypeDesert
		}
	}

	counts := make(map[entities.TileType]int)
	for _, tt := range pool {
		counts[tt]++
	}

	const maxAttempts = 500
	var bestAssignment map[entities.Coordinate]entities.TileType
	bestConflicts := -1

	for attempt := 0; attempt < maxAttempts; attempt++ {
		rand.Shuffle(len(pool), func(i, j int) {
			pool[i], pool[j] = pool[j], pool[i]
		})
		sort.SliceStable(pool, func(i, j int) bool {
			return counts[pool[i]] > counts[pool[j]]
		})

		remaining := append([]entities.Coordinate(nil), slots...)
		assigned := make(map[entities.Coordinate]entities.TileType, len(fixed)+len(slots))
		for c, tt := range fixed {
			assigned[c] = tt
		}
		totalConflicts := 0

		for _, tt := range pool {
			validIdx := make([]int, 0, len(remaining))
			bestIdx := 0
			minC := -1
			for idx, c := range remaining {
				cf := countTileNeighborConflicts(assigned, c, tt)
				if cf == 0 {
					validIdx = append(validIdx, idx)
				}
				if minC == -1 || cf < minC {
					minC = cf
					bestIdx = idx
				}
			}

			chosenIdx := bestIdx
			if len(validIdx) > 0 {
				chosenIdx = validIdx[rand.Intn(len(validIdx))]
			} else {
				totalConflicts += minC
			}

			chosen := remaining[chosenIdx]
			assigned[chosen] = tt
			remaining[chosenIdx] = remaining[len(remaining)-1]
			remaining = remaining[:len(remaining)-1]
		}

		if bestConflicts == -1 || totalConflicts < bestConflicts {
			bestConflicts = totalConflicts
			bestAssignment = assigned
			if bestConflicts == 0 {
				break
			}
		}
	}

	for _, c := range slots {
		g.Tiles[c].Type = bestAssignment[c]
	}
}

func (g *Game) assignNumbers(allNumbers []uint16) {
	rand.Seed(time.Now().UnixNano())

	redNumbers := make([]uint16, 0)
	whiteNumbers := make([]uint16, 0)
	for _, num := range allNumbers {
		if num == 6 || num == 8 {
			redNumbers = append(redNumbers, num)
		} else {
			whiteNumbers = append(whiteNumbers, num)
		}
	}

	tileCoords := make(map[entities.Coordinate]*entities.Tile)
	allTileCoords := make(map[entities.Coordinate]*entities.Tile)
	for _, t := range g.Tiles {
		if t.Type != entities.TileTypeDesert && t.Type != entities.TileTypeSea {
			tileCoords[t.Center] = t
			allTileCoords[t.Center] = t
		} else {
			if !t.Fog {
				g.Robber.Move(t)
				g.j.WSetRobber(t)
			}
		}
	}

	if g.Robber.Tile == nil {
		for _, t := range g.Tiles {
			if !t.Fog {
				g.Robber.Move(t)
				g.j.WSetRobber(t)
				break
			}
		}
	}

	if g.Settings.Advanced && g.AdvancedSettings.NoAdjacentNumbers {
		g.assignNumbersNoAdjacent(allTileCoords, allNumbers)
		return
	}

	for _, num := range redNumbers {
		if len(tileCoords) == 0 {
			whiteNumbers = append(whiteNumbers, num)
			continue
		}

		coords := reflect.ValueOf(tileCoords).MapKeys()
		C := coords[rand.Intn(len(tileCoords))].Interface().(entities.Coordinate)
		tileCoords[C].Number = num
		g.j.WSetTileType(tileCoords[C])
		delete(tileCoords, C)
		delete(allTileCoords, C)
		for _, off := range hexNeighborOffsets {
			delete(tileCoords, entities.Coordinate{X: C.X + off.X, Y: C.Y + off.Y})
		}
	}

	for _, num := range whiteNumbers {
		if len(allTileCoords) == 0 {
			break
		}

		coords := reflect.ValueOf(allTileCoords).MapKeys()
		C := coords[rand.Intn(len(allTileCoords))].Interface().(entities.Coordinate)
		allTileCoords[C].Number = num
		g.j.WSetTileType(allTileCoords[C])
		delete(allTileCoords, C)
	}
}

func (g *Game) assignNumbersNoAdjacent(allTileCoords map[entities.Coordinate]*entities.Tile, allNumbers []uint16) {
	if len(allTileCoords) == 0 || len(allNumbers) == 0 {
		return
	}

	coords := make([]entities.Coordinate, 0, len(allTileCoords))
	for c := range allTileCoords {
		coords = append(coords, c)
	}

	counts := make(map[uint16]int)
	for _, num := range allNumbers {
		counts[num]++
	}

	orderedNumbers := append([]uint16(nil), allNumbers...)

	const maxAttempts = 500
	var bestAssignment map[entities.Coordinate]uint16
	bestConflicts := -1

	for attempt := 0; attempt < maxAttempts; attempt++ {
		// Shuffle before stable-sorting so ties are broken randomly each attempt.
		rand.Shuffle(len(orderedNumbers), func(i, j int) {
			orderedNumbers[i], orderedNumbers[j] = orderedNumbers[j], orderedNumbers[i]
		})
		sort.SliceStable(orderedNumbers, func(i, j int) bool {
			ri, rj := isRedNumber(orderedNumbers[i]), isRedNumber(orderedNumbers[j])
			if ri != rj {
				return ri
			}
			return counts[orderedNumbers[i]] > counts[orderedNumbers[j]]
		})

		remaining := append([]entities.Coordinate(nil), coords...)
		assigned := make(map[entities.Coordinate]uint16, len(coords))
		totalConflicts := 0

		for _, num := range orderedNumbers {
			if len(remaining) == 0 {
				break
			}

			validIdx := make([]int, 0, len(remaining))
			bestIdx := 0
			minC := -1
			for idx, c := range remaining {
				cf := countNeighborConflicts(assigned, c, num)
				if cf == 0 {
					validIdx = append(validIdx, idx)
				}
				if minC == -1 || cf < minC {
					minC = cf
					bestIdx = idx
				}
			}

			chosenIdx := bestIdx
			if len(validIdx) > 0 {
				chosenIdx = validIdx[rand.Intn(len(validIdx))]
			} else {
				totalConflicts += minC
			}

			chosen := remaining[chosenIdx]
			assigned[chosen] = num
			remaining[chosenIdx] = remaining[len(remaining)-1]
			remaining = remaining[:len(remaining)-1]
		}

		if bestConflicts == -1 || totalConflicts < bestConflicts {
			bestConflicts = totalConflicts
			bestAssignment = assigned
			if bestConflicts == 0 {
				break
			}
		}
	}

	for c, num := range bestAssignment {
		allTileCoords[c].Number = num
		g.j.WSetTileType(allTileCoords[c])
	}
}
