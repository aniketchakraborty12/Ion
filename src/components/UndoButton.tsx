import { JSX } from 'react';

interface Props {
    onClick: () => void;
}

export const UndoButton = ({ onClick }: Props): JSX.Element => (
    <button
        className="bg-transparent border-none text-white/40 text-xs cursor-pointer px-4 py-1.5 rounded-lg hover:text-white hover:bg-white/10 transition-all duration-200 font-medium"
        onClick={onClick}
    >
        Undo ↩
    </button>
);