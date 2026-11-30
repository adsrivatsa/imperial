import { FunctionComponent, MutableRefObject } from "react";
import { LobbyState } from "../src/lobby";
import { hexToUrlString } from "../utils";
import { classNames } from "../utils/styles";
import ReconnectingWebSocket from "reconnecting-websocket";
import {
    CheckCircleIcon,
    PencilSquareIcon,
    XMarkIcon,
} from "@heroicons/react/24/solid";
import { UsernameChangeModal } from "./UsernameChangeModal";
import {
    MSG_LOCATION_TYPE,
    MSG_TYPE,
    sendMessage,
    WsMessage,
} from "../src/sock";
import Image from "next/image";
import botImage from "../public/assets/bot.svg";

const AVATAR_BG: Record<string, string> = {
    red: "bg-[#E51B1B] text-white",
    green: "bg-[#2F8F4E] text-white",
    yellow: "bg-[#F5DD0A] text-[#0F2342]",
    blue: "bg-[#2563EB] text-white",
    plum: "bg-[#C91ACB] text-white",
    cyan: "bg-[#00B8C7] text-white",
    white: "bg-white text-[#0F2342] ring-1 ring-[#0F2342]/20",
    black: "bg-[#2F3338] text-white",
};

const COLOR_OPTIONS: {
    hex: string;
    name: string;
    swatch: string;
    darkCheck?: boolean;
}[] = [
    { hex: "#ff0000", name: "Red", swatch: "bg-[#E51B1B]" },
    { hex: "#00ff00", name: "Green", swatch: "bg-[#22C55E]" },
    { hex: "#0000ff", name: "Blue", swatch: "bg-[#2563EB]" },
    { hex: "#ffff00", name: "Yellow", swatch: "bg-[#F5DD0A]", darkCheck: true },
    { hex: "#fc41ec", name: "Plum", swatch: "bg-[#C91ACB]" },
    { hex: "#26eded", name: "Cyan", swatch: "bg-[#00CDD9]", darkCheck: true },
    {
        hex: "#ffffff",
        name: "White",
        swatch: "bg-white border border-[#0F2342]/25",
        darkCheck: true,
    },
    { hex: "#000000", name: "Black", swatch: "bg-[#2F3338]" },
];

