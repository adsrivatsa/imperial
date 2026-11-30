import * as PIXI from "pixi.js";
import * as canvas from "./canvas";
import { FONT_DISPLAY } from "./fonts";
import * as windows from "./windows";
import { ButtonType } from "./buttons";
import { sound } from "@pixi/sound";
import type { StaticImageData } from "next/image";

export function getCachedTexture(s: StaticImageData) {
    const cached = PIXI.utils.TextureCache[s.src];
    if (cached?.valid) {
        return cached;
    }
    return undefined;
}

export async function getTexture(s: StaticImageData) {
    const cached = getCachedTexture(s);
    if (cached) {
        return cached;
    }

    return await PIXI.Texture.fromURL(s.src);
}

export function assignTexture(
    sprite: PIXI.Sprite,
    s: StaticImageData,
    done?: () => void,
) {
    let dummyTex: PIXI.RenderTexture | undefined;
    let blurTex: PIXI.Texture | undefined;

    const cleanupTempTextures = () => {
        if (dummyTex) {
            dummyTex.destroy(true);
            dummyTex = undefined;
        }
        if (blurTex) {
            blurTex.destroy(true);
            blurTex = undefined;
        }
    };

    // Helper to set texture
    const setTexture = (tex: PIXI.Texture) => {
        if (sprite.destroyed) {
            cleanupTempTextures();
            return;
        }
        sprite.texture = tex;
        cleanupTempTextures();
        canvas.app.markDirty();
        let node: PIXI.Container = sprite;
        while (node) {
            if (node.cacheAsBitmap) {
                canvas.app.invalidateBitmapCache(node);
            }
            node = node.parent;
        }
        done?.();
    };

    const cached = getCachedTexture(s);
    if (cached) {
        return setTexture(cached);
    }

    // Create dummy
    const g = new PIXI.Graphics();
    g.beginFill(0xffffff, 0.1);
    g.drawRect(0, 0, s.width, s.height);
    dummyTex = canvas.app.generateRenderTexture(g);
    sprite.texture = dummyTex;

    let fullLoaded = false;
    if (s.blurDataURL?.startsWith("data:")) {
        PIXI.Texture.fromURL(s.blurDataURL, {
            width: s.width,
            height: s.height,
        }).then((tex) => {
            if (fullLoaded || sprite.destroyed) {
                tex.destroy(true);
                return;
            }
            sprite.texture = tex;
            if (dummyTex) {
                dummyTex.destroy(true);
                dummyTex = undefined;
            }
            blurTex = tex;
            canvas.app.markDirty();
        });
    }

    // Request texture
    getTexture(s).then((tex) => {
        fullLoaded = true;
        setTexture(tex);
    });
}

/************************* Tile Textures *******************************/
import tileTex0 from "../public/assets/tile-tex/0.png";
import tileTex1 from "../public/assets/tile-tex/1.png";
import tileTex2 from "../public/assets/tile-tex/2.png";
import tileTex3 from "../public/assets/tile-tex/3.png";
import tileTex4 from "../public/assets/tile-tex/4.png";
import tileTex5 from "../public/assets/tile-tex/5.png";
import tileTex21 from "../public/assets/tile-tex/21.png";
import tileTexFog from "../public/assets/tile-tex/fog.svg";

export enum TILE_TEX {
    FOG = 114,
}
export const tileTex: { [key: number]: StaticImageData } = {
    0: tileTex0,
    1: tileTex1,
    2: tileTex2,
    3: tileTex3,
    4: tileTex4,
    5: tileTex5,
    21: tileTex21,
};
tileTex[TILE_TEX.FOG] = tileTexFog;

/************************* Roads *******************************/
import roadBeach from "../public/assets/tile-tex/beach.png";
import roadRoad from "../public/assets/tile-tex/road.png";
import roadIslandR from "../public/assets/tile-tex/island-r.png";
import roadIslandL from "../public/assets/tile-tex/island-l.png";
import roadRed from "../public/assets/tile-tex/road-red.svg";
import roadBlue from "../public/assets/tile-tex/road-blue.svg";
import roadGreen from "../public/assets/tile-tex/road-green.svg";
import roadYellow from "../public/assets/tile-tex/road-yellow.svg";
import roadPlum from "../public/assets/tile-tex/road-plum.svg";
import roadCyan from "../public/assets/tile-tex/road-cyan.svg";
import roadWhite from "../public/assets/tile-tex/road-white.svg";
import roadBlack from "../public/assets/tile-tex/road-black.svg";

