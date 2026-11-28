import type { NextApiRequest, NextApiResponse } from "next";
import { getBackendUrl } from "../../../utils/backend";

async function handler(req: NextApiRequest, res: NextApiResponse) {
    if (req.method === "GET") {
        const stage = req.query.stage ? (req.query.stage as string) : "all";
        const upstream = await fetch(
            `${getBackendUrl()}/api/games?stage=${encodeURIComponent(stage)}`,
        );
        const data = await upstream.json();
        res.status(upstream.status).json(data);
    } else {
        res.status(405).end();
    }
}

export default handler;
