import * as PIXI from "pixi.js";
import { FONT_DISPLAY } from "./fonts";
import * as assets from "./assets";
import * as canvas from "./canvas";
import * as chat from "./chat";
import * as buttons from "./buttons";
import * as board from "./board";
import * as hand from "./hand";
import * as anim from "./animation";
import * as actions from "./actions";
import * as windows from "./windows";
import * as trade from "./trade";
import { sound } from "@pixi/sound";
import { cancelPendingAction } from "./actions";
import { getThisPlayerOrder } from "./ws";
import {
    CardMoveInfo,
    GameSettings,
    GameState,
    PlayerAction,
    PlayerState,
} from "../tsg";
import { CardType } from "./entities";
import CommandHub from "./commands";
import { hexToUrlString } from "../utils";
import {
    ANIME_MEEPLE_AVATARS,
    AVATAR_EYES,
    AvatarEyeSpec,
} from "./avatarEyes";

type InitializableSprite = PIXI.Sprite & { initialized?: boolean };

// Players
let container: PIXI.Container;
type IconText = { img: PIXI.Sprite; text: PIXI.Text };
export let players: {
    bg: PIXI.Graphics;

    avatar: InitializableSprite & { dirty?: boolean };
    name: PIXI.Text;
    victoryPoint: IconText;
    road: IconText;
    cards: IconText;
    dcard: IconText;
    knights: IconText;
    bot: PIXI.Sprite;
    improvements: { [key: number]: PIXI.Sprite[] };
}[];

// Bank
export let bankContainer: PIXI.Container;

// Barbarian
let barbarianContainer: PIXI.Container;
let barbarianSprite: PIXI.Container & anim.Translatable;
let barbarianStrength: PIXI.Sprite;
let barbarianKnights: PIXI.Sprite;

// Pending action
let pendingActionContainer: PIXI.Container;
let pendingActionText: PIXI.Text;
let pendingActionCancel: buttons.ButtonSprite;
let currentPendingAction: Partial<PlayerAction> | undefined;

// Persistent state
export let lastKnownStates: PlayerState[] | null = null;
export let lastKnownGameState: GameState | null = null;
let lastKnownSecretVictoryPoints: number = 0;

const WINDOW_WIDTH = 250;
let WINDOW_SCALE = 1.08;

export enum GameMode {
    Base = 1,
    CitiesAndKnights = 2,
}

// Game settings
export let settings: GameSettings;

export function setSettings(s: GameSettings) {
    settings = s;
}

/**
 * Initialize the players list UI
 * @param commandHub Command hub
 */
