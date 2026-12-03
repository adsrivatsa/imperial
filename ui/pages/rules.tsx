import { NextPage } from "next";
import Image from "next/image";
import { useState } from "react";
import Header from "../components/header";
import { classNames } from "../utils/styles";

import tileTex0 from "../public/assets/tile-tex/0.png";
import tileTex1 from "../public/assets/tile-tex/1.png";
import tileTex2 from "../public/assets/tile-tex/2.png";
import tileTex3 from "../public/assets/tile-tex/3.png";
import tileTex4 from "../public/assets/tile-tex/4.png";
import tileTex5 from "../public/assets/tile-tex/5.png";
import tileTex21 from "../public/assets/tile-tex/21.png";
import tileTexFog from "../public/assets/tile-tex/fog.svg";

import port1 from "../public/assets/ports/1.svg";
import port2 from "../public/assets/ports/2.svg";
import port3 from "../public/assets/ports/3.svg";
import port4 from "../public/assets/ports/4.svg";
import port5 from "../public/assets/ports/5.svg";
import port6 from "../public/assets/ports/6.svg";

import cards1 from "../public/assets/cards/1.svg";
import cards2 from "../public/assets/cards/2.svg";
import cards3 from "../public/assets/cards/3.svg";
import cards4 from "../public/assets/cards/4.svg";
import cards5 from "../public/assets/cards/5.svg";
import cards6 from "../public/assets/cards/6.svg";
import cards7 from "../public/assets/cards/7.svg";
import cards8 from "../public/assets/cards/8.svg";
import cards101 from "../public/assets/cards/101.svg";
import cards102 from "../public/assets/cards/102.svg";
import cards103 from "../public/assets/cards/103.svg";
import cards104 from "../public/assets/cards/104.svg";
import cards105 from "../public/assets/cards/105.svg";
import cards106 from "../public/assets/cards/106.svg";
import cards107 from "../public/assets/cards/107.svg";
import cards108 from "../public/assets/cards/108.svg";
import cards109 from "../public/assets/cards/109.svg";
import cards110 from "../public/assets/cards/110.svg";
import cards111 from "../public/assets/cards/111.svg";
import cards112 from "../public/assets/cards/112.svg";
import cards113 from "../public/assets/cards/113.svg";
import cards114 from "../public/assets/cards/114.svg";
import cards115 from "../public/assets/cards/115.svg";
import cards116 from "../public/assets/cards/116.svg";
import cards117 from "../public/assets/cards/117.svg";
import cards118 from "../public/assets/cards/118.svg";
import cards119 from "../public/assets/cards/119.svg";
import cards120 from "../public/assets/cards/120.svg";
import cards121 from "../public/assets/cards/121.svg";
import cards122 from "../public/assets/cards/122.svg";
import cards123 from "../public/assets/cards/123.svg";
import cards124 from "../public/assets/cards/124.svg";
import cards125 from "../public/assets/cards/125.svg";
import cards126 from "../public/assets/cards/126.svg";
import cards127 from "../public/assets/cards/127.svg";
import cards128 from "../public/assets/cards/128.svg";
import cards129 from "../public/assets/cards/129.svg";
import cards130 from "../public/assets/cards/130.svg";
import cards204 from "../public/assets/cards/204.svg";
import cards205 from "../public/assets/cards/205.svg";
import cards206 from "../public/assets/cards/206.svg";
import cards207 from "../public/assets/cards/207.svg";
import cards208 from "../public/assets/cards/208.svg";
import cards209 from "../public/assets/cards/209.svg";
import cards210 from "../public/assets/cards/210.svg";
import cards211 from "../public/assets/cards/211.svg";
import cards212 from "../public/assets/cards/212.svg";
import cards213 from "../public/assets/cards/213.svg";
import cards214 from "../public/assets/cards/214.svg";
import cards215 from "../public/assets/cards/215.svg";

type RulesMode = "basic" | "ww";

const TILES = [
    { name: "Forest", produces: "Wood", tile: tileTex1, card: cards1 },
    { name: "Kiln", produces: "Brick", tile: tileTex2, card: cards2 },
    { name: "Pasture", produces: "Wool", tile: tileTex3, card: cards3 },
    { name: "Farm", produces: "Wheat", tile: tileTex4, card: cards4 },
    { name: "Mine", produces: "Ore", tile: tileTex5, card: cards5 },
    { name: "Desert", produces: "No resources", tile: tileTex0 },
    {
        name: "Fog",
        produces: "Revealed by adjacent road",
        tile: tileTexFog,
    },
    {
        name: "Gold",
        produces: "Any resource of your choice",
        tile: tileTex21,
    },
];