export enum ROAD {
    ROAD = "road",
    ISLAND_R = "island_r",
    ISLAND_L = "island_l",
    BEACH = "beach",
}
export const road: { [key: string | ROAD]: StaticImageData } = {
    red: roadRed,
    blue: roadBlue,
    green: roadGreen,
    yellow: roadYellow,
    plum: roadPlum,
    cyan: roadCyan,
    white: roadWhite,
    black: roadBlack,
};
road[ROAD.BEACH] = roadBeach;
road[ROAD.ROAD] = roadRoad;
road[ROAD.ISLAND_R] = roadIslandR;
road[ROAD.ISLAND_L] = roadIslandL;

/******************** House *******************************************/

import houseRed from "../public/assets/house/house-red.svg";
import houseBlue from "../public/assets/house/house-blue.svg";
import houseGreen from "../public/assets/house/house-green.svg";
import houseYellow from "../public/assets/house/house-yellow.svg";
import housePlum from "../public/assets/house/house-plum.svg";
import houseCyan from "../public/assets/house/house-cyan.svg";
import houseWhite from "../public/assets/house/house-white.svg";
import houseBlack from "../public/assets/house/house-black.svg";

export const house: { [key: string]: StaticImageData } = {
    red: houseRed,
    blue: houseBlue,
    green: houseGreen,
    yellow: houseYellow,
    plum: housePlum,
    cyan: houseCyan,
    white: houseWhite,
    black: houseBlack,
};

/******************** City *******************************************/

import cityRed from "../public/assets/city/city-red.svg";
import cityBlue from "../public/assets/city/city-blue.svg";
import cityGreen from "../public/assets/city/city-green.svg";
import cityYellow from "../public/assets/city/city-yellow.svg";
import cityPlum from "../public/assets/city/city-plum.svg";
import cityCyan from "../public/assets/city/city-cyan.svg";
import cityWhite from "../public/assets/city/city-white.svg";
import cityBlack from "../public/assets/city/city-black.svg";

export const city: { [key: string]: StaticImageData } = {
    red: cityRed,
    blue: cityBlue,
    green: cityGreen,
    yellow: cityYellow,
    plum: cityPlum,
    cyan: cityCyan,
    white: cityWhite,
    black: cityBlack,
};

/******************** Knight *******************************************/

import knight1Red from "../public/assets/knight/1-red.svg";
import knight1Blue from "../public/assets/knight/1-blue.svg";
import knight1Green from "../public/assets/knight/1-green.svg";
import knight1Yellow from "../public/assets/knight/1-yellow.svg";
import knight1Plum from "../public/assets/knight/1-plum.svg";
import knight1Cyan from "../public/assets/knight/1-cyan.svg";
import knight1White from "../public/assets/knight/1-white.svg";
import knight1Black from "../public/assets/knight/1-black.svg";
import knight2Red from "../public/assets/knight/2-red.svg";
import knight2Blue from "../public/assets/knight/2-blue.svg";
import knight2Green from "../public/assets/knight/2-green.svg";
import knight2Yellow from "../public/assets/knight/2-yellow.svg";
import knight2Plum from "../public/assets/knight/2-plum.svg";
import knight2Cyan from "../public/assets/knight/2-cyan.svg";
import knight2White from "../public/assets/knight/2-white.svg";
import knight2Black from "../public/assets/knight/2-black.svg";
import knight3Red from "../public/assets/knight/3-red.svg";
import knight3Blue from "../public/assets/knight/3-blue.svg";
import knight3Green from "../public/assets/knight/3-green.svg";
import knight3Yellow from "../public/assets/knight/3-yellow.svg";
import knight3Plum from "../public/assets/knight/3-plum.svg";
import knight3Cyan from "../public/assets/knight/3-cyan.svg";
import knight3White from "../public/assets/knight/3-white.svg";
import knight3Black from "../public/assets/knight/3-black.svg";

import knightDisabledS from "../public/assets/knight/disabled.svg";
export const knightDisabled = knightDisabledS;

