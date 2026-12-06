import * as PIXI from "pixi.js";
import { FONT_BODY } from "./fonts";
import * as canvas from "./canvas";
import * as windows from "./windows";
import * as ws from "./ws";
import * as buttons from "./buttons";
import * as state from "./state";
import { sound } from "@pixi/sound";

type Message = { text: string; color: string };

let windowSprite: PIXI.Sprite;
let inputBox: HTMLInputElement;
let scrollOffset = 0;
let chatButton: buttons.ButtonSprite;
const messages: Message[] = [];
// [
//     {
//         text: "meew: Lorem Ipsum is simply dummy text of the printing and typesetting industry. Lorem Ipsum has been the industry's standard dummy text ever since the 1500s, when an unknown printer took a galley of type and scrambled it to make a type specimen book.",
//         color: "green",
//     },
//     { text: "BUNEEE: bleh bleh bleh bleh", color: "orange" },
//     { text: "rajuRastogi: I have no idea what is going on", color: "red" },
//     {
//         text: "bluePirate: The color of the sky is really extremely blue",
//         color: "blue",
//     },
//     { text: "meew: Hodor Hodor", color: "green" },
//     { text: "BUNEEE: bleh bleh bleh bleh", color: "orange" },
//     { text: "rajuRastogi: orange will not win now", color: "red" },
// ];

const G_X = 250;
const CHAT_RIGHT_MARGIN = 115;

/**
 * Creates a new chat window.
 */
