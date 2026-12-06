import * as PIXI from "pixi.js";
import * as board from "./board";
import * as buttons from "./buttons";
import { loadAssets } from "./assets";
import { ensureFontsLoaded } from "./fonts";
import { ICoordinate } from "../tsg";
import { toggleFullscreen } from "../utils";

type AppType = PIXI.Application & {
    /** Needs re-render */
    dirty: boolean;
    /** Mark an object or the entire stage as dirty and re-render */
    markDirty: (c?: PIXI.DisplayObject) => void;
    /** Mark an object or the entire stage as clean */
    markClean: (c?: PIXI.DisplayObject) => void;
    /**Render an object and its children.*/
    renderRecursive: (o: PIXI.DisplayObject) => void;
    /** Invalidate the cache for an object */
    invalidateBitmapCache: (o: PIXI.DisplayObject) => void;
    /** Generate a render texture */
    generateRenderTexture: (
        container: PIXI.Container,
        opts?: {
            height?: number;
            width?: number;
            resolution?: number;
        },
    ) => PIXI.RenderTexture;
    /** Render texture */
    rtex?: PIXI.RenderTexture;
    /** Slower ticker at lower FPS */
    slowTicker: PIXI.Ticker;
};

let app: AppType;
let fsbtn: buttons.ButtonSprite | undefined;
let resizeObserver: ResizeObserver | undefined;
const resizeListeners = new Set<() => void>();
PIXI.Application.prototype.render = () => undefined;

const BASE_HEIGHT = 800;
const MIN_WIDTH = 1200;

/** Register a callback invoked whenever the canvas logical size changes */
export function onResize(cb: () => void) {
    resizeListeners.add(cb);
    return () => {
        resizeListeners.delete(cb);
    };
}

function getViewportSize(fallbackParent?: HTMLElement | null) {
    if (typeof window === "undefined") {
        return { vw: MIN_WIDTH, vh: BASE_HEIGHT };
    }
    const parent =
        (app?.view as HTMLCanvasElement | undefined)?.parentElement ??
        fallbackParent;
    const vv = window.visualViewport;
    const vw = Math.max(
        1,
        Math.round(parent?.clientWidth || vv?.width || window.innerWidth),
    );
    const vh = Math.max(
        1,
        Math.round(parent?.clientHeight || vv?.height || window.innerHeight),
    );
    return { vw, vh };
}

function getTargetLogicalSize(fallbackParent?: HTMLElement | null) {
    const { vw, vh } = getViewportSize(fallbackParent);
    const aspect = vw / vh;
    if (aspect >= MIN_WIDTH / BASE_HEIGHT) {
        return {
            width: Math.round(BASE_HEIGHT * aspect),
            height: BASE_HEIGHT,
        };
    }
    return {
        width: MIN_WIDTH,
        height: Math.round(MIN_WIDTH / Math.max(0.35, aspect)),
    };
}

export { app };

/**
 * Initialize the canvas
 * @param div Element to attach the canvas to
 * @param done Callback when done
 */
