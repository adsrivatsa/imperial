import {
    Fragment,
    FunctionComponent,
    MutableRefObject,
    ReactElement,
    useEffect,
    useState,
} from "react";
import { Popover, Transition } from "@headlessui/react";
import { Bars3Icon, XMarkIcon } from "@heroicons/react/24/outline";
import Link from "next/link";
import Image from "next/image";
import { useRouter } from "next/router";
import { useSession, signIn, signOut } from "next-auth/react";
import { jwtDecode } from "jwt-decode";
import { classNames } from "../utils/styles";
import { getUsernameFromToken } from "../utils";
import UserMenu from "./UserMenu";
import ReconnectingWebSocket from "reconnecting-websocket";

const NAV_ITEMS = [
    { href: "/", label: "Home" },
    { href: "/lobby", label: "Lobby" },
    { href: "/rules", label: "Rules" },
    { href: "/maps", label: "Map Editor" },
];

const signInProcess = async () => {
    const anonToken = localStorage.getItem("auth");
    const options = {
        method: "GET",
        headers: {},
    };

    if (anonToken) {
        options.headers = {
            Authorization: anonToken,
        };
    }
    const res = await fetch(`/api/jwt`, options);
    if (res.status === 200) {
        const { token } = await res.json();
        localStorage.setItem("auth", token);

        if (
            anonToken &&
            getUsernameFromToken(token) != getUsernameFromToken(anonToken)
        ) {
            localStorage.setItem("anonAuth", anonToken!);
        }

        const decoded = jwtDecode(token) as any;
        return decoded.username;
    } else {
        console.error(await res.json());
        return null;
    }
};

const signOutProcess = () => {
    localStorage.removeItem("auth");
    if (localStorage.getItem("anonAuth") != null) {
        localStorage.setItem("auth", localStorage.getItem("anonAuth")!);
    }
    signOut({ callbackUrl: "/" });
};

