import * as PIXI from "pixi.js";
import * as dice from "./dice";
import * as canvas from "./canvas";
import * as anim from "./animation";
import * as windows from "./windows";
import * as assets from "./assets";
import {
    CoordStr,
    IBoard,
    IEdgePlacement,
    IVertexPlacement,
    VertexPlacementType,
    UIVertex,
    UIEdge,
    UITile,
} from "./entities";
import { Viewport } from "pixi-viewport";
import {
    Coordinate,
    ICoordinate,
    IEdgeCoordinate,
    IPort,
    Merchant,
} from "../tsg";
import { hexToUrlString } from "../utils";

/** Current playing board */
let board: IBoard;

/** Board container */
export let container: Viewport & PIXI.Container;
let boardContainer: PIXI.Container;

/** Map from coordinates to vertex placements */
let vertexPlacements: { [key: CoordStr]: IVertexPlacement };

/** Map from EdgeCoordinate to edge placement */
let edgePlacements: { [key: CoordStr]: IEdgePlacement };

/** Window to confirm placement of anything */
let placementConfirmationWindow: windows.YesNoWindow | undefined;

/** Map from coordinates to display coordinates */
let DispCoordMap: { [key: CoordStr]: ICoordinate };

/** Click event for vertex */
type VertexClickEvent = (event: any, vertex: UIVertex) => void;
let vertexClickEvent: VertexClickEvent | null = null;

/** Click event for edge */
type EdgeClickEvent = (event: any, edge: UIEdge) => void;
let edgeClickEvent: EdgeClickEvent | null = null;

/** Click event for tile */
type TileClickEvent = (event: any, tile: UITile) => void;
let tileClickEvent: TileClickEvent | null = null;

/** Port sprites */
const portSprites: { [key: string]: PIXI.Container } = {};

/** Containers to destroy before re-init */
const destroyBeforeReinit: PIXI.Container[] = [];

/** Single subtle deep-ocean halo behind the island perimeter */
let islandBorderGraphic: PIXI.Graphics | undefined;
let backgroundSprite: PIXI.Sprite | undefined;

// Board is initialized
let isInitComplete = false;
let boardBounds:
    | { minX: number; minY: number; maxX: number; maxY: number }
    | undefined;

function fitBoardCamera() {
    if (!container || container.destroyed || !boardBounds) return;
    const vw = canvas.getWidth();
    const vh = canvas.getHeight();
    const PORT_PAD = 90;
    const islandWidth = Math.max(
        1,
        boardBounds.maxX - boardBounds.minX + PORT_PAD * 2,
    );
    const islandHeight = Math.max(
        1,
        boardBounds.maxY - boardBounds.minY + PORT_PAD * 2,
    );
    const centerX = (boardBounds.minX + boardBounds.maxX) / 2;
    const centerY = (boardBounds.minY + boardBounds.maxY) / 2;

    const isPortrait = vh > vw;
    const isCompact = canvas.getScaleRatio() < 0.72;

    const leftInset = isPortrait ? 16 : isCompact ? 14 : 32;
    const rightInset = isPortrait ? 16 : isCompact ? 320 : 300;
    const topInset = isPortrait ? 60 : isCompact ? 28 : 42;
    const bottomInset = isPortrait ? 140 : isCompact ? 116 : 120;

    const availW = Math.max(200, vw - leftInset - rightInset);
    const availH = Math.max(200, vh - topInset - bottomInset);

    const rawZoom = Math.min(availW / islandWidth, availH / islandHeight);
    const maxFitZoom = isPortrait ? 1.1 : isCompact ? 1.28 : 1.02;
    const zoom = Math.max(0.5, Math.min(maxFitZoom, rawZoom));

    const padX = Math.max(islandWidth, vw / zoom);
    const padY = Math.max(islandHeight, vh / zoom);
    container.resize(vw, vh, boardBounds.maxX + 120, boardBounds.maxY + 120);
    container.clamp({
        left: boardBounds.minX - padX,
        top: boardBounds.minY - padY,
        right: boardBounds.maxX + padX,
        bottom: boardBounds.maxY + padY,
        underflow: "none",
    });

    const targetScreenX =
        leftInset + availW * (isPortrait ? 0.5 : isCompact ? 0.38 : 0.46);
    const targetScreenY = topInset + availH * 0.5;

    container.setZoom(zoom, true);
    container.moveCenter(
        centerX + (vw / 2 - targetScreenX) / zoom,
        centerY + (vh / 2 - targetScreenY) / zoom,
    );
}