export function initialize() {
    if (windowSprite && !windowSprite.destroyed) {
        windowSprite.destroy({ children: true });
    }

    const WIDTH = 250,
        HEIGHT = 160;
    windowSprite = windows.getWindowSprite(WIDTH, HEIGHT);
    windowSprite.pivot.x = WIDTH;
    windowSprite.pivot.y = HEIGHT;
    windowSprite.x = canvas.getWidth() - CHAT_RIGHT_MARGIN;
    windowSprite.y = canvas.getHeight() - G_X;
    windowSprite.interactive = true;
    windowSprite.zIndex = 2000;
    windowSprite.sortableChildren = true;
    canvas.app.stage.addChild(windowSprite);

    renderMessages();

    // HTML input box
    inputBox = document.createElement("input");
    inputBox.disabled = ws.isSpectator();
    inputBox.type = "text";
    inputBox.className = "chat-input";
    inputBox.style.position = "absolute";

    const resize = () => {
        const ratio = canvas.getScaleRatio();
        const chatScale = canvas.getHudScale(1.25);
        const view = canvas.app?.view as HTMLCanvasElement | undefined;
        const rect = view?.getBoundingClientRect();
        const parentRect = view?.parentElement?.getBoundingClientRect();
        const renderedW = canvas.getWidth() * ratio;
        const renderedH = canvas.getHeight() * ratio;
        const offsetRight =
            rect && parentRect
                ? Math.max(0, (parentRect.width - renderedW) / 2)
                : 0;
        const offsetBottom =
            rect && parentRect
                ? Math.max(0, (parentRect.height - renderedH) / 2)
                : 0;

        const boxH = Math.max(30, Math.round(25 * chatScale * ratio));
        const boxW = Math.round((WIDTH - 10) * chatScale * ratio);
        const fontPx = canvas.isCompactViewport()
            ? 16
            : Math.max(13, Math.round(14 * chatScale * ratio));

        inputBox.style.height = `${boxH}px`;
        inputBox.style.width = `${boxW}px`;
        inputBox.style.bottom = `${Math.round(offsetBottom + (G_X + 6) * ratio)}px`;
        inputBox.style.right = `${Math.round(offsetRight + (CHAT_RIGHT_MARGIN + 5) * ratio)}px`;
        inputBox.style.fontSize = `${fontPx}px`;
        inputBox.style.padding = `0 ${Math.max(6, Math.round(4 * ratio))}px`;
        inputBox.style.borderRadius = `${Math.max(4, Math.round(4 * ratio))}px`;
        inputBox.style.border = `${Math.max(1, Math.round(2 * ratio))}px solid grey`;
    };
    resize();
    window.addEventListener("resize", resize);

    document.body.querySelector(".chat-input")?.remove();
    document.querySelector("div.pixi")?.appendChild(inputBox);

    inputBox.addEventListener("keydown", (e) => {
        const val = inputBox.value.trim();
        if (val && e.key.includes("Enter")) {
            ws.getCommandHub().sendChatMessage(inputBox.value);
            inputBox.value = "";
            renderMessages();
        }
    });

    windowSprite.on("removed", () => {
        inputBox.remove();
        window.removeEventListener("resize", resize);
    });

    /* TODO: fix scrolling for PIXI v7
    (canvas.app.view as HTMLCanvasElement).addEventListener("mousewheel", (e: any) => {
        const ratio = canvas.getScaleRatio();
        const hit = canvas.app.renderer.plugins.interaction.hitTest({
            x: e.offsetX / ratio,
            y: e.offsetY / ratio,
        });

        if (hit === windowSprite) {
            e.stopPropagation();
            scrollOffset -= 1 * Math.sign(e.deltaY);
            if (scrollOffset < 0) {
                scrollOffset = 0;
            } else {
                renderMessages();
            }
        }
    });
    */

    // Hide initially
    setVisible(false);

    // Close button
    {
        const btn = buttons.getButtonSprite(buttons.ButtonType.No, 25, 25);
        btn.setEnabled(true);
        btn.pivot.x = 25;
        btn.zIndex = 30;
        btn.x = WIDTH - 3;
        btn.y = 3;
        windowSprite.addChild(btn);
        btn.on("pointerdown", () => setVisible(false));
    }

    // Chat button
    {
        chatButton = buttons.getButtonSprite(
            buttons.ButtonType.Chat,
            40,
            40,
            "grey",
            undefined,
            "circle",
        );

        const getChatButtonPos = () => {
            const hudBoost = canvas.getHudScale(1.22);
            const barScale = canvas.getBottomBarScale();
            const bottomPad = barScale > 1.05 ? 20 : 30;
            const aboveDiceY = Math.round(
                canvas.getHeight() -
                    (90 * barScale + bottomPad) -
                    105 * canvas.getHudScale(1.28),
            );
            if (canvas.isCompactViewport()) {
                // Place cleanly to the left of the Bank button so it never overlaps Bank or Dice
                return {
                    x: Math.round(canvas.getWidth() - 20 - 105 * hudBoost),
                    y: aboveDiceY,
                };
            }
            return {
                x: canvas.getWidth() - 20,
                y:
                    (state.lastKnownStates?.length || 0) > 6
                        ? canvas.getHeight() - 232
                        : canvas.getHeight() - 285,
            };
        };

        const layoutChat = () => {
            const winScale = canvas.getHudScale(1.25);
            const btnScale = canvas.getHudScale(1.4);
            const pos = getChatButtonPos();
            if (windowSprite && !windowSprite.destroyed) {
                windowSprite.scale.set(winScale);
                windowSprite.x = canvas.getWidth() - CHAT_RIGHT_MARGIN;
                windowSprite.y = canvas.getHeight() - G_X;
            }
            if (chatButton && !chatButton.destroyed) {
                chatButton.scale.set(btnScale);
                chatButton.x = pos.x;
                chatButton.y = pos.y;
            }
            resize();
        };

        chatButton.setEnabled(true);
        chatButton.pivot.x = 40;
        chatButton.pivot.y = 20;
        chatButton.hitArea = new PIXI.Circle(20, 20, 30);
        chatButton.zIndex = 1000;
        chatButton.onClick(() => setVisible(true));
        canvas.app.stage.addChild(chatButton);

        layoutChat();
        canvas.onResize(layoutChat);
    }
}

/**
 * Render the current chat messages.
 */
