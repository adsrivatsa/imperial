import type { NextApiRequest, NextApiResponse } from "next";
import { getBackendUrl } from "../../../utils/backend";

async function handler(req: NextApiRequest, res: NextApiResponse) {
    if (req.method === "GET") {
        const name = req.query.name as string;
        const upstream = await fetch(
            `${getBackendUrl()}/api/maps/${encodeURIComponent(name)}`,
        );
        const data = await upstream.json();
        res.status(upstream.status).json(data);
    } else {
        res.status(405).end();
    }
}

export default handler;