/** Resize background and viewport when canvas dimensions change */
export function handleResize() {
    if (backgroundSprite && !backgroundSprite.destroyed) {
        backgroundSprite.width = canvas.getWidth();
        backgroundSprite.height = canvas.getHeight();
    }
    if (container && !container.destroyed) {
        if (boardBounds) {
            fitBoardCamera();
        } else {
            container.resize(canvas.getWidth(), canvas.getHeight());
        }
    }
}

/** Initialize the container */
export function initialize() {
    board = {
        tiles: {},
        vertices: {},
        edges: {},
        ports: new Array<IPort>(),
        robber: undefined,
    };
    edgePlacements = {};
    vertexPlacements = {};
    DispCoordMap = {};
    boardBounds = undefined;

    container = new Viewport({
        events: canvas.app.renderer.events,
        ticker: canvas.app.ticker,
    });

    boardContainer = new PIXI.Container();
    boardContainer.sortableChildren = true;
    container.addChild(boardContainer);

    islandBorderGraphic = new PIXI.Graphics();
    islandBorderGraphic.zIndex = -10;
    islandBorderGraphic.alpha = 0.4;
    boardContainer.addChild(islandBorderGraphic);

    container
        .drag()
        .pinch()
        .wheel({
            smooth: 5,
        })
        .decelerate({
            friction: 0.7,
        })
        .clampZoom({
            minScale: 0.45,
            maxScale: 2.2,
        });

    container.sortableChildren = true;

    canvas.app.stage.addChild(container);

    const background = new PIXI.Sprite();
    backgroundSprite = background;
    PIXI.Texture.fromURL(assets.sea.src).then((tex) => {
        if (background.destroyed) return;
        background.texture = tex;
        background.width = canvas.getWidth();
        background.height = canvas.getHeight();
        canvas.app.markDirty();
    });
    background.zIndex = -1;
    canvas.app.stage.addChild(background);

    dice.render(1, 1, 0);
    canvas.app.markDirty();

    // Watch the viewport for changes
    canvas.app.ticker.add(() => {
        if (container.dirty) {
            container.dirty = false;
            canvas.app.markDirty();
        }
    });
}

/**
 * Set if the init complete message is received
 * Cleans up the board if it is not complete
 * @param value is the board initialized
 */
export function setInitComplete(value: boolean) {
    isInitComplete = value;

    // Clean up the board if init is starting
    if (!value) {
        destroyBeforeReinit.forEach((curr) => {
            if (curr && !curr.destroyed) {
                curr.destroy({ children: true });
            }
        });
        destroyBeforeReinit.splice(0, destroyBeforeReinit.length);
    }
}

/**
 * Convert coordinates to string key
 * @param x x coordinate
 * @param y y coordinate
 * @returns string key for the coordinate
 */
export function coordStr(x: number | ICoordinate, y?: number): CoordStr {
    if (y !== undefined) {
        return `${x}.${y}`;
    } else if (typeof x !== "number") {
        return `${x.X}.${x.Y}`;
    }

    return "";
}

/**
 * Convert an edge coordinate to a string key
 * @param C edge coordinate
 * @returns string key for the coordinate
 */
export function edgeCoordStr(C: IEdgeCoordinate): CoordStr {
    return `${coordStr(C.C1)}.${coordStr(C.C2)}`;
}

/**
 * Get display coordinates for vertex/tile center coordinate
 * Looks up DispCoordMap for the coordinate
 * @param x x coordinate
 * @param y y coordinate
 * @returns Coordinate for display
 */
export function getDispCoord(x: number | ICoordinate, y?: number) {
    return DispCoordMap[coordStr(x, y)];
}
/**
 * Set the DispCoordMap value
 * @param x x coordinate
 * @param y y coordinate
 * @param val display coordinate
 */
export function setDispCoord(x: number, y: number, val: ICoordinate) {
    return (DispCoordMap[coordStr(x, y)] = new Coordinate(val));
}

/**
 * Get the current board
 */
export function getBoard() {
    return board;
}

/**
 * Set the vertex click event
 * @param e Click event
 */
export function setVertexClickEvent(e: VertexClickEvent | null) {
    vertexClickEvent = e;
}

/**
 * Set the edge click event
 * @param e Click event
 */
export function setEdgeClickEvent(e: EdgeClickEvent | null) {
    edgeClickEvent = e;
}

/**
 * Set the tile click event
 * @param e Click event
 */
export function setTileClickEvent(e: TileClickEvent | null) {
    tileClickEvent = e;
}

/**
 * Set the DispCoordMap values from server data
 * @param mapping Server response
 */
export function setDispMapping(mapping: any) {
    for (let i = 0; i < Object.keys(mapping.keys).length; i++) {
        setDispCoord(mapping.keys[i].x, mapping.keys[i].y, mapping.values[i]);
    }
}

