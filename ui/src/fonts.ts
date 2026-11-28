export const FONT_DISPLAY = "'Rubik', 'DM Sans', system-ui, sans-serif";
export const FONT_BODY = "'DM Sans', system-ui, sans-serif";

/**
 * Wait for Rubik and DM Sans web fonts to be ready before rendering PIXI.Text
 * so canvas text never caches fallback system fonts on first draw.
 */
export async function ensureFontsLoaded(): Promise<void> {
    if (typeof document === "undefined" || !("fonts" in document)) {
        return;
    }
    try {
        await Promise.all([
            document.fonts.load("500 16px 'Rubik'"),
            document.fonts.load("600 16px 'Rubik'"),
            document.fonts.load("700 16px 'Rubik'"),
            document.fonts.load("400 16px 'DM Sans'"),
            document.fonts.load("500 16px 'DM Sans'"),
            document.fonts.load("600 16px 'DM Sans'"),
            document.fonts.load("700 16px 'DM Sans'"),
        ]);
        await document.fonts.ready;
    } catch {
        // Fall back gracefully if fonts cannot be loaded
    }
}
