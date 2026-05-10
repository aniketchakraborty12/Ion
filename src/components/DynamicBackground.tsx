import React from 'react';
import { FloatingOrb } from './FloatingOrb';
import { getThemeColors } from '../utils/colors';

interface Props extends React.HTMLAttributes<HTMLDivElement> {
    percentage: number;
    children: React.ReactNode;
}

export const DynamicBackground = ({ percentage, children }: Props) => {
    const colors = getThemeColors(percentage);

    return (
        <div
            className="w-screen h-screen rounded-3xl shadow-2xl overflow-hidden relative flex items-center justify-center theme-transition"
            style={{ backgroundColor: colors.bg }}
        >
            <FloatingOrb
                color={colors.orb1}
                size="w-[28rem] h-[28rem]"
                position="top-[-15%] left-[-10%]"
                animation="animate-float-1"
            />
            <FloatingOrb
                color={colors.orb2}
                size="w-[32rem] h-[32rem]"
                position="bottom-[-20%] right-[-15%]"
                animation="animate-float-2"
            />

            <div
                className="absolute inset-4 backdrop-blur-xl bg-glass-bg border border-glass-border rounded-2xl z-10 flex flex-col overflow-hidden"
            >
                {children}
            </div>
        </div>
    );
};