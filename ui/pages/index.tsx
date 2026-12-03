import type { NextPage } from "next";
import Link from "next/link";
import Image from "next/image";
import {
    BookOpenIcon,
    MapIcon,
    PlayIcon,
    UsersIcon,
} from "@heroicons/react/24/solid";
import Header from "../components/header";
import catanMap from "../public/assets/catan_map.png";

const Index: NextPage = () => {
    return (
        <div className="relative flex flex-col min-h-[100dvh] lg:h-screen w-full lg:overflow-hidden">
            <Header />

            <main className="relative z-10 flex-1 flex items-start lg:items-center justify-center px-4 sm:px-6 lg:px-8 py-6 lg:py-4 overflow-y-auto">
                <div className="max-w-6xl w-full mx-auto grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-center">
                    {/* Left Column: Title & Play Actions */}
                    <div className="lg:col-span-6 flex flex-col items-start text-left">
                        <div className="w-full max-w-lg rounded-3xl bg-white/80 backdrop-blur-md border border-white/90 shadow-[0_14px_40px_rgba(15,45,92,0.1)] p-6 sm:p-8 space-y-6">
                            <div className="space-y-2">
                                <h1 className="font-display font-bold text-5xl sm:text-6xl leading-[1.02] tracking-tight text-[#0F2342]">
                                    Imperials
                                    <span className="text-[#E5612A]">!</span>
                                </h1>
                                <p className="text-base sm:text-lg text-[#475D7A] leading-relaxed font-medium">
                                    Strategize to imperialize. Play in a room
                                    with friends, or jump straight into a game
                                    against bots.
                                </p>
                            </div>

                            {/* Primary Play Buttons */}
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 w-full">
                                <Link
                                    href="/lobby"
                                    className="group flex items-center justify-between px-5 py-4 rounded-2xl bg-[#E5612A] hover:bg-[#D5521D] text-white border-b-4 border-[#B82D1A] active:translate-y-[2px] active:border-b-2 shadow-[0_10px_24px_rgba(229,97,42,0.28)] transition-all duration-150"
                                >
                                    <div>
                                        <div className="font-display font-bold text-xl leading-tight">
                                            Multiplayer
                                        </div>
                                        <div className="text-xs text-white/90 font-medium mt-0.5">
                                            Browse or host rooms
                                        </div>
                                    </div>
                                    <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-white/15 group-hover:bg-white/25 transition-colors">
                                        <UsersIcon className="h-5 w-5 text-white" />
                                    </span>
                                </Link>

                                <Link
                                    href="/sp"
                                    className="group flex items-center justify-between px-5 py-4 rounded-2xl bg-[#1E529B] hover:bg-[#174484] text-white border-b-4 border-[#0F2D5C] active:translate-y-[2px] active:border-b-2 shadow-[0_10px_24px_rgba(30,82,155,0.26)] transition-all duration-150"
                                >
                                    <div>
                                        <div className="font-display font-bold text-xl leading-tight">
                                            Single Player
                                        </div>
                                        <div className="text-xs text-white/90 font-medium mt-0.5">
                                            Play now vs. bots
                                        </div>
                                    </div>
                                    <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-white/15 group-hover:bg-white/25 transition-colors">
                                        <PlayIcon className="h-5 w-5 text-white" />
                                    </span>
                                </Link>
                            </div>

                            {/* Secondary Links */}
                            <div className="flex flex-wrap items-center gap-2.5 pt-1">
                                <Link
                                    href="/rules"
                                    className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-[#EEF4FA] hover:bg-[#E1ECFA] text-sm font-semibold text-[#0F2342] transition-colors"
                                >
                                    <BookOpenIcon className="h-4 w-4 text-[#1E529B]" />
                                    Rules
                                </Link>
                                <Link
                                    href="/maps"
                                    className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-[#EEF4FA] hover:bg-[#E1ECFA] text-sm font-semibold text-[#0F2342] transition-colors"
                                >
                                    <MapIcon className="h-4 w-4 text-[#2F8F4E]" />
                                    Map Editor
                                </Link>
                            </div>
                        </div>
                    </div>

                    {/* Right Column: Hero Island */}
                    <div className="lg:col-span-6 flex items-center justify-center">
                        <div className="relative w-full max-w-[260px] sm:max-w-[400px] lg:max-w-[530px] flex items-center justify-center">
                            <div
                                aria-hidden="true"
                                className="absolute inset-8 rounded-full bg-white/55 blur-2xl"
                            />
                            <Image
                                src={catanMap}
                                alt="Imperials hexagonal island board"
                                priority
                                className="relative w-full h-auto object-contain drop-shadow-[0_24px_36px_rgba(15,45,92,0.24)] select-none transition-transform duration-300 hover:scale-[1.02] animate-island-float"
                            />
                        </div>
                    </div>
                </div>
            </main>
        </div>
    );
};

export default Index;
