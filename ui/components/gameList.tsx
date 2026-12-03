import { FunctionComponent, useState } from "react";
import { decode } from "@msgpack/msgpack";
import { useRouter } from "next/router";
import Link from "next/link";
import useSWR from "swr";
import Error from "next/error";
import { Tab } from "@headlessui/react";
import dynamic from "next/dynamic";
import {
    ArrowPathIcon,
    ArrowRightIcon,
    EyeIcon,
    PlayIcon,
    PlusIcon,
    UsersIcon,
} from "@heroicons/react/24/solid";
import { basicFetcher } from "../utils";
import { classNames } from "../utils/styles";
import { useAnonymousAuth } from "../hooks/auth";
import { createGame } from "../utils/game";
import { ocean as oceanSpinner } from "./spinner";
import Header from "./header";
import { GameSettings } from "../tsg";
import { DISPLAY_GAME_MODE, GAME_MODE } from "../src/lobby";

const AdUnit = dynamic(() => import("./adunit-lobby"), {
    ssr: false,
});

interface LobbyGame {
    id: string;
    private: boolean;
    server: string;
    stage: number;
    active_players: number;
    players: number;
    host: string;
    settings: string;
}

const getModeBadgeStyle = (mode: GAME_MODE) => {
    switch (mode) {
        case GAME_MODE.CitiesAndKnights:
            return "bg-[#FFF1E6] text-[#B82D1A] border-[#F6943F]/40";
        case GAME_MODE.Base:
        default:
            return "bg-[#EEF6E4] text-[#26733F] border-[#97CC4E]/50";
    }
};

