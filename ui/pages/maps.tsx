import type { NextPage } from "next";
import styles from "../styles/maps.module.css";
import Header from "../components/header";
import useSWR from "swr";
import { ICoordinate } from "../tsg";
import { classNames } from "../utils/styles";
import { PortType, TileType } from "../src/entities";
import { Fragment, useEffect, useState } from "react";
import { signIn, useSession } from "next-auth/react";
import { Combobox, Transition } from "@headlessui/react";
import { useAnonymousAuth } from "../hooks/auth";
import { basicFetcher } from "../utils";
import {
    CheckIcon,
    ChevronUpDownIcon,
    MinusIcon,
    PlusIcon,
    SparklesIcon,
} from "@heroicons/react/24/solid";

type IEdgeCoordinate = { C1: ICoordinate; C2: ICoordinate };

type Map = {
    name: string;
    order: boolean[];
    ports: number[];
    port_coordinates: IEdgeCoordinate[];
    numbers: number[];
    tiles: number[];
    map: number[][];
};

const initMap: Map = JSON.parse(
    `{"name":"Base","order":[false,true,false,true,false],
      "ports":[6,6,6,6,1,2,3,4,5],
      "port_coordinates":[{"C1":{"X":2,"Y":8},"C2":{"X":2,"Y":6}},{"C1":{"X":4,"Y":2},"C2":{"X":6,"Y":0}},{"C1":{"X":10,"Y":0},"C2":{"X":12,"Y":2}},{"C1":{"X":16,"Y":4},"C2":{"X":18,"Y":6}},{"C1":{"X":20,"Y":10},"C2":{"X":20,"Y":12}},{"C1":{"X":18,"Y":16},"C2":{"X":16,"Y":18}},{"C1":{"X":12,"Y":20},"C2":{"X":10,"Y":22}},{"C1":{"X":6,"Y":22},"C2":{"X":4,"Y":20}},{"C1":{"X":2,"Y":16},"C2":{"X":2,"Y":14}}],
      "numbers":[2,3,3,4,4,5,5,6,6,8,8,9,9,10,10,11,11,12],
      "tiles":[0,1,1,1,1,2,2,2,3,3,3,3,4,4,4,4,5,5,5],
      "map":[[8,9,9,9,8],[9,9,9,9,8],[9,9,9,9,9],[9,9,9,9,8],[8,9,9,9,8]]
     }`,
);

const TileTypeToClass: Record<number, [string, string, string, string]> = {
    [TileType.Desert]: [
        "bg-[#EAD9B7]",
        "border-b-[#EAD9B7]",
        "border-t-[#EAD9B7]",
        "text-[#5C4523]",
    ],
    [TileType.Wood]: [
        "bg-[#2F8F4E]",
        "border-b-[#2F8F4E]",
        "border-t-[#2F8F4E]",
        "text-white",
    ],
    [TileType.Ore]: [
        "bg-[#7A8A99]",
        "border-b-[#7A8A99]",
        "border-t-[#7A8A99]",
        "text-white",
    ],
    [TileType.Brick]: [
        "bg-[#E5612A]",
        "border-b-[#E5612A]",
        "border-t-[#E5612A]",
        "text-white",
    ],
    [TileType.Wheat]: [
        "bg-[#F6C748]",
        "border-b-[#F6C748]",
        "border-t-[#F6C748]",
        "text-[#5C3D00]",
    ],
    [TileType.Wool]: [
        "bg-[#97CC4E]",
        "border-b-[#97CC4E]",
        "border-t-[#97CC4E]",
        "text-[#1E4614]",
    ],
    [TileType.Fog]: [
        "bg-[#CBD5E1]",
        "border-b-[#CBD5E1]",
        "border-t-[#CBD5E1]",
        "text-[#334155]",
    ],
    [TileType.None]: [
        "bg-[#A7D1F8]",
        "border-b-[#A7D1F8]",
        "border-t-[#A7D1F8]",
        "text-[#1E529B]/50",
    ],
    [TileType.Gold]: [
        "bg-[#D97706]",
        "border-b-[#D97706]",
        "border-t-[#D97706]",
        "text-white",
    ],
    [TileType.Random]: [
        "bg-[#8B7CF6]",
        "border-b-[#8B7CF6]",
        "border-t-[#8B7CF6]",
        "text-white",
    ],
};

type InspectorTab = "numbers" | "tiles" | "ports";