function intialize(commandHub: CommandHub) {
    // State window
    const WINDOW_HEIGHT = lastKnownStates!.length * 80 + 15;

    const numPlayers = lastKnownStates?.length || 4;
    players = new Array(Math.max(8, numPlayers));
    const baseWindowScale =
        numPlayers > 6 ? 0.68 : numPlayers > 4 ? 1 : 1.08;
    const baseBankScale = numPlayers > 6 ? 0.78 : 1;
    const bankGap = numPlayers > 6 ? 8 : 16;

    const getEffectiveHudScales = () => {
        const hudBoost = canvas.getHudScale(1.22);
        const barScale = canvas.getBottomBarScale();
        const bottomPad = barScale > 1.05 ? 20 : 30;
        const bottomReserved = 90 * barScale + bottomPad + 115 * canvas.getHudScale(1.25);
        const maxPanelAndBankH = Math.max(260, canvas.getHeight() - 20 - bottomReserved);
        const desiredPanelScale = baseWindowScale * hudBoost;
        const desiredBankScale = baseBankScale * Math.min(1.25, hudBoost);
        const totalNeeded =
            WINDOW_HEIGHT * desiredPanelScale + bankGap + 90 * desiredBankScale;
        const fitFactor =
            totalNeeded > maxPanelAndBankH ? maxPanelAndBankH / totalNeeded : 1;
        return {
            panelScale: desiredPanelScale * fitFactor,
            bankScale: desiredBankScale * fitFactor,
        };
    };

    const initialScales = getEffectiveHudScales();
    WINDOW_SCALE = initialScales.panelScale;
    let bankScale = initialScales.bankScale;

    container = new PIXI.Container();
    container.x = canvas.getWidth() - WINDOW_WIDTH * WINDOW_SCALE - 20;
    container.y = 20;
    canvas.app.stage.addChild(container);
    container.scale.set(WINDOW_SCALE);

    const layoutPendingAction = () => {
        if (pendingActionContainer && !pendingActionContainer.destroyed) {
            const rightHudW = WINDOW_WIDTH * WINDOW_SCALE + 20;
            const iconScale = canvas.getHudScale(1.45);
            const leftSafeX = Math.round(24 + 98 * iconScale);
            const availW = Math.max(
                240,
                canvas.getWidth() - rightHudW - leftSafeX - 16,
            );
            const ps = Math.min(canvas.getHudScale(1.2), availW / 450);
            pendingActionContainer.scale.set(ps);
            pendingActionContainer.x = Math.max(
                leftSafeX,
                Math.round(
                    leftSafeX + (availW - 450 * ps) / 2,
                ),
            );
            pendingActionContainer.y = 6;
        }
    };

    const layoutStateHud = () => {
        const scales = getEffectiveHudScales();
        WINDOW_SCALE = scales.panelScale;
        bankScale = scales.bankScale;
        if (container && !container.destroyed) {
            container.scale.set(WINDOW_SCALE);
            container.x = Math.round(
                canvas.getWidth() - WINDOW_WIDTH * WINDOW_SCALE - 20,
            );
        }
        if (bankContainer && !bankContainer.destroyed) {
            bankContainer.scale.set(bankScale);
            bankContainer.x = Math.round(canvas.getWidth() - 20 - 90 * bankScale);
            bankContainer.y = Math.round(
                WINDOW_HEIGHT * WINDOW_SCALE + container.y + bankGap,
            );
        }
        layoutPendingAction();
    };

    canvas.onResize(layoutStateHud);

    // Window
    container.addChild(windows.getWindowSprite(WINDOW_WIDTH, WINDOW_HEIGHT));

    // Pending action window (top-center so top-left settings & barbarian counters stay visible)
    pendingActionContainer = new PIXI.Container();
    layoutPendingAction();
    pendingActionContainer.zIndex = 1300;
    pendingActionContainer.visible = false;

    pendingActionText = new PIXI.Text("", {
        fontFamily: FONT_DISPLAY,
        fontSize: 17,
        fontWeight: "600",
        fill: 0x0f2342,
        align: "left",
    });
    pendingActionText.x = 12;
    pendingActionText.y = 17;
    pendingActionText.anchor.y = 0.5;

    pendingActionContainer.addChild(windows.getWindowSprite(450, 34));
    pendingActionContainer.addChild(pendingActionText);
    canvas.app.stage.addChild(pendingActionContainer);

    pendingActionCancel = buttons.getButtonSprite(buttons.ButtonType.No, 32);
    pendingActionCancel.x = pendingActionContainer.width - 34;
    pendingActionCancel.y = 1;
    pendingActionCancel.anchor.x = 0;
    pendingActionCancel.interactive = true;
    pendingActionCancel.cursor = "pointer";
    pendingActionCancel.setEnabled(true);
    pendingActionCancel.on("pointerdown", cancelPendingAction);
    pendingActionContainer.addChild(pendingActionCancel);

    // Render buttons here so we know the player's color
    buttons.render(commandHub);
    chat.initialize();
    trade.initialize();

    bankContainer = new PIXI.Container();
    bankContainer.addChild(windows.getWindowSprite(90, 90));
    const bankSprite = new PIXI.Sprite();
    assets.assignTexture(bankSprite, assets.bank);
    bankSprite.scale.set(0.2);
    bankSprite.anchor.x = 0.5;
    bankSprite.anchor.y = 0.5;
    bankSprite.x = 45;
    bankSprite.y = 45;
    bankContainer.scale.set(bankScale);
    bankContainer.x = canvas.getWidth() - 20 - 90 * bankScale;
    bankContainer.y = WINDOW_HEIGHT * WINDOW_SCALE + container.y + bankGap;
    bankContainer.zIndex = 900;
    bankContainer.interactive = true;
    bankContainer.cursor = "pointer";
    bankContainer.on("pointerdown", () => trade.toggleTradeWindow());
    bankContainer.addChild(bankSprite);
    canvas.app.stage.addChild(bankContainer);

    canvas.app.slowTicker.add(() => {
        if (!lastKnownStates || !container) return;

        for (const state of lastKnownStates) {
            const avatar = players[state.Order]?.avatar;

            if (!state.HasPendingAction || avatar.alpha < 0.9) {
                if (avatar.dirty) {
                    avatar.dirty = false;
                    canvas.app.markClean(avatar);
                }
                continue;
            }

            (<number>avatar.tint) -= 0x111111;
            if (<number>avatar.tint < 0x444444) {
                avatar.tint = 0xffffff;
            }

            canvas.app.renderRecursive(avatar);

            if (!avatar.dirty) {
                avatar.dirty = true;
                canvas.app.markDirty(avatar);
            }
        }
    });
}

/**
 * Invalidate the cache of player list
 */
function rerender() {
    canvas.app.markDirty();
}

/**
 * Render the player list and game state
 * @param gs Game state
 * @param commandHub Command hub
 */
