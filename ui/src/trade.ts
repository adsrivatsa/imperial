import * as hand from "./hand";
import * as PIXI from "pixi.js";
import { FONT_DISPLAY } from "./fonts";
import * as canvas from "./canvas";
import * as actions from "./actions";
import * as state from "./state";
import * as anim from "./animation";
import * as buttons from "./buttons";
import * as tsg from "../tsg";
import { sound } from "@pixi/sound";
import { getWindowSprite, YesNoWindow } from "./windows";
import { CardType } from "./entities";
import { getThisPlayerOrder, getCommandHub, isSpectator } from "./ws";

const WINDOW_WIDTH = 350;
const WINDOW_HEIGHT = 90;
const TRADE_CARD_WIDTH = 46;

type OfferObject = tsg.TradeOffer & {
    container: PIXI.Container & anim.Translatable;
    rightEdge?: number;
};

/** Currently available trade offers */
let currentOffers: OfferObject[] = [];

/** Allow player to create new offers */
let tradeAllowed = false;
let countering = false;

/** Window to show which cards the player wants to give */
let offerWindow: hand.HandWindow;
/** Window to show which cards have been asked */
let askWindow: hand.HandWindow;
/** Window to select cards to ask */
let possibleAskWindow: hand.HandWindow;

/** Window to yes/no to current offer */
let offerYesNoWindow: YesNoWindow;

export let handlingSelectCardsAction:
    | (tsg.PlayerActionSelectCards & { updateCount?: () => void })
    | undefined;

let manualTradeOpen = false;

/**
 * Enable or disable actively trading from the hand window
 * @param val Whether to allow trading
 */
export function setTradeAllowed(val: boolean) {
    tradeAllowed = val;
    if (!val) {
        manualTradeOpen = false;
    }
    render();
}

/**
 * Toggle the trade/bank editor window directly (e.g. from the Market Tent button)
 */
export function toggleTradeWindow() {
    if (!canAddToCurrentOffer() || handlingSelectCardsAction) {
        return;
    }
    if (manualTradeOpen || hasOffer() || countering) {
        clearOfferEditor();
        return;
    }
    manualTradeOpen = true;
    render();
}

/**
 * Clear all selections
 */
export function clearOfferEditor() {
    for (const i in offerWindow.cards) {
        offerWindow.cards[i] = 0;
        askWindow.cards[i] = 0;
    }
    countering = false;
    manualTradeOpen = false;
    offerWindow.render();
    askWindow.render();
    render();

    hand.resetWindow();
}

function getRightHudWidth() {
    return (state.lastKnownStates?.length || 4) > 4 ? 270 : 290;
}

/**
 * Initialize the trade windows
 */