export const knight: { [level: number]: { [color: string]: StaticImageData } } =
    {
        1: {
            red: knight1Red,
            blue: knight1Blue,
            green: knight1Green,
            yellow: knight1Yellow,
            plum: knight1Plum,
            cyan: knight1Cyan,
            white: knight1White,
            black: knight1Black,
        },
        2: {
            red: knight2Red,
            blue: knight2Blue,
            green: knight2Green,
            yellow: knight2Yellow,
            plum: knight2Plum,
            cyan: knight2Cyan,
            white: knight2White,
            black: knight2Black,
        },
        3: {
            red: knight3Red,
            blue: knight3Blue,
            green: knight3Green,
            yellow: knight3Yellow,
            plum: knight3Plum,
            cyan: knight3Cyan,
            white: knight3White,
            black: knight3Black,
        },
    };

/******************************* Merchant *****************************/

import merchantRed from "../public/assets/merchant/red.svg";
import merchantBlue from "../public/assets/merchant/blue.svg";
import merchantGreen from "../public/assets/merchant/green.svg";
import merchantYellow from "../public/assets/merchant/yellow.svg";
import merchantPlum from "../public/assets/merchant/plum.svg";
import merchantCyan from "../public/assets/merchant/cyan.svg";
import merchantWhite from "../public/assets/merchant/white.svg";
import merchantBlack from "../public/assets/merchant/black.svg";

export const merchant: { [key: string]: StaticImageData } = {
    red: merchantRed,
    blue: merchantBlue,
    green: merchantGreen,
    yellow: merchantYellow,
    plum: merchantPlum,
    cyan: merchantCyan,
    white: merchantWhite,
    black: merchantBlack,
};

/******************************* Metropolis ***************************/

import metro6 from "../public/assets/city/m-6.svg";
import metro7 from "../public/assets/city/m-7.svg";
import metro8 from "../public/assets/city/m-8.svg";

export const metropolis: { [key: number]: StaticImageData } = {
    6: metro6,
    7: metro7,
    8: metro8,
};

/******************************* City Walls ***************************/

import wallRed from "../public/assets/city/wall-red.svg";
import wallBlue from "../public/assets/city/wall-blue.svg";
import wallGreen from "../public/assets/city/wall-green.svg";
import wallYellow from "../public/assets/city/wall-yellow.svg";
import wallPlum from "../public/assets/city/wall-plum.svg";
import wallCyan from "../public/assets/city/wall-cyan.svg";
import wallWhite from "../public/assets/city/wall-white.svg";
import wallBlack from "../public/assets/city/wall-black.svg";

export const wall: { [key: string]: StaticImageData } = {
    red: wallRed,
    blue: wallBlue,
    green: wallGreen,
    yellow: wallYellow,
    plum: wallPlum,
    cyan: wallCyan,
    white: wallWhite,
    black: wallBlack,
};

/******************************* Other ********************************/

import robberS from "../public/assets/robber.svg";
export const robber = robberS;

import bankS from "../public/assets/bank.svg";
export const bank = bankS;

import settingsS from "../public/assets/settings.svg";
export const settings = settingsS;

import botS from "../public/assets/bot.svg";
export const bot = botS;

import spectateS from "../public/assets/spectate.svg";
export const spectate = spectateS;

import seaS from "../public/assets/sea.svg";
export const sea = seaS;

import barbarianTrackS from "../public/assets/barbarian/track.svg";
export const barbarianTrack = barbarianTrackS;
import barbarianShipS from "../public/assets/barbarian/ship.svg";
export const barbarianShip = barbarianShipS;

/*************************** Number Tokens ****************************/

import num0 from "../public/assets/number-tokens/0.svg";
import num1 from "../public/assets/number-tokens/1.svg";
import num2 from "../public/assets/number-tokens/2.svg";
import num3 from "../public/assets/number-tokens/3.svg";
import num4 from "../public/assets/number-tokens/4.svg";
import num5 from "../public/assets/number-tokens/5.svg";
import num6 from "../public/assets/number-tokens/6.svg";
import num8 from "../public/assets/number-tokens/8.svg";
import num9 from "../public/assets/number-tokens/9.svg";
import num10 from "../public/assets/number-tokens/10.svg";
import num11 from "../public/assets/number-tokens/11.svg";
import num12 from "../public/assets/number-tokens/12.svg";

export const numberTokens: { [key: number]: StaticImageData } = {
    0: num0,
    1: num1,
    2: num2,
    3: num3,
    4: num4,
    5: num5,
    6: num6,
    8: num8,
    9: num9,
    10: num10,
    11: num11,
    12: num12,
};

