import { JSX } from 'react';
import { getThemeColors } from '../utils/colors';

interface Props {
    percentage: number;
    onEditLimit: () => void;
}

export const AllowanceBar = ({ percentage, onEditLimit }: Props): JSX.Element => {
    const clampedWidth = Math.min(percentage, 100);
    const { bar } = getThemeColors(percentage);

    return (
        <div className="shrink-0 w-full px-8">
            <div className="flex items-center gap-3">
                <div className="flex-1 h-2.5 bg-black/30 rounded-full overflow-hidden">
                    <div
                        className="h-full rounded-full transition-all duration-500 ease-out drop-shadow-lg theme-transition"
                        style={{
                            width: `${clampedWidth}%`,
                            backgroundColor: bar,
                        }}
                    />
                </div>
                <button
                    className="text-xs font-bold tabular-nums shrink-0 cursor-pointer bg-transparent border-none p-0 hover:opacity-70 transition-opacity duration-150 theme-transition"
                    style={{ color: bar }}
                    onClick={onEditLimit}
                    title="Edit weekly limit"
                >
                    {Math.round(percentage)}%
                </button>
            </div>
        </div>
    );
};