import { useState, useEffect, useCallback } from 'react';
import { invoke } from '@tauri-apps/api/core';

interface Tally {
    today: number;
    week: number;
    month: number;
}

export interface Expense {
    id: number;
    amount: number;
    description: string;
    timestamp: string;
}

export const useExpenses = () => {
    const [tally, setTally] = useState<Tally>({ today: 0, week: 0, month: 0 });
    const [weeklyLimit, setWeeklyLimit] = useState<number | null>(null);
    const [inputValue, setInputValue] = useState('');
    const [recentExpenses, setRecentExpenses] = useState<Expense[]>([]);

    const needsLimit = weeklyLimit === null;
    const percentage =
        weeklyLimit && weeklyLimit > 0 ? (tally.week / weeklyLimit) * 100 : 0;

    const fetchRecentExpenses = useCallback(async () => {
        try {
            const expenses = await invoke<Expense[]>('get_recent_expenses', {
                limit: 5,
            });
            setRecentExpenses(expenses);
        } catch (error) {
            console.error(error);
        }
    }, []);

    useEffect(() => {
        invoke<number | null>('get_weekly_limit')
            .then((limit) => setWeeklyLimit(limit))
            .catch(console.error);

        invoke<[number, number, number]>('get_tally')
            .then((res) =>
                setTally({ today: res[0], week: res[1], month: res[2] }),
            )
            .catch(console.error);

        fetchRecentExpenses();
    }, [fetchRecentExpenses]);

    const setLimit = useCallback(async (amount: number) => {
        await invoke('set_weekly_limit', { amount });
        setWeeklyLimit(amount);
    }, []);

    const submitExpense = useCallback(async () => {
        if (!inputValue.trim()) return;
        const match = inputValue.match(/(\d+\.?\d*)/);
        if (match) {
            const tempAmount = parseFloat(match[1]);
            setTally((prev) => ({
                today: prev.today + tempAmount,
                week: prev.week + tempAmount,
                month: prev.month + tempAmount,
            }));
        }
        const currentInput = inputValue;
        setInputValue('');
        try {
            const res = await invoke<[number, number, number]>('add_expense', {
                input: currentInput,
            });
            setTally({ today: res[0], week: res[1], month: res[2] });
            fetchRecentExpenses();
        } catch (error) {
            console.error(error);
        }
    }, [inputValue, fetchRecentExpenses]);

    const undoExpense = useCallback(async () => {
        try {
            const res = await invoke<[number, number, number]>('undo_expense');
            setTally({ today: res[0], week: res[1], month: res[2] });
            fetchRecentExpenses();
        } catch (error) {
            console.error(error);
        }
    }, [fetchRecentExpenses]);

    return {
        tally,
        weeklyLimit,
        needsLimit,
        percentage,
        inputValue,
        setInputValue,
        submitExpense,
        undoExpense,
        setLimit,
        recentExpenses,
    };
};