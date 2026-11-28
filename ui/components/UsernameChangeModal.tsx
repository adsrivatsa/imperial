import { Dialog, Transition } from "@headlessui/react";
import { XMarkIcon } from "@heroicons/react/24/solid";
import { Fragment, MutableRefObject, useState } from "react";
import ReconnectingWebSocket from "reconnecting-websocket";
import EditUser from "./EditUser";

export const UsernameChangeModal = (
    socket?: MutableRefObject<ReconnectingWebSocket | null>,
    onUsernameChanged?: (newUsername: string) => void,
) => {
    const [isOpen, setIsOpen] = useState(false);

    function closeModal() {
        setIsOpen(false);
    }

    function openModal() {
        setIsOpen(true);
    }

    return {
        openModal,
        closeModal,
        component: (
            <Transition appear show={isOpen} as={Fragment}>
                <Dialog
                    as="div"
                    className="fixed inset-0 z-50 overflow-y-auto"
                    onClose={closeModal}
                >
                    <div className="min-h-screen px-4 text-center">
                        <Transition.Child
                            as={Fragment}
                            enter="ease-out duration-200"
                            enterFrom="opacity-0"
                            enterTo="opacity-100"
                            leave="ease-in duration-150"
                            leaveFrom="opacity-100"
                            leaveTo="opacity-0"
                        >
                            <Dialog.Overlay className="fixed inset-0 bg-[#0F2342]/40 backdrop-blur-sm" />
                        </Transition.Child>

                        <span
                            className="inline-block h-screen align-middle"
                            aria-hidden="true"
                        >
                            &#8203;
                        </span>
                        <Transition.Child
                            as={Fragment}
                            enter="ease-out duration-200"
                            enterFrom="opacity-0 scale-95"
                            enterTo="opacity-100 scale-100"
                            leave="ease-in duration-150"
                            leaveFrom="opacity-100 scale-100"
                            leaveTo="opacity-0 scale-95"
                        >
                            <div className="inline-block w-full max-w-md p-6 my-8 overflow-hidden text-left align-middle transition-all transform bg-white/95 backdrop-blur-lg border border-white shadow-[0_20px_50px_rgba(15,45,92,0.22)] rounded-3xl">
                                <div className="flex items-center justify-between mb-4">
                                    <Dialog.Title className="font-display font-bold text-xl text-[#0F2342]">
                                        Edit Username
                                    </Dialog.Title>
                                    <button
                                        type="button"
                                        onClick={closeModal}
                                        aria-label="Close"
                                        className="p-1.5 rounded-xl text-[#475D7A] hover:text-[#0F2342] hover:bg-[#EEF4FA] transition-colors"
                                    >
                                        <XMarkIcon className="h-5 w-5" />
                                    </button>
                                </div>
                                <EditUser
                                    socket={socket}
                                    onSuccess={(newUsername) => {
                                        onUsernameChanged?.(newUsername);
                                        closeModal();
                                    }}
                                />
                            </div>
                        </Transition.Child>
                    </div>
                </Dialog>
            </Transition>
        ),
    };
};
