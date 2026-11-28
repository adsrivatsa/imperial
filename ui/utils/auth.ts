import { JWT, JWTDecodeParams, JWTEncodeParams } from "next-auth/jwt";
import * as jose from "jose";
import { getBackendUrl } from "./backend";

export const encode = async (params: JWTEncodeParams): Promise<string> => {
    const jwt = await new jose.SignJWT(params.token!)
        .setProtectedHeader({ alg: "HS256" })
        .setIssuedAt()
        .setIssuer("urn:imperials:issuer")
        .setAudience("urn:imperials:audience")
        .sign(Buffer.from(process.env.NEXTAUTH_SECRET!, "utf8"));

    return jwt;
};

export const decode = async (params: JWTDecodeParams): Promise<JWT | null> => {
    const { payload } = await jose.jwtVerify(
        params.token!,
        Buffer.from(process.env.NEXTAUTH_SECRET!, "utf8"),
        {
            issuer: "urn:imperials:issuer",
            audience: "urn:imperials:audience",
        },
    );

    return payload;
};

export const signInAndRegister = async (
    authToken: string,
    anonToken: string | undefined,
): Promise<Response | null> => {
    const server = getBackendUrl();

    let res;

    const register = async (
        serverUrl: string,
        anonToken: string | undefined,
    ): Promise<Response> => {
        const body: { [key: string]: string } = {};

        if (anonToken) {
            body.anonToken = anonToken;
        }

        return await fetch(`${serverUrl}/register`, {
            method: "POST",
            headers: {
                "Content-Type": "application/json",
                Authorization: authToken,
            },
            body: JSON.stringify(body),
        });
    };

    if (anonToken) {
        const options = {
            credentials: "include",
            method: "GET",
            headers: {
                Authorization: anonToken,
            },
        } as const;

        res = await fetch(`${server}/verify`, options);
        if (res.status === 200) {
            return await register(server, anonToken);
        } else {
            return await register(server, undefined);
        }
    } else {
        return await register(server, undefined);
    }
};