function renderMessages() {
    if (!windowSprite.visible) {
        return;
    }

    const style = new PIXI.TextStyle({
        fontSize: 13.5,
        fontWeight: "500",
        wordWrap: true,
        wordWrapWidth: 230,
        fontFamily: FONT_BODY,
    });

    [...windowSprite.children].forEach((c: any) => {
        if (c instanceof PIXI.Text) {
            c.destroy();
        }
    });

    // Use local unscaled height (160) so messages stay inside the window when scaled on mobile
    const windowHeight = 160;

    let cheight = 0;
    const renderInner = () => {
        let currentOffset = 0;

        for (let i = messages.length - 1; i >= 0; i--) {
            const m = messages[i];
            const newStyle = style.clone();
            newStyle.fill =
                m.color?.toLowerCase() === "#ffffff" ? "#4B5563" : m.color;

            const measure = PIXI.TextMetrics.measureText(m.text, style);
            let rendered = false;

            for (let j = measure.lines.length - 1; j >= 0; j--) {
                if (currentOffset < scrollOffset) {
                    currentOffset++;
                    continue;
                }

                cheight += measure.lineHeight;
                if (cheight > windowHeight - 38) {
                    return;
                }

                const text = new PIXI.Text(measure.lines[j], newStyle);
                text.tint = 0x666666;
                text.x = 10;
                text.y = windowHeight - 38 - (cheight - measure.lineHeight);
                text.pivot.y = measure.lineHeight;
                text.zIndex = 20;

                windowSprite.addChild(text);
                rendered = true;
            }

            if (rendered) {
                cheight += 4;
            }
        }

        scrollOffset = Math.min(scrollOffset, currentOffset);
    };
    renderInner();

    canvas.app.markDirty();
}

/**
 * Show or hide the chat window.
 * @param visible Chat window visibility
 */
export function setVisible(visible: boolean) {
    if (!windowSprite || windowSprite.destroyed) {
        return;
    }
    windowSprite.visible = visible;
    if (inputBox) {
        inputBox.style.display = visible ? "block" : "none";
    }
    if (visible) {
        if (buttons.buttons.knightBox?.container) {
            buttons.buttons.knightBox.container.visible = false;
        }
        if (buttons.buttons.improveBox?.container) {
            buttons.buttons.improveBox.container.visible = false;
        }
    }
    renderMessages();
    canvas.app.markDirty();
}

/**
 * Show a new chat message.
 * @param msg Chat message
 */
export function chatMessage(msg: Message) {
    messages.push(msg);
    chatButton.setBgColor?.(msg.color);
    sound.play("soundChat");

    const chatFill =
        msg.color?.toLowerCase() === "#ffffff" ? "#4B5563" : msg.color;
    const style = new PIXI.TextStyle({
        fill: chatFill,
        fontSize: 14,
        fontWeight: "500",
        wordWrap: true,
        wordWrapWidth: 300,
        fontFamily: FONT_BODY,
    });
    const measure = PIXI.TextMetrics.measureText(msg.text, style);

    if (windowSprite?.visible) {
        renderMessages();
    } else {
        // Show popup
        const popup = new PIXI.Sprite();
        const WIDTH = measure.width + 20,
            HEIGHT = measure.height + 10;

        const g = new PIXI.Graphics();
        g.beginFill(0xffffff, 0.85);
        g.drawRoundedRect(0, 0, WIDTH, HEIGHT, 15);
        g.endFill();
        popup.addChild(g);

        const text = new PIXI.Text(msg.text, style);
        text.tint = 0x666666;
        text.x = 10;
        text.y = 5;
        popup.addChild(text);

        popup.pivot.x = WIDTH;
        popup.pivot.y = HEIGHT / 2;
        popup.x = canvas.getWidth() - (20 + 40 + 10);
        popup.y = chatButton.y;
        popup.zIndex = 1001;

        canvas.app.stage.addChild(popup);
        canvas.app.markDirty();

        const time = 2000 + Math.max(3000, msg.text.length * 20);
        setTimeout(() => {
            if (!popup.destroyed) {
                popup.destroy({ children: true });
                canvas.app.markDirty();
            }
        }, time);
    }
}