export function initialize() {
    const isCK = state.settings.Mode == state.GameMode.CitiesAndKnights;
    const isCK_1 = isCK ? 1 : 0;
    const cardCount = isCK ? 8 : 5;
    // Exact box width: 10px left pad + N cards + (N-1)*2px group gaps + 10px right pad
    const possibleAskWidth =
        10 + cardCount * TRADE_CARD_WIDTH + (cardCount - 1) * 2 + 10;
    const askWidth = isCK ? 340 : 268;

    offerWindow = new hand.HandWindow(
        canvas.app.stage,
        WINDOW_WIDTH,
        WINDOW_HEIGHT,
    );
    offerWindow.cardWidth = TRADE_CARD_WIDTH;

    askWindow = new hand.HandWindow(canvas.app.stage, askWidth, WINDOW_HEIGHT);
    askWindow.cardWidth = TRADE_CARD_WIDTH;

    possibleAskWindow = new hand.HandWindow(
        canvas.app.stage,
        possibleAskWidth,
        WINDOW_HEIGHT,
        false,
        false,
    );
    possibleAskWindow.cardWidth = TRADE_CARD_WIDTH;

    const askX = 20 + WINDOW_WIDTH + 16;

    const layoutTradeWindows = () => {
        const h = canvas.getHeight();
        const w = canvas.getWidth();
        const rightHudW = getRightHudWidth();
        const editorTotalW = WINDOW_WIDTH + 16 + Math.max(askWidth, possibleAskWidth) + 8 + 42;
        const availEditorW = Math.max(360, w - 40);
        const editorScale = Math.min(1, availEditorW / editorTotalW);
        const scaledAskX = Math.round(20 + (WINDOW_WIDTH + 16) * editorScale);
        const bottomRowY = Math.round(h - 20 - WINDOW_HEIGHT * editorScale - 10);
        const topRowY = Math.round(bottomRowY - WINDOW_HEIGHT * editorScale - 16);

        if (offerWindow && !offerWindow.container.destroyed) {
            offerWindow.container.scale.set(editorScale);
            offerWindow.container.x = 20;
            offerWindow.container.y = topRowY;
        }
        if (askWindow && !askWindow.container.destroyed) {
            askWindow.container.scale.set(editorScale);
            askWindow.container.x = scaledAskX;
            askWindow.container.y = topRowY;
        }
        if (possibleAskWindow && !possibleAskWindow.container.destroyed) {
            possibleAskWindow.container.scale.set(editorScale);
            possibleAskWindow.container.x = scaledAskX;
            possibleAskWindow.container.y = bottomRowY;
        }
        if (offerYesNoWindow && !offerYesNoWindow.container.destroyed) {
            offerYesNoWindow.container.scale.set(editorScale);
            offerYesNoWindow.container.x = Math.round(
                scaledAskX + (askWidth + 8) * editorScale,
            );
            offerYesNoWindow.container.y = topRowY;
        }

        for (const c of currentOffers) {
            if (c.container && !c.container.destroyed && c.rightEdge) {
                c.container.x = Math.max(
                    70,
                    w - rightHudW - 18 - c.rightEdge,
                );
            }
        }
    };

    offerWindow.container.visible = false;
    offerWindow.clickCallback = removeFromCurrentOffer;
    offerWindow.interactive = true;
    offerWindow.showRatios();

    askWindow.container.visible = false;
    askWindow.container.zIndex = 1400;
    askWindow.clickCallback = removeFromCurrentAsk;
    askWindow.interactive = true;

    possibleAskWindow.container.zIndex = 100;
    possibleAskWindow.container.visible = false;
    possibleAskWindow.clickCallback = addToCurrentAsk;
    possibleAskWindow.setCards([0, 1, 1, 1, 1, 1, isCK_1, isCK_1, isCK_1]);
    possibleAskWindow.showRatios();
    possibleAskWindow.noRatioStride = true;
    possibleAskWindow.interactive = true;
    possibleAskWindow.render(true);

    offerYesNoWindow = new YesNoWindow(
        askX + askWidth + 8,
        canvas.getHeight() - 110 - WINDOW_HEIGHT - 20,
    )
        .onYes(makeOffer)
        .onNo(clearOfferEditor)
        .render();
    offerYesNoWindow.container.visible = false;
    offerYesNoWindow.container.zIndex = 1400;
    offerYesNoWindow._yesButton!.reactDisable = true;
    canvas.app.stage.addChild(offerYesNoWindow.container);

    layoutTradeWindows();
    canvas.onResize(layoutTradeWindows);
}

/**
 * Send a new offer to the server
 */
export function makeOffer() {
    canvas.app.markDirty();

    if (handlingSelectCardsAction) {
        const w = handlingSelectCardsAction.NotSelfHand
            ? askWindow
            : offerWindow;
        actions.respondSelectCards(
            handlingSelectCardsAction.IsDevHand ? w.developmentCards : w.cards,
        );
        return;
    }

    getCommandHub().createTradeOffer(offerWindow.cards, askWindow.cards);
}

/**
 * Check if player can add cards to the offer window
 */
export function canAddToCurrentOffer(): boolean {
    if (handlingSelectCardsAction) {
        if (handlingSelectCardsAction.NotSelfHand) {
            return false;
        }
        if (handlingSelectCardsAction.Quantity <= offerWindow.cardCount()) {
            return false;
        }
    } else {
        if (!tradeAllowed && !countering && offerWindow.cardCount() == 0) {
            return false;
        }
    }

    return true;
}

/**
 * Add a card to the current offer
 * @param cardType type of card to add
 */
export function addToCurrentOffer(cardType: CardType) {
    if (!canAddToCurrentOffer()) {
        return;
    }

    offerWindow.updateCards(cardType, 1);

    if (!handlingSelectCardsAction?.NotSelfHand) {
        hand.handWindow?.updateCards(cardType, -1);
    }

    render();
}

/**
 * Add a card to the current ask
 * @param cardType type of card to add
 */
export function addToCurrentAsk(cardType: CardType) {
    if (
        handlingSelectCardsAction?.Quantity ==
        askWindow.cardCount() + askWindow.devCardCount()
    ) {
        return;
    }

    if (handlingSelectCardsAction?.Hand) {
        possibleAskWindow.updateCards(cardType, -1);
    }

    askWindow.updateCards(cardType, 1);
    render();
}

