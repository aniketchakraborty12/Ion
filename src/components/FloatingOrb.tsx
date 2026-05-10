import { JSX } from "react";

interface Props {
    color: string;
    size: string;
    position: string;
    animation: string;
}

export const FloatingOrb = ({
    color,
    size,
    position,
    animation,
}: Props): JSX.Element => (
    <div
        className={`absolute rounded-full blur-3xl opacity-60 ${size} ${position} ${animation} theme-transition`}
        style={{ backgroundColor: color }}
    />
);