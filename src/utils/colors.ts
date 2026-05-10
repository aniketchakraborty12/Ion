
export const getThemeColors = (percentage: number) => {
    const hue = Math.max(0, 120 - percentage * 1.2);

    return {
        bg: `hsl(${hue}, 50%, 9%)`,
        orb1: `hsl(${hue}, 75%, 42%)`,
        orb2: `hsl(${hue}, 65%, 28%)`,
        bar: `hsl(${hue}, 85%, 55%)`,
    };
};