const BASIC_ACTION_CARDS = [cards101, cards102, cards103, cards104, cards105];

const WW_ACTION_CARDS = [
    cards106,
    cards107,
    cards108,
    cards109,
    cards110,
    cards111,
    cards112,
    cards113,
    cards114,
    cards115,
    cards116,
    cards117,
    cards118,
    cards119,
    cards120,
    cards121,
    cards122,
    cards123,
    cards124,
    cards125,
    cards126,
    cards127,
    cards128,
    cards129,
    cards130,
];

const WONDER_CARDS = [
    cards208,
    cards211,
    cards214,
    cards209,
    cards212,
    cards215,
];

const COMMODITIES = [
    {
        title: "Wood + Paper",
        detail: "Towns on Forest tiles produce 1 Wood and 1 Paper (Science upgrades).",
        tile: tileTex1,
        resource: cards1,
        commodity: cards6,
    },
    {
        title: "Wool + Cloth",
        detail: "Towns on Pasture tiles produce 1 Wool and 1 Cloth (Trade upgrades).",
        tile: tileTex3,
        resource: cards3,
        commodity: cards7,
    },
    {
        title: "Ore + Coin",
        detail: "Towns on Mine tiles produce 1 Ore and 1 Coin (Military upgrades).",
        tile: tileTex5,
        resource: cards5,
        commodity: cards8,
    },
];

const BASIC_SECTIONS = [
    { id: "basic-tiles", label: "Tiles & Resources" },
    { id: "basic-building", label: "Building & Costs" },
    { id: "basic-trade", label: "Trading & Ports" },
    { id: "basic-victory", label: "Victory & Extra Points" },
    { id: "basic-robber", label: "Robber" },
    { id: "basic-cards", label: "Action Cards" },
];

const WW_SECTIONS = [
    { id: "ww-commodities", label: "Commodities & Upgrades" },
    { id: "ww-strategic", label: "Strategic Improvements" },
    { id: "ww-wonders", label: "Wonders" },
    { id: "ww-warriors", label: "Warriors" },
    { id: "ww-dragons", label: "Dragons & Fences" },
    { id: "ww-cards", label: "Action Cards" },
];

const sectionHeadingClass =
    "font-display font-bold text-2xl text-[#0F2342] tracking-tight mb-3";

const bodyTextClass = "text-sm sm:text-base text-[#334A66] leading-relaxed";

