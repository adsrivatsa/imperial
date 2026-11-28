import { FunctionComponent, useCallback, useEffect, useRef } from "react";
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
    const allowRenderRef = useRef(true);
    const { setInit } = useSocket(
        gameId,
        false,
        MSG_LOCATION_TYPE.GAME,
        undefined,
        order,
        gameExists,
        gameServer,
    );

    const divRef = useCallback((node: any) => {
        if (isBrowser && node !== null && allowRenderRef.current) {
            setInit(false);
            allowRenderRef.current = false;

            canvas.cleanup(() => {
                canvas.initialize(node, () => {
                    setInit(true);
                    allowRenderRef.current = true;
                });
            });
        }
    }, [setInit]);

    useEffect(() => {
        return () => {
            canvas.cleanup();
        };
    }, []);

    return (
        <div
            ref={divRef}
            className="relative m-auto pixi flex content-center justify-center"
        />
    );
};

export default Pixi;