/**
 * Render a tile on the board
 * @param tile server response
 */
export async function renderTile(tile: UITile) {
    // No need to remove old sprite
    const key = coordStr(tile.Center);
    const curr = board.tiles[key];

    const setNumberTex = (t: UITile) => {
        assets.assignTexture(t.numberSprite!, assets.numberTokens[t.Number]);
    };

    // Inventor
    if (
        curr &&
        !curr.Fog &&
        curr.numberSprite &&
        !curr.numberSprite.destroyed &&
        curr.Type == tile.Type
    ) {
        curr.Number = tile.Number;
        setNumberTex(curr);
        curr.numberSprite.targetY = curr.numberSprite.y;
        curr.numberSprite.y = curr.numberSprite.y - 100;

        if (isInitComplete) {
            anim.requestTranslationAnimation([curr.numberSprite]);
        } else {
            curr.numberSprite.y = curr.numberSprite.targetY;
        }
        return;
    }

    if (curr?.sprite && !curr.sprite.destroyed) {
        curr.sprite.destroy({
            children: true,
            texture: true,
            baseTexture: true,
        });
    }
    [curr?.numberSprite, curr?.highlightSprite].forEach((s) => {
        if (s && !s.destroyed) {
            s.destroy({ children: true });
        }
    });
    board.tiles[key] = tile;

    const c = tile.Center;
    const SIDE_HALF = 300;
    const HEX_DIAG = 231; // 231 * 0.35 = 80.85px -> seamless flush hexes (0.85px overlap prevents hairline seams)
    const S3B2 = Math.sqrt(3) / 2;
    const texType = tile.Fog ? assets.TILE_TEX.FOG : tile.Type;

    const tex = PIXI.Assets.get(assets.tileTex[texType].src);

    // 1. Crop past the baked 3D bevel on Colonist tile PNGs (1.20x) so only their rich interior fills remain
    const cropScale = texType === assets.TILE_TEX.FOG ? 1.0 : 1.2;
    const targetHeight = HEX_DIAG * 2 * cropScale;
    const scale = targetHeight / tex.height;

    // 2. Create a matrix to center and scale the texture
    const matrix = new PIXI.Matrix();
    matrix.scale(scale, scale);

    // 3. Translate the texture so its center aligns with SIDE_HALF (300)
    matrix.tx = SIDE_HALF - (tex.width * scale) / 2;
    matrix.ty = SIDE_HALF - (tex.height * scale) / 2;

    const hexPoly = [
        SIDE_HALF,
        SIDE_HALF - HEX_DIAG,
        SIDE_HALF + HEX_DIAG * S3B2,
        SIDE_HALF - HEX_DIAG / 2,
        SIDE_HALF + HEX_DIAG * S3B2,
        SIDE_HALF + HEX_DIAG / 2,
        SIDE_HALF,
        SIDE_HALF + HEX_DIAG,
        SIDE_HALF - HEX_DIAG * S3B2,
        SIDE_HALF + HEX_DIAG / 2,
        SIDE_HALF - HEX_DIAG * S3B2,
        SIDE_HALF - HEX_DIAG / 2,
        SIDE_HALF,
        SIDE_HALF - HEX_DIAG,
    ];

    const MID_RIM_DIAG = HEX_DIAG * 0.9589;
    const midRimPoly = [
        SIDE_HALF,
        SIDE_HALF - MID_RIM_DIAG,
        SIDE_HALF + MID_RIM_DIAG * S3B2,
        SIDE_HALF - MID_RIM_DIAG / 2,
        SIDE_HALF + MID_RIM_DIAG * S3B2,
        SIDE_HALF + MID_RIM_DIAG / 2,
        SIDE_HALF,
        SIDE_HALF + MID_RIM_DIAG,
        SIDE_HALF - MID_RIM_DIAG * S3B2,
        SIDE_HALF + MID_RIM_DIAG / 2,
        SIDE_HALF - MID_RIM_DIAG * S3B2,
        SIDE_HALF - MID_RIM_DIAG / 2,
        SIDE_HALF,
        SIDE_HALF - MID_RIM_DIAG,
    ];

    // Bright tile-colored flat rim (bevelStyle = tile-colored-flat, rimWidth = 6.5)
    const TILE_RIM_COLORS: { [key: number]: number } = {
        0: 0xf3e4bc, // Desert
        1: 0x8fe05a, // Forest
        2: 0xffb84d, // Brick
        3: 0xddf038, // Pasture
        4: 0xffeb94, // Wheat
        5: 0xd6ddd8, // Ore
        21: 0xf7d360, // Gold
        [assets.TILE_TEX.FOG]: 0xeaf4fa, // Fog
    };
    const rimColor = TILE_RIM_COLORS[texType] ?? 0xf3e4bc;

    const hex = new PIXI.Graphics()
        .beginTextureFill({
            texture: tex,
            matrix: matrix,
        })
        .drawPolygon(hexPoly)
        .endFill()
        .lineStyle({
            width: 19,
            color: rimColor,
            alpha: 0.9,
            join: PIXI.LINE_JOIN.MITER,
        })
        .drawPolygon(midRimPoly);

    const tileSprite = new PIXI.Sprite();
    tileSprite.texture = canvas.app.generateRenderTexture(hex, {
        height: 2 * SIDE_HALF,
        width: 2 * SIDE_HALF,
        resolution: 1,
    });
    tile.sprite = tileSprite;
    tileSprite.zIndex = 0;
    boardContainer.addChild(tileSprite);
    tileSprite.scale.set(0.35);

    const fc = canvas.getScaled(getDispCoord(c.X, c.Y));
    tileSprite.anchor.x = 0.5;
    tileSprite.anchor.y = 0.5;
    tileSprite.x = fc.x;
    tileSprite.y = fc.y;

    // Subtle deep-ocean outer halo (islandBorder = deep-ocean-blue, pad = 5, alpha = 0.40)
    if (!curr && islandBorderGraphic && !islandBorderGraphic.destroyed) {
        const R = 88;
        islandBorderGraphic
            .beginFill(0x115987)
            .drawPolygon([
                fc.x,
                fc.y - R,
                fc.x + R * S3B2,
                fc.y - R / 2,
                fc.x + R * S3B2,
                fc.y + R / 2,
                fc.x,
                fc.y + R,
                fc.x - R * S3B2,
                fc.y + R / 2,
                fc.x - R * S3B2,
                fc.y - R / 2,
            ])
            .endFill();
    }

    {
        // Number token (Parchment rounded square)
        const fc = canvas.getScaled(getDispCoord(c.X, c.Y));
        const numSprite = new PIXI.Sprite();
        container.addChild(numSprite);

        const numAsset = assets.numberTokens[tile.Number];
        assets.assignTexture(numSprite, numAsset, () => {
            if (numSprite.destroyed) return;
            numSprite.scale.set(65 / Math.max(1, numSprite.texture.width));
            canvas.app.markDirty();
        });
        numSprite.scale.set(65 / Math.max(1, numAsset.width));

        // Number on token (sits in the open lower half of the hex)
        numSprite.x = fc.x;
        numSprite.y = fc.y + 21;
        numSprite.anchor.x = 0.5;
        numSprite.anchor.y = 0.5;
        tile.numberSprite = numSprite;
        tile.numberSprite.visible = tile.Number > 0 && !tile.Fog;
    }

    renderTileHighlightSprite(tile);
}

