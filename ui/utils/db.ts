import { decode } from "@msgpack/msgpack";
import { Pool } from "pg";
import isUUID from "validator/lib/isUUID";
import { PlayerState, StoreGameState } from "../tsg";

let pool: Pool | undefined;

function getPool(): Pool {
    if (!pool) {
        const connectionString = process.env.DATABASE_URL;
        if (!connectionString) {
            throw new Error("DATABASE_URL environment variable is not set");
        }
        pool = new Pool({
            connectionString,
            max: 10,
            ssl: connectionString.includes("sslmode=require")
                ? { rejectUnauthorized: false }
                : undefined,
        });
    }
    return pool;
}

export const gamesList = async (stage: string) => {
    const qStage = stage === "playing" ? 1 : 0;
    const { rows } = await getPool().query(
        `SELECT id, active_players, players, private, server, stage, settings, host
         FROM games
         WHERE stage = $1
           AND private = FALSE
           AND updated_at >= NOW() - INTERVAL '5 minutes'`,
        [qStage],
    );

    return rows.map((row) => ({
        id: row.id,
        active_players: row.active_players,
        players: row.players,
        private: row.private,
        server: row.server,
        stage: row.stage,
        settings: row.settings ? row.settings.toString("base64") : null,
        host: row.host,
    }));
};

export const serversList = async () => {
    const { rows } = await getPool().query(
        `SELECT url, created_at AS "createdAt", updated_at AS "updatedAt"
         FROM servers
         WHERE updated_at >= NOW() - INTERVAL '30 seconds'`,
    );
    return rows;
};

export const mapsList = async (uId: string) => {
    const db = getPool();
    const { rows: userMaps } = await db.query(
        `SELECT name FROM maps WHERE creator = $1 ORDER BY name ASC`,
        [uId],
    );

    const result: { name: string }[] = userMaps.map((r) => ({ name: r.name }));
    result.push({ name: "" });
    result.push({ name: "--- Community Maps ---" });

    const { rows: communityMaps } = await db.query(
        `SELECT name FROM maps WHERE creator <> $1 ORDER BY name ASC`,
        [uId],
    );
    result.push(...communityMaps.map((r) => ({ name: r.name })));

    return result;
};

export const getMap = async (name: string) => {
    const { rows } = await getPool().query(
        `SELECT name, creator, official, map FROM maps WHERE name = $1`,
        [name],
    );
    return rows[0] ?? null;
};

export const setMap = async (name: string, user: string, map: any) => {
    const db = getPool();
    const existing = await getMap(name);
    if (existing && user !== existing.creator) {
        throw new Error("Another map with this name already exists");
    }

    if (JSON.stringify(map).length > 8000) {
        throw new Error("Map is too large");
    }

    const { rows: countRows } = await db.query(
        `SELECT COUNT(*)::int AS cnt FROM maps WHERE creator = $1`,
        [user],
    );
    if (!existing && (countRows[0]?.cnt ?? 0) >= 20) {
        throw new Error("You have too many maps");
    }

    await db.query(
        `INSERT INTO maps (name, creator, map)
         VALUES ($1, $2, $3::jsonb)
         ON CONFLICT (name) DO UPDATE SET creator = EXCLUDED.creator, map = EXCLUDED.map`,
        [name, user, JSON.stringify(map)],
    );
};

export const getGame = async (gameId: string) => {
    const { rows } = await getPool().query(
        `SELECT id, stage, players, active_players, host, server, private, settings, journal, state_id,
                created_at AS "createdAt", updated_at AS "updatedAt"
         FROM games
         WHERE id = $1`,
        [gameId],
    );
    const row = rows[0];
    if (!row) return null;
    return {
        ...row,
        settings: row.settings ? row.settings.toString("base64") : null,
    };
};

export const getGameStatesForUserGames = async (games: string[]) => {
    if (!games || games.length === 0) {
        return [];
    }

    const db = getPool();
    const { rows: stateRows } = await db.query(
        `SELECT state FROM game_states WHERE id = ANY($1::text[])`,
        [games],
    );

    const result: StoreGameState[] = stateRows.map(
        (row) => new StoreGameState(decode(row.state)),
    );

    const allUserIds = result.reduce(
        (acc: string[], cur: StoreGameState) => {
            const currUserIds = cur.PlayerStates.reduce(
                (userIds: string[], curState: PlayerState) => {
                    if (!curState.IsBot) {
                        userIds.push(curState.Id);
                    }
                    return userIds;
                },
                [],
            );
            acc.push(...currUserIds);
            return acc;
        },
        [],
    );

    if (allUserIds.length > 0) {
        const { rows: userRows } = await db.query(
            `SELECT id, username FROM users WHERE id = ANY($1::text[])`,
            [allUserIds],
        );
        const userMap: { [key: string]: string } = {};
        for (const u of userRows) {
            userMap[u.id] = u.username;
        }

        for (const game of result) {
            for (const player of game.PlayerStates) {
                if (!player.IsBot && userMap[player.Id]) {
                    player.Username = userMap[player.Id];
                }
            }
        }
    }

    return result;
};

export const getUserByUsername = async (username: string) => {
    const { rows } = await getPool().query(
        `SELECT id, username, games, started, finished,
                created_at AS "createdAt", updated_at AS "updatedAt"
         FROM users
         WHERE username = $1`,
        [username],
    );
    const user = rows[0];
    if (!user) return undefined;

    const gameStates = await getGameStatesForUserGames(user.games || []);
    return { ...user, games: gameStates };
};

export const getUserIdFromEmail = async (email: string) => {
    const { rows } = await getPool().query(
        `SELECT id FROM users WHERE email = $1`,
        [email],
    );
    return rows[0]?.id;
};

export const getUserById = async (id: string) => {
    const { rows } = await getPool().query(
        `SELECT id, username, games, started, finished,
                created_at AS "createdAt", updated_at AS "updatedAt"
         FROM users
         WHERE id = $1`,
        [id],
    );
    const user = rows[0];
    if (!user) return undefined;

    const gameStates = await getGameStatesForUserGames(user.games || []);
    return { ...user, games: gameStates };
};

export const getUserByIdOrUsername = (idOrUsername: string) => {
    if (isUUID(idOrUsername)) {
        return getUserById(idOrUsername);
    } else {
        return getUserByUsername(idOrUsername);
    }
};