export function renderGameState(gs: GameState, commandHub: CommandHub) {
    const states = gs.PlayerStates;
    lastKnownStates = states;

    if (lastKnownGameState) {
        // Chime cause its your turn
        if (
            gs.CurrentPlayerOrder == getThisPlayerOrder() &&
            lastKnownGameState.CurrentPlayerOrder != getThisPlayerOrder()
        ) {
            sound.play("soundRing");
        }

        // Close boxes if its no longer your turn
        if (
            gs.CurrentPlayerOrder != getThisPlayerOrder() &&
            lastKnownGameState.CurrentPlayerOrder == getThisPlayerOrder()
        ) {
            if (buttons.buttons.improveBox) {
                buttons.buttons.improveBox.container.visible = false;
            }
            if (buttons.buttons.knightBox) {
                buttons.buttons.knightBox.container.visible = false;
            }
        }
    }
    lastKnownGameState = gs;

    if (!container || container.destroyed) {
        intialize(commandHub);
    }

    states.forEach((state) => {
        // Clear pending action if not found
        if (state.Order === getThisPlayerOrder()) {
            if (!state.HasPendingAction) {
                actions.resetPendingAction();
            }
        }

        // Initialize state sprite
        if (!players[state.Order]) {
            players[state.Order] = {} as any;
            const spriteset = players[state.Order];

            const offset = state.Order * 80;

            {
                const g = new PIXI.Graphics();
                g.beginFill(0xaaaaaa);
                g.alpha = 0.5;
                g.drawRect(0, 8 + offset, WINDOW_WIDTH - 2, 79);
                g.endFill();
                container.addChild(g);
                spriteset.bg = g;
                g.visible = false;
            }

            spriteset.avatar = getPlayerAvatarSprite(state.Order, rerender);
            spriteset.avatar.x = 17;
            spriteset.avatar.y = 17 + offset;
            spriteset.avatar.on("pointerdown", (e) =>
                playerClickEvent?.(e, state.Order),
            );
            container.addChild(spriteset.avatar);

            const createText = (
                x: number,
                y: number,
                icon: assets.ICON,
                title: string,
            ) => {
                const imgc = new PIXI.Container();
                imgc.interactive = true;
                imgc.x = x;
                imgc.y = y + offset;
                new windows.TooltipHandler(imgc, title);
                container.addChild(imgc);

                const img = new PIXI.Sprite();
                assets.assignTexture(img, assets.icons[icon]);
                img.scale.set(0.09);
                img.anchor.y = 0.5;
                imgc.addChild(img);

                const text = new PIXI.Text(``, {
                    fontFamily: FONT_DISPLAY,
                    fontSize: 15,
                    fontWeight: "600",
                    fill: 0x0f2342,
                    align: "left",
                });
                text.x = 25;
                text.anchor.y = 0.5;
                text.y = 1;
                imgc.addChild(text);
                return { img, text };
            };

            // User name
            spriteset.name = new PIXI.Text(state.Username, {
                fontFamily: FONT_DISPLAY,
                fontSize: 13.5,
                fill: 0x0f2342,
                align: "left",
                fontWeight: "600",
            });
            spriteset.name.x = 72;
            spriteset.name.y = 12 + offset;
            container.addChild(spriteset.name);

            // Bot identifier
            spriteset.bot = new PIXI.Sprite();
            assets.assignTexture(spriteset.bot, assets.bot);
            spriteset.bot.scale.set(0.13);
            spriteset.bot.anchor.y = 0.5;
            spriteset.bot.x = spriteset.name.x + spriteset.name.width + 4;
            spriteset.bot.y = spriteset.name.y + spriteset.name.height / 2;
            spriteset.bot.visible = false;
            container.addChild(spriteset.bot);

            const baseX = -5;
            spriteset.victoryPoint = createText(
                baseX + 75,
                40,
                assets.ICON.VP,
                "Current number of victory points of the player",
            );
            spriteset.road = createText(
                baseX + 135,
                40,
                assets.ICON.ROAD,
                "Length of the longest road of this player",
            );
            spriteset.knights = createText(
                baseX + 190,
                40,
                assets.ICON.KNIGHT,
                "Active number of Warriors with allegiance to this player",
            );
            spriteset.cards = createText(
                baseX + 72,
                66,
                assets.ICON.CARDS,
                "Number of resource cards this player currently holds",
            );
            spriteset.dcard = createText(
                baseX + 134,
                66,
                assets.ICON.DCARD,
                "Number of action cards this player currently holds",
            );

            // City improvements
            if (settings.Mode == GameMode.CitiesAndKnights) {
                const p = players[state.Order];
                p.improvements = {};

                let j = 0;
                for (const t of [
                    [CardType.Paper, 0x00aa00],
                    [CardType.Cloth, 0xf7c12a],
                    [CardType.Coin, 0x0000aa],
                ]) {
                    p.improvements[t[0]] = [];

                    for (let i = 0; i < 5; i++) {
                        const g = new PIXI.Graphics()
                            .beginFill(t[1])
                            .drawRoundedRect(0, 0, 6, 6, 1)
                            .endFill();
                        const tex = canvas.app.generateRenderTexture(g);

                        const s = new PIXI.Sprite(tex);
                        s.x = baseX + 188 + 8 * i;
                        s.y = 8 * j + 56 + offset;
                        container.addChild(s);
                        s.alpha = 0.15;

                        p.improvements[t[0]].push(s);
                    }

                    j++;
                }
            }
        }

        const vp =
            getThisPlayerOrder() == state.Order
                ? Math.max(lastKnownSecretVictoryPoints, state.VictoryPoints)
                : state.VictoryPoints;

        const p = players[state.Order];
        p.victoryPoint.text.text = `${vp}`;
        p.road.text.text = `${state.LongestRoad}`;
        p.knights.text.text = `${state.Knights}`;
        p.cards.text.text = `${state.NumCards}`;
        p.dcard.text.text = `${state.NumDevelopmentCards}`;
        p.bg.visible = state.Current;
        p.bot.visible = !!state.IsBot;

        // Highlight extra points
        if (state.HasLongestRoad) {
            p.road.img.tint = 0xc99200;
            p.road.text.style.fill = 0xc99200;
        } else {
            p.road.img.tint = 0x000000;
            p.road.text.style.fill = 0x000000;
        }

        // Highlight extra points / most active knights
        if (state.HasLargestArmy) {
            p.knights.img.tint = 0xc99200;
            p.knights.text.style.fill = 0xc99200;
        } else {
            p.knights.img.tint = 0x000000;
            p.knights.text.style.fill = 0x000000;
        }

        // Highlight too many cards
        if (state.NumCards > state.DiscardLimit) {
            p.cards.img.tint = 0xdd0000;
            p.cards.text.style.fill = 0xdd0000;
        } else {
            p.cards.img.tint = 0x000000;
            p.cards.text.style.fill = 0x000000;
        }

        if (settings.Mode == GameMode.CitiesAndKnights) {
            Object.keys(state.Improvements).forEach((k) => {
                if (p.improvements[Number(k)]) {
                    for (let i = 0; i < state.Improvements[Number(k)]!; i++) {
                        p.improvements[Number(k)][i].alpha = 1;
                    }
                }

                if (state.Order == getThisPlayerOrder()) {
                    const ib = buttons.buttons.improveBox!;
                    let key: keyof typeof ib;
                    switch (Number(k)) {
                        case CardType.Paper:
                            key = "paper";
                            break;
                        case CardType.Cloth:
                            key = "cloth";
                            break;
                        case CardType.Coin:
                            key = "coin";
                            break;
                        default:
                            key = "paper";
                    }
                    const buttonSprite = <buttons.ButtonSprite>(
                        buttons.buttons.improveBox![key]
                    );
                    buttonSprite.tooltip!.setCards(
                        new Array(
                            (state.Improvements[Number(k)] ?? 0) + 1,
                        ).fill(Number(k)),
                    );
                }
            });
        }

        if (!state.HasPendingAction) {
            players[state.Order].avatar.tint = 0xffffff;
        }
    });

    renderTimers(); // implicitly calls rerender
    renderBarbarian(gs);
}