const PlayerList: FunctionComponent<{
    lobbyState: LobbyState;
    socket: MutableRefObject<ReconnectingWebSocket | null>;
}> = ({ lobbyState, socket }) => {
    const usernameModal = UsernameChangeModal(socket);

    const kickUser = (username: string) => {
        if (socket.current != null) {
            const msg: WsMessage = {
                l: MSG_LOCATION_TYPE.LOBBY,
                t: MSG_TYPE.KICK,
                username: username,
            };
            sendMessage(socket.current, msg);
        }
    };

    const selectColor = (color: string) => {
        if (socket.current != null) {
            const msg: WsMessage = {
                l: MSG_LOCATION_TYPE.LOBBY,
                t: MSG_TYPE.SET_COLOR,
                color,
            };
            sendMessage(socket.current, msg);
        }
    };

    const takenByOther: Record<string, string> = {};
    for (const p of lobbyState.players) {
        if (p.Order !== lobbyState.order && p.Color) {
            takenByOther[p.Color.toLowerCase()] = p.Username;
        }
    }

    return (
        <div className="space-y-2.5">
            {usernameModal.component}

            {lobbyState.players.map((player) => {
                const isSelf = player.Order === lobbyState.order;
                const isBot = player.Username.endsWith("*");
                const colorKey = hexToUrlString(player.Color);
                const avatarStyle =
                    AVATAR_BG[colorKey] || "bg-[#1E529B] text-white";
                const initial = (player.Username || "?")
                    .charAt(0)
                    .toUpperCase();

                return (
                    <div
                        key={player.Order}
                        className={classNames(
                            "px-3.5 py-3 rounded-2xl border transition-colors",
                            player.Ready
                                ? "bg-[#EEF6E4]/90 border-[#97CC4E]/60"
                                : "bg-[#F7FAFE] border-[#0F2342]/10",
                            isSelf ? "ring-2 ring-[#1E529B]/25" : "",
                        )}
                    >
                        <div className="flex items-center gap-3">
                            {/* Player color avatar */}
                            <div
                                className={classNames(
                                    "flex h-9 w-9 shrink-0 items-center justify-center rounded-xl font-display font-bold text-sm shadow-sm overflow-hidden",
                                    avatarStyle,
                                )}
                            >
                                {isBot ? (
                                    <Image
                                        src={botImage}
                                        alt="Bot"
                                        width={24}
                                        height={24}
                                        className="h-6 w-6 object-contain"
                                    />
                                ) : (
                                    initial
                                )}
                            </div>

                            {/* Player info */}
                            <div className="min-w-0 flex-1 text-left">
                                <p className="text-sm font-bold text-[#0F2342] truncate">
                                    {player.Username}
                                </p>
                                <div className="flex items-center gap-1.5 flex-wrap mt-0.5">
                                    {isSelf && (
                                        <span className="px-1.5 py-0.5 rounded-md bg-[#1E529B]/10 text-[#1E529B] text-[10px] font-bold uppercase tracking-wide leading-none">
                                            You
                                        </span>
                                    )}
                                    {player.Order === 0 && (
                                        <span className="px-1.5 py-0.5 rounded-md bg-[#FFF1E6] text-[#B82D1A] text-[10px] font-bold uppercase tracking-wide leading-none">
                                            Host
                                        </span>
                                    )}
                                    <p className="text-xs font-medium text-[#475D7A] truncate">
                                        {isBot
                                            ? "AI Player"
                                            : `${player.GamesFinished}/${player.GamesStarted} finished`}
                                    </p>
                                </div>
                            </div>

                            {/* Status + Actions */}
                            <div className="flex items-center gap-1.5 shrink-0">
                                {player.Ready ? (
                                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-lg bg-[#2F8F4E]/15 text-[#26733F] text-xs font-bold">
                                        <CheckCircleIcon className="h-3.5 w-3.5" />
                                        Ready
                                    </span>
                                ) : (
                                    <span className="px-2 py-0.5 rounded-lg bg-[#0F2342]/5 text-[#475D7A] text-xs font-semibold">
                                        Waiting
                                    </span>
                                )}

                                {isSelf ? (
                                    <button
                                        type="button"
                                        onClick={usernameModal.openModal}
                                        title="Edit username"
                                        className="p-1.5 rounded-lg text-[#475D7A] hover:text-[#1E529B] hover:bg-white/80 transition-colors"
                                    >
                                        <PencilSquareIcon className="w-4 h-4" />
                                    </button>
                                ) : (
                                    lobbyState.order === 0 && (
                                        <button
                                            type="button"
                                            onClick={() =>
                                                kickUser(player.Username)
                                            }
                                            title={`Kick ${player.Username}`}
                                            className="p-1.5 rounded-lg text-[#475D7A] hover:text-[#B82D1A] hover:bg-red-50 transition-colors"
                                        >
                                            <XMarkIcon className="w-4 h-4" />
                                        </button>
                                    )
                                )}
                            </div>
                        </div>

                        {isSelf && (
                            <div className="mt-2.5 pt-2.5 border-t border-[#0F2342]/10 flex items-center justify-between gap-2">
                                <span className="text-[11px] font-bold uppercase tracking-wider text-[#475D7A]">
                                    Color
                                </span>
                                <div className="flex items-center gap-1 flex-nowrap">
                                    {COLOR_OPTIONS.map((opt) => {
                                        const isSelected =
                                            player.Color?.toLowerCase() ===
                                            opt.hex;
                                        const takenUser = takenByOther[opt.hex];
                                        const isDisabled = Boolean(takenUser);
                                        return (
                                            <button
                                                key={opt.hex}
                                                type="button"
                                                disabled={isDisabled}
                                                onClick={() =>
                                                    selectColor(opt.hex)
                                                }
                                                title={
                                                    isSelected
                                                        ? `${opt.name} (selected)`
                                                        : isDisabled
                                                          ? `${opt.name} (taken by ${takenUser})`
                                                          : `Choose ${opt.name}`
                                                }
                                                aria-label={`Choose ${opt.name}`}
                                                className={classNames(
                                                    "relative flex h-[22px] w-[22px] shrink-0 items-center justify-center rounded-md transition-transform",
                                                    opt.swatch,
                                                    isSelected
                                                        ? "ring-2 ring-offset-2 ring-[#1E529B] scale-105"
                                                        : isDisabled
                                                          ? "opacity-25 cursor-not-allowed"
                                                          : "hover:scale-110 cursor-pointer shadow-sm",
                                                )}
                                            >
                                                {isSelected && (
                                                    <svg
                                                        viewBox="0 0 16 16"
                                                        className={classNames(
                                                            "h-3.5 w-3.5",
                                                            opt.darkCheck
                                                                ? "text-[#0F2342]"
                                                                : "text-white",
                                                        )}
                                                        fill="none"
                                                        stroke="currentColor"
                                                        strokeWidth="2.6"
                                                        strokeLinecap="round"
                                                        strokeLinejoin="round"
                                                    >
                                                        <path d="M3.5 8.5l3 3 6-6.5" />
                                                    </svg>
                                                )}
                                                {isDisabled && (
                                                    <XMarkIcon
                                                        className={classNames(
                                                            "h-3.5 w-3.5",
                                                            opt.darkCheck
                                                                ? "text-[#0F2342]"
                                                                : "text-white",
                                                        )}
                                                    />
                                                )}
                                            </button>
                                        );
                                    })}
                                </div>
                            </div>
                        )}
                    </div>
                );
            })}
        </div>
    );
};

export default PlayerList;
