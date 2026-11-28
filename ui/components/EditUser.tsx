import {
    CheckIcon,
    PencilSquareIcon,
    XMarkIcon,
} from "@heroicons/react/24/solid";
import {
    FunctionComponent,
    KeyboardEvent,
    MutableRefObject,
    useEffect,
    useRef,
    useState,
} from "react";
import ReconnectingWebSocket from "reconnecting-websocket";
import { useAnonymousAuth } from "../hooks/auth";
import {
    MSG_LOCATION_TYPE,
    MSG_TYPE,
    sendMessage,
    WsMessage,
} from "../src/sock";
import { getIdFromToken, getUsernameFromToken } from "../utils";
import { getServers } from "../utils/game";

const EditUser: FunctionComponent<{
    socket?: MutableRefObject<ReconnectingWebSocket | null>;
    onSuccess?: (newUsername: string) => void;
}> = ({ socket, onSuccess }) => {
    const usernameInputRef = useRef<HTMLInputElement>(null);
    const [token, setToken] = useAnonymousAuth();
    const [editing, setEditing] = useState(false);
    const [draft, setDraft] = useState("");
    const [error, setError] = useState<string | null>(null);
    const [submitting, setSubmitting] = useState(false);

    const currentToken =
        token ||
        (typeof window !== "undefined" ? localStorage.getItem("auth") : null);
    const currentUsername = getUsernameFromToken(currentToken) || "";

    useEffect(() => {
        if (editing) {
            usernameInputRef.current?.focus();
            usernameInputRef.current?.select();
        }
    }, [editing]);

    const startEditing = () => {
        setError(null);
        setDraft(currentUsername);
        setEditing(true);
    };

    const cancelEditing = () => {
        setError(null);
        setEditing(false);
    };

    const submitUsername = async () => {
        const trimmed = draft.trim();
        if (
            trimmed.length < 3 ||
            trimmed.length >= 20 ||
            !/^[a-zA-Z0-9]+$/.test(trimmed)
        ) {
            setError("Username must be 3-19 letters or numbers (no spaces).");
            return;
        }
        if (trimmed === currentUsername) {
            setEditing(false);
            setError(null);
            return;
        }

        setSubmitting(true);
        setError(null);

        try {
            const activeToken = token || localStorage.getItem("auth");
            const servers = await getServers();

            if (!servers.length) {
                setError("Could not find any servers.");
                return;
            }

            let res: Response | null = null;
            for (const server of servers) {
                try {
                    res = await fetch(`${server}/anon`, {
                        method: "POST",
                        headers: {
                            "Content-Type": "application/json",
                        },
                        body: JSON.stringify({
                            id: getIdFromToken(activeToken),
                            username: trimmed,
                        }),
                    });
                    break;
                } catch {
                    // Try next server
                }
            }
            if (!res) {
                setError("Could not reach any game server.");
                return;
            }
            const data = await res.json();

            if (!res.ok || data.error) {
                setError(
                    data.error === "Error updating username"
                        ? "That username is already taken or could not be updated."
                        : data.error || "Failed to update username.",
                );
                return;
            }

            localStorage.setItem("auth", data.token);
            setToken(data.token);
            const updatedUsername = getUsernameFromToken(data.token) || trimmed;

            if (socket && socket.current != null) {
                const msg: WsMessage = {
                    l: MSG_LOCATION_TYPE.LOBBY,
                    t: MSG_TYPE.UPDATE_USERNAME,
                    username: updatedUsername,
                };
                sendMessage(socket.current, msg);
            }

            setEditing(false);
            onSuccess?.(updatedUsername);
        } catch (err) {
            console.error(err);
            setError("Network error while updating username.");
        } finally {
            setSubmitting(false);
        }
    };

    const handleKeyDown = (e: KeyboardEvent<HTMLInputElement>) => {
        if (e.key === "Enter" && !submitting) {
            submitUsername();
        } else if (e.key === "Escape") {
            cancelEditing();
        }
    };

    return (
        <div className="space-y-3">
            <div className="flex items-center justify-between gap-2">
                {!editing ? (
                    <>
                        <div className="min-w-0 flex-1 px-3.5 py-2.5 rounded-xl bg-[#F4F8FD] border border-[#0F2342]/10">
                            <p className="text-base font-bold text-[#0F2342] truncate">
                                {currentUsername}
                            </p>
                        </div>
                        <button
                            type="button"
                            aria-label="Edit username"
                            onClick={startEditing}
                            className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl bg-[#1E529B] hover:bg-[#174484] text-white text-sm font-bold border-b-2 border-[#0F2D5C] transition-colors"
                        >
                            <PencilSquareIcon className="w-4 h-4" />
                            Change
                        </button>
                    </>
                ) : (
                    <>
                        <input
                            ref={usernameInputRef}
                            value={draft}
                            disabled={submitting}
                            onChange={(e) => setDraft(e.target.value)}
                            onKeyDown={handleKeyDown}
                            className="flex-1 min-w-0 px-3.5 py-2 text-base font-semibold text-[#0F2342] bg-[#F4F8FD] border border-[#1E529B] rounded-xl focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#1E529B]/20"
                        />
                        <div className="flex items-center gap-1.5 shrink-0">
                            <button
                                type="button"
                                aria-label="Save username"
                                disabled={submitting}
                                onClick={submitUsername}
                                className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-[#2F8F4E] hover:bg-[#277A42] disabled:opacity-50 text-white border-b-2 border-[#1F6335] transition-colors"
                            >
                                <CheckIcon className="w-5 h-5" />
                            </button>
                            <button
                                type="button"
                                aria-label="Cancel editing"
                                disabled={submitting}
                                onClick={cancelEditing}
                                className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-[#EEF4FA] hover:bg-red-50 text-[#475D7A] hover:text-[#B82D1A] transition-colors"
                            >
                                <XMarkIcon className="w-5 h-5" />
                            </button>
                        </div>
                    </>
                )}
            </div>
            {error && (
                <p className="text-xs font-semibold text-[#B82D1A] bg-red-50 border border-red-200 rounded-xl px-3 py-2">
                    {error}
                </p>
            )}
        </div>
    );
};

export default EditUser;
