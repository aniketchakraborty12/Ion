import { JSX } from 'react';
import { getCurrentWindow } from '@tauri-apps/api/window';

export const TitleBar = (): JSX.Element => {
    const handleHide = async () => {
        try {
            await getCurrentWindow().hide();
        } catch (error) {
            console.error("Failed to close window: ", error);
        }
    };

    return (
        <div
            data-tauri-drag-region
            className="shrink-0 flex items-center justify-between px-5 py-2.5"
        >
            <div className="flex items-center gap-1">
                <img src="../../src-tauri/icons/32x32.png" alt="Ion Icon" className="h-6" />
                <span
                    className="text-[11px] font-semibold tracking-[0.15em] text-white/30 uppercase"
                >
                    Ion
                </span>
            </div>

            <div
                className="text-[11px] text-white/20 tracking-wide"
            >
                Ctrl+Shift+E
            </div>

            <button
                className="w-5 h-5 flex items-center justify-center rounded-full text-white/30 hover:text-white/80 hover:bg-white/10 transition-all duration-150 cursor-pointer border-none bg-transparent text-xs leading-none"
                onMouseDown={(e) => e.stopPropagation()}
                onClick={handleHide}
                aria-label="Hide window"
            >
                ✕
            </button>
        </div>
    );
};