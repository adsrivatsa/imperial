import {
    Fragment,
    FunctionComponent,
    KeyboardEventHandler,
    useEffect,
    useReducer,
    useRef,
    useState,
} from "react";
import Link from "next/link";
import { classNames } from "../utils/styles";
import { useSocket } from "../hooks/socket";
import {
    MSG_LOCATION_TYPE,
    MSG_TYPE,
    sendMessage,
    SOCKET_STATE,
    WsMessage,
} from "../src/sock";
import { lobbyReducer, getInitialLobbyState, GAME_MODE } from "../src/lobby";
import Error from "next/error";
import Pixi from "./pixi";
import PlayerList from "./playerList";
import { disconnect } from "../hooks/socket";
import { useGameServer } from "../hooks/gameServer";
import { ocean as oceanSpinner } from "./spinner";
import { useRouter } from "next/router";
import Header from "./header";
import StyledSelect from "./StyledSelect";
import { IAdvancedSettings, IGameSettings } from "../tsg";
import { capitalizeFirstLetter, toggleFullscreen } from "../utils";
import { Combobox, Transition } from "@headlessui/react";
import {
    ArrowLeftIcon,
    CheckIcon,
    ChevronUpDownIcon,
    ClipboardDocumentCheckIcon,
    ClipboardDocumentIcon,
    PaperAirplaneIcon,
    PlayIcon,
    UserPlusIcon,
} from "@heroicons/react/24/solid";

const labelClasses =
    "block text-xs font-bold uppercase tracking-wider text-[#475D7A] mb-1.5 text-left";

const MODE_OPTIONS = [
    { value: GAME_MODE.Base, label: "Basic" },
    { value: GAME_MODE.CitiesAndKnights, label: "Wonders & Warriors" },
];

const MAX_PLAYERS_OPTIONS = [2, 3, 4, 5, 6, 7, 8].map((n) => ({
    value: n,
    label: `${n} Players`,
}));

const VICTORY_POINTS_OPTIONS = [
    5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20, 21,
].map((n) => ({ value: n, label: `${n} VP` }));

const DISCARD_LIMIT_OPTIONS = [5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15].map(
    (n) => ({ value: n, label: `${n} Cards` }),
);

const SPEED_OPTIONS = ["slow", "normal", "fast"].map((n) => ({
    value: n,
    label: capitalizeFirstLetter(n),
}));

const sendSinglePlayerMessage = (e: any) => {
    const target: WebSocket = e.target;
    const msg: WsMessage = {
        l: MSG_LOCATION_TYPE.LOBBY,
        t: MSG_TYPE.SINGLE_PLAYER,
    };
    sendMessage(target, msg);
};