/**
 * Flash tiles for a number for 1 second
 * @param num number to flash
 */
export function flashTile(num: number) {
    Object.values(board.tiles).forEach((t) => {
        if (!t.Fog && t.sprite && t.Number == num) {
            // Show roll sprite overlay
            t.sprite.tint = 0x777777;
            canvas.app.markDirty();

            setTimeout(() => {
                if (t.sprite && !t.sprite.destroyed) {
                    t.sprite.tint = 0xffffff;
                    canvas.app.markDirty();
                }
            }, 1000);
        }
    });
}

/**
 * Renders vertex placement from VertexPlacement object
 * @param vp Vertex placement object
 * @param removed remove this vertex placement from the board
 */
export function renderVertexPlacement(vp: IVertexPlacement, removed = false) {
    // Remove old sprite
    const key = coordStr(vp.Location.C);
    const curr = vertexPlacements[key];
    curr?.sprite?.destroy({
        children: true,
    });

    // Placement was removed
    if (removed) {
        curr.sprite = undefined;
        return;
    }

    // Create new sprite
    const sprite: anim.TranslatableSprite = new PIXI.Sprite();
    vp.sprite = sprite;
    vertexPlacements[key] = vp;

    // Set sprite location
    const fc = canvas.getScaled(getDispCoord(vp.Location.C.X, vp.Location.C.Y));
    sprite.x = fc.x;
    sprite.targetY = fc.y - 5;
    sprite.y = sprite.targetY - 80;
    sprite.zIndex = 200;
    sprite.anchor.x = 0.55;
    sprite.anchor.y = 0.5;
    container.addChild(sprite);

    if (isInitComplete) {
        anim.requestTranslationAnimation([sprite], 4);
    } else {
        sprite.y = sprite.targetY;
    }

    // Get color for url
    const urlColor = hexToUrlString(vp.Owner.Color);

    // Draw knight and disabled overlay
    const drawKnight = (level: number) => {
        assets.assignTexture(sprite, assets.knight[level][urlColor]);
        sprite.scale.set(37 / sprite.width);

        if (!vp.Activated) {
            const overlay = new PIXI.Sprite();
            overlay.anchor = sprite.anchor;
            assets.assignTexture(overlay, assets.knightDisabled);
            sprite.addChild(overlay);
        }
    };

    // Generate sprite with correct color
    switch (vp.Type) {
        case VertexPlacementType.Settlement:
            assets.assignTexture(sprite, assets.house[urlColor]);
            sprite.scale.set(50 / sprite.width);
            break;

        case VertexPlacementType.City: {
            const cityAsset = assets.city[urlColor];
            sprite.scale.set(50 / cityAsset.width);

            if (vp.Wall) {
                const wallSprite = new PIXI.Sprite();
                assets.assignTexture(
                    wallSprite,
                    assets.wall[urlColor] || assets.wall.red,
                );
                wallSprite.anchor.x = sprite.anchor.x;
                wallSprite.anchor.y = sprite.anchor.y;
                wallSprite.x = 0;
                wallSprite.y = 45;
                wallSprite.scale.set(1.1);
                sprite.addChild(wallSprite);
            }

            const citySprite = new PIXI.Sprite();
            assets.assignTexture(citySprite, cityAsset);
            citySprite.anchor.x = sprite.anchor.x;
            citySprite.anchor.y = sprite.anchor.y;
            sprite.addChild(citySprite);

            if (vp.Metropolis) {
                const metroSprite = new PIXI.Sprite();
                assets.assignTexture(
                    metroSprite,
                    assets.metropolis[vp.Metropolis],
                );
                metroSprite.anchor.x = sprite.anchor.x;
                metroSprite.anchor.y = sprite.anchor.y;
                metroSprite.x = 37;
                metroSprite.y = 0;
                sprite.addChild(metroSprite);
            }

            break;
        }

        case VertexPlacementType.Knight1:
            drawKnight(1);
            break;

        case VertexPlacementType.Knight2:
            drawKnight(2);
            break;

        case VertexPlacementType.Knight3:
            drawKnight(3);
            break;

        default:
            console.error("Unknown VP", vp.Type);
    }

    canvas.app.markDirty();
}