export async function initialize(div: HTMLDivElement, done?: () => void) {
    const dpr =
        typeof window !== "undefined" ? window.devicePixelRatio || 1 : 1;
    const initialSize = getTargetLogicalSize(div);
    const newApp = new PIXI.Application({
        backgroundColor: 0x0077be,
        width: initialSize.width,
        height: initialSize.height,
        antialias: true,
        autoDensity: true,
        resolution: Math.min(dpr, 2),
        sharedTicker: false,
        autoStart: false,
        clearBeforeRender: false,
        preserveDrawingBuffer: true,
        powerPreference: "high-performance",
    });

    app = newApp as any;
    app.dirty = true;
    (<any>window).imperialsApp = newApp;

    window.addEventListener("resize", resize);
    window.addEventListener("orientationchange", onOrientationChange);
    window.visualViewport?.addEventListener("resize", resize);
    document.addEventListener("fullscreenchange", onFullscreenChange);
    document.addEventListener("webkitfullscreenchange", onFullscreenChange);
    if (typeof ResizeObserver !== "undefined") {
        resizeObserver?.disconnect();
        resizeObserver = new ResizeObserver(() => resize());
        resizeObserver.observe(div);
    }

    // Slow ticker
    app.slowTicker = new PIXI.Ticker();
    app.slowTicker.maxFPS = 16;
    app.slowTicker.start();

    // Mark only some children as dirty
    const dirtyChildren = new Set<PIXI.DisplayObject>();
    app.markDirty = (c?: PIXI.DisplayObject) => {
        if (c) {
            dirtyChildren.add(c);
        } else {
            app.dirty = true;
        }
    };

    app.markClean = (c?: PIXI.DisplayObject) => {
        if (c) {
            dirtyChildren.delete(c);
        } else {
            app.dirty = false;
        }
    };

    app.renderRecursive = (o: PIXI.DisplayObject) => {
        if (!o || o.destroyed) return;
        const renderer = app.renderer as PIXI.Renderer;
        renderer.render(o, {
            clear: false,
            skipUpdateTransform: true,
        });
        renderer.objectRenderer.lastObjectRendered = app.stage;
    };

    const invalidateCache = new Set<PIXI.DisplayObject>();
    app.invalidateBitmapCache = (o: PIXI.DisplayObject) => {
        invalidateCache.add(o);
        app.markDirty();
    };

    app.generateRenderTexture = (
        container: PIXI.Container,
        opts?: {
            height?: number;
            width?: number;
            resolution?: number;
        },
    ) => {
        const renderTexture = PIXI.RenderTexture.create({
            width: opts?.width ?? container.width,
            height: opts?.height ?? container.height,
            resolution: opts?.resolution ?? app.renderer.resolution,
        });
        app.renderer.render(container, {
            renderTexture: renderTexture,
            clear: true,
        });
        if (!container.parent && !container.destroyed) {
            container.destroy({ children: true });
        }
        return renderTexture;
    };

    app.ticker.add(() => {
        if (app.dirty) {
            app.dirty = false;

            if (invalidateCache.size > 0) {
                Array.from(invalidateCache)
                    .filter((d) => !d.destroyed)
                    .forEach((d) => {
                        // re-render invalidated objects
                        d.cacheAsBitmap = false;
                        d.cacheAsBitmap = true;
                        app.renderer.render(d);
                    });
                invalidateCache.clear();
            }

            // compose the scene and render dirty children
            app.renderer.render(app.stage);
            dirtyChildren.forEach((d) => {
                if (d.destroyed) {
                    dirtyChildren.delete(d);
                } else {
                    app.renderRecursive(d);
                }
            });
        }
    }, PIXI.UPDATE_PRIORITY.LOW);
    app.ticker.start();

    div.appendChild(app.view as HTMLCanvasElement);
    app.stage.sortableChildren = true;
    resize();
    await Promise.all([loadAssets(), ensureFontsLoaded()]);
    if (
        app !== (newApp as any) ||
        !newApp.renderer ||
        !newApp.renderer.events?.domElement
    ) {
        return;
    }
    startup(done);
}

/**
 * Destroy the canvas and app
 * @param done Callback when done
 */
export function cleanup(done?: () => void) {
    const wapp: AppType | undefined = (<any>window).imperialsApp;

    try {
        wapp?.ticker.stop();
        wapp?.ticker.destroy();
    } catch (e) {
        console.warn(e);
    }

    try {
        wapp?.slowTicker?.stop();
        wapp?.slowTicker?.destroy();
    } catch (e) {
        console.warn(e);
    }

    try {
        wapp?.stage?.destroy({
            children: true,
            texture: true,
            baseTexture: true,
        });
    } catch (e) {
        console.warn(e);
    }

    try {
        wapp?.renderer.destroy(true);
    } catch (e) {
        console.warn(e);
    }

    (wapp?.view as HTMLCanvasElement)?.remove();
    resizeObserver?.disconnect();
    resizeObserver = undefined;
    window.removeEventListener("resize", resize);
    window.removeEventListener("orientationchange", onOrientationChange);
    window.visualViewport?.removeEventListener("resize", resize);
    document.removeEventListener("fullscreenchange", onFullscreenChange);
    document.removeEventListener("webkitfullscreenchange", onFullscreenChange);
    resizeListeners.clear();
    done?.();
}

