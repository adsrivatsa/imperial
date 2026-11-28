import { useRouter } from "next/router";
import { FunctionComponent, useEffect } from "react";
import Header from "../components/header";
import { ocean as oceanSpinner } from "../components/spinner";
import { useAnonymousAuth } from "../hooks/auth";
import { createGame } from "../utils/game";

const SinglePlayer: FunctionComponent = () => {
    const [token] = useAnonymousAuth();
    const router = useRouter();

    const go = async () => {
        if (token) {
            const [data] = await createGame(token);
            if (!data) {
                return;
            } else if (data.error) {
                console.error(data.error);
            } else {
                router.replace(`/${data.id}?sp=1`);
            }
        }
    };

    useEffect(() => {
        go();
    }, [token]);

    return (
        <div className="relative flex flex-col h-screen w-full overflow-hidden">
            <Header />
            <main className="relative z-10 flex-1 flex items-center justify-center px-4">
                <div className="rounded-3xl bg-white/85 backdrop-blur-md border border-white/90 shadow-[0_14px_40px_rgba(15,45,92,0.1)] px-10 py-4">
                    {oceanSpinner("Setting up your match...")}
                </div>
            </main>
        </div>
    );
};

export default SinglePlayer;