/************************* Icons **************************************/

import iconCards from "../public/assets/icons/cards.svg";
import iconDcard from "../public/assets/icons/dcard.svg";
import iconKnight from "../public/assets/icons/knight.svg";
import iconRoad from "../public/assets/icons/road.svg";
import iconVp from "../public/assets/icons/vp.svg";

export enum ICON {
    CARDS = "cards",
    DCARD = "dcard",
    KNIGHT = "knight",
    ROAD = "road",
    VP = "vp",
}

export const icons: { [key in ICON]: StaticImageData } = {
    cards: iconCards,
    dcard: iconDcard,
    knight: iconKnight,
    road: iconRoad,
    vp: iconVp,
};

/************************* Icons **************************************/

import port1 from "../public/assets/ports/1.svg";
import port2 from "../public/assets/ports/2.svg";
import port3 from "../public/assets/ports/3.svg";
import port4 from "../public/assets/ports/4.svg";
import port5 from "../public/assets/ports/5.svg";
import port6 from "../public/assets/ports/6.svg";

export const ports: { [key: number]: StaticImageData } = {
    1: port1,
    2: port2,
    3: port3,
    4: port4,
    5: port5,
    6: port6,
};

/************************* Buttons ************************************/

import btnYes from "../public/assets/buttons/yes.svg";
import btnNo from "../public/assets/buttons/no.svg";
import btnSettlement from "../public/assets/buttons/settlement.svg";
import btnCity from "../public/assets/buttons/city.svg";
import btnRoad from "../public/assets/buttons/road.svg";
import btnDevelopmentCard from "../public/assets/buttons/dcard.svg";
import btnKnightBox from "../public/assets/buttons/knight.svg";
import btnKnightBuild from "../public/assets/buttons/knight_build.svg";
import btnKnightActivate from "../public/assets/buttons/knight_activate.svg";
import btnKnightRobber from "../public/assets/buttons/knight_robber.svg";
import btnKnightMove from "../public/assets/buttons/knight_move.svg";
import btnCityImprove from "../public/assets/buttons/improve.svg";
import btnCityImprovePaper from "../public/assets/buttons/improve_paper.svg";
import btnCityImproveCloth from "../public/assets/buttons/improve_cloth.svg";
import btnCityImproveCoin from "../public/assets/buttons/improve_coin.svg";
import btnWall from "../public/assets/buttons/w.svg";
import btnEndTurn from "../public/assets/buttons/endturn.svg";
import btnSpecialBuild from "../public/assets/buttons/specialbuild.svg";
import btnEdit from "../public/assets/buttons/edit.svg";
import btnFullscreen from "../public/assets/buttons/fullscreen.svg";
import btnChat from "../public/assets/buttons/chat.svg";

export const buttons: { [key in ButtonType]: StaticImageData } = {
    yes: btnYes,
    no: btnNo,
    settlement: btnSettlement,
    city: btnCity,
    road: btnRoad,
    dcard: btnDevelopmentCard,
    knight: btnKnightBox,
    knight_build: btnKnightBuild,
    knight_activate: btnKnightActivate,
    knight_robber: btnKnightRobber,
    knight_move: btnKnightMove,
    improve: btnCityImprove,
    improve_paper: btnCityImprovePaper,
    improve_cloth: btnCityImproveCloth,
    improve_coin: btnCityImproveCoin,
    w: btnWall,
    endturn: btnEndTurn,
    specialbuild: btnSpecialBuild,
    edit: btnEdit,
    fullscreen: btnFullscreen,
    chat: btnChat,
};

// Button backgrounds
import buttonsBgRed from "../public/assets/buttons/bg/red.svg";
import buttonsBgBlue from "../public/assets/buttons/bg/blue.svg";
import buttonsBgGreen from "../public/assets/buttons/bg/green.svg";
import buttonsBgYellow from "../public/assets/buttons/bg/yellow.svg";
import buttonsBgPlum from "../public/assets/buttons/bg/plum.svg";
import buttonsBgCyan from "../public/assets/buttons/bg/cyan.svg";
import buttonsBgWhite from "../public/assets/buttons/bg/white.svg";
import buttonsBgBlack from "../public/assets/buttons/bg/black.svg";