/**
 * Renders edge placement from EdgePlacement object
 * @param ep Edge placement object
 * @param removed remove this edge placement from the board
 */
export function renderEdgePlacement(ep: IEdgePlacement, removed = false) {
    // Remove old sprite
    const key = `${coordStr(ep.Location.C.C1)}.${coordStr(ep.Location.C.C2)}`;
    const curr = edgePlacements[key];
    curr?.container?.destroy({
        children: true,
    });

    // Removed
    if (removed) {
        if (curr) {
            curr.container = undefined;
        }
        return;
    }

    // Container
    const roadContainer: PIXI.Container & anim.Translatable =
        new PIXI.Container();

    // Generate sprite with correct color
    const roadSprite = new PIXI.Sprite();
    const color = hexToUrlString(ep.Owner.Color);
    assets.assignTexture(roadSprite, assets.road[color]);
    roadSprite.anchor.x = 0.5;
    roadSprite.anchor.y = 0.5;
    roadContainer.addChild(roadSprite);

    // Center point of vertices
    const fc1 = getDispCoord(ep.Location.C.C1.X, ep.Location.C.C1.Y);
    const fc2 = getDispCoord(ep.Location.C.C2.X, ep.Location.C.C2.Y);
    const fc = canvas.getScaled({
        X: (fc1.X + fc2.X) / 2,
        Y: (fc1.Y + fc2.Y) / 2,
    });
    roadContainer.x = fc.x;
    roadContainer.targetY = fc.y;
    roadContainer.y = roadContainer.targetY - 80;
    roadContainer.zIndex = 90;
    roadSprite.rotation =
        (((-60 * (1 - ep.Location.Orientation)) % 360) * Math.PI) / 180.0;

    const shadow = new PIXI.Sprite();
    assets.assignTexture(shadow, assets.road[color]);
    shadow.anchor.x = roadSprite.anchor.x;
    shadow.anchor.y = roadSprite.anchor.y;
    shadow.x = 6;
    shadow.y = 8;
    shadow.tint = 0x666666;
    shadow.rotation = roadSprite.rotation;

    roadContainer.addChild(shadow);
    roadContainer.addChild(roadSprite);

    container.addChild(roadContainer);
    roadContainer.scale.set(15 / roadSprite.texture.width);

    if (isInitComplete) {
        anim.requestTranslationAnimation([roadContainer], 4);
    } else {
        roadContainer.y = roadContainer.targetY;
    }

    // Add to global map
    ep.container = roadContainer;
    edgePlacements[key] = ep;

    canvas.app.markDirty();
}