/**
 * Show a pending action for this player
 * @param action Action to render
 */
export function showPendingAction(action?: Partial<PlayerAction>) {
    canvas.app.markDirty();
    pendingActionText.text = action?.Message || "";
    pendingActionContainer.visible = Boolean(action?.Message);
    pendingActionCancel.visible = Boolean(action?.CanCancel);

    if (
        action &&
        !currentPendingAction &&
        lastKnownStates &&
        !lastKnownStates[getThisPlayerOrder()]?.Current
    ) {
        sound.play("soundRing");
    }

    currentPendingAction = action;
}

type PlayerClickEvent = (event: any, order: number) => void;
let playerClickEvent: PlayerClickEvent | null = null;

/**
 * Set the event handler for when a player avatar is clicked
 * @param e Click event
 */
export function setPlayerClickEvent(e: PlayerClickEvent | null) {
    playerClickEvent = e;
}

/**
 * Highlight players to click on
 * @param boolmatrix boolean matrix of player clickability
 */
export function highlightPlayers(boolmatrix?: boolean[]) {
    canvas.app.markDirty();
    for (let i = 0; i < (boolmatrix?.length ?? players.length); i++) {
        if (!players[i]?.avatar) {
            continue;
        }

        players[i].avatar.alpha = boolmatrix?.[i] ?? true ? 1 : 0.5;
        players[i].avatar.tint = boolmatrix?.[i] ?? true ? 0xffffff : 0x333333;
        players[i].avatar.cursor = Boolean(boolmatrix?.[i])
            ? "pointer"
            : "default";
        players[i].avatar.interactive = Boolean(boolmatrix?.[i]);
    }
    rerender();
}

const AVATAR_COLOR_PALETTES: Record<
    string,
    { hex: number; light: number; dark: number }
> = {
    red: { hex: 0xe53935, light: 0xffcdd2, dark: 0x991b1b },
    blue: { hex: 0x1e88e5, light: 0xbbdefb, dark: 0x0d47a1 },
    green: { hex: 0x2e9e47, light: 0xc8e6c9, dark: 0x1b5e20 },
    yellow: { hex: 0xf5c400, light: 0xfff5b8, dark: 0x8c6d00 },
    plum: { hex: 0xc218c7, light: 0xf3c6f5, dark: 0x6b0f70 },
    cyan: { hex: 0x00b8cc, light: 0xb2f0f7, dark: 0x005b6b },
    white: { hex: 0xe2e8f0, light: 0xf8fafc, dark: 0x64748b },
    black: { hex: 0x334155, light: 0xcbd5e1, dark: 0x0f172a },
};

