export const formatCurrency = (amount: number): string => {
    return new Intl.NumberFormat('en-US', {
        style: 'currency',
        currency: 'USD',
    }).format(amount);
};

export const formatTimestamp = (timestamp: string): string => {
    const date = new Date(timestamp.replace(' ', 'T'));
    const now = new Date();

    const todayStart = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    const yesterdayStart = new Date(todayStart.getTime() - 86400000);
    const entryStart = new Date(date.getFullYear(), date.getMonth(), date.getDate());

    const time = date.toLocaleTimeString('en-US', {
        hour: 'numeric',
        minute: '2-digit',
        hour12: true,
    });

    if (entryStart.getTime() === todayStart.getTime()) {
        return `Today, ${time}`;
    } else if (entryStart.getTime() === yesterdayStart.getTime()) {
        return `Yesterday, ${time}`;
    } else {
        const day = date.toLocaleDateString('en-US', { weekday: 'short' });
        return `${day}, ${time}`;
    }
};