import * as PIXI from "pixi.js";
import { FONT_BODY, FONT_DISPLAY } from "./fonts";
import * as assets from "./assets";
import * as canvas from "./canvas";
import * as windows from "./windows";
import { GameSettings } from "../tsg";
import { DISPLAY_GAME_MODE, GAME_MODE } from "./lobby";
import { capitalizeFirstLetter } from "../utils";

export let settingsContainer: PIXI.Container;
export let settingDetailsContainer: PIXI.Container;
let settings: GameSettings;

export function initialize(s: GameSettings) {
    settings = s;

    settingsContainer = new PIXI.Container();
    const settingsSprite = new PIXI.Sprite();
    assets.assignTexture(settingsSprite, assets.settings);
    settingsSprite.scale.set(0.3);
    settingsSprite.anchor.x = 0.5;
    settingsSprite.anchor.y = 0.5;
    settingsSprite.x = 25;
    settingsSprite.y = 25;
    settingsContainer.x = 12;
    settingsContainer.y = 12;
    settingsContainer.zIndex = 900;
    settingsContainer.hitArea = new PIXI.Rectangle(0, 0, 50, 50);
    settingsContainer.addChild(settingsSprite);
    settingsContainer.interactive = true;
    settingsContainer.cursor = "pointer";

    settingDetailsContainer = new PIXI.Container();
    settingDetailsContainer.addChild(windows.getWindowSprite(170, 240));
    settingDetailsContainer.x = 14;
    settingDetailsContainer.y = 68;
    settingDetailsContainer.zIndex = 20000;
    settingDetailsContainer.visible = false;

    const layoutSettings = () => {
        const iconScale = canvas.getHudScale(1.45);
        if (settingsContainer && !settingsContainer.destroyed) {
            settingsContainer.scale.set(iconScale);
            settingsContainer.x = 12;
            settingsContainer.y = 12;
        }
        if (settingDetailsContainer && !settingDetailsContainer.destroyed) {
            settingDetailsContainer.scale.set(canvas.getHudScale(1.3));
            settingDetailsContainer.x = 14;
            settingDetailsContainer.y = Math.round(14 + 54 * iconScale);
        }
    };
    layoutSettings();
    canvas.onResize(layoutSettings);

    const addSettingsText = (text: string, idx: number) => {
        const t = new PIXI.Text(text, {
            fontFamily: idx === 0 ? FONT_DISPLAY : FONT_BODY,
            fontSize: idx === 0 ? 15 : 13,
            fill: 0x0f2342,
            align: "left",
            fontWeight: idx === 0 ? "700" : "500",
        });
        t.x = 10;
        t.y = idx === 0 ? 10 : 10 + 20 * idx;
        settingDetailsContainer.addChild(t);
    };
    addSettingsText("Settings", 0);
    addSettingsText(
        `Mode: ${DISPLAY_GAME_MODE[settings.Mode as GAME_MODE]}`,
        1,
    );
    addSettingsText(`Private: ${settings.Private ? "Yes" : "No"}`, 2);
    addSettingsText(`Map: ${settings.MapName}`, 3);
    addSettingsText(`Discard Limit: ${settings.DiscardLimit}`, 4);
    addSettingsText(`Victory Points: ${settings.VictoryPoints}`, 5);
    addSettingsText(`Max Players: ${settings.MaxPlayers}`, 6);
    addSettingsText(
        `Special Build Phase: ${settings.SpecialBuild ? "Yes" : "No"}`,
        7,
    );
    addSettingsText(`Karma: ${settings.EnableKarma ? "Yes" : "No"}`, 8);
    addSettingsText(`Speed: ${capitalizeFirstLetter(settings.Speed)}`, 9);
    addSettingsText(`Advanced Mode: ${settings.Advanced ? "Yes" : "No"}`, 10);

    settingsContainer.on("pointerdown", (e) => {
        settingDetailsContainer.visible = !settingDetailsContainer.visible;
        rerender();
    });

    canvas.app.stage.addChild(settingsContainer);
    canvas.app.stage.addChild(settingDetailsContainer);
}

/**
 * Re-render settings screen
 */
function rerender() {
    canvas.app.markDirty();
}