/**
 * Renders ports from IPort object
 * @param port port object
 */
export function renderPort(port: IPort) {
    const key = edgeCoordStr(port.Edge.C);
    const curr = portSprites[key];
    if (curr && !curr.destroyed) {
        portSprites[key].destroy({ children: true });
    }

    const portContainer = new PIXI.Container();
    portContainer.zIndex = 400;

    // Scaled coordinates of the two coastal vertices and edge midpoint
    const v1 = canvas.getScaled(getDispCoord(port.Edge.C.C1.X, port.Edge.C.C1.Y));
    const v2 = canvas.getScaled(getDispCoord(port.Edge.C.C2.X, port.Edge.C.C2.Y));
    const midX = (v1.x + v2.x) / 2;
    const midY = (v1.y + v2.y) / 2;

    // Compute exact perpendicular outward normal pointing away from the adjacent land tile
    const dx = v2.x - v1.x;
    const dy = v2.y - v1.y;
    const edgeLen = Math.hypot(dx, dy) || 1;
    let nx = -dy / edgeLen;
    let ny = dx / edgeLen;

    let nearestTile: { x: number; y: number } | null = null;
    let nearestDist = Infinity;
    for (const t of Object.values(board.tiles)) {
        const tc = canvas.getScaled(getDispCoord(t.Center.X, t.Center.Y));
        const d = Math.hypot(tc.x - midX, tc.y - midY);
        if (d < nearestDist) {
            nearestDist = d;
            nearestTile = tc;
        }
    }
    if (
        nearestTile &&
        nx * (midX - nearestTile.x) + ny * (midY - nearestTile.y) < 0
    ) {
        nx = -nx;
        ny = -ny;
    }

    const dist = 52;
    const px = midX + nx * dist;
    const py = midY + ny * dist;

    // Anchor piers on the outer edge of the island boundary halo (R = 88) rather than the tile edge
    const haloScale = 88 / (231 * 0.35);
    const b1x = nearestTile
        ? nearestTile.x + (v1.x - nearestTile.x) * haloScale
        : v1.x;
    const b1y = nearestTile
        ? nearestTile.y + (v1.y - nearestTile.y) * haloScale
        : v1.y;
    const b2x = nearestTile
        ? nearestTile.x + (v2.x - nearestTile.x) * haloScale
        : v2.x;
    const b2y = nearestTile
        ? nearestTile.y + (v2.y - nearestTile.y) * haloScale
        : v2.y;

    // Wooden piers connecting the outer boundary edge to the port medallion
    const piers = new PIXI.Graphics();
    piers.lineStyle({ width: 5.5, color: 0x8c5828, cap: PIXI.LINE_CAP.ROUND });
    piers.moveTo(b1x, b1y).lineTo(px, py);
    piers.moveTo(b2x, b2y).lineTo(px, py);
    piers.lineStyle({ width: 2.5, color: 0xc99357, cap: PIXI.LINE_CAP.ROUND });
    piers.moveTo(b1x, b1y).lineTo(px, py);
    piers.moveTo(b2x, b2y).lineTo(px, py);
    portContainer.addChild(piers);

    const portAsset = assets.ports[port.Type];
    const portSprite = new PIXI.Sprite();
    portSprite.x = px;
    portSprite.y = py;
    portSprite.anchor.set(0.5);
    assets.assignTexture(portSprite, portAsset, () => {
        if (portSprite.destroyed) return;
        portSprite.scale.set(56 / Math.max(1, portSprite.texture.width));
        canvas.app.markDirty();
    });
    portSprite.scale.set(56 / Math.max(1, portAsset.width));
    portContainer.addChild(portSprite);

    boardContainer.addChild(portContainer);
    portSprites[key] = portContainer;

    canvas.app.markDirty();
}

/** Reusable highlight circle drawing */
let highlightCircle: PIXI.RenderTexture;

/**
 * Create a highlight circle sprite
 * @param C Coordinate
 */
