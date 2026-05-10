import { JSX, useEffect, useRef } from 'react';

interface Props {
    value: string;
    onChange: (val: string) => void;
    onSubmit: () => void;
}

export const InputBar = ({ value, onChange, onSubmit }: Props): JSX.Element => {
    const inputRef = useRef<HTMLInputElement>(null);

    useEffect(() => {
        inputRef.current?.focus();
    }, []);

    return (
        <div className="shrink-0 w-full px-8">
            <input
                ref={inputRef}
                type="text"
                className="w-full px-5 py-3 text-base bg-white/10 border border-white/20 rounded-xl text-white outline-none focus:border-ion-blue focus:bg-white/15 transition-all duration-200 placeholder:text-ion-placeholder shadow-inner"
                placeholder="e.g. 4.50 coffee"
                value={value}
                onChange={(e) => onChange(e.target.value)}
                onKeyDown={(e) => {
                    if (e.key === 'Enter') onSubmit();
                }}
            />
        </div>
    );
};