type TrackedEye = {
    avatar: PIXI.Sprite;
    pupil: PIXI.Graphics;
    spec: AvatarEyeSpec;
    maxOffset: number;
};

let trackedEyes: TrackedEye[] = [];
let eyeTrackerAttached = false;
let eyeTrackerRaf = 0;
let lastPointerClientX = 0;
let lastPointerClientY = 0;

function buildPupilGraphic(spec: AvatarEyeSpec): PIXI.Graphics {
    const g = new PIXI.Graphics();
    const pr = Math.max(3.2, spec.r * 0.48);

    if (spec.style === "sharingan") {
        g.lineStyle({ color: 0x1e1b18, width: 2 });
        g.beginFill(spec.iris ?? 0xdc2626);
        g.drawCircle(0, 0, pr * 1.08);
        g.endFill();
        g.lineStyle(0);
        g.beginFill(0x1e1b18);
        g.drawCircle(0, 0, pr * 0.36);
        for (let i = 0; i < 3; i++) {
            const a = (i * Math.PI * 2) / 3 - Math.PI / 2;
            g.drawCircle(
                Math.cos(a) * pr * 0.65,
                Math.sin(a) * pr * 0.65,
                Math.max(1.4, pr * 0.17),
            );
        }
        g.endFill();
        return g;
    }

    if (spec.style === "rinnegan") {
        g.lineStyle({ color: 0x4b3a62, width: 2 });
        g.beginFill(spec.iris ?? 0xc4b5fd);
        g.drawCircle(0, 0, pr * 1.15);
        g.endFill();
        g.drawCircle(0, 0, pr * 0.68);
        g.lineStyle(0);
        g.beginFill(0x1e1b18);
        g.drawCircle(0, 0, pr * 0.3);
        g.endFill();
        return g;
    }

    if (spec.style === "slit") {
        g.lineStyle({ color: 0x1e1b18, width: 1.8 });
        g.beginFill(spec.iris ?? 0xef4444);
        g.drawCircle(0, 0, pr * 1.05);
        g.endFill();
        g.lineStyle(0);
        g.beginFill(0x1e1b18);
        g.drawEllipse(0, 0, Math.max(1.8, pr * 0.24), pr * 0.78);
        g.endFill();
        return g;
    }

    if (spec.iris !== undefined) {
        g.lineStyle({ color: 0x1e1b18, width: 1.8 });
        g.beginFill(spec.iris);
        g.drawCircle(0, 0, pr * 1.05);
        g.endFill();
        g.lineStyle(0);
        g.beginFill(0x1e1b18);
        g.drawCircle(0, 0, pr * 0.48);
        g.endFill();
        g.beginFill(0xffffff, 0.9);
        g.drawCircle(-pr * 0.28, -pr * 0.28, Math.max(1.2, pr * 0.2));
        g.endFill();
        return g;
    }

    g.beginFill(0x1e1b18);
    g.drawCircle(0, 0, pr * 0.88);
    g.endFill();
    return g;
}

const MEEPLE_OFFSET_Y = -42;

function updateTrackedEyes() {
    eyeTrackerRaf = 0;
    const view = canvas.app?.view as HTMLCanvasElement | undefined;
    if (!view?.getBoundingClientRect || trackedEyes.length === 0) return;

    const rect = view.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return;
    const mx =
        ((lastPointerClientX - rect.left) / rect.width) * canvas.getWidth();
    const my =
        ((lastPointerClientY - rect.top) / rect.height) * canvas.getHeight();

    let changed = false;
    trackedEyes = trackedEyes.filter(
        (e) => !e.avatar.destroyed && !e.pupil.destroyed,
    );

    for (const item of trackedEyes) {
        if (!item.avatar.worldVisible) continue;
        const pos = item.avatar.getGlobalPosition();
        const scaleX = item.avatar.worldTransform.a || 0.1;
        const scaleY = item.avatar.worldTransform.d || 0.1;
        // Compute gaze from the center of the meeple's head so both eyes track symmetrically in parallel
        const headGlobalX = pos.x + 200 * scaleX;
        const headGlobalY = pos.y + (215 + MEEPLE_OFFSET_Y) * scaleY;

        const dx = mx - headGlobalX;
        const dy = my - headGlobalY;
        const dist = Math.hypot(dx, dy);
        const angle = Math.atan2(dy, dx);
        const pull = Math.min(1, dist / 45) * item.maxOffset;

        const nextX = item.spec.x + Math.cos(angle) * pull;
        const nextY = item.spec.y + MEEPLE_OFFSET_Y + Math.sin(angle) * pull;
        if (
            Math.abs(item.pupil.x - nextX) > 0.25 ||
            Math.abs(item.pupil.y - nextY) > 0.25
        ) {
            item.pupil.x = nextX;
            item.pupil.y = nextY;
            changed = true;
        }
    }

    if (changed) {
        canvas.app.markDirty();
    }
}