const Game: FunctionComponent<{ gameId: string }> = ({ gameId }) => {
    const [lobbyState, dispatch] = useReducer(
        lobbyReducer,
        getInitialLobbyState(),
    );
    const [copied, setCopied] = useState(false);
    const [chatInput, setChatInput] = useState("");
    const [dismissPortraitNotice, setDismissPortraitNotice] = useState(false);
    const chatDivRef = useRef<HTMLDivElement | null>(null);
    const router = useRouter();

    useEffect(() => {
        if (chatDivRef.current) {
            chatDivRef.current.scrollTop = chatDivRef.current.scrollHeight;
        }
    }, [lobbyState.chatMessages.length]);

    const [gameServer, gameExists] = useGameServer(gameId);
    const { socket, socketState } = useSocket(
        gameId,
        true,
        MSG_LOCATION_TYPE.LOBBY,
        dispatch,
        undefined,
        gameExists,
        gameServer,
    );

    if (router.query.sp && socket.current) {
        socket.current.removeEventListener("open", sendSinglePlayerMessage);
        socket.current.addEventListener("open", sendSinglePlayerMessage);
        if (socket.current.OPEN) {
            sendSinglePlayerMessage({ target: socket.current });
        }
    }

    const [mapQuery, setMapQuery] = useState("");
    const nonEmptyMapNames = (lobbyState.settingsOptions?.MapName || []).filter(
        (n) => n && n.trim() !== "",
    );
    const filteredMaps =
        mapQuery === ""
            ? nonEmptyMapNames
            : nonEmptyMapNames.filter(
                  (n) =>
                      !n.startsWith("---") &&
                      n
                          .toLowerCase()
                          .replace(/\s+/g, "")
                          .includes(
                              mapQuery.toLowerCase().replace(/\s+/g, ""),
                          ),
              );

    const isHost = lobbyState.order === 0;

    const sendSettings = () => {
        if (socket.current != null) {
            const msg: WsMessage = {
                l: MSG_LOCATION_TYPE.LOBBY,
                t: MSG_TYPE.SET_SETTINGS,
                settings: lobbyState.settings,
            };
            sendMessage(socket.current, msg);
        }
    };

    const sendAdvancedSettings = () => {
        if (socket.current != null) {
            const msg: WsMessage = {
                l: MSG_LOCATION_TYPE.LOBBY,
                t: MSG_TYPE.SET_ADVANCED_SETTINGS,
                advanced: lobbyState.advanced,
            };
            sendMessage(socket.current, msg);
        }
    };

    const changeMode = (mode: number) => {
        lobbyState.settings.Mode = mode;
        lobbyState.settings.VictoryPoints =
            lobbyState.settings.Mode == GAME_MODE.CitiesAndKnights ? 13 : 10;
        sendSettings();
    };

    const changeMap = (name: string) => {
        lobbyState.settings.MapName = name;
        sendSettings();
    };

    const changeMaxPlayers = (maxPlayers: number) => {
        lobbyState.settings.MaxPlayers = maxPlayers;
        lobbyState.settings.SpecialBuild = lobbyState.settings.MaxPlayers > 4;
        sendSettings();
    };

    const changeDiscard = (limit: number) => {
        lobbyState.settings.DiscardLimit = limit;
        sendSettings();
    };

    const changeVicP = (vp: number) => {
        lobbyState.settings.VictoryPoints = vp;
        sendSettings();
    };

    const changeSpeed = (speed: string) => {
        lobbyState.settings.Speed = speed;
        sendSettings();
    };

    const botAdd = () => {
        if (socket.current != null) {
            const msg: WsMessage = {
                l: MSG_LOCATION_TYPE.LOBBY,
                t: MSG_TYPE.BOT_ADD,
            };
            sendMessage(socket.current, msg);
        }
    };

    const toggleReady = () => {
        if (socket.current != null) {
            const msg: WsMessage = {
                l: MSG_LOCATION_TYPE.LOBBY,
                t: MSG_TYPE.READY,
                ready: !lobbyState.ready,
            };
            sendMessage(socket.current, msg);
        }
    };

    const startGame = () => {
        if (socket.current != null) {
            const msg: WsMessage = {
                l: MSG_LOCATION_TYPE.LOBBY,
                t: MSG_TYPE.START_GAME,
            };
            sendMessage(socket.current, msg);
        }
    };

    const submitChat = () => {
        const val = chatInput.trim();
        if (socket.current != null && val) {
            const msg: WsMessage = {
                l: MSG_LOCATION_TYPE.CHAT,
                t: MSG_TYPE.CHAT,
                cmsg: val,
            };
            setChatInput("");
            sendMessage(socket.current, msg);
        }
    };

    const handleChatKeyDown: KeyboardEventHandler<HTMLInputElement> = (
        event,
    ) => {
        if (event.key.includes("Enter")) {
            submitChat();
        }
    };

    const handleCopyInvite = async () => {
        if (typeof window === "undefined") return;
        try {
            await navigator.clipboard.writeText(window.location.href);
            setCopied(true);
            setTimeout(() => setCopied(false), 2000);
        } catch (err) {
            console.error("Failed to copy invite link", err);
        }
    };

    if (socketState == SOCKET_STATE.ERROR || gameExists === false)
        return (
            <>
                <Header />
                <Error statusCode={404} />
            </>
        );

    if (socketState == SOCKET_STATE.INIT) {
        return (
            <div className="relative flex flex-col h-screen w-full overflow-hidden">
                <Header />
                <div className="flex-1 flex items-center justify-center">
                    <div className="rounded-3xl bg-white/90 backdrop-blur-md border border-white/90 shadow-[0_14px_40px_rgba(15,45,92,0.1)] px-10 py-4">
                        {oceanSpinner("Joining room...")}
                    </div>
                </div>
            </div>
        );
    }

    if (lobbyState.started) {
        disconnect(socket);
        return (
            <>
                <Pixi gameId={gameId} order={lobbyState.order} />
                {!dismissPortraitNotice && (
                    <div className="fixed inset-0 z-50 hidden portrait:flex flex-col items-center justify-center bg-[#0F2342]/85 backdrop-blur-md p-6 text-center">
                        <div className="max-w-xs w-full rounded-3xl bg-white/95 border border-white shadow-[0_18px_45px_rgba(15,45,92,0.3)] p-6 space-y-4">
                            <h2 className="font-display font-bold text-xl text-[#0F2342]">
                                Rotate for Best View
                            </h2>
                            <p className="text-sm text-[#475D7A] leading-relaxed">
                                Imperials plays best in landscape mode on phones.
                                Rotate your device, or continue in portrait.
                            </p>
                            <div className="flex flex-col gap-2.5 pt-1">
                                <button
                                    type="button"
                                    className="w-full py-2.5 px-4 rounded-xl bg-[#E5612A] hover:bg-[#D5521D] text-white font-display font-bold text-sm border-b-4 border-[#B82D1A] active:translate-y-[1px] active:border-b-2 transition-all"
                                    onClick={() =>
                                        setDismissPortraitNotice(true)
                                    }
                                >
                                    Play in Portrait Anyway
                                </button>
                                <button
                                    type="button"
                                    className="w-full py-2 px-4 rounded-xl bg-[#EEF4FA] hover:bg-[#E1ECFA] text-[#0F2342] font-semibold text-xs transition-colors"
                                    onClick={toggleFullscreen}
                                >
                                    Toggle Fullscreen
                                </button>
                            </div>
                        </div>
                    </div>
                )}
            </>
        );
    }

    function renderToggleCard(
        text: string,
        checked: boolean,
        id: string,
        onToggle: (next: boolean) => void,
    ) {
        return (
            <button
                type="button"
                role="switch"
                aria-checked={checked}
                id={id}
                disabled={!isHost}
                onClick={() => onToggle(!checked)}
                className={classNames(
                    "flex items-center justify-between gap-3 w-full px-3.5 py-2.5 rounded-xl border text-left transition-all",
                    checked
                        ? "bg-[#EEF6E4] border-[#97CC4E]/70 text-[#0F2342]"
                        : "bg-[#F4F8FD] border-[#0F2342]/10 text-[#475D7A]",
                    isHost
                        ? "cursor-pointer hover:border-[#1E529B]/40"
                        : "opacity-75 cursor-not-allowed",
                )}
            >
                <span className="text-sm font-semibold">{text}</span>
                <span
                    className={classNames(
                        "relative inline-flex h-5 w-9 shrink-0 items-center rounded-full transition-colors",
                        checked ? "bg-[#2F8F4E]" : "bg-[#0F2342]/20",
                    )}
                >
                    <span
                        className={classNames(
                            "inline-block h-3.5 w-3.5 transform rounded-full bg-white shadow-sm transition-transform",
                            checked ? "translate-x-4" : "translate-x-1",
                        )}
                    />
                </span>
            </button>
        );
    }

    function getCheckBox(text: string, setting: keyof IGameSettings) {
        return renderToggleCard(
            text,
            Boolean(lobbyState.settings[setting]),
            setting,
            (next) => {
                lobbyState.settings[setting] = next as never;
                sendSettings();
            },
        );
    }

    function getAdvancedCheckBox(
        text: string,
        setting: keyof IAdvancedSettings,
    ) {
        return renderToggleCard(
            text,
            Boolean(lobbyState.advanced[setting]),
            setting,
            (next) => {
                lobbyState.advanced[setting] = next as never;
                sendAdvancedSettings();
            },
        );
    }

    return (
        <div className="relative flex flex-col min-h-[100dvh] lg:h-screen w-full lg:overflow-hidden">
            <Header socket={socket} />

            <div className="relative z-10 flex-1 flex flex-col max-w-6xl w-full mx-auto px-4 sm:px-6 pt-4 pb-6 lg:pb-5 lg:min-h-0">
                {/* Room Top Bar */}
                <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
                    <div className="flex items-center gap-3">
                        <Link
                            href="/lobby"
                            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white/90 hover:bg-white backdrop-blur-md border border-white text-sm font-semibold text-[#0F2342] shadow-sm transition-colors"
                        >
                            <ArrowLeftIcon className="h-4 w-4 text-[#1E529B]" />
                            Lobby
                        </Link>
                        <h1 className="font-display font-bold text-2xl sm:text-3xl text-[#0F2342] tracking-tight">
                            Game Room
                        </h1>
                        <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/90 backdrop-blur-sm border border-white text-xs font-bold text-[#475D7A] shadow-sm">
                            {lobbyState.players.length}/
                            {lobbyState.settings.MaxPlayers} players
                        </span>
                    </div>

                    <button
                        type="button"
                        onClick={handleCopyInvite}
                        className={classNames(
                            "inline-flex items-center gap-2 px-4 py-2 rounded-xl backdrop-blur-md border text-sm font-semibold shadow-sm transition-all",
                            copied
                                ? "bg-[#EEF6E4] border-[#97CC4E] text-[#26733F]"
                                : "bg-white/90 hover:bg-white border-white text-[#0F2342]",
                        )}
                    >
                        {copied ? (
                            <>
                                <ClipboardDocumentCheckIcon className="h-4 w-4 text-[#2F8F4E]" />
                                Link copied
                            </>
                        ) : (
                            <>
                                <ClipboardDocumentIcon className="h-4 w-4 text-[#1E529B]" />
                                Copy invite link
                            </>
                        )}
                    </button>
                </div>

                {/* 3-Column Workspace */}
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 lg:flex-1 lg:min-h-0 lg:overflow-hidden">
                    {/* Column 1: Game Settings */}
                    <section className="lg:col-span-5 flex flex-col lg:min-h-0 rounded-3xl bg-white/90 backdrop-blur-md border border-white/90 shadow-[0_14px_40px_rgba(15,45,92,0.1)] overflow-hidden">
                        <div className="px-5 pt-4 pb-3 border-b border-[#0F2342]/5 flex items-center justify-between">
                            <h2 className="font-display font-bold text-lg text-[#0F2342]">
                                Game Settings
                            </h2>
                            {!isHost && (
                                <span className="text-xs font-semibold text-[#475D7A]">
                                    Host only
                                </span>
                            )}
                        </div>

                        <div className="flex-1 overflow-y-auto px-5 py-4 space-y-4">
                            {/* Mode & Map */}
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                                <div>
                                    <span className={labelClasses}>Mode</span>
                                    <StyledSelect
                                        ariaLabel="Game Mode"
                                        value={lobbyState.settings.Mode}
                                        onChange={changeMode}
                                        options={MODE_OPTIONS}
                                        disabled={!isHost}
                                    />
                                </div>

                                <div>
                                    <label
                                        className={labelClasses}
                                        htmlFor="mapName"
                                    >
                                        Map
                                    </label>
                                    <Combobox
                                        value={lobbyState.settings.MapName}
                                        onChange={changeMap}
                                        disabled={!isHost}
                                    >
                                        <div className="relative">
                                            <div className="relative w-full text-left bg-[#F4F8FD] border border-[#0F2342]/10 rounded-xl overflow-hidden focus-within:bg-white focus-within:border-[#1E529B] focus-within:ring-2 focus-within:ring-[#1E529B]/20">
                                                <Combobox.Input
                                                    id="mapName"
                                                    className="w-full border-none bg-transparent focus:ring-0 py-2 pl-3 pr-9 text-sm font-semibold text-[#0F2342] disabled:opacity-60"
                                                    autoComplete="off"
                                                    onChange={(event: any) =>
                                                        setMapQuery(
                                                            event.target.value,
                                                        )
                                                    }
                                                />
                                                <Combobox.Button className="absolute inset-y-0 right-0 flex items-center pr-2.5">
                                                    <ChevronUpDownIcon
                                                        className="w-4 h-4 text-[#475D7A]"
                                                        aria-hidden="true"
                                                    />
                                                </Combobox.Button>
                                            </div>
                                            <Transition
                                                as={Fragment}
                                                leave="transition ease-in duration-100"
                                                leaveFrom="opacity-100"
                                                leaveTo="opacity-0"
                                                afterLeave={() =>
                                                    setMapQuery("")
                                                }
                                            >
                                                <Combobox.Options className="absolute z-20 w-full py-1 mt-1 overflow-auto text-sm bg-white rounded-xl shadow-[0_12px_32px_rgba(15,45,92,0.16)] max-h-56 ring-1 ring-[#0F2342]/10 focus:outline-none">
                                                    {filteredMaps.length ===
                                                        0 &&
                                                    mapQuery !== "" ? (
                                                        <div className="cursor-default select-none py-2 px-3 text-[#475D7A]">
                                                            Nothing found.
                                                        </div>
                                                    ) : (
                                                        filteredMaps.map(
                                                            (name: string) => {
                                                                if (
                                                                    name.startsWith(
                                                                        "---",
                                                                    )
                                                                ) {
                                                                    return (
                                                                        <div
                                                                            key={
                                                                                name
                                                                            }
                                                                            className="px-3 pt-2 pb-1 text-[11px] font-bold uppercase tracking-wider text-[#475D7A] select-none truncate"
                                                                        >
                                                                            {name.replace(
                                                                                /^-+\s*|\s*-+$/g,
                                                                                "",
                                                                            )}
                                                                        </div>
                                                                    );
                                                                }
                                                                return (
                                                                    <Combobox.Option
                                                                        key={
                                                                            name
                                                                        }
                                                                        className={({
                                                                            active,
                                                                        }) =>
                                                                            classNames(
                                                                                "select-none relative py-2 pl-9 pr-3 cursor-pointer font-medium",
                                                                                active
                                                                                    ? "bg-[#EEF4FA] text-[#1E529B]"
                                                                                    : "text-[#0F2342]",
                                                                            )
                                                                        }
                                                                        value={
                                                                            name
                                                                        }
                                                                    >
                                                                        {({
                                                                            selected,
                                                                        }) => (
                                                                            <>
                                                                                <span
                                                                                    className={classNames(
                                                                                        "block truncate text-left",
                                                                                        selected
                                                                                            ? "font-bold"
                                                                                            : "font-medium",
                                                                                    )}
                                                                                >
                                                                                    {
                                                                                        name
                                                                                    }
                                                                                </span>
                                                                                {selected ? (
                                                                                    <span className="absolute inset-y-0 left-0 flex items-center pl-2.5 text-[#E5612A]">
                                                                                        <CheckIcon
                                                                                            className="w-4 h-4"
                                                                                            aria-hidden="true"
                                                                                        />
                                                                                    </span>
                                                                                ) : null}
                                                                            </>
                                                                        )}
                                                                    </Combobox.Option>
                                                                );
                                                            },
                                                        )
                                                    )}
                                                </Combobox.Options>
                                            </Transition>
                                        </div>
                                    </Combobox>
                                </div>
                            </div>

                            {/* Numbers & Speed */}
                            <div className="grid grid-cols-2 gap-3">
                                <div>
                                    <span className={labelClasses}>
                                        Max Players
                                    </span>
                                    <StyledSelect
                                        ariaLabel="Max Players"
                                        value={lobbyState.settings.MaxPlayers}
                                        onChange={changeMaxPlayers}
                                        options={MAX_PLAYERS_OPTIONS}
                                        disabled={!isHost}
                                    />
                                </div>

                                <div>
                                    <span className={labelClasses}>
                                        Victory Points
                                    </span>
                                    <StyledSelect
                                        ariaLabel="Victory Points"
                                        value={
                                            lobbyState.settings.VictoryPoints
                                        }
                                        onChange={changeVicP}
                                        options={VICTORY_POINTS_OPTIONS}
                                        disabled={!isHost}
                                    />
                                </div>

                                <div>
                                    <span className={labelClasses}>
                                        Discard Limit
                                    </span>
                                    <StyledSelect
                                        ariaLabel="Discard Limit"
                                        value={lobbyState.settings.DiscardLimit}
                                        onChange={changeDiscard}
                                        options={DISCARD_LIMIT_OPTIONS}
                                        disabled={!isHost}
                                    />
                                </div>

                                <div>
                                    <span className={labelClasses}>
                                        Game Speed
                                    </span>
                                    <StyledSelect
                                        ariaLabel="Game Speed"
                                        value={lobbyState.settings.Speed}
                                        onChange={changeSpeed}
                                        options={SPEED_OPTIONS}
                                        disabled={!isHost}
                                    />
                                </div>
                            </div>

                            {/* Rule Toggles */}
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-1">
                                {getCheckBox("Private Game", "Private")}
                                {getCheckBox(
                                    "Special Build Phase",
                                    "SpecialBuild",
                                )}
                                {getCheckBox("Balanced Dice", "EnableKarma")}
                                {getCheckBox("Advanced", "Advanced")}
                            </div>

                            {lobbyState.settings.Advanced && (
                                <div className="pt-2 border-t border-[#0F2342]/10 space-y-2">
                                    <div className="text-xs font-bold uppercase tracking-wider text-[#475D7A]">
                                        Advanced Settings
                                    </div>
                                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                                        {getAdvancedCheckBox(
                                            "Re-roll on 7",
                                            "RerollOn7",
                                        )}
                                        {getAdvancedCheckBox(
                                            "No adjacent same numbers",
                                            "NoAdjacentNumbers",
                                        )}
                                        {getAdvancedCheckBox(
                                            "No adjacent same tiles",
                                            "NoAdjacentTiles",
                                        )}
                                    </div>
                                </div>
                            )}
                        </div>

                        {/* Sticky Footer: Ready & Start */}
                        <div className="px-5 py-4 border-t border-[#0F2342]/5 bg-[#F7FAFE]/80 grid grid-cols-2 gap-3">
                            <button
                                type="button"
                                onClick={toggleReady}
                                className={classNames(
                                    "inline-flex items-center justify-center gap-2 py-3 px-4 rounded-xl font-display font-bold text-base border-b-4 active:translate-y-[1px] active:border-b-2 transition-all",
                                    lobbyState.ready
                                        ? "bg-[#2F8F4E] hover:bg-[#277A42] text-white border-[#1F6335]"
                                        : "bg-white hover:bg-[#EEF4FA] text-[#0F2342] border-[#0F2342]/20 border",
                                )}
                            >
                                <CheckIcon className="h-5 w-5" />
                                {lobbyState.ready ? "Ready" : "Mark Ready"}
                            </button>

                            <button
                                type="button"
                                disabled={!isHost || !lobbyState.canStart}
                                onClick={startGame}
                                className={classNames(
                                    "inline-flex items-center justify-center gap-2 py-3 px-4 rounded-xl font-display font-bold text-base border-b-4 transition-all",
                                    isHost && lobbyState.canStart
                                        ? "bg-[#E5612A] hover:bg-[#D5521D] text-white border-[#B82D1A] active:translate-y-[1px] active:border-b-2 shadow-[0_8px_20px_rgba(229,97,42,0.28)]"
                                        : "bg-[#0F2342]/10 text-[#475D7A]/60 border-transparent cursor-not-allowed",
                                )}
                            >
                                <PlayIcon className="h-5 w-5" />
                                Start Game
                            </button>
                        </div>
                    </section>

                    {/* Column 2: Players */}
                    <section className="lg:col-span-4 flex flex-col lg:min-h-0 rounded-3xl bg-white/90 backdrop-blur-md border border-white/90 shadow-[0_14px_40px_rgba(15,45,92,0.1)] overflow-hidden">
                        <div className="px-5 pt-4 pb-3 border-b border-[#0F2342]/5 flex items-center justify-between gap-2">
                            <h2 className="font-display font-bold text-lg text-[#0F2342]">
                                Players
                            </h2>
                            <button
                                type="button"
                                disabled={
                                    !isHost ||
                                    lobbyState.players.length >=
                                        lobbyState.settings.MaxPlayers
                                }
                                onClick={botAdd}
                                className={classNames(
                                    "inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold transition-all",
                                    isHost &&
                                        lobbyState.players.length <
                                            lobbyState.settings.MaxPlayers
                                        ? "bg-[#1E529B] hover:bg-[#174484] text-white border-b-2 border-[#0F2D5C] active:translate-y-[1px]"
                                        : "bg-[#0F2342]/10 text-[#475D7A]/60 cursor-not-allowed",
                                )}
                            >
                                <UserPlusIcon className="h-4 w-4" />
                                Add Bot
                            </button>
                        </div>

                        <div className="flex-1 overflow-y-auto px-4 py-4">
                            <PlayerList
                                lobbyState={lobbyState}
                                socket={socket}
                            />
                        </div>
                    </section>

                    {/* Column 3: Chat */}
                    <section className="lg:col-span-3 flex flex-col h-[320px] lg:h-auto lg:min-h-0 rounded-3xl bg-white/90 backdrop-blur-md border border-white/90 shadow-[0_14px_40px_rgba(15,45,92,0.1)] overflow-hidden">
                        <div className="px-5 pt-4 pb-3 border-b border-[#0F2342]/5">
                            <h2 className="font-display font-bold text-lg text-[#0F2342]">
                                Chat
                            </h2>
                        </div>

                        <div
                            ref={chatDivRef}
                            className="flex-1 overflow-y-auto px-4 py-3 space-y-2 text-left"
                        >
                            {lobbyState.chatMessages.length === 0 ? (
                                <p className="text-xs text-[#475D7A]/70 text-center py-8">
                                    No messages yet.
                                </p>
                            ) : (
                                lobbyState.chatMessages.map((m) => (
                                    <div
                                        key={m.id}
                                        className="px-3 py-2 rounded-xl bg-[#F4F8FD] text-sm text-[#0F2342] break-words"
                                    >
                                        {m.msg}
                                    </div>
                                ))
                            )}
                        </div>

                        <div className="p-3 border-t border-[#0F2342]/5 bg-[#F7FAFE]/80">
                            <div className="flex items-center gap-2">
                                <input
                                    type="text"
                                    value={chatInput}
                                    onChange={(e) =>
                                        setChatInput(e.target.value)
                                    }
                                    onKeyDown={handleChatKeyDown}
                                    placeholder="Say something..."
                                    className="flex-1 min-w-0 px-3 py-2 text-sm text-[#0F2342] placeholder-[#475D7A]/60 bg-white border border-[#0F2342]/10 rounded-xl focus:border-[#1E529B] focus:ring-2 focus:ring-[#1E529B]/20 focus:outline-none"
                                />
                                <button
                                    type="button"
                                    onClick={submitChat}
                                    disabled={!chatInput.trim()}
                                    aria-label="Send message"
                                    className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#1E529B] hover:bg-[#174484] disabled:opacity-40 text-white transition-colors"
                                >
                                    <PaperAirplaneIcon className="h-4 w-4" />
                                </button>
                            </div>
                        </div>
                    </section>
                </div>
            </div>
        </div>
    );
};

export default Game;