const Header: FunctionComponent<{
    socket?: MutableRefObject<ReconnectingWebSocket | null>;
}> = ({ socket }) => {
    const [registered, setRegistered] = useState(false);
    const { status } = useSession();
    const router = useRouter();

    useEffect(() => {
        if (status === "authenticated" && !registered) {
            const signInAndRegister = async () => {
                const username = await signInProcess();
                if (username) {
                    setRegistered(true);
                } else {
                    signOut();
                    setRegistered(false);
                }
            };
            signInAndRegister();
        } else if (status === "unauthenticated") {
            if (localStorage.getItem("anonAuth") != null) {
                localStorage.setItem("auth", localStorage.getItem("anonAuth")!);
            }
        }
    }, [status, registered]);

    let authButton: ReactElement;
    if (status === "authenticated") {
        authButton = (
            <button
                className="inline-flex items-center justify-center px-4 py-1.5 rounded-xl text-sm font-semibold text-[#475D7A] bg-[#EEF3FB] hover:bg-red-50 hover:text-[#B82919] border border-[#0F2342]/10 transition-all duration-150"
                onClick={() => signOutProcess()}
            >
                Sign out
            </button>
        );
    } else {
        authButton = (
            <button
                className="inline-flex items-center justify-center px-4 py-1.5 rounded-xl text-sm font-display font-semibold tracking-wide text-white bg-[#1E529B] hover:bg-[#174484] border-b-[3px] border-[#0F2D5C] active:translate-y-[1px] active:border-b-[2px] shadow-sm transition-all duration-150"
                onClick={() => signIn("google", { callbackUrl: "/" })}
            >
                Sign In
            </button>
        );
    }

    return (
        <Popover as="header" className="relative z-30 w-full px-4 pt-3 sm:pt-4">
            <div className="max-w-6xl mx-auto">
                <div className="flex items-center justify-between px-4 sm:px-5 py-2.5 rounded-2xl bg-white/90 backdrop-blur-md border border-white/90 shadow-[0_8px_30px_rgba(15,45,92,0.08)]">
                    {/* Brand */}
                    <Link
                        href="/"
                        className="flex items-center gap-2.5 group focus:outline-none"
                    >
                        <Image
                            src="/icon.png"
                            alt="Imperials"
                            width={36}
                            height={36}
                            priority
                            className="h-9 w-9 object-contain drop-shadow-sm transition-transform duration-200 group-hover:scale-105"
                        />
                        <span className="font-display font-bold text-xl sm:text-2xl tracking-tight text-[#0F2342]">
                            Imperials
                            <span className="text-[#E85726]">!</span>
                        </span>
                    </Link>

                    {/* Desktop Navigation */}
                    <Popover.Group
                        as="nav"
                        className="hidden md:flex items-center gap-1.5"
                    >
                        {NAV_ITEMS.map((item) => {
                            const isActive = router.pathname === item.href;
                            return (
                                <Link
                                    key={item.href}
                                    href={item.href}
                                    className={classNames(
                                        "px-3.5 py-1.5 rounded-xl text-sm font-semibold transition-all duration-150",
                                        isActive
                                            ? "bg-[#EEF3FB] text-[#1E529B] shadow-inner"
                                            : "text-[#475D7A] hover:text-[#0F2342] hover:bg-[#EEF3FB]/70",
                                    )}
                                >
                                    {item.label}
                                </Link>
                            );
                        })}
                    </Popover.Group>

                    {/* Desktop Auth / User Menu */}
                    <div className="hidden md:flex items-center gap-2.5">
                        {status === "authenticated" ? (
                            <UserMenu socket={socket} />
                        ) : null}
                        {authButton}
                    </div>

                    {/* Mobile menu button */}
                    <div className="md:hidden">
                        <Popover.Button className="inline-flex items-center justify-center p-2 rounded-xl text-[#0F2342] bg-[#EEF3FB]/80 hover:bg-[#E1ECFA] focus:outline-none focus:ring-2 focus:ring-[#4589D6]">
                            <span className="sr-only">Open menu</span>
                            <Bars3Icon className="h-6 w-6" aria-hidden="true" />
                        </Popover.Button>
                    </div>
                </div>
            </div>

            {/* Mobile Dropdown Panel */}
            <Transition
                as={Fragment}
                enter="duration-150 ease-out"
                enterFrom="opacity-0 scale-95 -translate-y-1"
                enterTo="opacity-100 scale-100 translate-y-0"
                leave="duration-100 ease-in"
                leaveFrom="opacity-100 scale-100 translate-y-0"
                leaveTo="opacity-0 scale-95 -translate-y-1"
            >
                <Popover.Panel
                    focus
                    className="absolute inset-x-4 top-3 z-40 origin-top md:hidden"
                >
                    <div className="rounded-2xl bg-white/95 backdrop-blur-lg shadow-[0_18px_45px_rgba(15,45,92,0.16)] border border-white ring-1 ring-[#0F2342]/5 overflow-hidden">
                        <div className="flex items-center justify-between px-4 py-3 border-b border-[#0F2342]/5">
                            <Link
                                href="/"
                                className="flex items-center gap-2.5"
                            >
                                <Image
                                    src="/icon.png"
                                    alt="Imperials"
                                    width={32}
                                    height={32}
                                    className="h-8 w-8 object-contain"
                                />
                                <span className="font-display font-bold text-xl text-[#0F2342]">
                                    Imperials
                                    <span className="text-[#E85726]">!</span>
                                </span>
                            </Link>
                            <Popover.Button className="inline-flex items-center justify-center p-2 rounded-xl text-[#475D7A] hover:text-[#0F2342] hover:bg-[#EEF3FB] focus:outline-none">
                                <span className="sr-only">Close menu</span>
                                <XMarkIcon
                                    className="h-6 w-6"
                                    aria-hidden="true"
                                />
                            </Popover.Button>
                        </div>

                        <div className="p-4 space-y-4">
                            <div className="grid grid-cols-2 gap-2">
                                {NAV_ITEMS.map((item) => {
                                    const isActive =
                                        router.pathname === item.href;
                                    return (
                                        <Link
                                            key={item.href}
                                            href={item.href}
                                            className={classNames(
                                                "px-3.5 py-2.5 rounded-xl text-sm font-semibold text-center transition-colors",
                                                isActive
                                                    ? "bg-[#EEF3FB] text-[#1E529B]"
                                                    : "text-[#475D7A] hover:bg-[#EEF3FB]/60 hover:text-[#0F2342]",
                                            )}
                                        >
                                            {item.label}
                                        </Link>
                                    );
                                })}
                            </div>

                            <div className="pt-3 border-t border-[#0F2342]/5 flex items-center justify-between gap-3">
                                {status === "authenticated" ? (
                                    <UserMenu socket={socket} />
                                ) : (
                                    <span className="text-xs font-medium text-[#475D7A]">
                                        Sign in to save stats & maps
                                    </span>
                                )}
                                {authButton}
                            </div>
                        </div>
                    </div>
                </Popover.Panel>
            </Transition>
        </Popover>
    );
};

export default Header;