const MapsPage: NextPage = () => {
    const [map, setMap] = useState<Map>(initMap);
    const [token] = useAnonymousAuth();
    const { data } = useSWR([`/api/maps`, token ?? null], basicFetcher);
    const [selectedMap, setSelectedMap] = useState<Map>(initMap);
    const [activeTab, setActiveTab] = useState<InspectorTab>("numbers");
    const [statusMsg, setStatusMsg] = useState<{
        type: "success" | "error";
        text: string;
    } | null>(null);
    const [saving, setSaving] = useState(false);
    const session = useSession();

    if (typeof window !== "undefined") {
        (window as any).setMap = setMap;
    }

    const getInitNum = (m: Map) => {
        const nums: Record<number, number> = {
            2: 0,
            3: 0,
            4: 0,
            5: 0,
            6: 0,
            8: 0,
            9: 0,
            10: 0,
            11: 0,
            12: 0,
        };
        m.numbers.forEach((num) => {
            nums[num] += 1;
        });
        return nums;
    };

    const getInitTiles = (m: Map) => {
        const t: Record<number, number> = {
            [TileType.Desert]: 0,
            [TileType.Wood]: 0,
            [TileType.Brick]: 0,
            [TileType.Wool]: 0,
            [TileType.Wheat]: 0,
            [TileType.Ore]: 0,
            [TileType.Gold]: 0,
        };
        m.tiles.forEach((tile) => {
            t[tile] += 1;
        });
        return t;
    };

    const getInitPorts = (m: Map) => {
        const p: Record<number, number> = {
            [PortType.Wood]: 0,
            [PortType.Brick]: 0,
            [PortType.Wool]: 0,
            [PortType.Wheat]: 0,
            [PortType.Ore]: 0,
            [PortType.Any]: 0,
        };
        m.ports.forEach((port) => {
            p[port] += 1;
        });
        return p;
    };

    const [numbers, setNumbers] = useState(getInitNum(map));
    const [tiles, setTiles] = useState(getInitTiles(map));
    const [ports, setPorts] = useState(getInitPorts(map));

    useEffect(() => {
        if (token) {
            (async () => {
                const res = await basicFetcher([
                    `/api/maps/${selectedMap.name}`,
                    token,
                ]);
                if (res?.map?.map) {
                    setMap(res.map.map);
                    setNumbers(getInitNum(res.map.map));
                    setTiles(getInitTiles(res.map.map));
                    setPorts(getInitPorts(res.map.map));
                    setStatusMsg(null);
                }
            })();
        }
    }, [selectedMap, token]);

    const [mapQuery, setMapQuery] = useState("");
    const nonEmptyMaps: Map[] = (data?.maps || []).filter(
        (n: Map) => n.name && n.name.trim() !== "",
    );
    const filteredMaps =
        mapQuery === ""
            ? nonEmptyMaps
            : nonEmptyMaps.filter(
                  (n: Map) =>
                      !n.name.startsWith("---") &&
                      n.name
                          .toLowerCase()
                          .replace(/\s+/g, "")
                          .includes(
                              mapQuery.toLowerCase().replace(/\s+/g, ""),
                          ),
              );

    const cycleTileType = (y: number, x: number, force?: TileType) => {
        if (force !== undefined) {
            map.map[y][x] = force;
        } else {
            const tileType = map.map[y][x];
            const tileTypes = Object.keys(TileTypeToClass).map((k) =>
                Number(k),
            );
            const newTileType: number =
                (tileTypes.findIndex((k) => Number(k) === tileType) + 1) %
                tileTypes.length;
            map.map[y][x] = tileTypes[newTileType] as TileType;
        }
        setMap({ ...map });
    };

    const changeNumber = (val: number, number: number) => {
        numbers[number] = val;
        setNumbers({ ...numbers });
    };

    const numTilesThatNeedNumber = () => {
        let res = 0;
        map.map.forEach((row) =>
            row.forEach((tile) => {
                if (
                    (tile >= TileType.Wood && tile <= TileType.Ore) ||
                    tile == TileType.Random ||
                    tile == TileType.Gold ||
                    tile == TileType.Fog
                ) {
                    res++;
                }
            }),
        );
        res -= tiles[TileType.Desert];
        return Math.max(0, res);
    };

    const numNumbers = () =>
        Object.values(numbers).reduce((a, b) => a + b, 0);

    const changeTile = (val: number, tile: number) => {
        tiles[tile] = val;
        setTiles({ ...tiles });
    };

    const numRandomTiles = () => {
        let res = 0;
        map.map.forEach((row) =>
            row.forEach((tile) => {
                if (tile == TileType.Random || tile == TileType.Fog) {
                    res++;
                }
            }),
        );
        return res;
    };

    const numRandomTilesSelected = () =>
        Object.values(tiles).reduce((a, b) => a + b, 0);

    const changePort = (val: number, port: number) => {
        ports[port] = val;
        setPorts({ ...ports });
    };

    const numPortsSelected = () =>
        Object.values(ports).reduce((a, b) => a + b, 0);

    const addRow = () => {
        map.map.push(new Array(map.map[0].length).fill(TileType.None));
        setMap({ ...map });
    };

    const addCol = () => {
        map.map.forEach((row) => row.push(TileType.None));
        setMap({ ...map });
    };

    const delRow = () => {
        if (map.map.length <= 1) return;
        map.map.pop();
        setMap({ ...map });
    };

    const delCol = () => {
        if (map.map[0].length <= 1) return;
        map.map.forEach((row) => row.pop());
        setMap({ ...map });
    };

    const generateJSON = async () => {
        setStatusMsg(null);
        if (numNumbers() != numTilesThatNeedNumber()) {
            setStatusMsg({
                type: "error",
                text: `Numbers total (${numNumbers()}) must match tiles needing numbers (${numTilesThatNeedNumber()}).`,
            });
            setActiveTab("numbers");
            return;
        }

        if (numRandomTilesSelected() != numRandomTiles()) {
            setStatusMsg({
                type: "error",
                text: `Random tiles total (${numRandomTilesSelected()}) must match Random/Fog hexes (${numRandomTiles()}).`,
            });
            setActiveTab("tiles");
            return;
        }

        if (numPortsSelected() > 15) {
            setStatusMsg({
                type: "error",
                text: "Maximum 15 ports allowed.",
            });
            setActiveTab("ports");
            return;
        }

        if (map.map.flat().length <= 5) {
            setStatusMsg({
                type: "error",
                text: "Map needs more than 5 hex tiles.",
            });
            return;
        }

        map.numbers = [];
        map.tiles = [];
        map.ports = [];

        Object.keys(numbers).forEach((key) => {
            for (let i = 0; i < numbers[Number(key)]; i++) {
                map.numbers.push(Number(key));
            }
        });

        Object.keys(tiles).forEach((key) => {
            for (let i = 0; i < tiles[Number(key)]; i++) {
                map.tiles.push(Number(key));
            }
        });

        Object.keys(ports).forEach((key) => {
            for (let i = 0; i < ports[Number(key)]; i++) {
                map.ports.push(Number(key));
            }
        });

        map.order = [];
        for (let i = 0; i < map.map.length; i++) {
            map.order.push(i % 2 === 1);
        }

        setSaving(true);
        try {
            const res = await fetch("/api/maps", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify(map),
            });
            const resp = await res.json();
            if (resp.error) {
                setStatusMsg({ type: "error", text: resp.error });
            } else {
                setStatusMsg({
                    type: "success",
                    text: `Saved map "${map.name}".`,
                });
            }
        } catch (err) {
            setStatusMsg({ type: "error", text: "Failed to save map." });
        } finally {
            setSaving(false);
        }
    };

    const autoNumbers = () => {
        const numToDistribute = numTilesThatNeedNumber();
        numbers[2] = Math.floor((1 / 18) * numToDistribute);
        numbers[3] = Math.floor((2 / 18) * numToDistribute);
        numbers[4] = Math.floor((2 / 18) * numToDistribute);
        numbers[5] = Math.floor((2 / 18) * numToDistribute);
        numbers[6] = Math.floor((2 / 18) * numToDistribute);
        numbers[8] = Math.floor((2 / 18) * numToDistribute);
        numbers[9] = Math.floor((2 / 18) * numToDistribute);
        numbers[10] = Math.floor((2 / 18) * numToDistribute);
        numbers[11] = Math.floor((2 / 18) * numToDistribute);
        numbers[12] = Math.floor((1 / 18) * numToDistribute);

        while (numNumbers() < numToDistribute) {
            if (numbers[4] < numbers[5]) {
                numbers[4] += 1;
                numbers[10] += 1;
                continue;
            }
            if (numbers[5] < numbers[6]) {
                numbers[5] += 1;
                numbers[9] += 1;
                continue;
            }
            numbers[6] += 1;
            numbers[8] += 1;
        }

        setNumbers({ ...numbers });
    };

    const autoTiles = () => {
        const numToDistribute = numRandomTiles();
        tiles[TileType.Desert] = Math.floor((1 / 19) * numToDistribute);
        tiles[TileType.Wood] = Math.floor((4 / 19) * numToDistribute);
        tiles[TileType.Brick] = Math.floor((3 / 19) * numToDistribute);
        tiles[TileType.Wool] = Math.floor((4 / 19) * numToDistribute);
        tiles[TileType.Wheat] = Math.floor((4 / 19) * numToDistribute);
        tiles[TileType.Ore] = Math.floor((3 / 19) * numToDistribute);

        while (numRandomTilesSelected() < numToDistribute) {
            if (tiles[TileType.Desert] < tiles[TileType.Wood] / 2) {
                tiles[TileType.Desert] += 1;
            }
            if (tiles[TileType.Brick] < tiles[TileType.Wood]) {
                tiles[TileType.Brick]++;
                tiles[TileType.Ore]++;
                continue;
            }
            tiles[TileType.Wood]++;
            tiles[TileType.Wool]++;
            tiles[TileType.Wheat]++;
        }

        setTiles({ ...tiles });
    };

    const getTileCoordinate = (y: number, x: number) => ({
        X: 2 + 4 * x + (y % 2 === 0 ? 0 : 2),
        Y: 3 + 4 * y,
    });

    const getVertexCoordinates = (c: ICoordinate) => {
        const coords = new Array<ICoordinate>(6);
        coords[0] = { X: c.X, Y: c.Y - 3 };
        coords[1] = { X: c.X + 2, Y: c.Y - 1 };
        coords[2] = { X: c.X + 2, Y: c.Y + 1 };
        coords[3] = { X: c.X, Y: c.Y + 3 };
        coords[4] = { X: c.X - 2, Y: c.Y + 1 };
        coords[5] = { X: c.X - 2, Y: c.Y - 1 };
        return coords;
    };

    const getEdgeCoordinates = (c: ICoordinate) => {
        const vertices = getVertexCoordinates(c);
        const coords = new Array<IEdgeCoordinate>(6);
        coords[0] = { C1: vertices[0], C2: vertices[1] };
        coords[1] = { C1: vertices[1], C2: vertices[2] };
        coords[2] = { C1: vertices[2], C2: vertices[3] };
        coords[3] = { C1: vertices[3], C2: vertices[4] };
        coords[4] = { C1: vertices[4], C2: vertices[5] };
        coords[5] = { C1: vertices[5], C2: vertices[0] };
        return coords;
    };

    const gec = (y: number, x: number) =>
        getEdgeCoordinates(getTileCoordinate(y, x));

    const edgeKey = (ec: IEdgeCoordinate) => {
        const a = `${ec.C1.X},${ec.C1.Y}`;
        const b = `${ec.C2.X},${ec.C2.Y}`;
        return a < b ? `${a}|${b}` : `${b}|${a}`;
    };

    const PORT_POSITIONS = [
        styles.tr,
        styles.r,
        styles.br,
        styles.bl,
        styles.l,
        styles.tl,
    ];

    const renderedEdges = new Set<string>();

    const hasPort = (ec: IEdgeCoordinate) =>
        map.port_coordinates.some(
            (p) =>
                (p.C1.X === ec.C1.X &&
                    p.C1.Y === ec.C1.Y &&
                    p.C2.X === ec.C2.X &&
                    p.C2.Y === ec.C2.Y) ||
                (p.C1.X === ec.C2.X &&
                    p.C1.Y === ec.C2.Y &&
                    p.C2.X === ec.C1.X &&
                    p.C2.Y === ec.C1.Y),
        );

    const addPort = (e: any, ec: IEdgeCoordinate) => {
        e.stopPropagation();
        if (hasPort(ec)) {
            map.port_coordinates = map.port_coordinates.filter(
                (p) =>
                    !(
                        (p.C1.X === ec.C1.X &&
                            p.C1.Y === ec.C1.Y &&
                            p.C2.X === ec.C2.X &&
                            p.C2.Y === ec.C2.Y) ||
                        (p.C1.X === ec.C2.X &&
                            p.C1.Y === ec.C2.Y &&
                            p.C2.X === ec.C1.X &&
                            p.C2.Y === ec.C1.Y)
                    ),
            );
            setMap({ ...map });
            return;
        }
        map.port_coordinates.push(ec);
        setMap({ ...map });
    };

    const hpc = (y: number, x: number, loc: number) =>
        hasPort(gec(y, x)[loc]) ? styles.hasport : "";

    const numbersValid = numNumbers() === numTilesThatNeedNumber();
    const tilesValid = numRandomTilesSelected() === numRandomTiles();
    const portsValid = numPortsSelected() <= 15;

    return (
        <div className="relative flex flex-col min-h-[100dvh] lg:h-screen w-full lg:overflow-hidden">
            <Header />

            <div className="relative z-10 flex-1 flex flex-col max-w-7xl w-full mx-auto px-4 sm:px-6 pt-4 pb-6 lg:pb-5 lg:min-h-0">
                {/* Top Header Bar */}
                <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
                    <div>
                        <h1 className="font-display font-bold text-3xl text-[#0F2342] tracking-tight">
                            Map Editor
                        </h1>
                        <p className="inline-block mt-1 px-2.5 py-1 rounded-xl bg-white/80 backdrop-blur-sm text-xs sm:text-sm font-medium text-[#0F2342]/80">
                            Tap a hex to cycle tiles. Right-click to toggle
                            Random, Fog, or Sea. Tap edge dots for ports.
                        </p>
                    </div>

                    {session.status === "authenticated" && (
                        <button
                            type="button"
                            onClick={generateJSON}
                            disabled={saving}
                            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#E5612A] hover:bg-[#D5521D] disabled:opacity-60 text-white font-display font-bold text-sm border-b-4 border-[#B82D1A] active:translate-y-[1px] active:border-b-2 shadow-[0_8px_20px_rgba(229,97,42,0.28)] transition-all"
                        >
                            {saving ? "Saving..." : "Save Map"}
                        </button>
                    )}
                </div>

                {/* Main Workspace */}
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 lg:flex-1 lg:min-h-0">
                    {/* Left: Hex Board Canvas */}
                    <section className="lg:col-span-7 xl:col-span-8 flex flex-col lg:min-h-0 rounded-3xl bg-white/90 backdrop-blur-md border border-white/90 shadow-[0_14px_40px_rgba(15,45,92,0.1)] overflow-hidden">
                        {/* Grid Size Toolbar */}
                        <div className="px-5 py-3 border-b border-[#0F2342]/5 flex flex-wrap items-center justify-between gap-3 bg-[#F7FAFE]/80">
                            <div className="flex items-center gap-2">
                                <span className="text-xs font-bold uppercase tracking-wider text-[#475D7A]">
                                    Grid
                                </span>
                                <span className="px-2.5 py-0.5 rounded-lg bg-white border border-[#0F2342]/10 text-xs font-bold text-[#0F2342]">
                                    {map.map.length} × {map.map[0]?.length || 0}
                                </span>
                                <span className="px-2.5 py-0.5 rounded-lg bg-[#FFF1E6] text-[#B82D1A] text-xs font-bold">
                                    {map.port_coordinates.length} port spots
                                </span>
                            </div>

                            {session.status === "authenticated" && (
                                <div className="flex items-center gap-3">
                                    <div className="inline-flex items-center gap-1 bg-white rounded-xl border border-[#0F2342]/10 p-0.5">
                                        <span className="text-xs font-bold text-[#475D7A] px-2">
                                            Rows
                                        </span>
                                        <button
                                            type="button"
                                            onClick={delRow}
                                            className="p-1.5 rounded-lg text-[#0F2342] hover:bg-[#EEF4FA] transition-colors"
                                            title="Remove row"
                                        >
                                            <MinusIcon className="h-3.5 w-3.5" />
                                        </button>
                                        <button
                                            type="button"
                                            onClick={addRow}
                                            className="p-1.5 rounded-lg text-[#0F2342] hover:bg-[#EEF4FA] transition-colors"
                                            title="Add row"
                                        >
                                            <PlusIcon className="h-3.5 w-3.5" />
                                        </button>
                                    </div>

                                    <div className="inline-flex items-center gap-1 bg-white rounded-xl border border-[#0F2342]/10 p-0.5">
                                        <span className="text-xs font-bold text-[#475D7A] px-2">
                                            Cols
                                        </span>
                                        <button
                                            type="button"
                                            onClick={delCol}
                                            className="p-1.5 rounded-lg text-[#0F2342] hover:bg-[#EEF4FA] transition-colors"
                                            title="Remove column"
                                        >
                                            <MinusIcon className="h-3.5 w-3.5" />
                                        </button>
                                        <button
                                            type="button"
                                            onClick={addCol}
                                            className="p-1.5 rounded-lg text-[#0F2342] hover:bg-[#EEF4FA] transition-colors"
                                            title="Add column"
                                        >
                                            <PlusIcon className="h-3.5 w-3.5" />
                                        </button>
                                    </div>
                                </div>
                            )}
                        </div>

                        {/* Scrollable Hex Grid */}
                        <div className="flex-1 overflow-auto p-3 sm:p-6 pb-8 sm:pb-14 flex justify-center">
                            <div className="inline-block min-w-max origin-top scale-[0.55] sm:scale-[0.82] lg:scale-100 -mb-[210px] sm:-mb-[80px] lg:mb-0">
                                {map.map.map((row, y) => (
                                    <div
                                        key={y}
                                        className={classNames(
                                            styles.hexrow,
                                            y % 2 == 1 ? styles.even : "",
                                            "whitespace-nowrap",
                                        )}
                                    >
                                        {row.map((tile, x) => {
                                            const tileClasses =
                                                TileTypeToClass[
                                                    tile as TileType
                                                ] ||
                                                TileTypeToClass[TileType.None];
                                            return (
                                                <button
                                                    type="button"
                                                    key={x}
                                                    className={classNames(
                                                        styles.hex,
                                                    )}
                                                    onClick={() =>
                                                        cycleTileType(y, x)
                                                    }
                                                    onContextMenu={(e) => {
                                                        e.preventDefault();
                                                        cycleTileType(
                                                            y,
                                                            x,
                                                            tile ==
                                                                TileType.None
                                                                ? TileType.Random
                                                                : tile ==
                                                                    TileType.Fog
                                                                  ? TileType.None
                                                                  : TileType.Fog,
                                                        );
                                                    }}
                                                >
                                                    <div
                                                        className={classNames(
                                                            styles.top,
                                                            tileClasses[1],
                                                        )}
                                                    />
                                                    <div
                                                        className={classNames(
                                                            styles.middle,
                                                            tileClasses[0],
                                                            tileClasses[3],
                                                        )}
                                                    >
                                                        <div className="font-display font-bold text-sm pt-4 select-none">
                                                            {tile !==
                                                            TileType.None
                                                                ? TileType[tile]
                                                                : "·"}
                                                        </div>

                                                        {gec(y, x).map(
                                                            (ec, loc) => {
                                                                const key =
                                                                    edgeKey(ec);
                                                                if (
                                                                    renderedEdges.has(
                                                                        key,
                                                                    )
                                                                ) {
                                                                    return null;
                                                                }
                                                                renderedEdges.add(
                                                                    key,
                                                                );
                                                                return (
                                                                    <div
                                                                        key={
                                                                            loc
                                                                        }
                                                                        className={`${styles.port} ${PORT_POSITIONS[loc]} ${hpc(y, x, loc)}`}
                                                                        onClick={(
                                                                            e,
                                                                        ) =>
                                                                            addPort(
                                                                                e,
                                                                                ec,
                                                                            )
                                                                        }
                                                                    />
                                                                );
                                                            },
                                                        )}
                                                    </div>
                                                    <div
                                                        className={classNames(
                                                            styles.bottom,
                                                            tileClasses[2],
                                                        )}
                                                    />
                                                </button>
                                            );
                                        })}
                                    </div>
                                ))}
                            </div>
                        </div>
                    </section>

                    {/* Right: Inspector Panel */}
                    <aside className="lg:col-span-5 xl:col-span-4 flex flex-col min-h-0 rounded-3xl bg-white/90 backdrop-blur-md border border-white/90 shadow-[0_14px_40px_rgba(15,45,92,0.1)] overflow-hidden">
                        <div className="p-5 border-b border-[#0F2342]/5 space-y-3.5">
                            {/* Load existing map */}
                            <div>
                                <label className="block text-xs font-bold uppercase tracking-wider text-[#475D7A] mb-1.5">
                                    Load Map
                                </label>
                                <Combobox
                                    value={selectedMap.name}
                                    onChange={(value) =>
                                        setSelectedMap(value as any)
                                    }
                                >
                                    <div className="relative">
                                        <div className="relative w-full text-left bg-[#F4F8FD] border border-[#0F2342]/10 rounded-xl overflow-hidden focus-within:bg-white focus-within:border-[#1E529B] focus-within:ring-2 focus-within:ring-[#1E529B]/20">
                                            <Combobox.Input
                                                className="w-full border-none bg-transparent focus:ring-0 py-2 pl-3 pr-9 text-sm font-semibold text-[#0F2342]"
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
                                            afterLeave={() => setMapQuery("")}
                                        >
                                            <Combobox.Options className="absolute z-30 w-full py-1 mt-1.5 overflow-auto text-sm bg-white/95 backdrop-blur-md rounded-xl shadow-[0_14px_34px_rgba(15,45,92,0.16)] max-h-56 ring-1 ring-[#0F2342]/10 focus:outline-none">
                                                {filteredMaps.length === 0 &&
                                                mapQuery !== "" ? (
                                                    <div className="cursor-default select-none py-2 px-3 text-[#475D7A]">
                                                        Nothing found.
                                                    </div>
                                                ) : (
                                                    filteredMaps.map(
                                                        (m: Map) => {
                                                            const isDivider =
                                                                m.name.startsWith(
                                                                    "---",
                                                                );
                                                            if (isDivider) {
                                                                return (
                                                                    <div
                                                                        key={
                                                                            m.name
                                                                        }
                                                                        className="px-3 pt-2 pb-1 text-[11px] font-bold uppercase tracking-wider text-[#475D7A] select-none"
                                                                    >
                                                                        {m.name
                                                                            .replace(
                                                                                /^-+\s*|\s*-+$/g,
                                                                                "",
                                                                            )}
                                                                    </div>
                                                                );
                                                            }
                                                            return (
                                                                <Combobox.Option
                                                                    key={m.name}
                                                                    className={({
                                                                        active,
                                                                    }) =>
                                                                        classNames(
                                                                            "select-none relative py-2 pl-9 pr-3 cursor-pointer",
                                                                            active
                                                                                ? "bg-[#EEF4FA] text-[#1E529B]"
                                                                                : "text-[#0F2342]",
                                                                        )
                                                                    }
                                                                    value={m}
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
                                                                                    m.name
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

                            {session.status === "authenticated" && (
                                <div>
                                    <label
                                        htmlFor="map-name-input"
                                        className="block text-xs font-bold uppercase tracking-wider text-[#475D7A] mb-1.5"
                                    >
                                        Map Name
                                    </label>
                                    <input
                                        id="map-name-input"
                                        className="w-full px-3 py-2 text-sm font-semibold text-[#0F2342] bg-[#F4F8FD] border border-[#0F2342]/10 rounded-xl focus:bg-white focus:border-[#1E529B] focus:ring-2 focus:ring-[#1E529B]/20 focus:outline-none"
                                        type="text"
                                        value={map.name}
                                        onChange={(e) =>
                                            setMap({
                                                ...map,
                                                name: e.target.value,
                                            })
                                        }
                                    />
                                </div>
                            )}

                            {statusMsg && (
                                <div
                                    className={classNames(
                                        "px-3.5 py-2.5 rounded-xl text-xs font-semibold border",
                                        statusMsg.type === "success"
                                            ? "bg-[#EEF6E4] border-[#97CC4E]/70 text-[#26733F]"
                                            : "bg-red-50 border-red-200 text-[#B82D1A]",
                                    )}
                                >
                                    {statusMsg.text}
                                </div>
                            )}
                        </div>

                        {session.status === "authenticated" ? (
                            <div className="flex-1 flex flex-col min-h-0">
                                {/* Inspector Tabs */}
                                <div className="px-5 pt-3 pb-2 border-b border-[#0F2342]/5">
                                    <div className="grid grid-cols-3 p-1 rounded-xl bg-[#EEF4FA] gap-1">
                                        {[
                                            {
                                                id: "numbers" as InspectorTab,
                                                label: "Numbers",
                                                valid: numbersValid,
                                                badge: `${numNumbers()}/${numTilesThatNeedNumber()}`,
                                            },
                                            {
                                                id: "tiles" as InspectorTab,
                                                label: "Tiles",
                                                valid: tilesValid,
                                                badge: `${numRandomTilesSelected()}/${numRandomTiles()}`,
                                            },
                                            {
                                                id: "ports" as InspectorTab,
                                                label: "Ports",
                                                valid: portsValid,
                                                badge: `${numPortsSelected()}/15`,
                                            },
                                        ].map((t) => (
                                            <button
                                                key={t.id}
                                                type="button"
                                                onClick={() =>
                                                    setActiveTab(t.id)
                                                }
                                                className={classNames(
                                                    "flex flex-col items-center py-1.5 px-2 rounded-lg text-xs font-bold transition-all",
                                                    activeTab === t.id
                                                        ? "bg-[#0F2342] text-white shadow-sm"
                                                        : "text-[#475D7A] hover:text-[#0F2342]",
                                                )}
                                            >
                                                <span>{t.label}</span>
                                                <span
                                                    className={classNames(
                                                        "text-[10px] font-bold mt-0.5 px-1.5 rounded",
                                                        !t.valid
                                                            ? "bg-[#E5612A] text-white"
                                                            : activeTab === t.id
                                                              ? "bg-white/20 text-white"
                                                              : "bg-white text-[#26733F]",
                                                    )}
                                                >
                                                    {t.badge}
                                                </span>
                                            </button>
                                        ))}
                                    </div>
                                </div>

                                {/* Tab Content */}
                                <div className="flex-1 overflow-y-auto px-5 py-4 space-y-3">
                                    {activeTab === "numbers" && (
                                        <>
                                            <div className="flex items-center justify-between gap-2">
                                                <p className="text-xs text-[#475D7A]">
                                                    Number tokens for non-desert
                                                    land hexes.
                                                </p>
                                                <button
                                                    type="button"
                                                    onClick={autoNumbers}
                                                    className="inline-flex items-center gap-1 shrink-0 px-3 py-1.5 rounded-xl bg-[#2F8F4E] hover:bg-[#277A42] text-white text-xs font-bold transition-colors"
                                                >
                                                    <SparklesIcon className="h-3.5 w-3.5" />
                                                    Auto
                                                </button>
                                            </div>
                                            <div className="space-y-2.5 pt-1">
                                                {Object.keys(numbers).map(
                                                    (x) => (
                                                        <div
                                                            key={x}
                                                            className="flex items-center gap-3"
                                                        >
                                                            <span
                                                                className={classNames(
                                                                    "w-8 text-center font-display font-bold text-sm rounded-lg py-0.5",
                                                                    x === "6" ||
                                                                        x ===
                                                                            "8"
                                                                        ? "bg-[#FFF1E6] text-[#B82D1A]"
                                                                        : "bg-[#EEF4FA] text-[#0F2342]",
                                                                )}
                                                            >
                                                                {x}
                                                            </span>
                                                            <input
                                                                type="range"
                                                                className="flex-1 accent-[#1E529B] cursor-pointer"
                                                                min="0"
                                                                max={Math.max(
                                                                    1,
                                                                    numTilesThatNeedNumber(),
                                                                )}
                                                                step="1"
                                                                value={
                                                                    numbers[
                                                                        Number(
                                                                            x,
                                                                        )
                                                                    ]
                                                                }
                                                                onChange={(e) =>
                                                                    changeNumber(
                                                                        Number(
                                                                            e
                                                                                .target
                                                                                .value,
                                                                        ),
                                                                        Number(
                                                                            x,
                                                                        ),
                                                                    )
                                                                }
                                                            />
                                                            <span className="w-6 text-right text-sm font-bold text-[#0F2342]">
                                                                {
                                                                    numbers[
                                                                        Number(
                                                                            x,
                                                                        )
                                                                    ]
                                                                }
                                                            </span>
                                                        </div>
                                                    ),
                                                )}
                                            </div>
                                        </>
                                    )}

                                    {activeTab === "tiles" && (
                                        <>
                                            <div className="flex items-center justify-between gap-2">
                                                <p className="text-xs text-[#475D7A]">
                                                    Pool of tiles used to fill
                                                    Random and Fog hexes.
                                                </p>
                                                <button
                                                    type="button"
                                                    onClick={autoTiles}
                                                    className="inline-flex items-center gap-1 shrink-0 px-3 py-1.5 rounded-xl bg-[#2F8F4E] hover:bg-[#277A42] text-white text-xs font-bold transition-colors"
                                                >
                                                    <SparklesIcon className="h-3.5 w-3.5" />
                                                    Auto
                                                </button>
                                            </div>
                                            <div className="space-y-2.5 pt-1">
                                                {Object.keys(TileTypeToClass)
                                                    .filter(
                                                        (x) =>
                                                            Number(x) !==
                                                                TileType.Random &&
                                                            Number(x) !==
                                                                TileType.None &&
                                                            Number(x) !==
                                                                TileType.Fog,
                                                    )
                                                    .map((x) => (
                                                        <div
                                                            key={x}
                                                            className="flex items-center gap-3"
                                                        >
                                                            <span className="w-16 text-xs font-bold text-[#0F2342]">
                                                                {
                                                                    TileType[
                                                                        Number(
                                                                            x,
                                                                        ) as TileType
                                                                    ]
                                                                }
                                                            </span>
                                                            <input
                                                                type="range"
                                                                className="flex-1 accent-[#1E529B] cursor-pointer"
                                                                min="0"
                                                                max={Math.max(
                                                                    1,
                                                                    numRandomTiles(),
                                                                )}
                                                                step="1"
                                                                value={
                                                                    tiles[
                                                                        Number(
                                                                            x,
                                                                        )
                                                                    ]
                                                                }
                                                                onChange={(e) =>
                                                                    changeTile(
                                                                        Number(
                                                                            e
                                                                                .target
                                                                                .value,
                                                                        ),
                                                                        Number(
                                                                            x,
                                                                        ),
                                                                    )
                                                                }
                                                            />
                                                            <span className="w-6 text-right text-sm font-bold text-[#0F2342]">
                                                                {
                                                                    tiles[
                                                                        Number(
                                                                            x,
                                                                        )
                                                                    ]
                                                                }
                                                            </span>
                                                        </div>
                                                    ))}
                                            </div>
                                        </>
                                    )}

                                    {activeTab === "ports" && (
                                        <>
                                            <p className="text-xs text-[#475D7A]">
                                                Pool of port types assigned to
                                                your placed port spots (max 15).
                                            </p>
                                            <div className="space-y-2.5 pt-1">
                                                {Object.keys(ports).map((x) => (
                                                    <div
                                                        key={x}
                                                        className="flex items-center gap-3"
                                                    >
                                                        <span className="w-16 text-xs font-bold text-[#0F2342]">
                                                            {
                                                                PortType[
                                                                    Number(
                                                                        x,
                                                                    ) as PortType
                                                                ]
                                                            }
                                                        </span>
                                                        <input
                                                            type="range"
                                                            className="flex-1 accent-[#1E529B] cursor-pointer"
                                                            min="0"
                                                            max={15}
                                                            step="1"
                                                            value={
                                                                ports[Number(x)]
                                                            }
                                                            onChange={(e) =>
                                                                changePort(
                                                                    Number(
                                                                        e.target
                                                                            .value,
                                                                    ),
                                                                    Number(x),
                                                                )
                                                            }
                                                        />
                                                        <span className="w-6 text-right text-sm font-bold text-[#0F2342]">
                                                            {ports[Number(x)]}
                                                        </span>
                                                    </div>
                                                ))}
                                            </div>
                                        </>
                                    )}
                                </div>
                            </div>
                        ) : (
                            <div className="flex-1 flex flex-col items-center justify-center text-center p-6 space-y-4">
                                <p className="font-display font-bold text-lg text-[#0F2342]">
                                    Sign in to save maps
                                </p>
                                <p className="text-xs text-[#475D7A] max-w-xs">
                                    You can inspect and click around the board
                                    here, or sign in with Google to customize
                                    distributions and save your own maps.
                                </p>
                                <button
                                    type="button"
                                    onClick={() =>
                                        signIn("google", {
                                            callbackUrl: "/maps",
                                        })
                                    }
                                    className="px-5 py-2.5 rounded-xl bg-[#1E529B] hover:bg-[#174484] text-white font-display font-bold text-sm border-b-4 border-[#0F2D5C] active:translate-y-[1px] active:border-b-2 transition-all"
                                >
                                    Sign In
                                </button>
                            </div>
                        )}
                    </aside>
                </div>
            </div>
        </div>
    );
};

export default MapsPage;