/**
 * Remove a card from the current offer
 * @param cardType type of card to remove
 */
export function removeFromCurrentOffer(cardType: CardType) {
    offerWindow.updateCards(cardType, -1);

    if (!handlingSelectCardsAction?.NotSelfHand) {
        hand.handWindow?.updateCards(cardType, 1);
    }

    render();
}

/**
 * Remove a card from the current ask
 * @param cardType type of card to remove
 */
export function removeFromCurrentAsk(cardType: CardType) {
    askWindow.updateCards(cardType, -1);

    if (handlingSelectCardsAction?.Hand) {
        possibleAskWindow.updateCards(cardType, 1);
    }

    render();
}

/**
 * At least one card is selected in the offer window
 */
export function hasOffer() {
    for (const c of offerWindow.cards) {
        if (c > 0) {
            return true;
        }
    }
    return false;
}

/**
 * Render the trade windows
 */
function render() {
    canvas.app.markDirty();

    if (hand.handWindow) {
        hand.handWindow.interactive = canAddToCurrentOffer();
    }

    if (handlingSelectCardsAction) {
        const nsh = handlingSelectCardsAction.NotSelfHand;
        offerWindow.container.visible = !nsh;
        askWindow.container.visible =
            nsh || Boolean(handlingSelectCardsAction?.Getting);
        possibleAskWindow.container.visible = nsh;

        offerYesNoWindow.container.visible = true;
        offerYesNoWindow.noEnabled = false;

        handlingSelectCardsAction?.updateCount?.();

        const w = handlingSelectCardsAction.NotSelfHand
            ? askWindow
            : offerWindow;
        offerYesNoWindow.yesEnabled =
            w.cardCount() + w.devCardCount() ==
            handlingSelectCardsAction.Quantity;
        return;
    }

    if (!hasOffer() && !countering && !manualTradeOpen) {
        offerWindow.container.visible = false;
        askWindow.container.visible = false;
        possibleAskWindow.container.visible = false;
        offerYesNoWindow.container.visible = false;
        return;
    }

    offerWindow.container.visible = true;
    askWindow.container.visible = true;
    possibleAskWindow.container.visible = true;
    offerYesNoWindow.container.visible = true;
    offerYesNoWindow.yesEnabled =
        askWindow.cardCount() > 0 && offerWindow.cardCount() > 0;
}

/**
 * Render a trade offer from an offer message
 * @param offer offer to display
 */
