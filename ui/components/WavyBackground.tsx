import { FunctionComponent } from "react";

export type WavePalette = "tiles" | "sunset";

interface WavyBackgroundProps {
    animated?: boolean;
    palette?: WavePalette;
}

const PALETTES: Record<
    WavePalette,
    {
        canvas: string;
        top: [string, string, string];
        bottom: [string, string, string, string];
    }
> = {
    // Catan tile colors: Wheat -> Brick -> Deep Clay (top-right)
    // and Pasture -> Forest -> Ocean -> Deep Sea (bottom-left)
    tiles: {
        canvas: "#EEF4FA",
        top: ["#F6C748", "#E5612A", "#B82D1A"],
        bottom: ["#97CC4E", "#2F8F4E", "#2E78C9", "#133A73"],
    },
    // Original dbrand-inspired Sunset & Ocean palette
    sunset: {
        canvas: "#EEF3FB",
        top: ["#F6943F", "#E85726", "#B82919"],
        bottom: ["#8EC3F5", "#4589D6", "#1E529B", "#0F2D5C"],
    },
};

const WavyBackground: FunctionComponent<WavyBackgroundProps> = ({
    animated = true,
    palette = "tiles",
}) => {
    const colors = PALETTES[palette];

    return (
        <div
            aria-hidden="true"
            className="pointer-events-none fixed inset-0 z-0 overflow-hidden transition-colors duration-300"
            style={{ backgroundColor: colors.canvas }}
        >
            <svg
                viewBox="0 0 1440 900"
                preserveAspectRatio="xMidYMid slice"
                fill="none"
                xmlns="http://www.w3.org/2000/svg"
                className="h-full w-full select-none"
            >
                {/* Top-right warm wave bands sweeping deep into the viewport */}
                <g className={animated ? "animate-wave-slow" : undefined}>
                    <path
                        d="M520 -60 C555 170 645 360 825 365 C990 370 1075 265 1215 340 C1325 398 1390 485 1510 530 L1510 -60 Z"
                        fill={colors.top[0]}
                        className="transition-colors duration-300"
                    />
                </g>
                <g className={animated ? "animate-wave-mid" : undefined}>
                    <path
                        d="M685 -60 C725 125 815 260 975 258 C1130 256 1215 175 1355 230 C1420 256 1465 295 1510 330 L1510 -60 Z"
                        fill={colors.top[1]}
                        className="transition-colors duration-300"
                    />
                </g>
                <g className={animated ? "animate-wave-deep" : undefined}>
                    <path
                        d="M895 -60 C955 75 1065 155 1210 142 C1330 132 1410 85 1510 120 L1510 -60 Z"
                        fill={colors.top[2]}
                        className="transition-colors duration-300"
                    />
                </g>

                {/* Bottom-left cool/island wave bands sweeping far across the screen */}
                <g className={animated ? "animate-wave-slow" : undefined}>
                    <path
                        d="M-70 300 C115 235 285 250 405 395 C525 540 570 640 745 655 C925 670 1040 770 1135 960 L-70 960 Z"
                        fill={colors.bottom[0]}
                        className="transition-colors duration-300"
                    />
                </g>
                <g className={animated ? "animate-wave-mid" : undefined}>
                    <path
                        d="M-70 435 C85 385 225 415 310 545 C395 675 475 725 625 725 C765 725 855 810 925 960 L-70 960 Z"
                        fill={colors.bottom[1]}
                        className="transition-colors duration-300"
                    />
                </g>
                <g className={animated ? "animate-wave-deep" : undefined}>
                    <path
                        d="M-70 590 C65 570 175 625 245 730 C310 828 400 845 520 860 C590 868 640 905 680 960 L-70 960 Z"
                        fill={colors.bottom[2]}
                        className="transition-colors duration-300"
                    />
                </g>
                <g className={animated ? "animate-wave-slow" : undefined}>
                    <path
                        d="M-70 725 C45 745 140 795 205 875 C245 920 295 945 365 960 L-70 960 Z"
                        fill={colors.bottom[3]}
                        className="transition-colors duration-300"
                    />
                </g>
            </svg>
        </div>
    );
};

export default WavyBackground;