export const buttonsBg: { [key: string]: StaticImageData } = {
    red: buttonsBgRed,
    blue: buttonsBgBlue,
    green: buttonsBgGreen,
    yellow: buttonsBgYellow,
    plum: buttonsBgPlum,
    cyan: buttonsBgCyan,
    white: buttonsBgWhite,
    black: buttonsBgBlack,
};

/************************* Dice ************************************/
import diceW1 from "../public/assets/dice/dice-1.svg";
import diceW2 from "../public/assets/dice/dice-2.svg";
import diceW3 from "../public/assets/dice/dice-3.svg";
import diceW4 from "../public/assets/dice/dice-4.svg";
import diceW5 from "../public/assets/dice/dice-5.svg";
import diceW6 from "../public/assets/dice/dice-6.svg";
import diceR1 from "../public/assets/dice/dice-1-r.svg";
import diceR2 from "../public/assets/dice/dice-2-r.svg";
import diceR3 from "../public/assets/dice/dice-3-r.svg";
import diceR4 from "../public/assets/dice/dice-4-r.svg";
import diceR5 from "../public/assets/dice/dice-5-r.svg";
import diceR6 from "../public/assets/dice/dice-6-r.svg";
import diceE1 from "../public/assets/dice/event-1.svg";
import diceE2 from "../public/assets/dice/event-2.svg";
import diceE3 from "../public/assets/dice/event-3.svg";
import diceE4 from "../public/assets/dice/event-4.svg";

export const diceWhite: { [key: number]: StaticImageData } = {
    1: diceW1,
    2: diceW2,
    3: diceW3,
    4: diceW4,
    5: diceW5,
    6: diceW6,
};

export const diceRed: { [key: number]: StaticImageData } = {
    1: diceR1,
    2: diceR2,
    3: diceR3,
    4: diceR4,
    5: diceR5,
    6: diceR6,
};

export const diceEvent: { [key: number]: StaticImageData } = {
    1: diceE1,
    2: diceE2,
    3: diceE3,
    4: diceE4,
};

/****************** Cards *********************************************/

import cards0 from "../public/assets/cards/0.svg";
import cards1 from "../public/assets/cards/1.svg";
import cards2 from "../public/assets/cards/2.svg";
import cards3 from "../public/assets/cards/3.svg";
import cards4 from "../public/assets/cards/4.svg";
import cards5 from "../public/assets/cards/5.svg";
import cards6 from "../public/assets/cards/6.svg";
import cards7 from "../public/assets/cards/7.svg";
import cards8 from "../public/assets/cards/8.svg";
import cards101 from "../public/assets/cards/101.svg";
import cards102 from "../public/assets/cards/102.svg";
import cards103 from "../public/assets/cards/103.svg";
import cards104 from "../public/assets/cards/104.svg";
import cards105 from "../public/assets/cards/105.svg";
import cards106 from "../public/assets/cards/106.svg";
import cards107 from "../public/assets/cards/107.svg";
import cards108 from "../public/assets/cards/108.svg";
import cards109 from "../public/assets/cards/109.svg";
import cards110 from "../public/assets/cards/110.svg";
import cards111 from "../public/assets/cards/111.svg";
import cards112 from "../public/assets/cards/112.svg";
import cards113 from "../public/assets/cards/113.svg";
import cards114 from "../public/assets/cards/114.svg";
import cards115 from "../public/assets/cards/115.svg";
import cards116 from "../public/assets/cards/116.svg";
import cards117 from "../public/assets/cards/117.svg";
import cards118 from "../public/assets/cards/118.svg";
import cards119 from "../public/assets/cards/119.svg";
import cards120 from "../public/assets/cards/120.svg";
import cards121 from "../public/assets/cards/121.svg";
import cards122 from "../public/assets/cards/122.svg";
import cards123 from "../public/assets/cards/123.svg";
import cards124 from "../public/assets/cards/124.svg";
import cards125 from "../public/assets/cards/125.svg";
import cards126 from "../public/assets/cards/126.svg";
import cards127 from "../public/assets/cards/127.svg";
import cards128 from "../public/assets/cards/128.svg";
import cards129 from "../public/assets/cards/129.svg";
import cards130 from "../public/assets/cards/130.svg";
import cards200 from "../public/assets/cards/200.svg";
import cards201 from "../public/assets/cards/201.svg";
import cards202 from "../public/assets/cards/202.svg";
import cards203 from "../public/assets/cards/203.svg";
import cards204 from "../public/assets/cards/204.svg";
import cards205 from "../public/assets/cards/205.svg";
import cards206 from "../public/assets/cards/206.svg";
import cards207 from "../public/assets/cards/207.svg";
import cards208 from "../public/assets/cards/208.svg";
import cards209 from "../public/assets/cards/209.svg";
import cards210 from "../public/assets/cards/210.svg";
import cards211 from "../public/assets/cards/211.svg";
import cards212 from "../public/assets/cards/212.svg";
import cards213 from "../public/assets/cards/213.svg";
import cards214 from "../public/assets/cards/214.svg";
import cards215 from "../public/assets/cards/215.svg";

