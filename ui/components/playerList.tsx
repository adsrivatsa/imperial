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
import botImage from "../public/assets/bot.png";

const AVATAR_BG: Record<string, string> = {
    red: "bg-[#E5612A] text-white",
    green: "bg-[#2F8F4E] text-white",
    yellow: "bg-[#F6C748] text-[#0F2342]",
    blue: "bg-[#1E529B] text-white",
    plum: "bg-[#C026D3] text-white",
    cyan: "bg-[#06B6D4] text-white",
    orange: "bg-[#F6943F] text-white",
    brown: "bg-[#9A5B25] text-white",
    purple: "bg-[#7C3AED] text-white",
};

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
                            "flex items-center gap-3 px-3.5 py-3 rounded-2xl border transition-colors",
                            player.Ready
                                ? "bg-[#EEF6E4]/85 border-[#97CC4E]/60"
                                : "bg-[#F7FAFE] border-[#0F2342]/10",
                            isSelf ? "ring-2 ring-[#1E529B]/25" : "",
                        )}
                    >
                        {/* Player color avatar */}
                        <div
                            className={classNames(
                                "flex h-9 w-9 shrink-0 items-center justify-center rounded-xl font-display font-bold text-sm shadow-sm overflow-hidden",
                                avatarStyle,
                            )}
                        >
                            {isBot ? (
                                <img
                                    src={botImage.src}
                                    alt="Bot"
                                    className="h-6 w-6 object-contain"
                                />
                            ) : (
                                initial
                            )}
                        </div>

                        {/* Player info */}
                        <div className="min-w-0 flex-1 text-left">
                            <div className="flex items-center gap-1.5">
                                <p className="text-sm font-bold text-[#0F2342] truncate">
                                    {player.Username}
                                </p>
                                {isSelf && (
                                    <span className="px-1.5 py-0.5 rounded-md bg-[#1E529B]/10 text-[#1E529B] text-[10px] font-bold uppercase tracking-wide">
                                        You
                                    </span>
                                )}
                                {player.Order === 0 && (
                                    <span className="px-1.5 py-0.5 rounded-md bg-[#FFF1E6] text-[#B82D1A] text-[10px] font-bold uppercase tracking-wide">
                                        Host
                                    </span>
                                )}
                            </div>
                            <p className="text-xs font-medium text-[#475D7A]">
                                {isBot
                                    ? "AI Player"
                                    : `${player.GamesFinished}/${player.GamesStarted} finished`}
                            </p>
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
                );
            })}
        </div>
    );
};

export default PlayerList;
