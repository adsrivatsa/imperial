import type { NextApiRequest, NextApiResponse } from "next";
import { getBackendUrl } from "../../../utils/backend";

async function handler(req: NextApiRequest, res: NextApiResponse) {
    if (req.method === "GET") {
        const id = req.query.id as string;
        const upstream = await fetch(
            `${getBackendUrl()}/api/users/${encodeURIComponent(id)}`,
        );
        const data = await upstream.json();
        res.status(upstream.status).json(data);
    } else {
        res.status(405).json({ error: "Method not allowed" });
    }
}

export default handler;
