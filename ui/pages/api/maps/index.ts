import type { NextApiRequest, NextApiResponse } from "next";
import { getToken } from "next-auth/jwt";
import { getBackendUrl } from "../../../utils/backend";

async function handler(req: NextApiRequest, res: NextApiResponse) {
    const token = await getToken({ req, raw: true });
    const headers: Record<string, string> = {};
    if (token) {
        headers.Authorization = token;
    }

    if (req.method === "GET") {
        const upstream = await fetch(`${getBackendUrl()}/api/maps`, {
            headers,
        });
        const data = await upstream.json();
        res.status(upstream.status).json(data);
    } else if (req.method === "POST") {
        if (!token) {
            res.status(403).json({ error: "Cannot do this unless logged in" });
            return;
        }
        const upstream = await fetch(`${getBackendUrl()}/api/maps`, {
            method: "POST",
            headers: {
                ...headers,
                "Content-Type": "application/json",
            },
            body: JSON.stringify(req.body),
        });
        const data = await upstream.json();
        res.status(upstream.status).json(data);
    } else {
        res.status(405).end();
    }
}

export default handler;
