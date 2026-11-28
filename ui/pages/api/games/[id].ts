import type { NextApiRequest, NextApiResponse } from "next";
import { getBackendUrl } from "../../../utils/backend";

async function handler(req: NextApiRequest, res: NextApiResponse) {
    if (req.method === "GET") {
        const gameId = req.query.id as string;
        const upstream = await fetch(
            `${getBackendUrl()}/api/games/${encodeURIComponent(gameId)}`,
        );
        const data = await upstream.json();
        res.status(upstream.status).json(data);
    } else {
        res.status(405).end();
    }
}

export default handler;
