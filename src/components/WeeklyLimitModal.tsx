import { useState, useEffect, useRef } from "react";

interface Props {
    onConfirm: (amount: number) => void;
    isEditing?: boolean;
}

export const WeeklyLimitModal = ({
    onConfirm,
    isEditing = false,
}: Props) => {
    const [value, setValue] = useState("");
    const inputRef = useRef<HTMLInputElement>(null);

    useEffect(() => {
        const t = setTimeout(() => inputRef.current?.focus(), 100);
        return () => clearTimeout(t);
    }, []);

    const handleSubmit = () => {
        const num = parseFloat(value);
        if (num > 0) {
        onConfirm(num);
        }
    };

    return (
        <div className="flex flex-col items-center gap-4 w-full max-w-65 animate-fade-in">
        <div className="text-center">
            <div className="text-lg font-bold text-white tracking-tight">
            {isEditing ? "Edit Weekly Budget" : "Set Weekly Budget"}
            </div>
            <div className="text-[11px] text-ion-dim/70 tracking-wide mt-1">
            {isEditing
                ? "This will replace your current limit"
                : "How much can you spend this week?"}
            </div>
        </div>

        <input
            ref={inputRef}
            type="text"
            inputMode="decimal"
            className="w-full px-4 py-3 text-xl font-semibold text-center bg-white/10 border border-white/20 rounded-xl text-white outline-none focus:border-ion-blue focus:bg-white/15 transition-all duration-200 placeholder:text-ion-placeholder tabular-nums"
            placeholder="200"
            value={value}
            onChange={(e) => setValue(e.target.value.replace(/[^0-9.]/g, ""))}
            onKeyDown={(e) => {
            if (e.key === "Enter") handleSubmit();
            }}
        />

        <button
            className="w-full py-2.5 rounded-xl text-sm font-semibold text-black cursor-pointer border-none transition-all duration-200 hover:brightness-110 active:scale-[0.97]"
            style={{ backgroundColor: "#22c55e" }}
            onClick={handleSubmit}
        >
            {isEditing ? "Update" : "Start Week"}
        </button>
        </div>
    );
};