export function showTradeOffer(offer: tsg.TradeOffer) {
    // Show the offer
    canvas.app.markDirty();

    // Get current container or make new and push to current list
    let offerContainer!: PIXI.Container | undefined;
    let offerObject!: OfferObject;
    let isNewOffer = true;
    for (const c of currentOffers) {
        if (c.Id == offer.Id) {
            offerObject = c;
            offerContainer = c.container;
            isNewOffer = false;
        }
    }

    if (!offerContainer) {
        offerContainer = new PIXI.Container();
        offerObject = offer as any;
        offerObject.container = offerContainer;
        currentOffers.push(offerObject);
    }

    const index = currentOffers.indexOf(offerObject);

    const getY = (i: number) => 20 + i * 70;

    // Refresh container
    offerContainer.destroy({ children: true });

    // Check if the offer is destroyed
    if (offer.Destroyed) {
        currentOffers.splice(index, 1);
        for (let i = 0; i < currentOffers.length; i++) {
            currentOffers[i].container.targetY = getY(i);
        }
        anim.requestTranslationAnimation(currentOffers.map((c) => c.container));
        return;
    }

    offerContainer = new PIXI.Container();
    offerObject.container = offerContainer;
    canvas.app.stage.addChild(offerContainer);

    const tradeOfferWindow = new hand.HandWindow(
        offerContainer,
        250,
        80,
        true,
        false,
    );
    const tradeAskWindow = new hand.HandWindow(
        offerContainer,
        250,
        80,
        true,
        false,
    );
    tradeOfferWindow.cardWidth = 40;
    tradeAskWindow.cardWidth = 40;

    const isCurrent = offer.CurrentPlayer == getThisPlayerOrder();
    tradeOfferWindow.container.x = isCurrent ? 0 : 280;
    tradeOfferWindow.container.y = 0;
    tradeAskWindow.container.x = isCurrent ? 280 : 0;
    tradeAskWindow.container.y = 0;

    {
        const plus = new PIXI.Text("+", {
            fontFamily: FONT_DISPLAY,
            fontSize: 40,
            fontWeight: "700",
            fill: 0x15803d,
        });
        plus.x = 263;
        plus.y = -8;
        plus.pivot.x = 40;

        const minus = new PIXI.Text("-", {
            fontFamily: FONT_DISPLAY,
            fontSize: 50,
            fontWeight: "700",
            fill: 0xb91c1c,
        });
        minus.x = 260;
        minus.y = -20;
        minus.pivot.x = 40;

        tradeOfferWindow.container.addChild(isCurrent ? minus : plus);
        tradeAskWindow.container.addChild(isCurrent ? plus : minus);
    }

    tradeOfferWindow.setCards(offer.Details.Give);
    tradeAskWindow.setCards(offer.Details.Ask);

    const closeOfferContainer = new PIXI.Container();
    {
        // Draw accepting players
        const closeOfferButton = (
            playerOrder: number,
            i: number,
        ): PIXI.Sprite => {
            const button = state.getPlayerAvatarSprite(playerOrder);
            button.x = 10 + i * 50;
            button.y = 10;
            button.tint = 0x666666;
            const status = offer.Acceptances[playerOrder];

            if (status === 1) {
                button.tint = 0xffffff;
                if (offer.CurrentPlayer == getThisPlayerOrder()) {
                    button.interactive = true;
                    button.cursor = "pointer";
                    button.on("pointerdown", () =>
                        getCommandHub().closeTradeOffer(offer.Id, playerOrder),
                    );
                }
            } else if (status === -1) {
                button.alpha = 0.5;
            }

            return button;
        };

        const lastWindow = isCurrent ? tradeAskWindow : tradeOfferWindow;
        closeOfferContainer.x =
            lastWindow.container.x + lastWindow.container.width + 10;
        closeOfferContainer.y = tradeAskWindow.container.y;
        closeOfferContainer.addChild(
            getWindowSprite((offer.Acceptances.length - 1) * 50 + 10, 80),
        );
        offerContainer.addChild(closeOfferContainer);

        let count = 0;
        for (let p = 0; p < offer.Acceptances.length; p++) {
            if (p == offer.CurrentPlayer) {
                continue;
            }

            const button = closeOfferButton(p, count++);
            closeOfferContainer.addChild(button);
        }
    }

    // Respond window
    const respondWindow = new YesNoWindow(
        closeOfferContainer.x + closeOfferContainer.width + 10,
        tradeAskWindow.container.y,
    ).onNo(() => getCommandHub().rejectTradeOffer(offer.Id));
    respondWindow.container.visible = !isSpectator();

    const haveEnoughCardsToAccept = () =>
        offer.Details.Ask.every(
            (q, ct) =>
                hand.handWindow!.cards[ct] +
                    (askWindow.container.visible ? askWindow.cards[ct] : 0) >=
                q,
        );

    if (
        getThisPlayerOrder() != offer.CreatedBy &&
        getThisPlayerOrder() != offer.CurrentPlayer &&
        haveEnoughCardsToAccept()
    ) {
        respondWindow.onYes(() => getCommandHub().acceptTradeOffer(offer.Id));
    }
    respondWindow.render();

    offerContainer.addChild(respondWindow.container);

    // Counter offer button
    let rightmostLocalX = respondWindow.container.x + 42;
    if (offer.CreatedBy != getThisPlayerOrder() && !isSpectator()) {
        const counterWindow = getWindowSprite(42, 42);
        counterWindow.x =
            respondWindow.container.x + respondWindow.container.width + 5;
        counterWindow.y = 20;
        rightmostLocalX = counterWindow.x + 42;
        const counterButton = buttons.getButtonSprite(
            buttons.ButtonType.Edit,
            32,
            32,
        );
        counterButton.setEnabled(true);
        counterButton.x = 5;
        counterButton.y = 5;
        counterButton.interactive = true;
        counterButton.cursor = "pointer";
        counterButton.on("pointerdown", () => {
            const ask =
                getThisPlayerOrder() == offer.CurrentPlayer
                    ? offer.Details.Ask
                    : offer.Details.Give;
            const give =
                getThisPlayerOrder() == offer.CurrentPlayer
                    ? offer.Details.Give
                    : offer.Details.Ask;

            clearOfferEditor();

            for (let i = 1; i < offer.Details.Ask.length; i++) {
                const giveI = Math.min(give[i], hand.handWindow!.cards[i]);
                offerWindow.updateCards(i, giveI);
                hand.handWindow!.updateCards(i, -giveI);
                askWindow.setCards(ask);
            }
            countering = true;
            render();
        });
        counterWindow.addChild(counterButton);
        offerContainer.addChild(counterWindow);
    }

    {
        // Offerer window
        const offererWindow = getWindowSprite(50 + 10, 80);
        offererWindow.x = -70;
        const offererAvatar = state.getPlayerAvatarSprite(offer.CurrentPlayer);
        offererAvatar.x = 10;
        offererAvatar.y = 10;
        offererAvatar.tint =
            offer.Acceptances[offer.CurrentPlayer] == 1 ? 0xffffff : 0x666666;
        offererWindow.addChild(offererAvatar);
        offerContainer.addChild(offererWindow);
    }

    // Anchor right edge cleanly 18px left of the top-right Player List HUD
    const OFFER_SCALE = 0.8;
    const rightEdge = rightmostLocalX * OFFER_SCALE;
    offerObject.rightEdge = rightEdge;
    offerContainer.scale.set(OFFER_SCALE);
    offerContainer.x = Math.max(
        70,
        canvas.getWidth() - getRightHudWidth() - 18 - rightEdge,
    );
    offerContainer.y = getY(index);
    offerContainer.zIndex = 1500;

    // Request animation
    if (isNewOffer) {
        offerObject.container.targetX = offerContainer.x;
        offerContainer.x += 40;
        anim.requestTranslationAnimation(currentOffers.map((c) => c.container));
        sound.play("soundTrade");
    }

    // Make sure everything is okay for handwindow
    render();
}