const Rules: NextPage = () => {
    const [mode, setMode] = useState<RulesMode>("basic");
    const sections = mode === "basic" ? BASIC_SECTIONS : WW_SECTIONS;

    const scrollToSection = (id: string) => {
        const el = document.getElementById(id);
        if (el) {
            el.scrollIntoView({ behavior: "smooth", block: "start" });
        }
    };

    return (
        <div className="relative flex flex-col min-h-[100dvh] lg:h-screen w-full lg:overflow-hidden">
            <Header />

            <div className="relative z-10 flex-1 flex flex-col max-w-6xl w-full mx-auto px-4 sm:px-6 pt-4 pb-6 lg:pb-5 lg:min-h-0">
                {/* Page Header + Mode Switch */}
                <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
                    <h1 className="font-display font-bold text-3xl sm:text-4xl text-[#0F2342] tracking-tight">
                        Rules
                    </h1>

                    <div className="inline-flex p-1 rounded-2xl bg-white/95 backdrop-blur-md border border-[#0F2342]/10 shadow-md gap-1">
                        <button
                            type="button"
                            onClick={() => setMode("basic")}
                            className={classNames(
                                "px-4 py-1.5 rounded-xl text-sm font-bold transition-all",
                                mode === "basic"
                                    ? "bg-[#0F2342] text-white shadow-sm"
                                    : "text-[#0F2342] hover:bg-[#EEF4FA]",
                            )}
                        >
                            Basic
                        </button>
                        <button
                            type="button"
                            onClick={() => setMode("ww")}
                            className={classNames(
                                "px-4 py-1.5 rounded-xl text-sm font-bold transition-all",
                                mode === "ww"
                                    ? "bg-[#E5612A] text-white shadow-sm"
                                    : "text-[#0F2342] hover:bg-[#EEF4FA]",
                            )}
                        >
                            Wonders &amp; Warriors
                        </button>
                    </div>
                </div>

                {/* Compact section pills on smaller viewports */}
                <div className="flex lg:hidden items-center gap-1.5 overflow-x-auto pb-3 shrink-0">
                    {sections.map((s) => (
                        <button
                            key={s.id}
                            type="button"
                            onClick={() => scrollToSection(s.id)}
                            className="shrink-0 px-3 py-1.5 rounded-xl bg-white/90 border border-white shadow-sm text-xs font-bold text-[#0F2342] hover:bg-white transition-colors"
                        >
                            {s.label}
                        </button>
                    ))}
                </div>

                {/* Sidebar TOC + Scrollable Content */}
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 flex-1 min-h-0">
                    {/* Left TOC */}
                    <aside className="hidden lg:flex lg:col-span-3 flex-col rounded-3xl bg-white/90 backdrop-blur-md border border-white/90 shadow-[0_14px_40px_rgba(15,45,92,0.1)] p-4 h-fit">
                        <div className="text-xs font-bold uppercase tracking-wider text-[#475D7A] px-3 pb-2">
                            Sections
                        </div>
                        <nav className="space-y-1">
                            {sections.map((s) => (
                                <button
                                    key={s.id}
                                    type="button"
                                    onClick={() => scrollToSection(s.id)}
                                    className="w-full text-left px-3 py-2 rounded-xl text-sm font-semibold text-[#334A66] hover:bg-[#EEF4FA] hover:text-[#1E529B] transition-colors"
                                >
                                    {s.label}
                                </button>
                            ))}
                        </nav>
                    </aside>

                    {/* Main Rulebook Reader */}
                    <article className="lg:col-span-9 flex flex-col min-h-0 rounded-3xl bg-white/90 backdrop-blur-md border border-white/90 shadow-[0_14px_40px_rgba(15,45,92,0.1)] overflow-hidden">
                        <div className="flex-1 overflow-y-auto px-5 sm:px-8 py-6 space-y-10">
                            {mode === "basic" ? (
                                <>
                                    {/* Tiles & Resources */}
                                    <section
                                        id="basic-tiles"
                                        className="space-y-4 scroll-mt-4"
                                    >
                                        <h2 className={sectionHeadingClass}>
                                            Tiles &amp; Resources
                                        </h2>
                                        <p className={bodyTextClass}>
                                            Each match starts with a hexagonal
                                            island board (you can pick different
                                            maps in Game Settings). Tiles
                                            produce resources whenever the dice
                                            roll matches their number token and
                                            you have a settlement adjacent to
                                            that tile. Villages produce 1
                                            resource; towns produce 2.
                                        </p>

                                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
                                            {TILES.map((t) => (
                                                <div
                                                    key={t.name}
                                                    className="flex items-center gap-3 p-3 rounded-2xl bg-[#F4F8FD] border border-[#0F2342]/10"
                                                >
                                                    <Image
                                                        src={t.tile}
                                                        alt={t.name}
                                                        className="h-16 w-16 rounded-xl object-cover shrink-0 shadow-sm"
                                                    />
                                                    {t.card && (
                                                        <Image
                                                            src={t.card}
                                                            alt={t.produces}
                                                            className="h-14 w-auto rounded-lg shrink-0"
                                                        />
                                                    )}
                                                    <div className="min-w-0">
                                                        <div className="font-display font-bold text-base text-[#0F2342]">
                                                            {t.name}
                                                        </div>
                                                        <div className="text-xs font-medium text-[#475D7A]">
                                                            {t.produces}
                                                        </div>
                                                    </div>
                                                </div>
                                            ))}
                                        </div>
                                    </section>

                                    {/* Building & Costs */}
                                    <section
                                        id="basic-building"
                                        className="space-y-4 pt-6 border-t border-[#0F2342]/10 scroll-mt-4"
                                    >
                                        <h2 className={sectionHeadingClass}>
                                            Setup &amp; Building Costs
                                        </h2>
                                        <p className={bodyTextClass}>
                                            At the start of the game, players
                                            place 2 villages and 1 adjacent road
                                            each in snake order (first to last,
                                            then last back to first). During the
                                            game, new villages must connect to
                                            your road network and cannot sit
                                            directly adjacent to any existing
                                            village or town.
                                        </p>

                                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                                            <div className="p-4 rounded-2xl bg-[#F4F8FD] border border-[#0F2342]/10 space-y-2.5">
                                                <div className="flex items-center justify-between">
                                                    <span className="font-display font-bold text-base text-[#0F2342]">
                                                        Road
                                                    </span>
                                                    <span className="text-xs font-bold px-2 py-0.5 rounded-md bg-white text-[#475D7A]">
                                                        Max 15
                                                    </span>
                                                </div>
                                                <p className="text-xs text-[#475D7A]">
                                                    Must connect to your
                                                    settlement or road (not
                                                    blocked by another
                                                    player&apos;s settlement).
                                                </p>
                                                <div className="flex items-center gap-1.5 pt-1">
                                                    <Image
                                                        src={cards1}
                                                        alt="Wood"
                                                        className="h-11 rounded-md w-auto"
                                                    />
                                                    <Image
                                                        src={cards2}
                                                        alt="Brick"
                                                        className="h-11 rounded-md w-auto"
                                                    />
                                                </div>
                                            </div>

                                            <div className="p-4 rounded-2xl bg-[#F4F8FD] border border-[#0F2342]/10 space-y-2.5">
                                                <div className="flex items-center justify-between">
                                                    <span className="font-display font-bold text-base text-[#0F2342]">
                                                        Village (1 VP)
                                                    </span>
                                                    <span className="text-xs font-bold px-2 py-0.5 rounded-md bg-white text-[#475D7A]">
                                                        Max 5
                                                    </span>
                                                </div>
                                                <p className="text-xs text-[#475D7A]">
                                                    Built on a valid vertex
                                                    connected to your road.
                                                    Produces 1 resource per
                                                    adjacent tile.
                                                </p>
                                                <div className="flex items-center gap-1.5 pt-1">
                                                    <Image
                                                        src={cards1}
                                                        alt="Wood"
                                                        className="h-11 rounded-md w-auto"
                                                    />
                                                    <Image
                                                        src={cards2}
                                                        alt="Brick"
                                                        className="h-11 rounded-md w-auto"
                                                    />
                                                    <Image
                                                        src={cards3}
                                                        alt="Wool"
                                                        className="h-11 rounded-md w-auto"
                                                    />
                                                    <Image
                                                        src={cards4}
                                                        alt="Wheat"
                                                        className="h-11 rounded-md w-auto"
                                                    />
                                                </div>
                                            </div>

                                            <div className="p-4 rounded-2xl bg-[#F4F8FD] border border-[#0F2342]/10 space-y-2.5">
                                                <div className="flex items-center justify-between">
                                                    <span className="font-display font-bold text-base text-[#0F2342]">
                                                        Town (2 VP)
                                                    </span>
                                                    <span className="text-xs font-bold px-2 py-0.5 rounded-md bg-white text-[#475D7A]">
                                                        Max 4
                                                    </span>
                                                </div>
                                                <p className="text-xs text-[#475D7A]">
                                                    Upgrades an existing
                                                    village. Produces 2
                                                    resources per adjacent tile.
                                                </p>
                                                <div className="flex items-center gap-1.5 pt-1">
                                                    <Image
                                                        src={cards4}
                                                        alt="Wheat"
                                                        className="h-11 rounded-md w-auto"
                                                    />
                                                    <Image
                                                        src={cards4}
                                                        alt="Wheat"
                                                        className="h-11 rounded-md w-auto"
                                                    />
                                                    <Image
                                                        src={cards5}
                                                        alt="Ore"
                                                        className="h-11 rounded-md w-auto"
                                                    />
                                                    <Image
                                                        src={cards5}
                                                        alt="Ore"
                                                        className="h-11 rounded-md w-auto"
                                                    />
                                                    <Image
                                                        src={cards5}
                                                        alt="Ore"
                                                        className="h-11 rounded-md w-auto"
                                                    />
                                                </div>
                                            </div>

                                            <div className="p-4 rounded-2xl bg-[#F4F8FD] border border-[#0F2342]/10 space-y-2.5">
                                                <div className="flex items-center justify-between">
                                                    <span className="font-display font-bold text-base text-[#0F2342]">
                                                        Action Card
                                                    </span>
                                                    <span className="text-xs font-bold px-2 py-0.5 rounded-md bg-white text-[#475D7A]">
                                                        1 / turn
                                                    </span>
                                                </div>
                                                <p className="text-xs text-[#475D7A]">
                                                    Draws a random card from the
                                                    deck. Cannot be played on
                                                    the turn it is purchased
                                                    (VP cards count
                                                    automatically).
                                                </p>
                                                <div className="flex items-center gap-1.5 pt-1">
                                                    <Image
                                                        src={cards3}
                                                        alt="Wool"
                                                        className="h-11 rounded-md w-auto"
                                                    />
                                                    <Image
                                                        src={cards4}
                                                        alt="Wheat"
                                                        className="h-11 rounded-md w-auto"
                                                    />
                                                    <Image
                                                        src={cards5}
                                                        alt="Ore"
                                                        className="h-11 rounded-md w-auto"
                                                    />
                                                </div>
                                            </div>
                                        </div>
                                    </section>

                                    {/* Trading & Ports */}
                                    <section
                                        id="basic-trade"
                                        className="space-y-4 pt-6 border-t border-[#0F2342]/10 scroll-mt-4"
                                    >
                                        <h2 className={sectionHeadingClass}>
                                            Trading &amp; Ports
                                        </h2>
                                        <p className={bodyTextClass}>
                                            After rolling the dice on your turn,
                                            you can trade with other players or
                                            with the market as many times as you
                                            like.
                                        </p>
                                        <ul className="list-disc pl-5 space-y-1.5 text-sm text-[#334A66]">
                                            <li>
                                                Offer any resources in exchange
                                                for others; other players can
                                                accept or counter-offer, and you
                                                pick who to complete the trade
                                                with.
                                            </li>
                                            <li>
                                                Both sides must give at least 1
                                                card (no free giveaways), and
                                                you cannot trade the same
                                                resource type for itself.
                                            </li>
                                            <li>
                                                Market rate is 4 of the same
                                                card for any 1 card.
                                            </li>
                                        </ul>

                                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
                                            <div className="p-4 rounded-2xl bg-[#F4F8FD] border border-[#0F2342]/10 space-y-2">
                                                <div className="font-display font-bold text-sm text-[#0F2342]">
                                                    3:1 General Port
                                                </div>
                                                <p className="text-xs text-[#475D7A]">
                                                    Trade any 3 identical cards
                                                    for 1 card of your choice.
                                                </p>
                                                <Image
                                                    src={port6}
                                                    alt="3:1 port"
                                                    className="h-12 mt-1 rounded-md w-auto"
                                                />
                                            </div>
                                            <div className="p-4 rounded-2xl bg-[#F4F8FD] border border-[#0F2342]/10 space-y-2">
                                                <div className="font-display font-bold text-sm text-[#0F2342]">
                                                    2:1 Resource Ports
                                                </div>
                                                <p className="text-xs text-[#475D7A]">
                                                    Trade 2 of that port&apos;s
                                                    resource for any 1 card.
                                                </p>
                                                <div className="flex flex-wrap items-center gap-1.5 pt-1">
                                                    {[
                                                        port1,
                                                        port2,
                                                        port3,
                                                        port4,
                                                        port5,
                                                    ].map((p, i) => (
                                                        <Image
                                                            key={i}
                                                            src={p}
                                                            alt="2:1 resource port"
                                                            className="h-12 rounded-md w-auto"
                                                        />
                                                    ))}
                                                </div>
                                            </div>
                                        </div>
                                    </section>

                                    {/* Victory Conditions & Extra Points */}
                                    <section
                                        id="basic-victory"
                                        className="space-y-4 pt-6 border-t border-[#0F2342]/10 scroll-mt-4"
                                    >
                                        <h2 className={sectionHeadingClass}>
                                            Victory Conditions &amp; Extra
                                            Points
                                        </h2>
                                        <p className={bodyTextClass}>
                                            Reach the target victory points on
                                            your own turn after rolling the dice
                                            to win. Points come from Villages
                                            (1 VP), Towns (2 VP), Victory Point
                                            action cards, and the two 2-VP bonus
                                            awards below:
                                        </p>
                                        <ul className="list-disc pl-5 space-y-1.5 text-sm text-[#334A66]">
                                            <li>
                                                <strong>
                                                    Longest Trade Route (+2 VP):
                                                </strong>{" "}
                                                Uninterrupted road chain of at
                                                least 5 roads. Passes to anyone
                                                who builds a longer chain.
                                            </li>
                                            <li>
                                                <strong>
                                                    Strongest Army (+2 VP):
                                                </strong>{" "}
                                                Play 3 or more Warrior action
                                                cards. Passes to anyone who
                                                plays more.
                                            </li>
                                        </ul>

                                        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3 pt-1">
                                            <Image
                                                src={cards205}
                                                alt="Longest Trade Route"
                                                className="w-full rounded-2xl shadow-sm"
                                            />
                                            <Image
                                                src={cards206}
                                                alt="Strongest Army"
                                                className="w-full rounded-2xl shadow-sm"
                                            />
                                        </div>
                                    </section>

                                    {/* Robber */}
                                    <section
                                        id="basic-robber"
                                        className="space-y-3 pt-6 border-t border-[#0F2342]/10 scroll-mt-4"
                                    >
                                        <h2 className={sectionHeadingClass}>
                                            Robber
                                        </h2>
                                        <p className={bodyTextClass}>
                                            Rolling a 7 activates the robber.
                                            Any player holding more cards than
                                            the discard limit must discard half
                                            their hand (rounded down).
                                        </p>
                                        <p className={bodyTextClass}>
                                            The active player then moves the
                                            robber to a new tile (blocking its
                                            production while it stays there) and
                                            steals 1 random resource card from
                                            one opponent with an adjacent
                                            settlement.
                                        </p>
                                    </section>

                                    {/* Basic Action Cards */}
                                    <section
                                        id="basic-cards"
                                        className="space-y-4 pt-6 border-t border-[#0F2342]/10 scroll-mt-4"
                                    >
                                        <h2 className={sectionHeadingClass}>
                                            Action Cards
                                        </h2>
                                        <p className={bodyTextClass}>
                                            Five types of action cards exist in
                                            Basic mode:
                                        </p>
                                        <div className="grid grid-cols-3 sm:grid-cols-4 md:grid-cols-5 gap-2.5 sm:gap-3">
                                            {BASIC_ACTION_CARDS.map(
                                                (card, i) => (
                                                    <Image
                                                        key={i}
                                                        src={card}
                                                        alt={`Action card ${i + 1}`}
                                                        className="w-full rounded-2xl shadow-sm hover:scale-[1.03] transition-transform"
                                                    />
                                                ),
                                            )}
                                        </div>
                                    </section>
                                </>
                            ) : (
                                <>
                                    {/* Commodities & Improvements */}
                                    <section
                                        id="ww-commodities"
                                        className="space-y-4 scroll-mt-4"
                                    >
                                        <h2 className={sectionHeadingClass}>
                                            Commodities &amp; Town Improvements
                                        </h2>
                                        <p className={bodyTextClass}>
                                            Wonders &amp; Warriors adds deeper
                                            progression on top of Basic rules.
                                            You start with 1 village and 1 town
                                            on the board. Towns on Forest,
                                            Pasture, and Mine tiles produce 1
                                            resource and 1 commodity:
                                        </p>

                                        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                                            {COMMODITIES.map((c) => (
                                                <div
                                                    key={c.title}
                                                    className="p-4 rounded-2xl bg-[#F4F8FD] border border-[#0F2342]/10 space-y-2.5"
                                                >
                                                    <div className="font-display font-bold text-base text-[#0F2342]">
                                                        {c.title}
                                                    </div>
                                                    <p className="text-xs text-[#475D7A]">
                                                        {c.detail}
                                                    </p>
                                                    <div className="flex items-center gap-1.5 pt-1">
                                                        <Image
                                                            src={c.tile}
                                                            alt={c.title}
                                                            className="h-12 w-12 rounded-lg object-cover"
                                                        />
                                                        <Image
                                                            src={c.resource}
                                                            alt="Resource"
                                                            className="h-12 rounded-md w-auto"
                                                        />
                                                        <Image
                                                            src={c.commodity}
                                                            alt="Commodity"
                                                            className="h-12 rounded-md w-auto"
                                                        />
                                                    </div>
                                                </div>
                                            ))}
                                        </div>

                                        <p className={bodyTextClass}>
                                            Spend commodities to buy up to 5
                                            improvements per track (level 1
                                            costs 1 commodity, level 2 costs 2,
                                            and so on; requires at least 1 town
                                            on the board). An extra{" "}
                                            <strong>event die</strong> rolls
                                            each turn: if it shows an
                                            improvement color and your level on
                                            that track is at least the red die
                                            roll minus 1 (minimum 1), you draw a
                                            matching action card.
                                        </p>
                                    </section>

                                    {/* Strategic Improvements */}
                                    <section
                                        id="ww-strategic"
                                        className="space-y-4 pt-6 border-t border-[#0F2342]/10 scroll-mt-4"
                                    >
                                        <h2 className={sectionHeadingClass}>
                                            Strategic Improvements (Level 3)
                                        </h2>
                                        <p className={bodyTextClass}>
                                            Reaching level 3 in any track
                                            unlocks a permanent ability:
                                        </p>
                                        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                                            {[
                                                {
                                                    title: "Science: Granary",
                                                    desc: "Pick 1 free resource whenever a non-7 roll gives you nothing.",
                                                    img: cards207,
                                                },
                                                {
                                                    title: "Trade: Guild",
                                                    desc: "Trade 2 of the same commodity for any resource or commodity.",
                                                    img: cards210,
                                                },
                                                {
                                                    title: "Military: Barracks",
                                                    desc: "Unlocks upgrading Strong Warriors into Mighty Warriors.",
                                                    img: cards213,
                                                },
                                            ].map((item) => (
                                                <div
                                                    key={item.title}
                                                    className="p-3.5 rounded-2xl bg-[#F4F8FD] border border-[#0F2342]/10 space-y-2.5"
                                                >
                                                    <Image
                                                        src={item.img}
                                                        alt={item.title}
                                                        className="w-full max-w-[140px] sm:max-w-none mx-auto rounded-xl shadow-sm"
                                                    />
                                                    <div className="font-display font-bold text-sm text-[#0F2342]">
                                                        {item.title}
                                                    </div>
                                                    <p className="text-xs text-[#475D7A]">
                                                        {item.desc}
                                                    </p>
                                                </div>
                                            ))}
                                        </div>
                                    </section>

                                    {/* Wonders */}
                                    <section
                                        id="ww-wonders"
                                        className="space-y-4 pt-6 border-t border-[#0F2342]/10 scroll-mt-4"
                                    >
                                        <h2 className={sectionHeadingClass}>
                                            Wonders (Levels 4 &amp; 5)
                                        </h2>
                                        <p className={bodyTextClass}>
                                            The first player to reach level 4 on
                                            a track builds a{" "}
                                            <strong>Wonder (+2 VP)</strong> on
                                            one of their towns. Reaching level 5
                                            claims the{" "}
                                            <strong>Great Wonder</strong>,
                                            taking those 2 VP permanently. Each
                                            town can hold at most 1 wonder, and
                                            towns with a wonder are safe from
                                            the dragon.
                                        </p>
                                        <div className="grid grid-cols-3 sm:grid-cols-3 md:grid-cols-6 gap-2.5 sm:gap-3">
                                            {WONDER_CARDS.map((card, i) => (
                                                <Image
                                                    key={i}
                                                    src={card}
                                                    alt={`Wonder card ${i + 1}`}
                                                    className="w-full rounded-xl shadow-sm hover:scale-[1.03] transition-transform"
                                                />
                                            ))}
                                        </div>
                                    </section>

                                    {/* Warriors */}
                                    <section
                                        id="ww-warriors"
                                        className="space-y-4 pt-6 border-t border-[#0F2342]/10 scroll-mt-4"
                                    >
                                        <h2 className={sectionHeadingClass}>
                                            Warriors
                                        </h2>
                                        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                                            <div className="p-4 rounded-2xl bg-[#F4F8FD] border border-[#0F2342]/10 space-y-2">
                                                <div className="font-display font-bold text-sm text-[#0F2342]">
                                                    Recruit / Upgrade
                                                </div>
                                                <p className="text-xs text-[#475D7A]">
                                                    1 Wool + 1 Ore to place a
                                                    warrior or upgrade strength
                                                    (1 → 2 → 3 with Barracks).
                                                </p>
                                                <div className="flex items-center gap-1.5 pt-1">
                                                    <Image
                                                        src={cards3}
                                                        alt="Wool"
                                                        className="h-10 rounded-md w-auto"
                                                    />
                                                    <Image
                                                        src={cards5}
                                                        alt="Ore"
                                                        className="h-10 rounded-md w-auto"
                                                    />
                                                </div>
                                            </div>
                                            <div className="p-4 rounded-2xl bg-[#F4F8FD] border border-[#0F2342]/10 space-y-2">
                                                <div className="font-display font-bold text-sm text-[#0F2342]">
                                                    Activate
                                                </div>
                                                <p className="text-xs text-[#475D7A]">
                                                    1 Wheat activates a warrior
                                                    so it can fight the dragon
                                                    or take an action on a later
                                                    turn.
                                                </p>
                                                <div className="flex items-center gap-1.5 pt-1">
                                                    <Image
                                                        src={cards4}
                                                        alt="Wheat"
                                                        className="h-10 rounded-md w-auto"
                                                    />
                                                </div>
                                            </div>
                                            <div className="p-4 rounded-2xl bg-[#F4F8FD] border border-[#0F2342]/10 space-y-2">
                                                <div className="font-display font-bold text-sm text-[#0F2342]">
                                                    Actions
                                                </div>
                                                <p className="text-xs text-[#475D7A]">
                                                    Chase away an adjacent
                                                    robber, or move along your
                                                    road to displace a weaker
                                                    opponent warrior (deactivates
                                                    after acting).
                                                </p>
                                            </div>
                                        </div>
                                    </section>

                                    {/* Dragons & Town Fence */}
                                    <section
                                        id="ww-dragons"
                                        className="space-y-4 pt-6 border-t border-[#0F2342]/10 scroll-mt-4"
                                    >
                                        <h2 className={sectionHeadingClass}>
                                            Dragons &amp; Town Fences
                                        </h2>
                                        <div className="grid grid-cols-1 md:grid-cols-12 gap-4 items-start">
                                            <div className="md:col-span-9 space-y-3">
                                                <p className={bodyTextClass}>
                                                    Whenever the event die rolls
                                                    black, the dragon advances 1
                                                    step toward the island. When
                                                    it arrives, total active
                                                    warrior strength across all
                                                    players is compared against
                                                    the total number of towns on
                                                    the board, and all warriors
                                                    deactivate afterward.
                                                </p>
                                                <ul className="list-disc pl-5 space-y-1.5 text-sm text-[#334A66]">
                                                    <li>
                                                        <strong>
                                                            Defeated:
                                                        </strong>{" "}
                                                        The sole player with the
                                                        highest active strength
                                                        gains the{" "}
                                                        <strong>
                                                            Dragonslayer (+1 VP)
                                                        </strong>{" "}
                                                        card. Tied leaders each
                                                        draw an action card of
                                                        their choice.
                                                    </li>
                                                    <li>
                                                        <strong>
                                                            Breached:
                                                        </strong>{" "}
                                                        Players with the fewest
                                                        active warriors (among
                                                        those with non-wonder
                                                        towns) must demote one
                                                        town to a village.
                                                    </li>
                                                    <li>
                                                        <strong>
                                                            Town Fence:
                                                        </strong>{" "}
                                                        Build up to 3 fences (1
                                                        per town) to increase
                                                        your robber discard
                                                        limit by +2 each. Lost
                                                        if the town is demoted.
                                                    </li>
                                                </ul>
                                            </div>
                                            <div className="md:col-span-3 flex justify-center md:justify-start">
                                                <Image
                                                    src={cards204}
                                                    alt="Dragonslayer"
                                                    className="w-full max-w-[120px] md:max-w-[180px] rounded-2xl shadow-sm"
                                                />
                                            </div>
                                        </div>
                                    </section>

                                    {/* W&W Action Cards */}
                                    <section
                                        id="ww-cards"
                                        className="space-y-4 pt-6 border-t border-[#0F2342]/10 scroll-mt-4"
                                    >
                                        <h2 className={sectionHeadingClass}>
                                            Action Cards
                                        </h2>
                                        <p className={bodyTextClass}>
                                            Unlike Basic mode, you can play as
                                            many action cards as you want on
                                            your turn, but you can hold at most
                                            4 between turns.
                                        </p>
                                        <div className="grid grid-cols-3 sm:grid-cols-4 md:grid-cols-5 gap-2.5 sm:gap-3">
                                            {WW_ACTION_CARDS.map((card, i) => (
                                                <Image
                                                    key={i}
                                                    src={card}
                                                    alt={`Wonders & Warriors action card ${i + 1}`}
                                                    className="w-full rounded-xl shadow-sm hover:scale-[1.03] transition-transform"
                                                />
                                            ))}
                                        </div>
                                    </section>
                                </>
                            )}
                        </div>
                    </article>
                </div>
            </div>
        </div>
    );
};

export default Rules;
