import { Menu, Transition } from "@headlessui/react";
import {
    ChevronDownIcon,
    PencilIcon as EditActiveIcon,
    UserIcon as ProfileActiveIcon,
} from "@heroicons/react/24/outline";
import {
    PencilIcon as EditInactiveIcon,
    UserIcon as ProfileInactiveIcon,
} from "@heroicons/react/24/solid";
import { useRouter } from "next/router";
import { Fragment, FunctionComponent, MutableRefObject, useState } from "react";
import ReconnectingWebSocket from "reconnecting-websocket";
import { getUsernameFromToken } from "../utils";
import { UsernameChangeModal } from "./UsernameChangeModal";

const UserMenu: FunctionComponent<{
    socket?: MutableRefObject<ReconnectingWebSocket | null>;
}> = ({ socket }) => {
    const router = useRouter();
    const [username, setUsername] = useState<string | null>(() =>
        typeof window !== "undefined"
            ? getUsernameFromToken(localStorage.getItem("auth"))
            : null,
    );
    const usernameModal = UsernameChangeModal(socket, (newUsername) => {
        setUsername(newUsername);
    });

    const displayName =
        username ||
        (typeof window !== "undefined"
            ? getUsernameFromToken(localStorage.getItem("auth"))
            : "") ||
        "Player";
    const initial = displayName.charAt(0).toUpperCase();

    return (
        <>
            <Menu as="div" className="relative inline-block text-left z-30">
                <div>
                    <Menu.Button className="inline-flex items-center gap-2 pl-1.5 pr-3 py-1 text-sm font-semibold text-[#0F2342] bg-[#EEF3FB] hover:bg-[#E1ECFA] border border-[#8EC3F5]/40 rounded-xl transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-[#4589D6]">
                        <span className="inline-flex h-6 w-6 items-center justify-center rounded-lg bg-[#1E529B] text-xs font-display font-bold text-white">
                            {initial}
                        </span>
                        <span className="max-w-[120px] truncate">
                            {displayName}
                        </span>
                        <ChevronDownIcon
                            className="w-4 h-4 text-[#475D7A]"
                            aria-hidden="true"
                        />
                    </Menu.Button>
                </div>
                <Transition
                    as={Fragment}
                    enter="transition ease-out duration-100"
                    enterFrom="transform opacity-0 scale-95"
                    enterTo="transform opacity-100 scale-100"
                    leave="transition ease-in duration-75"
                    leaveFrom="transform opacity-100 scale-100"
                    leaveTo="transform opacity-0 scale-95"
                >
                    <Menu.Items className="absolute right-0 w-52 mt-2 origin-top-right bg-white/95 backdrop-blur-md rounded-xl shadow-[0_12px_32px_rgba(15,45,92,0.14)] ring-1 ring-[#0F2342]/10 focus:outline-none p-1.5">
                        <Menu.Item>
                            {({ active }) => (
                                <button
                                    onClick={usernameModal.openModal}
                                    className={`${
                                        active
                                            ? "bg-[#EEF3FB] text-[#1E529B]"
                                            : "text-[#0F2342]"
                                    } group flex rounded-lg items-center w-full px-3 py-2 text-sm font-medium transition-colors`}
                                >
                                    {active ? (
                                        <EditActiveIcon
                                            className="w-4 h-4 mr-2.5 text-[#E85726]"
                                            aria-hidden="true"
                                        />
                                    ) : (
                                        <EditInactiveIcon
                                            className="w-4 h-4 mr-2.5 text-[#4589D6]"
                                            aria-hidden="true"
                                        />
                                    )}
                                    Edit Username
                                </button>
                            )}
                        </Menu.Item>
                        <Menu.Item>
                            {({ active }) => (
                                <button
                                    onClick={() => {
                                        router.push(
                                            `/users/${getUsernameFromToken(
                                                localStorage.getItem("auth"),
                                            )}`,
                                        );
                                    }}
                                    className={`${
                                        active
                                            ? "bg-[#EEF3FB] text-[#1E529B]"
                                            : "text-[#0F2342]"
                                    } group flex rounded-lg items-center w-full px-3 py-2 text-sm font-medium transition-colors`}
                                >
                                    {active ? (
                                        <ProfileActiveIcon
                                            className="w-4 h-4 mr-2.5 text-[#E85726]"
                                            aria-hidden="true"
                                        />
                                    ) : (
                                        <ProfileInactiveIcon
                                            className="w-4 h-4 mr-2.5 text-[#4589D6]"
                                            aria-hidden="true"
                                        />
                                    )}
                                    Profile
                                </button>
                            )}
                        </Menu.Item>
                    </Menu.Items>
                </Transition>
            </Menu>
            {usernameModal.component}
        </>
    );
};

export default UserMenu;
