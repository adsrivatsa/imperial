import { Fragment } from "react";
import { Listbox, Transition } from "@headlessui/react";
import { CheckIcon, ChevronUpDownIcon } from "@heroicons/react/24/solid";
import { classNames } from "../utils/styles";

export interface SelectOption<T extends string | number> {
    value: T;
    label: string;
}

interface StyledSelectProps<T extends string | number> {
    value: T;
    onChange: (value: T) => void;
    options: SelectOption<T>[];
    disabled?: boolean;
    ariaLabel?: string;
}

function StyledSelect<T extends string | number>({
    value,
    onChange,
    options,
    disabled = false,
    ariaLabel,
}: StyledSelectProps<T>) {
    const selectedOption =
        options.find((opt) => opt.value === value) ?? options[0];

    return (
        <Listbox value={value} onChange={onChange} disabled={disabled}>
            <div className="relative">
                <Listbox.Button
                    aria-label={ariaLabel}
                    className={classNames(
                        "relative w-full cursor-pointer rounded-xl bg-[#F4F8FD] border border-[#0F2342]/10 py-2 pl-3 pr-9 text-left text-sm font-semibold text-[#0F2342] transition-all",
                        "hover:bg-white hover:border-[#1E529B]/30 focus:bg-white focus:border-[#1E529B] focus:ring-2 focus:ring-[#1E529B]/20 focus:outline-none",
                        disabled ? "opacity-60 cursor-not-allowed" : "",
                    )}
                >
                    <span className="block truncate">
                        {selectedOption ? selectedOption.label : String(value)}
                    </span>
                    <span className="pointer-events-none absolute inset-y-0 right-0 flex items-center pr-2.5">
                        <ChevronUpDownIcon
                            className="h-4 w-4 text-[#475D7A]"
                            aria-hidden="true"
                        />
                    </span>
                </Listbox.Button>

                <Transition
                    as={Fragment}
                    enter="transition ease-out duration-100"
                    enterFrom="opacity-0 scale-95 -translate-y-1"
                    enterTo="opacity-100 scale-100 translate-y-0"
                    leave="transition ease-in duration-75"
                    leaveFrom="opacity-100 scale-100 translate-y-0"
                    leaveTo="opacity-0 scale-95 -translate-y-1"
                >
                    <Listbox.Options className="absolute z-30 mt-1.5 max-h-56 w-full overflow-auto rounded-xl bg-white/95 backdrop-blur-md py-1 text-sm shadow-[0_14px_34px_rgba(15,45,92,0.16)] ring-1 ring-[#0F2342]/10 focus:outline-none">
                        {options.map((opt) => (
                            <Listbox.Option
                                key={String(opt.value)}
                                value={opt.value}
                                className={({ active }) =>
                                    classNames(
                                        "relative cursor-pointer select-none py-2 pl-9 pr-3 transition-colors",
                                        active
                                            ? "bg-[#EEF4FA] text-[#1E529B]"
                                            : "text-[#0F2342]",
                                    )
                                }
                            >
                                {({ selected }) => (
                                    <>
                                        <span
                                            className={classNames(
                                                "block truncate text-left",
                                                selected
                                                    ? "font-bold"
                                                    : "font-medium",
                                            )}
                                        >
                                            {opt.label}
                                        </span>
                                        {selected ? (
                                            <span className="absolute inset-y-0 left-0 flex items-center pl-2.5 text-[#E5612A]">
                                                <CheckIcon
                                                    className="h-4 w-4"
                                                    aria-hidden="true"
                                                />
                                            </span>
                                        ) : null}
                                    </>
                                )}
                            </Listbox.Option>
                        ))}
                    </Listbox.Options>
                </Transition>
            </div>
        </Listbox>
    );
}

export default StyledSelect;