function ensureEyeTracker() {
    if (eyeTrackerAttached || typeof window === "undefined") return;
    eyeTrackerAttached = true;
    window.addEventListener(
        "pointermove",
        (e) => {
            lastPointerClientX = e.clientX;
            lastPointerClientY = e.clientY;
            if (!eyeTrackerRaf && trackedEyes.length > 0) {
                eyeTrackerRaf = window.requestAnimationFrame(updateTrackedEyes);
            }
        },
        { passive: true },
    );
}

function getUniqueAvatarCharacter(order: number): string {
    const total = ANIME_MEEPLE_AVATARS.length;
    const used = new Set<number>();
    let chosen = 0;

    for (let i = 0; i <= order; i++) {
        const randInt = lastKnownStates?.[i]?.RandInt ?? 10;
        let idx = Math.abs(randInt + i * 7) % total;
        while (used.has(idx)) {
            idx = (idx + 1) % total;
        }
        used.add(idx);
        chosen = idx;
    }

    return ANIME_MEEPLE_AVATARS[chosen];
}

/**
 * Get the avatar image for a player
 * @param order player order
 * @param rendered callback after image is rendered
 */
export function getPlayerAvatarSprite(order: number, rendered?: () => void) {
    const button: InitializableSprite = new PIXI.Sprite();
    const color = lastKnownStates ? lastKnownStates[order].Color : "black";
    const cstr = hexToUrlString(color);
    const palette =
        AVATAR_COLOR_PALETTES[cstr] ?? AVATAR_COLOR_PALETTES.black;

    const character = getUniqueAvatarCharacter(order);

    PIXI.Texture.fromURL(`/assets/avatars/meeples/${character}.png?v=4`).then(
        (t) => {
            if (button.destroyed) return;
            t.baseTexture.mipmap = PIXI.MIPMAP_MODES.ON;

            // Composite tinted player-color card + meeple PNG + matching dark border
            const card = new PIXI.Container();
            const content = new PIXI.Container();

            const mask = new PIXI.Graphics();
            mask.beginFill(0xffffff);
            mask.drawRoundedRect(0, 0, 400, 600, 36);
            mask.endFill();
            content.mask = mask;
            card.addChild(mask);

            const bg = new PIXI.Graphics();
            bg.beginFill(palette.light, 1);
            bg.drawRect(0, 0, 400, 600);
            bg.endFill();
            bg.beginFill(0xffffff, 0.58);
            bg.drawCircle(200, 275, 160);
            bg.endFill();
            bg.beginFill(palette.hex, 0.22);
            bg.moveTo(0, 490);
            bg.quadraticCurveTo(200, 450, 400, 490);
            bg.lineTo(400, 600);
            bg.lineTo(0, 600);
            bg.closePath();
            bg.endFill();
            content.addChild(bg);

            const meeple = new PIXI.Sprite(t);
            meeple.width = 400;
            meeple.height = 600;
            meeple.y = MEEPLE_OFFSET_Y;
            content.addChild(meeple);
            card.addChild(content);

            const border = new PIXI.Graphics();
            border.lineStyle({ color: palette.dark, width: 18 });
            border.drawRoundedRect(9, 9, 382, 582, 30);
            card.addChild(border);

            button.texture = canvas.app.generateRenderTexture(card);
            button.texture.baseTexture.mipmap = PIXI.MIPMAP_MODES.ON;
            card.destroy({ children: true });

            // Add live mouse-tracking googly pupils for every eye on this meeple
            const specs = AVATAR_EYES[character] ?? [];
            for (const spec of specs) {
                const pupil = buildPupilGraphic(spec);
                pupil.x = spec.x;
                pupil.y = spec.y + MEEPLE_OFFSET_Y;
                button.addChild(pupil);
                trackedEyes.push({
                    avatar: button,
                    pupil,
                    spec,
                    maxOffset: Math.max(2, spec.r * 0.42),
                });
            }
            ensureEyeTracker();

            // set scale and flags
            button.scale.set(0.1);
            button.initialized = true;
            canvas.app.markDirty();
            rendered?.();
        },
    );
    return button;
}

/** Animation from tiles to hand */
let pendingCardMoves: CardMoveInfo[] = [];

/**
 * Add pending animation moves for cards
 * @param moves list of move infos
 */
