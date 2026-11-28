export function getBackendUrl(): string {
    const url = process.env.SERVER_URL || "http://localhost:4000";
    return url.replace(/\/+$/, "");
}
