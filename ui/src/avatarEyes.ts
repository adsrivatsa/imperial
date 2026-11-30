export type EyeStyle = "normal" | "sharingan" | "rinnegan" | "slit";

export type AvatarEyeSpec = {
    x: number;
    y: number;
    r: number;
    iris?: number;
    style?: EyeStyle;
};

export const ANIME_MEEPLE_AVATARS = [
    "luffy",
    "zoro",
    "shanks",
    "law",
    "kaido",
    "blackbeard",
    "naruto",
    "sasuke",
    "kakashi",
    "minato",
    "itachi",
    "pain",
    "madara",
    "ichigo",
    "rukia",
    "kenpachi",
    "ulquiorra",
    "aizen",
    "yhwach",
    "gojo",
    "yuji",
    "toji",
    "sukuna",
    "geto",
    "mahito",
    "tanjiro",
    "nezuko",
    "zenitsu",
    "inosuke",
    "rengoku",
    "muzan",
    "asta",
    "yuno",
] as const;

export const AVATAR_EYES: Record<string, AvatarEyeSpec[]> = {
    luffy: [
        { x: 172, y: 226.5, r: 16.8 },
        { x: 227, y: 226.5, r: 16.8 },
    ],
    zoro: [{ x: 174, y: 214, r: 14 }],
    shanks: [
        { x: 176.5, y: 218, r: 13.4 },
        { x: 222.5, y: 218, r: 13.4 },
    ],
    law: [
        { x: 170.5, y: 224.5, r: 17.2 },
        { x: 228.5, y: 224.5, r: 17.2 },
    ],
    kaido: [
        { x: 172, y: 202.5, r: 16.8 },
        { x: 227, y: 202.5, r: 16.8 },
    ],
    blackbeard: [
        { x: 174.5, y: 207, r: 16.2 },
        { x: 224.5, y: 207, r: 16.2 },
    ],
    naruto: [
        { x: 175, y: 215, r: 15 },
        { x: 224, y: 215, r: 15 },
    ],
    sasuke: [
        { x: 170.5, y: 196, r: 19.2, iris: 0xdc2626, style: "sharingan" },
        { x: 230.5, y: 196, r: 19.2, iris: 0xc4b5fd, style: "rinnegan" },
    ],
    kakashi: [{ x: 168.5, y: 217, r: 13.8 }],
    minato: [
        { x: 172.5, y: 217, r: 18.2, iris: 0x38bdf8 },
        { x: 226.5, y: 217, r: 18.2, iris: 0x38bdf8 },
    ],
    itachi: [
        { x: 169, y: 209, r: 19.5, iris: 0xdc2626, style: "sharingan" },
        { x: 230, y: 209, r: 19.5, iris: 0xdc2626, style: "sharingan" },
    ],
    pain: [
        { x: 155, y: 214.5, r: 24.5 },
        { x: 244, y: 214.5, r: 24.5 },
    ],
    madara: [
        { x: 172.5, y: 220.5, r: 17.8, iris: 0xdc2626, style: "sharingan" },
        { x: 227, y: 220.5, r: 17.8, iris: 0xdc2626, style: "sharingan" },
    ],
    ichigo: [
        { x: 171.5, y: 196, r: 18.2 },
        { x: 227.5, y: 196, r: 18.2 },
    ],
    rukia: [
        { x: 170.5, y: 221.5, r: 14.3, iris: 0x8b5cf6 },
        { x: 228.5, y: 221.5, r: 14.3, iris: 0x8b5cf6 },
    ],
    kenpachi: [{ x: 226.5, y: 224.5, r: 15.5 }],
    ulquiorra: [
        { x: 172, y: 215.5, r: 14.8, iris: 0x22c55e },
        { x: 227, y: 215.5, r: 14.8, iris: 0x22c55e },
    ],
    aizen: [
        { x: 168.5, y: 212, r: 18.2, iris: 0x78350f },
        { x: 232.5, y: 212, r: 18.2, iris: 0x78350f },
    ],
    yhwach: [
        { x: 173.5, y: 195, r: 16.2 },
        { x: 225.5, y: 195, r: 16.2 },
        { x: 231, y: 142, r: 7.5 },
        { x: 259, y: 157.5, r: 9.2 },
        { x: 140, y: 161, r: 7.5 },
        { x: 99, y: 240.5, r: 9.2 },
        { x: 302.5, y: 240.5, r: 9.5 },
        { x: 244, y: 284.5, r: 9.2 },
        { x: 262, y: 302, r: 6.5 },
        { x: 321, y: 395, r: 7.5 },
        { x: 70, y: 415, r: 7.5 },
        { x: 360, y: 417, r: 9.5 },
        { x: 31.5, y: 425, r: 9.8 },
    ],
    gojo: [
        { x: 172, y: 213, r: 17.6, iris: 0x00d8ff },
        { x: 227, y: 213, r: 17.6, iris: 0x00d8ff },
    ],
    yuji: [
        { x: 172.5, y: 216, r: 18, iris: 0x78350f },
        { x: 226.5, y: 216, r: 18, iris: 0x78350f },
    ],
    toji: [
        { x: 174.5, y: 203.5, r: 16.5, iris: 0x4d7c0f },
        { x: 224.5, y: 203.5, r: 16.5, iris: 0x4d7c0f },
        { x: 163, y: 279.5, r: 6.8, iris: 0x84cc16 },
        { x: 184.5, y: 278.5, r: 7, iris: 0x84cc16 },
    ],
    sukuna: [
        { x: 167.5, y: 188, r: 16.2, iris: 0xdc2626 },
        { x: 231.5, y: 188, r: 16.2, iris: 0xdc2626 },
        { x: 171, y: 219.5, r: 10.2, iris: 0xdc2626 },
        { x: 228, y: 219.5, r: 10.2, iris: 0xdc2626 },
    ],
    geto: [
        { x: 175.5, y: 217.5, r: 12.8 },
        { x: 223.5, y: 217.5, r: 12.8 },
    ],
    mahito: [
        { x: 169.5, y: 197, r: 17.2, iris: 0x94a3b8 },
        { x: 230.5, y: 197, r: 17.2, iris: 0x1e3a8a },
    ],
    tanjiro: [
        { x: 169, y: 216, r: 19.6 },
        { x: 230, y: 216, r: 19.6 },
    ],
    nezuko: [
        { x: 173.5, y: 211, r: 17.2, iris: 0xf472b6 },
        { x: 225.5, y: 211, r: 17.2, iris: 0xf472b6 },
    ],
    zenitsu: [
        { x: 173.5, y: 216, r: 14.8, iris: 0xd97706 },
        { x: 225.5, y: 216, r: 14.8, iris: 0xd97706 },
    ],
    inosuke: [
        { x: 162.5, y: 172.5, r: 13.5, iris: 0x38bdf8 },
        { x: 236.5, y: 172.5, r: 13.5, iris: 0x38bdf8 },
    ],
    rengoku: [
        { x: 171, y: 208.5, r: 15.8, iris: 0xf97316 },
        { x: 228, y: 208.5, r: 15.8, iris: 0xf97316 },
    ],
    muzan: [
        { x: 171, y: 207, r: 19.5, iris: 0xef4444, style: "slit" },
        { x: 228, y: 207, r: 19.5, iris: 0xef4444, style: "slit" },
    ],
    asta: [
        { x: 170, y: 215.5, r: 16.8, iris: 0x22c55e },
        { x: 229, y: 215.5, r: 16.8, iris: 0x22c55e },
    ],
    yuno: [
        { x: 173, y: 217.5, r: 17.8, iris: 0xd97706 },
        { x: 226, y: 217.5, r: 17.8, iris: 0xd97706 },
    ],
};