export const cards: { [key: number]: StaticImageData } = {
    0: cards0,
    1: cards1,
    2: cards2,
    3: cards3,
    4: cards4,
    5: cards5,
    6: cards6,
    7: cards7,
    8: cards8,
    101: cards101,
    102: cards102,
    103: cards103,
    104: cards104,
    105: cards105,
    106: cards106,
    107: cards107,
    108: cards108,
    109: cards109,
    110: cards110,
    111: cards111,
    112: cards112,
    113: cards113,
    114: cards114,
    115: cards115,
    116: cards116,
    117: cards117,
    118: cards118,
    119: cards119,
    120: cards120,
    121: cards121,
    122: cards122,
    123: cards123,
    124: cards124,
    125: cards125,
    126: cards126,
    127: cards127,
    128: cards128,
    129: cards129,
    130: cards130,
    200: cards200,
    201: cards201,
    202: cards202,
    203: cards203,
    204: cards204,
    205: cards205,
    206: cards206,
    207: cards207,
    208: cards208,
    209: cards209,
    210: cards210,
    211: cards211,
    212: cards212,
    213: cards213,
    214: cards214,
    215: cards215,
};

/**********************************************************************/

let progressContainer: PIXI.Container;
let progressBg: PIXI.Graphics;
let progress: PIXI.Graphics;
const w = 500;

export async function loadAssets() {
    PIXI.utils.clearTextureCache();

    // Progress bar
    addProgressBar();

    const addSound = (name: string, src: string) => {
        if (!sound.exists(name)) sound.add(name, src);
    };

    // Sounds
    await Promise.all([
        addSound("soundRing", "/assets/sound/ring.wav"),
        addSound("soundTrade", "/assets/sound/trade.wav"),
        addSound("soundDice", "/assets/sound/dice.wav"),
        addSound("soundChat", "/assets/sound/chat.wav"),
        addSound("soundPlayCard", "/assets/sound/playcard.wav"),
    ]);

    // Progress by number of assets
    const numAssets = Object.keys(tileTex).length;
    let loadedAssets = 0;
    const progress = () => {
        loadedAssets++;
        updateProgressBar((loadedAssets / numAssets) * 100);
    };

    // Textures
    await Promise.all(
        Object.values(tileTex).map((s) =>
            (async () => {
                await PIXI.Assets.load(s.src);
                progress();
            })(),
        ),
    );

    // Done
    progressContainer?.destroy({ children: true });
}

function addProgressBar() {
    progressContainer = new PIXI.Container();
    canvas.app.stage.addChild(progressContainer);
    progressContainer.addChild(windows.getWindowSprite(w + 40, 140));
    progressContainer.x = (canvas.getWidth() - w) / 2;
    progressContainer.y = 200;
    progressContainer.zIndex = 10000;

    progressBg = new PIXI.Graphics();
    progressBg.beginFill(0xdddddd, 0.8);
    progressBg.drawRect(20, 90, w, 30);
    progressBg.endFill();
    progressContainer.addChild(progressBg);

    const title = new PIXI.Text("Loading Assets ...", {
        fill: 0x0f2342,
        fontWeight: "700",
        fontFamily: FONT_DISPLAY,
        fontSize: 34,
    });
    title.anchor.x = 0.5;
    title.x = w / 2 + 20;
    title.y = 25;
    progressContainer.addChild(title);
}

function updateProgressBar(percent: number) {
    if (progress && !progress.destroyed) {
        progress?.destroy({ children: true });
    }
    progress = new PIXI.Graphics();
    progress.beginFill(0x00aa00, 0.8);
    progress.drawRect(20, 90, (w * percent) / 100, 30);
    progress.endFill();
    progressContainer.addChild(progress);
    canvas.app.markDirty();
}