/**
 * Clears the offers and reset everything
 */
export function closeTradeOffer() {
    const isCK = state.settings.Mode == state.GameMode.CitiesAndKnights;
    const isCK_1 = isCK ? 1 : 0;

    state.showPendingAction();
    handlingSelectCardsAction = undefined;
    hand.handWindow?.setClickableCardTypes();
    possibleAskWindow?.setClickableCardTypes();
    possibleAskWindow?.setCards([0, 1, 1, 1, 1, 1, isCK_1, isCK_1, isCK_1]);
    possibleAskWindow?.setDevelopmentCards(new Array(31).fill(0));
    possibleAskWindow?.showRatios();
    possibleAskWindow?.render();

    askWindow?.setDevelopmentCards(new Array(31).fill(0));
    askWindow?.setCards(new Array(9).fill(0));

    offerWindow?.showRatios();

    if (offerYesNoWindow) {
        offerYesNoWindow.noEnabled = true;
        countering = false;
    }

    currentOffers.forEach((c) => c.container.destroy({ children: true }));
    currentOffers = [];
    clearOfferEditor();
}

/**
 * Ask the player to select cards in response to an action
 * @param action Action to handle
 */
export function handleSelectCardsAction(action: tsg.PlayerAction) {
    clearOfferEditor();
    handlingSelectCardsAction = action.Data;
    offerWindow?.hideRatios();

    if (handlingSelectCardsAction?.NotSelfHand) {
        possibleAskWindow.setClickableCardTypes(
            handlingSelectCardsAction.AllowedTypes,
        );

        // Taking from another hand
        if (handlingSelectCardsAction.Hand) {
            if (handlingSelectCardsAction.IsDevHand) {
                possibleAskWindow.setDevelopmentCards(
                    handlingSelectCardsAction.Hand,
                );
                possibleAskWindow.setCards(new Array(9).fill(0));
            } else {
                possibleAskWindow.setCards(handlingSelectCardsAction.Hand);
            }
            possibleAskWindow.hideRatios();
        }

        possibleAskWindow.render();
    } else if (handlingSelectCardsAction?.Getting) {
        askWindow.setCards(handlingSelectCardsAction.Getting);
    }

    render();

    hand.handWindow?.setClickableCardTypes(
        handlingSelectCardsAction!.AllowedTypes,
    );

    handlingSelectCardsAction!.updateCount = () => {
        const w = handlingSelectCardsAction!.NotSelfHand
            ? askWindow
            : offerWindow;

        state.showPendingAction({
            Message: `${action.Message} (${w.cardCount() + w.devCardCount()}/${
                handlingSelectCardsAction!.Quantity
            })`,
        });
    };
    handlingSelectCardsAction!.updateCount();
}

export function updateTradeRatios(ratios: number[]) {
    possibleAskWindow?.setRatios(ratios);
    offerWindow?.setRatios(ratios);
}
