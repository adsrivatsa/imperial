import { Tab } from "@headlessui/react";
import { ArrowDownIcon, ArrowUpIcon } from "@heroicons/react/24/solid";
import { useRouter } from "next/router";
import Error from "next/error";
import useSWRImmutable from "swr/immutable";
import { FunctionComponent } from "react";
import { useAnonymousAuth } from "../hooks/auth";
import { basicFetcher, formatDate } from "../utils";
import { classNames } from "../utils/styles";
import UserGames from "./userGames";
import Header from "./header";
import { ocean as oceanSpinner } from "./spinner";
import { StoreGameState } from "../tsg";

const InfoSection: FunctionComponent<{
    username: string;
    data: { [key: string]: any };
}> = ({ username, data }) => {
    const games: StoreGameState[] = data.games || [];

    function getPlayerOrderFromGame(id: string, game: StoreGameState) {
        return game.PlayerStates.find((player) => player.Id === id)?.Order;
    }

    function getWinRate(list: StoreGameState[]) {
        if (!list.length) return 0;
        return (
            list.reduce(
                (acc: number, game: StoreGameState) =>
                    game.GameOver &&
                    getPlayerOrderFromGame(data.id, game) === game.Winner
                        ? acc + 1
                        : acc,
                0,
            ) / list.length
        );
    }

    const currWinRate = getWinRate(games) * 100;
    const prevWinRate = getWinRate(games.slice(0, -1)) * 100;
    const delta = currWinRate - prevWinRate;

    const stats = [
        {
            name: "Win Rate",
            stat: `${currWinRate.toFixed(1)}%`,
            sub: games.length > 1 ? `was ${prevWinRate.toFixed(1)}%` : null,
            change: games.length > 1 ? `${Math.abs(delta).toFixed(1)}%` : null,
            changeType: delta >= 0 ? "increase" : "decrease",
        },
        {
            name: "Total Games",
            stat: String(games.length),
            sub: `${data.finished ?? 0} finished`,
        },
        {
            name: "Last Played",
            stat: data.updatedAt ? formatDate(new Date(data.updatedAt)) : "—",
            sub: null,
        },
    ];

    const initial = (username || "?").charAt(0).toUpperCase();

    return (
        <div className="space-y-4">
            {/* Profile identity banner */}
            <div className="flex flex-wrap items-center justify-between gap-4 p-5 rounded-2xl bg-[#F4F8FD] border border-[#0F2342]/10">
                <div className="flex items-center gap-3.5">
                    <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[#1E529B] text-white font-display font-bold text-xl shadow-sm">
                        {initial}
                    </div>
                    <div>
                        <h2 className="font-display font-bold text-2xl text-[#0F2342] leading-tight">
                            {username}
                        </h2>
                        <p className="text-xs font-semibold text-[#475D7A]">
                            Player Profile
                        </p>
                    </div>
                </div>

                <div className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-white border border-[#0F2342]/10 shadow-sm">
                    <span className="text-xs font-bold uppercase tracking-wider text-[#475D7A]">
                        Karma
                    </span>
                    <span className="font-display font-bold text-base text-[#26733F]">
                        {data.finished ? String(data.finished) : 0} /{" "}
                        {data.started ? String(data.started) : 0}
                    </span>
                </div>
            </div>

            {/* Stat cards */}
            <dl className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
                {stats.map((item) => (
                    <div
                        key={item.name}
                        className="p-5 rounded-2xl bg-[#F4F8FD] border border-[#0F2342]/10 flex flex-col justify-between gap-2"
                    >
                        <dt className="text-xs font-bold uppercase tracking-wider text-[#475D7A]">
                            {item.name}
                        </dt>
                        <dd className="flex items-baseline justify-between gap-2 flex-wrap">
                            <span className="font-display font-bold text-2xl text-[#0F2342]">
                                {item.stat}
                            </span>

                            {item.change && (
                                <span
                                    className={classNames(
                                        "inline-flex items-center gap-0.5 px-2 py-0.5 rounded-full text-xs font-bold",
                                        item.changeType === "increase"
                                            ? "bg-[#EEF6E4] text-[#26733F]"
                                            : "bg-red-50 text-[#B82D1A]",
                                    )}
                                >
                                    {item.changeType === "increase" ? (
                                        <ArrowUpIcon className="h-3.5 w-3.5" />
                                    ) : (
                                        <ArrowDownIcon className="h-3.5 w-3.5" />
                                    )}
                                    {item.change}
                                </span>
                            )}
                        </dd>
                        {item.sub && (
                            <span className="text-xs font-medium text-[#475D7A]">
                                {item.sub}
                            </span>
                        )}
                    </div>
                ))}
            </dl>
        </div>
    );
};

const UserProfile: FunctionComponent = () => {
    const router = useRouter();
    const [token] = useAnonymousAuth();
    const username = (router.query.username as string) || "";

    const { data } = useSWRImmutable(
        token && router.isReady ? [`/api/users/${username}`, token] : null,
        basicFetcher,
    );

    if (data && data.status != 200) return <Error statusCode={data.status} />;

    const gamesCount = data?.games?.length ?? 0;

    return (
        <div className="relative flex flex-col min-h-[100dvh] lg:h-screen w-full lg:overflow-hidden">
            <Header />

            <div className="relative z-10 flex-1 flex flex-col max-w-4xl w-full mx-auto px-4 sm:px-6 pt-5 pb-6 min-h-0">
                <div className="flex-1 flex flex-col min-h-0 rounded-3xl bg-white/90 backdrop-blur-md border border-white/90 shadow-[0_14px_40px_rgba(15,45,92,0.1)] overflow-hidden">
                    <Tab.Group defaultIndex={0}>
                        <div className="px-5 pt-4 pb-3 border-b border-[#0F2342]/5 flex items-center justify-between gap-4">
                            <Tab.List className="inline-flex p-1 rounded-xl bg-[#EEF4FA] gap-1">
                                {[
                                    { label: "Overview", count: null },
                                    { label: "Games", count: gamesCount },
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
                                                {tab.count !== null && (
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
                                                )}
                                            </>
                                        )}
                                    </Tab>
                                ))}
                            </Tab.List>
                        </div>

                        <Tab.Panels className="flex-1 overflow-y-auto p-5 sm:p-6">
                            {!router.isReady || !data ? (
                                oceanSpinner("Loading profile...")
                            ) : (
                                <>
                                    <Tab.Panel className="focus:outline-none">
                                        <InfoSection
                                            username={username}
                                            data={data}
                                        />
                                    </Tab.Panel>
                                    <Tab.Panel className="focus:outline-none">
                                        <UserGames games={data.games || []} />
                                    </Tab.Panel>
                                </>
                            )}
                        </Tab.Panels>
                    </Tab.Group>
                </div>
            </div>
        </div>
    );
};

export default UserProfile;