/**
 * Initialize the board and other state
 * @param done Callback when done
 */
async function startup(done?: () => void) {
    board.initialize();
    addFullscreenButton();
    resize();
    done?.();
}

/**
 * Initialize the fullscreen button (top-left next to Settings so Safari's bottom bar never hides it)
 */
function addFullscreenButton() {
    fsbtn = buttons.getButtonSprite(
        buttons.ButtonType.Fullscreen,
        36,
        36,
    );
    fsbtn.setEnabled(true);
    fsbtn.onClick(toggleFullscreen);
    fsbtn.hitArea = new PIXI.Rectangle(-8, -8, 52, 52);
    fsbtn.zIndex = 3000;
    layoutFullscreenButton();
    app.stage.addChild(fsbtn);
}

function layoutFullscreenButton() {
    if (!fsbtn || fsbtn.destroyed) return;
    const s = getHudScale(1.45);
    fsbtn.scale.set(s);
    fsbtn.x = Math.round(14 + 54 * s);
    fsbtn.y = Math.round(12 + 7 * s);
}

/**
 * Get scaling ratio for display coordinates
 */
export function getScaleRatio() {
    const { vw, vh } = getViewportSize();
    return Math.min(vw / getWidth(), vh / getHeight());
}

/** True when the logical canvas is scaled down on a phone / small viewport */
export function isCompactViewport() {
    return getScaleRatio() < 0.72;
}

/**
 * Responsive HUD scale multiplier so icons, buttons, and panels stay
 * comfortably sized and tappable on phones while staying 1x on desktop.
 */
export function getHudScale(maxScale = 1.4) {
    const ratio = getScaleRatio();
    if (ratio >= 0.75) return 1;
    return Math.min(maxScale, Math.max(1, 0.75 / Math.max(0.32, ratio)));
}

/**
 * Shared scale for the bottom-left hand tray and bottom-right action bar
 * so both grow on mobile landscape without ever colliding on narrow screens.
 */
export function getBottomBarScale() {
    const desired = getHudScale(1.32);
    const maxByWidth = Math.max(0.85, (getWidth() - 56) / (750 + 386));
    return Math.min(desired, maxByWidth);
}

const onFullscreenChange = () => {
    resize();
    window.requestAnimationFrame(resize);
    window.setTimeout(resize, 150);
};

const onOrientationChange = () => {
    resize();
    window.setTimeout(resize, 150);
    window.setTimeout(resize, 400);
};

/**
 * Resize the canvas to fill the full browser viewport without stretching
 */
const resize = () => {
    if (!app?.view || !app.renderer) return;

    const { width, height } = getTargetLogicalSize();
    if (getWidth() !== width || getHeight() !== height) {
        app.renderer.resize(width, height);
    }

    const canvas = app.view as HTMLCanvasElement;
    canvas.style!.width = "100%";
    canvas.style!.height = "100%";
    canvas.style!.objectFit = "contain";

    layoutFullscreenButton();
    board.handleResize();
    resizeListeners.forEach((cb) => cb());
    app.markDirty();
};

/**
 * @returns The height of the canvas
 */
export function getHeight() {
    return app.view.height / app.renderer.resolution;
}

/**
 * @returns The width of the canvas
 */
export function getWidth() {
    return app.view.width / app.renderer.resolution;
}

/**
 * Get a scaled value for display from a display coordinate
 * @param C Coordinate to convert
 */
export function getScaled(C: ICoordinate) {
    return {
        x: C.X * 30,
        y: C.Y * 30,
    };
}
