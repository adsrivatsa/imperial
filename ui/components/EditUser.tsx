import {
    CheckCircleIcon,
    PencilSquareIcon,
    XCircleIcon,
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
import { classNames } from "../utils/styles";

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

    const currentToken = token || localStorage.getItem("auth");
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
        if (trimmed.length < 3 || trimmed.length >= 20 || !/^[a-zA-Z0-9]+$/.test(trimmed)) {
            setError("Username must be 3–19 letters or numbers (no spaces).");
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

            const res = await fetch(`${servers[0]}/anon`, {
                method: "POST",
                headers: {
                    "Content-Type": "application/json",
                },
                body: JSON.stringify({
                    id: getIdFromToken(activeToken),
                    username: trimmed,
                }),
            });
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
        <div className="text-black">
            <div className="flex items-center justify-between gap-2">
                {!editing ? (
                    <>
                        <p className={classNames("text-xl font-medium truncate")}>
                            {currentUsername}
                        </p>
                        <button
                            type="button"
                            aria-label="Edit username"
                            onClick={startEditing}
                            className="text-gray-700 hover:text-black"
                        >
                            <PencilSquareIcon className="w-6 h-6" />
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
                            className="bg-white text-black border border-gray-400 focus:outline-none focus:ring-2 focus:ring-indigo-500 font-medium flex-1 h-8 px-2 text-lg rounded-lg"
                        />
                        <div className="flex items-center gap-1">
                            <button
                                type="button"
                                aria-label="Save username"
                                disabled={submitting}
                                onClick={submitUsername}
                                className="text-green-600 hover:text-green-800 disabled:opacity-50"
                            >
                                <CheckCircleIcon className="w-6 h-6" />
                            </button>
                            <button
                                type="button"
                                aria-label="Cancel editing"
                                disabled={submitting}
                                onClick={cancelEditing}
                                className="text-red-600 hover:text-red-800 disabled:opacity-50"
                            >
                                <XCircleIcon className="w-6 h-6" />
                            </button>
                        </div>
                    </>
                )}
            </div>
            {error && (
                <p className="mt-2 text-sm text-red-600">{error}</p>
            )}
        </div>
    );
};

export default EditUser;