export function addPendingCardMoves(moves: CardMoveInfo[]) {
    if (!moves) return;

    const gainSprites: anim.TranslatableSprite[] = [];

    for (const m of moves) {
        if (!m || m.CardType < 0) continue;

        if (m.GainerOrder === getThisPlayerOrder()) {
            pendingCardMoves.push(m);
            continue;
        }

        for (let i = 0; i < m.Quantity; i++) {
            const gainSprite: anim.TranslatableSprite = new PIXI.Sprite();
            gainSprites.push(gainSprite);

            hand.getCardTexture(m.CardType, gainSprite);

            let avatar: PIXI.Container;
            if (m.GainerOrder >= 0) {
                avatar = players[m.GainerOrder].avatar;
            } else {
                avatar = bankContainer;
            }

            if (avatar) {
                const pos = avatar.getGlobalPosition();
                gainSprite.targetX = pos.x;
                gainSprite.targetY = pos.y;
            }

            let source: PIXI.Container | undefined;

            if (m.Tile) {
                source =
                    board.getBoard().tiles[board.coordStr(m.Tile.Center)]
                        .sprite!;
            } else if (m.GiverOrder == getThisPlayerOrder()) {
                const card = hand.handWindow!.cardSprites[m.CardType][0];
                source = card!;
            } else if (m.GiverOrder >= 0) {
                const player = players[m.GiverOrder]?.avatar;
                if (player) {
                    source = player;
                }
            } else {
                source = bankContainer;
            }

            if (source) {
                const sourcePos = source.getGlobalPosition();
                gainSprite.x = sourcePos.x;
                gainSprite.y = sourcePos.y;
            }

            // Trickery to capture context inside for loop
            gainSprite.pauseAnim = true;
            setTimerForCardAnim(
                source,
                ((gs: any) => () => {
                    gs.pauseAnim = false;
                })(gainSprite),
            );

            canvas.app.stage.addChild(gainSprite);
        }
    }

    anim.requestTranslationAnimation(gainSprites, 6, (sprite) => {
        if (sprite) {
            if (!sprite.destroyed) {
                sprite.destroy({ children: true });
            }
        } else {
            gainSprites.forEach((s) => {
                if (s && !s.destroyed) {
                    s.destroy({ children: true });
                }
            });
        }
        canvas.app.markDirty();
    });
}

/**
 * Get the pending card moves
 */
export function getPendingCardMoves() {
    return pendingCardMoves;
}

/**
 * Decrement the pending card moves for this type by one.
 * If there are no more moves, remove the card from the pending moves.
 * @param g card move info
 */
export function deductPendingCardMoves(g: CardMoveInfo) {
    g.Quantity--;
    if (g.Quantity <= 0) {
        pendingCardMoves.splice(pendingCardMoves.indexOf(g), 1);
    }
}

/**
 * Set a timer increasing for a source to separate cards
 * @param source Source of the card
 * @param callback Set pause anim to false in the callback
 * @returns void
 */
export function setTimerForCardAnim(source: any, callback: () => void) {
    if (!source) return callback();

    const s = <{ sourceAnimCount: number }>source;

    if (s.sourceAnimCount === undefined) {
        s.sourceAnimCount = 0;
    }

    s.sourceAnimCount++;

    window.setTimeout(() => {
        s.sourceAnimCount--;
        callback();
    }, s.sourceAnimCount * 75);
}

// If something doesn't go right, clear every 2 seconds
window.setInterval(() => {
    pendingCardMoves = [];
}, 2000);

// Timer values
let timerOverlays: PIXI.Container[] = [];

/**
 * Render the timer overlay for each avatar
 */
export function renderTimers() {
    if (!lastKnownStates || !container || container.destroyed) return;

    // Destroy with { children: true } so the child PIXI.Text is also destroyed.
    // Text.destroy() frees its WebGL texture + backing canvas; without this the
    // per-second timer text leaked a texture+canvas for every active player,
    // growing to gigabytes over long games.
    timerOverlays.forEach((s) =>
        s && !s.destroyed ? s.destroy({ children: true }) : undefined,
    );
    timerOverlays = [];

    for (const s of lastKnownStates) {
        const spriteset = players[s.Order];
        if (!spriteset?.avatar?.initialized) continue;

        if (s.TimeLeft > 0) {
            s.TimeLeft -= 1;
        } else {
            continue;
        }

        const time = s.TimeLeft;
        const minutes = Math.floor(time / 60);
        const seconds = time % 60;
        const timeString = `${minutes}:${seconds < 10 ? "0" : ""}${seconds}`;

        const text = new PIXI.Text(timeString, {
            fontFamily: FONT_DISPLAY,
            fontSize: 118,
            fontWeight: "700",
            fill: 0xffffff,
        });
        text.anchor.x = 0.5;
        text.anchor.y = 1;
        text.x = 200;
        text.y = 600;
        text.zIndex = 100;

        const g = new PIXI.Graphics()
            .beginFill(0x000000, 0.6)
            .drawRoundedRect(0, text.y - text.height, 400, text.height, 40)
            .endFill();
        g.addChild(text);
        spriteset.avatar.addChild(g);
        timerOverlays.push(g);
    }

    rerender();
    canvas.app.markDirty();
}
window.setInterval(renderTimers, 1000);

/**
 * Store the victory points of the current player.
 * These may be hidden from other players in basic complexity.
 * @param vp Victory points
 */