const GameTable: FunctionComponent<{
    games: LobbyGame[];
    isSpectate: boolean;
    isLoading: boolean;
    onRowClick: (gameId: string) => () => void;
    onHostGame: () => void;
    creating: boolean;
}> = ({
    games,
    isSpectate,
    isLoading,
    onRowClick,
    onHostGame,
    creating,
}) => {
    if (isLoading) {
        return oceanSpinner("Loading rooms...");
    }

    if (!games || games.length === 0) {
        return (
            <div className="flex flex-col items-center justify-center text-center py-8 sm:py-14 px-6">
                <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[#EEF4FA] text-[#1E529B] mb-3">
                    {isSpectate ? (
                        <EyeIcon className="h-6 w-6" />
                    ) : (
                        <UsersIcon className="h-6 w-6" />
                    )}
                </div>
                <p className="font-display font-bold text-xl text-[#0F2342]">
                    {isSpectate
                        ? "No live games to spectate"
                        : "No open rooms right now"}
                </p>
                <p className="text-sm text-[#475D7A] mt-1 max-w-sm">
                    {isSpectate
                        ? "Games currently in progress will show up here."
                        : "Start a new room and invite friends, or wait for someone to host."}
                </p>
                {!isSpectate && (
                    <button
                        type="button"
                        onClick={onHostGame}
                        disabled={creating}
                        className="mt-5 inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#E5612A] hover:bg-[#D5521D] disabled:opacity-60 text-white font-display font-bold text-base border-b-4 border-[#B82D1A] active:translate-y-[1px] active:border-b-2 shadow-sm transition-all"
                    >
                        <PlusIcon className="h-5 w-5" />
                        {creating ? "Creating..." : "Host a game"}
                    </button>
                )}
            </div>
        );
    }

    return (
        <div className="overflow-auto flex-1">
            <table className="min-w-full border-collapse">
                <thead className="sticky top-0 z-10 bg-[#F4F8FD]/95 backdrop-blur-sm border-b border-[#0F2342]/10">
                    <tr>
                        <th
                            scope="col"
                            className="px-5 py-3 text-left text-xs font-bold uppercase tracking-wider text-[#475D7A]"
                        >
                            Mode
                        </th>
                        <th
                            scope="col"
                            className="px-5 py-3 text-left text-xs font-bold uppercase tracking-wider text-[#475D7A]"
                        >
                            Host
                        </th>
                        <th
                            scope="col"
                            className="px-5 py-3 text-left text-xs font-bold uppercase tracking-wider text-[#475D7A]"
                        >
                            Players
                        </th>
                        <th
                            scope="col"
                            className="px-5 py-3 text-left text-xs font-bold uppercase tracking-wider text-[#475D7A]"
                        >
                            Map
                        </th>
                        <th scope="col" className="px-5 py-3 text-right">
                            <span className="sr-only">Action</span>
                        </th>
                    </tr>
                </thead>
                <tbody className="divide-y divide-[#0F2342]/5">
                    {games.map((game) => {
                        const gameSettings = new GameSettings(
                            decode(Buffer.from(game.settings, "base64")),
                        );
                        const mode = gameSettings.Mode as GAME_MODE;
                        const maxPlayers = gameSettings.MaxPlayers || 4;
                        const hostInitial = (game.host || "?")
                            .charAt(0)
                            .toUpperCase();

                        return (
                            <tr
                                key={game.id}
                                onClick={onRowClick(game.id)}
                                className="group cursor-pointer hover:bg-[#EEF4FA]/90 transition-colors"
                            >
                                <td className="px-5 py-3.5 whitespace-nowrap">
                                    <span
                                        className={classNames(
                                            "inline-flex items-center px-2.5 py-1 rounded-lg text-xs font-bold border",
                                            getModeBadgeStyle(mode),
                                        )}
                                    >
                                        {DISPLAY_GAME_MODE[mode]}
                                    </span>
                                </td>
                                <td className="px-5 py-3.5 whitespace-nowrap">
                                    <div className="flex items-center gap-2.5">
                                        <span className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-[#1E529B]/10 text-xs font-display font-bold text-[#1E529B]">
                                            {hostInitial}
                                        </span>
                                        <span className="text-sm font-semibold text-[#0F2342]">
                                            {game.host}
                                        </span>
                                    </div>
                                </td>
                                <td className="px-5 py-3.5 whitespace-nowrap">
                                    <div className="flex items-center gap-2">
                                        <div className="flex items-center gap-1">
                                            {[...Array(maxPlayers)].map(
                                                (_, i) => (
                                                    <span
                                                        key={i}
                                                        className={classNames(
                                                            "h-2.5 w-2.5 rounded-full transition-colors",
                                                            game.active_players >
                                                                i
                                                                ? "bg-[#2F8F4E]"
                                                                : "bg-[#0F2342]/15",
                                                        )}
                                                    />
                                                ),
                                            )}
                                        </div>
                                        <span className="text-xs font-semibold text-[#475D7A]">
                                            {game.active_players}/{maxPlayers}
                                        </span>
                                    </div>
                                </td>
                                <td className="px-5 py-3.5 whitespace-nowrap text-sm font-medium text-[#475D7A]">
                                    {gameSettings.MapName}
                                </td>
                                <td className="px-5 py-3.5 whitespace-nowrap text-right">
                                    <span className="inline-flex items-center gap-1 px-3 py-1 rounded-lg text-xs font-bold text-[#1E529B] bg-[#EEF4FA] group-hover:bg-[#1E529B] group-hover:text-white transition-colors">
                                        {isSpectate ? "Watch" : "Join"}
                                        <ArrowRightIcon className="h-3.5 w-3.5" />
                                    </span>
                                </td>
                            </tr>
                        );
                    })}
                </tbody>
            </table>
        </div>
    );
};

const GameList: FunctionComponent = () => {
    const [token] = useAnonymousAuth();
    const [creating, setCreating] = useState(false);
    const [refreshing, setRefreshing] = useState(false);

    const {
        data,
        error,
        mutate: mutateOpen,
    } = useSWR(["/api/games", token ?? null], basicFetcher);

    const { data: sData, mutate: mutatePlaying } = useSWR(
        ["/api/games?stage=playing", token ?? null],
        basicFetcher,
    );

    const router = useRouter();

    const handleRowClick = (gameId: string) => () => {
        router.push(`/${gameId}`);
    };

    const handleHostGame = async () => {
        if (creating || !token) return;
        setCreating(true);
        try {
            const [res] = await createGame(token);
            if (!res) {
                return;
            } else if (res.error) {
                console.error(res.error);
            } else {
                router.push(`/${res.id}`);
            }
        } finally {
            setCreating(false);
        }
    };

    const handleRefresh = async () => {
        setRefreshing(true);
        try {
            await Promise.all([mutateOpen(), mutatePlaying()]);
        } finally {
            setRefreshing(false);
        }
    };

    if (error) {
        console.error(error);
        return (
            <>
                <Header />
                <Error statusCode={500} />
            </>
        );
    }
    if (data && data.error) return <Error statusCode={data.status} />;

    const openGames: LobbyGame[] = data?.games ?? [];
    const liveGames: LobbyGame[] = sData?.games ?? [];

    return (
        <div className="relative flex flex-col min-h-[100dvh] lg:h-screen w-full lg:overflow-hidden">
            <Header />

            <div className="relative z-10 flex-1 flex flex-col max-w-6xl w-full mx-auto px-4 sm:px-6 pt-5 pb-6 lg:min-h-0">
                {/* Page Header Bar */}
                <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
                    <div className="flex items-center gap-3">
                        <h1 className="font-display font-bold text-3xl sm:text-4xl text-[#0F2342] tracking-tight">
                            Lobby
                        </h1>
                        {data && (
                            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/90 backdrop-blur-sm border border-white text-xs font-bold text-[#475D7A] shadow-sm">
                                <span className="h-2 w-2 rounded-full bg-[#2F8F4E]" />
                                {openGames.length} open
                            </span>
                        )}
                    </div>

                    <div className="flex items-center gap-2.5">
                        <button
                            type="button"
                            onClick={handleRefresh}
                            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white/90 hover:bg-white backdrop-blur-md border border-white text-sm font-semibold text-[#0F2342] shadow-sm transition-colors"
                            title="Refresh rooms"
                        >
                            <ArrowPathIcon
                                className={classNames(
                                    "h-4 w-4 text-[#1E529B]",
                                    refreshing ? "animate-spin" : "",
                                )}
                            />
                            <span className="hidden sm:inline">Refresh</span>
                        </button>

                        <button
                            type="button"
                            onClick={handleHostGame}
                            disabled={creating || !token}
                            className="inline-flex items-center gap-2 px-5 py-2 rounded-xl bg-[#E5612A] hover:bg-[#D5521D] disabled:opacity-60 text-white font-display font-bold text-base border-b-4 border-[#B82D1A] active:translate-y-[1px] active:border-b-2 shadow-[0_8px_20px_rgba(229,97,42,0.28)] transition-all"
                        >
                            <PlusIcon className="h-5 w-5" />
                            {creating ? "Creating..." : "Host Game"}
                        </button>
                    </div>
                </div>

                {/* Main Grid */}
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 lg:flex-1 lg:min-h-0">
                    {/* Room List Card */}
                    <div className="lg:col-span-9 flex flex-col lg:min-h-0 rounded-3xl bg-white/90 backdrop-blur-md border border-white/90 shadow-[0_14px_40px_rgba(15,45,92,0.1)] overflow-hidden">
                        <Tab.Group>
                            <div className="px-4 sm:px-5 pt-4 pb-3 border-b border-[#0F2342]/5 flex items-center justify-between gap-4">
                                <Tab.List className="inline-flex p-1 rounded-xl bg-[#EEF4FA] gap-1">
                                    {[
                                        {
                                            label: "Play",
                                            count: openGames.length,
                                        },
                                        {
                                            label: "Spectate",
                                            count: liveGames.length,
                                        },
                                    ].map((tab) => (
                                        <Tab
                                            key={tab.label}
                                            className={({ selected }) =>
                                                classNames(
                                                    "inline-flex items-center gap-2 px-4 py-1.5 rounded-lg text-sm font-bold transition-all focus:outline-none",
                                                    selected
                                                        ? "bg-[#0F2342] text-white shadow-sm"
                                                        : "text-[#475D7A] hover:text-[#0F2342]",
                                                )
                                            }
                                        >
                                            {({ selected }) => (
                                                <>
                                                    <span>{tab.label}</span>
                                                    <span
                                                        className={classNames(
                                                            "px-1.5 py-0.5 rounded-md text-[11px] font-bold",
                                                            selected
                                                                ? "bg-white/20 text-white"
                                                                : "bg-white text-[#475D7A]",
                                                        )}
                                                    >
                                                        {tab.count}
                                                    </span>
                                                </>
                                            )}
                                        </Tab>
                                    ))}
                                </Tab.List>
                            </div>

                            <Tab.Panels className="flex-1 flex flex-col min-h-0">
                                <Tab.Panel className="flex-1 flex flex-col min-h-0 focus:outline-none">
                                    <GameTable
                                        games={openGames}
                                        isSpectate={false}
                                        isLoading={!data}
                                        onRowClick={handleRowClick}
                                        onHostGame={handleHostGame}
                                        creating={creating}
                                    />
                                </Tab.Panel>
                                <Tab.Panel className="flex-1 flex flex-col min-h-0 focus:outline-none">
                                    <GameTable
                                        games={liveGames}
                                        isSpectate={true}
                                        isLoading={!sData}
                                        onRowClick={handleRowClick}
                                        onHostGame={handleHostGame}
                                        creating={creating}
                                    />
                                </Tab.Panel>
                            </Tab.Panels>
                        </Tab.Group>
                    </div>

                    {/* Right Sidebar */}
                    <div className="lg:col-span-3 flex flex-col gap-4 min-h-0">
                        <div className="rounded-3xl bg-white/90 backdrop-blur-md border border-white/90 shadow-[0_14px_40px_rgba(15,45,92,0.1)] p-5 space-y-3">
                            <h2 className="font-display font-bold text-lg text-[#0F2342]">
                                Quick start
                            </h2>
                            <p className="text-xs text-[#475D7A] leading-relaxed">
                                Want a game without waiting? Spin up a room with
                                bots right away.
                            </p>
                            <Link
                                href="/sp"
                                className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-[#1E529B] hover:bg-[#174484] text-white font-display font-bold text-sm border-b-4 border-[#0F2D5C] active:translate-y-[1px] active:border-b-2 transition-all"
                            >
                                <PlayIcon className="h-4 w-4" />
                                Single Player
                            </Link>
                        </div>

                        <div className="relative flex-1 min-h-[160px] overflow-hidden rounded-3xl">
                            <AdUnit />
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
};

export default GameList;