function createHighlightSprite(C: ICoordinate) {
    // Vertex and edge hover highlight circle
    if (!highlightCircle || highlightCircle.destroyed) {
        const g = new PIXI.Graphics()
            .beginFill(0xffffff)
            .lineStyle(10, 0xffffff, 0.4)
            .drawCircle(70, 70, 70)
            .endFill();
        highlightCircle = canvas.app.generateRenderTexture(g);
    }

    // Create sprite
    const highlightSprite = new PIXI.Sprite(highlightCircle);
    const fc = canvas.getScaled(C);
    highlightSprite.x = fc.x;
    highlightSprite.y = fc.y;
    highlightSprite.zIndex = 1000;
    highlightSprite.anchor.x = 0.5;
    highlightSprite.anchor.y = 0.5;
    highlightSprite.interactive = true;
    highlightSprite.alpha = 0.5;
    highlightSprite.visible = false;
    highlightSprite.cursor = "pointer";
    highlightSprite.scale.set(0.25);
    destroyBeforeReinit.push(highlightSprite);
    return highlightSprite;
}

/**
 * Renders a vertex highlight
 * @param vertex vertex object
 */
function renderVertexHighlightSprite(vertex: UIVertex) {
    const highlightSprite = createHighlightSprite(
        getDispCoord(vertex.C.X, vertex.C.Y),
    );
    highlightSprite.on("pointerdown", (event) => {
        event.stopPropagation();
        confirmPlacement(highlightSprite, () =>
            vertexClickEvent?.(event, vertex),
        );
    });
    container.addChild(highlightSprite);
    vertex.highlightSprite = highlightSprite;
}

/**
 * Renders an edge highlight
 * @param edge edge object
 */
function renderEdgeHighlightSprite(edge: UIEdge) {
    const fc1 = getDispCoord(edge.C.C1.X, edge.C.C1.Y);
    const fc2 = getDispCoord(edge.C.C2.X, edge.C.C2.Y);

    const highlightSprite = createHighlightSprite({
        X: (fc1.X + fc2.X) / 2,
        Y: (fc1.Y + fc2.Y) / 2,
    });

    highlightSprite.on("pointerdown", (event) => {
        event.stopPropagation();
        confirmPlacement(highlightSprite, () => edgeClickEvent?.(event, edge));
    });
    container.addChild(highlightSprite);
    edge.highlightSprite = highlightSprite;
}

/**
 * Renders a tile highlight
 * @param tile tile object
 */
function renderTileHighlightSprite(tile: UITile) {
    const highlightSprite = createHighlightSprite(
        getDispCoord(tile.Center.X, tile.Center.Y),
    );
    highlightSprite.scale.set(0.4);
    highlightSprite.on("pointerdown", (event) => {
        event.stopPropagation();
        confirmPlacement(highlightSprite, () => tileClickEvent?.(event, tile));
    });
    container.addChild(highlightSprite);
    tile.highlightSprite = highlightSprite;
}

/**
 * Render click highlights for vertices, edges and tiles
 * Also renders edge decoration
 */
export function renderClickHighlights() {
    // Set viewport size and center camera (reused on resize / orientation change)
    const coords = Object.values(DispCoordMap);
    const minX = Math.min(...coords.map((c) => c.X));
    const maxX = Math.max(...coords.map((c) => c.X));
    const minY = Math.min(...coords.map((c) => c.Y));
    const maxY = Math.max(...coords.map((c) => c.Y));
    const minScaled = canvas.getScaled({ X: minX, Y: minY });
    const maxScaled = canvas.getScaled({ X: maxX, Y: maxY });
    boardBounds = {
        minX: minScaled.x,
        minY: minScaled.y,
        maxX: maxScaled.x,
        maxY: maxScaled.y,
    };
    fitBoardCamera();
    canvas.app.markDirty();

    Object.values(board.vertices).forEach(renderVertexHighlightSprite);
    Object.values(board.edges).forEach(renderEdgeHighlightSprite);

    container.sortChildren();

    boardContainer.sortChildren();
    canvas.app.markDirty();
}

/**
 * Highlight all vertices in a list
 * @param vertices list of vertices to highlight
 * @returns
 */
export function highlightVertices(vertices: UIVertex[]) {
    for (const v of vertices) {
        const vertex = board.vertices[coordStr(v.C)];
        if (!vertex?.highlightSprite) {
            return console.error(v, "not found");
        }
        vertex.highlightSprite.visible = true;
    }

    canvas.app.markDirty();
}

/**
 * Reset all vertex highlights
 */
export function resetVertexHighlights() {
    setVertexClickEvent(null);
    for (const vertex of Object.values(board.vertices)) {
        if (!vertex?.highlightSprite) {
            return console.error(vertex, "not found");
        }
        vertex.highlightSprite.visible = false;
    }

    clearPlacementConfirmation();
    canvas.app.markDirty();
}

/**
 * Highlight all edges in a list
 * @param edges List of edges to highlight
 */