export function setLastKnownSecretVictoryPoints(vp: number) {
    lastKnownSecretVictoryPoints = vp;
}

/**
 * Render the barbarian sprites
 * @param gs Game state
 */
function renderBarbarian(gs: GameState) {
    if (gs.BarbarianPosition === -1) {
        return;
    }

    if (!barbarianContainer || barbarianContainer.destroyed) {
        barbarianContainer = new PIXI.Container();
        canvas.app.stage.addChild(barbarianContainer);

        const trackSprite = new PIXI.Sprite();
        assets.assignTexture(trackSprite, assets.barbarianTrack);
        barbarianContainer.x = 20;
        barbarianContainer.y = 60;
        barbarianContainer.addChild(trackSprite);
        trackSprite.scale.set(60 / trackSprite.width);

        barbarianSprite = new PIXI.Container();
        const shipSprite = new PIXI.Sprite();
        assets.assignTexture(shipSprite, assets.barbarianShip);
        shipSprite.scale.set(0.28);
        barbarianSprite.addChild(shipSprite);
        barbarianSprite.x = 30;
        barbarianSprite.pivot.x = shipSprite.width / 2;
        barbarianSprite.pivot.y = shipSprite.height / 2;
        barbarianContainer.addChild(barbarianSprite);
    }

    barbarianSprite.targetY = (1030 - 70 - gs.BarbarianPosition * 126) * 0.33;
    anim.requestTranslationAnimation([barbarianSprite]);

    if (barbarianStrength && !barbarianStrength.destroyed) {
        barbarianStrength?.destroy({
            children: true,
            texture: true,
            baseTexture: true,
        });
        barbarianKnights?.destroy({
            children: true,
            texture: true,
            baseTexture: true,
        });
    }

    {
        const style = new PIXI.TextStyle({
            fontFamily: FONT_DISPLAY,
            fontSize: 13,
            fontWeight: "700",
            fill: 0xffffff,
            align: "center",
        });

        {
            // Barbarian strength
            barbarianStrength = new PIXI.Sprite();
            barbarianStrength.x = 58;
            barbarianStrength.y = 17;

            const text = new PIXI.Text(`${gs.BarbarianStrength}`, style);
            barbarianStrength.addChild(text);
            text.x = 10;
            text.y = 10;
            text.anchor.x = 0.5;
            text.anchor.y = 0.5;

            const g = new PIXI.Graphics()
                .beginFill(0x444444)
                .drawRoundedRect(0, 0, 20, 20, 4)
                .endFill();
            barbarianStrength.texture = canvas.app.generateRenderTexture(g);
            barbarianSprite.addChild(barbarianStrength);
        }

        {
            // Barbarian knights
            barbarianKnights = new PIXI.Sprite();
            barbarianKnights.x = 82;
            barbarianKnights.y = 17;

            const text = new PIXI.Text(`${gs.BarbarianKnights}`, style);
            barbarianKnights.addChild(text);
            text.x = 10;
            text.y = 10;
            text.anchor.x = 0.5;
            text.anchor.y = 0.5;

            const g = new PIXI.Graphics()
                .beginFill(
                    gs.BarbarianKnights < gs.BarbarianStrength
                        ? 0xaa0000
                        : 0x00aa00,
                )
                .drawRoundedRect(0, 0, 20, 20, 4)
                .endFill();
            barbarianKnights.texture = canvas.app.generateRenderTexture(g);
            barbarianSprite.addChild(barbarianKnights);
        }
    }
}

/**
 * Spectator sprite set
 */
let spectators: {
    container: PIXI.Container;
    icon: PIXI.Sprite;
    text: PIXI.Text;
    tooltip: windows.TooltipHandler;
};

/**
 * Render the spectators icon and tooltip
 * @param list List of spectator usernames
 */
export function renderSpectators(list: string[]) {
    if (!spectators || spectators.icon.destroyed) {
        const container = new PIXI.Container();
        spectators = {
            container: container,
            icon: new PIXI.Sprite(),
            text: new PIXI.Text(
                "",
                new PIXI.TextStyle({
                    fontFamily: FONT_DISPLAY,
                    fontSize: 19,
                    fontWeight: "600",
                    fill: 0x0f2342,
                }),
            ),
            tooltip: new windows.TooltipHandler(container, ""),
        };

        assets.assignTexture(spectators.icon, assets.spectate);
        spectators.icon.scale.set(0.3);
        spectators.icon.y = 6;
        spectators.text.x = 35;

        container.addChild(spectators.icon);
        container.addChild(spectators.text);
        container.x = 60;
        container.y = 20;
        container.zIndex = 1;
        container.interactive = true;
        canvas.app.stage.addChild(container);
    }

    spectators.container.visible = list.length > 0;
    spectators.text.text = String(list.length);
    spectators.tooltip.message = `${list.join(", ")} ${
        list.length > 1 ? "are" : "is"
    } spectating`;
    spectators.tooltip.hide();
    canvas.app.markDirty();
}
