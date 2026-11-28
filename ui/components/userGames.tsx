import { FunctionComponent } from "react";
import Link from "next/link";
import { DISPLAY_GAME_MODE, GAME_MODE } from "../src/lobby";
import { PlayerState, StoreGameState } from "../tsg";
import { classNames } from "../utils/styles";

const UserGames: FunctionComponent<{ games: StoreGameState[] }> = ({
    games,
}) => {
    if (!games || games.length === 0) {
        return (
            <div className="text-center py-12">
                <p className="font-display font-bold text-lg text-[#0F2342]">
                    No games recorded yet
                </p>
                <p className="text-sm text-[#475D7A] mt-1">
                    Completed and active matches will appear here.
                </p>
            </div>
        );
    }

    return (
        <ul role="list" className="space-y-3.5">
            {games
                .slice()
                .reverse()
                .map((game: StoreGameState) => {
                    const sortedPlayers = [...game.PlayerStates].sort(
                        (a: PlayerState, b: PlayerState) =>
                            b.VictoryPoints - a.VictoryPoints,
                    );
                    const mode = game.Settings.Mode as GAME_MODE;

                    return (
                        <li
                            key={game.ID}
                            className="p-4 rounded-2xl bg-[#F4F8FD] border border-[#0F2342]/10 space-y-3"
                        >
                            {/* Match Header */}
                            <div className="flex flex-wrap items-center justify-between gap-2 pb-2.5 border-b border-[#0F2342]/5">
                                <div className="flex flex-wrap items-center gap-2">
                                    <span
                                        className={classNames(
                                            "px-2.5 py-0.5 rounded-lg text-xs font-bold border",
                                            mode === GAME_MODE.CitiesAndKnights
                                                ? "bg-[#FFF1E6] text-[#B82D1A] border-[#F6943F]/40"
                                                : "bg-[#EEF6E4] text-[#26733F] border-[#97CC4E]/50",
                                        )}
                                    >
                                        {DISPLAY_GAME_MODE[mode]}
                                    </span>
                                    <span className="text-sm font-bold text-[#0F2342]">
                                        {game.Settings.MapName}
                                    </span>
                                    <span className="text-xs font-mono text-[#475D7A]">
                                        #{game.ID}
                                    </span>
                                </div>

                                <span
                                    className={classNames(
                                        "px-2.5 py-0.5 rounded-full text-xs font-bold",
                                        game.GameOver
                                            ? "bg-[#EEF6E4] text-[#26733F]"
                                            : "bg-[#EEF4FA] text-[#1E529B]",
                                    )}
                                >
                                    {game.GameOver
                                        ? "Completed"
                                        : "In progress"}
                                </span>
                            </div>

                            {/* Players & Scores */}
                            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                                {sortedPlayers.map((player, index) => {
                                    const isWinner =
                                        game.GameOver &&
                                        player.Order === game.Winner;
                                    const content = (
                                        <div
                                            className={classNames(
                                                "flex items-center justify-between gap-2 px-3 py-2 rounded-xl border transition-colors",
                                                isWinner
                                                    ? "bg-[#FFF8E1] border-[#F6C748] text-[#0F2342]"
                                                    : "bg-white border-[#0F2342]/10 text-[#0F2342]",
                                                !player.IsBot
                                                    ? "hover:border-[#1E529B]/40"
                                                    : "",
                                            )}
                                        >
                                            <span className="text-xs font-semibold truncate">
                                                {player.Username}
                                            </span>
                                            <span className="font-display font-bold text-sm text-[#1E529B] shrink-0">
                                                {player.VictoryPoints}
                                            </span>
                                        </div>
                                    );

                                    return !player.IsBot ? (
                                        <Link
                                            key={`${player.Username}-${game.ID}-${index}`}
                                            href={`/users/${player.Username}`}
                                        >
                                            {content}
                                        </Link>
                                    ) : (
                                        <div
                                            key={`${player.Username}-${game.ID}-${index}`}
                                        >
                                            {content}
                                        </div>
                                    );
                                })}
                            </div>
                        </li>
                    );
                })}
        </ul>
    );
};

export default UserGames;
