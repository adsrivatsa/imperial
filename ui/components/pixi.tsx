import { FunctionComponent, useEffect, useRef } from "react";
import * as canvas from "../src/canvas";
import { isBrowser } from "../utils";
import { useSocket } from "../hooks/socket";
import { MSG_LOCATION_TYPE } from "../src/sock";
import { useGameServer } from "../hooks/gameServer";

const Pixi: FunctionComponent<{ gameId: string; order: number }> = ({
    gameId,
    order,
}) => {
    const [gameServer, gameExists] = useGameServer(gameId);
    const containerRef = useRef<HTMLDivElement>(null);
    const { setInit } = useSocket(
        gameId,
        false,
        MSG_LOCATION_TYPE.GAME,
        undefined,
        order,
        gameExists,
        gameServer,
    );

    useEffect(() => {
        const node = containerRef.current;
        if (!isBrowser || !node) return;

        let cancelled = false;
        setInit(false);

        canvas.cleanup(() => {
            if (cancelled) return;
            canvas.initialize(node, () => {
                if (!cancelled) {
                    setInit(true);
                }
            });
        });

        return () => {
            cancelled = true;
            setInit(false);
            canvas.cleanup();
        };
    }, [setInit]);

    return (
        <div
            ref={containerRef}
            className="fixed inset-0 w-[100dvw] h-[100dvh] overflow-hidden touch-none pixi flex items-center justify-center"
        />
    );
};

export default Pixi;