export function highlightEdges(edges: UIEdge[]) {
    for (const e of edges) {
        const edge = board.edges[edgeCoordStr(e.C)];
        if (!edge?.highlightSprite) {
            return console.error(e, "not found");
        }
        edge.highlightSprite.visible = true;
    }

    canvas.app.markDirty();
}

/**
 * Reset all edge highlights
 */
export function resetEdgeHighlights() {
    setEdgeClickEvent(null);
    for (const edge of Object.values(board.edges)) {
        if (!edge?.highlightSprite) {
            console.error(edge, "not found");
            continue;
        }
        edge.highlightSprite.visible = false;
    }

    clearPlacementConfirmation();
    canvas.app.markDirty();
}

/**
 * Highlight all tiles in a list
 * @param tiles List of tiles to highlight
 */
export function highlightTiles(tiles: UITile[]) {
    for (const t of tiles) {
        const tile = board.tiles[coordStr(t.Center)];
        if (!tile?.highlightSprite) {
            console.error(t, "not found");
            continue;
        }
        tile.highlightSprite.visible = true;
    }

    canvas.app.markDirty();
}

/**
 * Reset all tile highlights
 */
export function resetTileHighlights() {
    setTileClickEvent(null);
    for (const tile of Object.values(board.tiles)) {
        if (!tile?.highlightSprite) {
            console.error(tile, "not found");
            continue;
        }
        tile.highlightSprite.visible = false;
    }

    clearPlacementConfirmation();
    canvas.app.markDirty();
}

/**
 * Initialize and/or animate the robber to a different tile
 * @param tile Tile to move the robber to
 */
export async function setRobberTile(tile: UITile) {
    if (!tile) {
        return;
    }

    if (!board.robber) {
        board.robber = new PIXI.Sprite();
        assets.assignTexture(board.robber, assets.robber);
        board.robber.zIndex = 1100;
        board.robber.scale.set(50 / board.robber.width);
        board.robber.anchor.x = 0.8;
        board.robber.anchor.y = 1;
        container.addChild(board.robber);
        board.robber.x = 500;
        board.robber.y = 500;
    }

    const fc = canvas.getScaled(getDispCoord(tile.Center));
    board.robber.targetX = fc.x - 15;
    board.robber.targetY = fc.y + 30;
    anim.requestTranslationAnimation([board.robber], 8);

    canvas.app.markDirty();
}

/**
 * Initialize and/or animate the merchant to a different tile
 * @param m merchant from game state
 */
export async function setMerchantTile(m: Merchant) {
    if (!m?.Tile) {
        return;
    }

    const color = hexToUrlString(m.Owner.Color);
    const getTex = () =>
        assets.assignTexture(board.merchant!, assets.merchant[color]);

    if (!board.merchant) {
        board.merchant = new PIXI.Sprite();
        getTex();
        board.merchant.zIndex = 180;
        board.merchant.scale.set(50 / board.merchant.texture.width);
        board.merchant.anchor.x = 0;
        board.merchant.anchor.y = 1;
        container.addChild(board.merchant);
        board.merchant.x = 500;
        board.merchant.y = 500;
    }

    const fc = canvas.getScaled(getDispCoord(m.Tile.Center));
    board.merchant.targetX = fc.x + 15;
    board.merchant.targetY = fc.y + 30;
    getTex();
    anim.requestTranslationAnimation([board.merchant], 8);

    canvas.app.markDirty();
}

/**
 * Ask the player to confirm a placement at a location
 * @param target location of confirmation
 * @param callback Callback to call when confirmation is confirmed
 */
function confirmPlacement(target: PIXI.Container, callback: () => void) {
    clearPlacementConfirmation();

    placementConfirmationWindow = new windows.YesNoWindow(
        target.x + 30,
        target.y - 40,
    );
    placementConfirmationWindow.onNo(clearPlacementConfirmation);
    placementConfirmationWindow.onYes(() => {
        clearPlacementConfirmation();
        callback();
    });
    placementConfirmationWindow.render();
    placementConfirmationWindow.container.zIndex = 1200;
    container.addChild(placementConfirmationWindow.container);
    canvas.app.markDirty();
}

/**
 * Remove the confirmation window
 */
function clearPlacementConfirmation() {
    placementConfirmationWindow?.destroy();
    placementConfirmationWindow = undefined;
    canvas.app.markDirty();
}

// Debug mode for the board
(<any>window).debugBoard = () => {
    highlightVertices(Object.values(board.vertices));
    highlightEdges(Object.values(board.edges));
    highlightTiles(Object.values(board.tiles));
    vertexClickEvent = (_, v) => console.warn(v);
    edgeClickEvent = (_, e) => console.warn(e);
    tileClickEvent = (_, t) => console.warn(t);
};
