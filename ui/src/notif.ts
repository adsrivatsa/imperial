import * as tsg from "../tsg";
import * as canvas from "./canvas";
import * as PIXI from "pixi.js";
import * as anim from "./animation";
import * as state from "./state";
import { sound } from "@pixi/sound";
import { createCardInfoToast } from "./hand";

let devCardToast:
    | (PIXI.Container & {
          info?: tsg.DevCardUseInfo;
          cardSprite?: PIXI.Sprite;
      })
    | undefined;
let hideTimer: ReturnType<typeof setTimeout> | undefined;

const BROADCAST_CARD_WIDTH = 95;
const BROADCAST_TOAST_WIDTH = 340;

/**
 * Build an eyebrow label identifying who played or received the card
 */
function getBroadcastEyebrow(info: tsg.DevCardUseInfo): string {
    if (info.DestOrder !== undefined && info.DestOrder >= 0) {
        const dest = state.lastKnownStates?.find(
            (p) => p.Order === info.DestOrder,
        );
        return dest ? `${dest.Username} received` : "Card received";
    }
    const cur = state.lastKnownStates?.find((p) => p.Current);
    return cur ? `${cur.Username} played` : "Card played";
}

/**
 * Show a development card while it is being used
 * @param info dev card use info
 */
export function showDevCardUse(info: tsg.DevCardUseInfo) {
    if (!info.CardType) {
        removeCard();
        return;
    }

    if (devCardToast?.info?.CardType != info.CardType) {
        removeCard();

        const toast = createCardInfoToast(info.CardType, {
            cardWidth: BROADCAST_CARD_WIDTH,
            toastWidth: BROADCAST_TOAST_WIDTH,
            titleSize: 16,
            descSize: 13,
            showCategory: true,
            eyebrow: getBroadcastEyebrow(info),
        });

        devCardToast = toast.container;
        devCardToast.info = info;
        devCardToast.cardSprite = toast.cardSprite;
        devCardToast.interactive = false;
        devCardToast.interactiveChildren = false;

        // Place top-right below the pending-action prompt banner, left of the player list HUD
        const rightHudWidth =
            (state.lastKnownStates?.length || 4) > 4 ? 270 : 290;
        const compactScale = canvas.getScaleRatio() < 0.72 ? 0.72 : 1;
        devCardToast.scale.set(compactScale);
        devCardToast.x = Math.max(
            20,
            canvas.getWidth() -
                rightHudWidth -
                18 -
                toast.width * compactScale,
        );
        devCardToast.y = 48;
        devCardToast.zIndex = 2000;

        canvas.app.stage.addChild(devCardToast);
        canvas.app.markDirty();

        // Animate blur-in
        const filter = new PIXI.filters.BlurFilter(16);
        const target = devCardToast;
        target.filters = [filter];
        const interval = setInterval(() => {
            if (target.destroyed) {
                window.clearInterval(interval);
                return;
            }
            filter.blur -= 2;
            if (filter.blur <= 0) {
                window.clearInterval(interval);
                target.filters = [];
            }
            canvas.app.markDirty();
        }, 14);

        // Sound
        sound.play("soundPlayCard");
    }

    if (hideTimer) {
        clearTimeout(hideTimer);
        hideTimer = undefined;
    }
    if (info.Time) {
        hideTimer = setTimeout(() => {
            hideTimer = undefined;
            removeCard();
        }, info.Time);
    }
}

/**
 * Clear the development card use toast and animate the card sprite to its destination
 */
function removeCard() {
    if (hideTimer) {
        clearTimeout(hideTimer);
        hideTimer = undefined;
    }
    if (!devCardToast || devCardToast.destroyed) {
        devCardToast = undefined;
        return;
    }

    const toast = devCardToast;
    devCardToast = undefined;

    const destOrder = toast.info?.DestOrder;
    const cardSprite = toast.cardSprite as
        | (PIXI.Sprite & anim.Translatable)
        | undefined;

    if (destOrder !== undefined && cardSprite && !cardSprite.destroyed) {
        let targetX: number | undefined;
        let targetY: number | undefined;

        if (destOrder == -1 && state.bankContainer) {
            targetX = state.bankContainer.x;
            targetY = state.bankContainer.y;
        } else if (state.players?.[destOrder]?.avatar) {
            const pos = state.players[destOrder].avatar.getGlobalPosition();
            targetX = pos.x;
            targetY = pos.y;
        }

        if (targetX !== undefined && targetY !== undefined) {
            const globalPos = cardSprite.getGlobalPosition();
            toast.removeChild(cardSprite);
            toast.destroy({ children: true });

            cardSprite.x = globalPos.x;
            cardSprite.y = globalPos.y;
            cardSprite.zIndex = 2000;
            cardSprite.targetScale = 40 / BROADCAST_CARD_WIDTH;
            cardSprite.targetX = targetX;
            cardSprite.targetY = targetY;

            canvas.app.stage.addChild(cardSprite);
            anim.requestTranslationAnimation(
                [cardSprite],
                undefined,
                (s) => {
                    s?.destroy({ children: true });
                    canvas.app.markDirty();
                },
            );
            return;
        }
    }

    toast.destroy({ children: true });
    canvas.app.markDirty();
}
