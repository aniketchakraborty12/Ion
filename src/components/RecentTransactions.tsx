import { JSX } from 'react';
import { formatCurrency, formatTimestamp } from '../utils/formatters';
import type { Expense } from '../hooks/useExpenses';

interface Props {
    expenses: Expense[];
}

export const RecentTransactions = ({ expenses }: Props): JSX.Element => {
    if (expenses.length === 0) {
        return (
            <div className="flex-1 flex flex-col min-h-0 px-8">
                <div className="text-[10px] font-semibold tracking-[0.25em] text-ion-dim/40 uppercase mb-3">
                    Recent
                </div>
                <div className="flex-1 flex items-center justify-center">
                    <p className="text-ion-dim/30 text-sm">
                        No expenses yet — add one above ☝️
                    </p>
                </div>
            </div>
        );
    }

    return (
        <div className="flex-1 flex flex-col min-h-0 px-8">
            <div className="text-[10px] font-semibold tracking-[0.25em] text-ion-dim/40 uppercase mb-2">
                Recent
            </div>
            <div className="flex-1 overflow-y-auto custom-scroll space-y-px min-h-0">
                {expenses.map((expense) => (
                    <div
                        key={expense.id}
                        className="flex items-center justify-between py-2.5 px-3 rounded-lg hover:bg-white/5 transition-colors duration-150"
                    >
                        <div className="flex items-center gap-3 min-w-0">
                            <span className="text-sm font-semibold text-white/90 tabular-nums shrink-0 w-16 text-right">
                                {formatCurrency(expense.amount)}
                            </span>
                            <span className="text-sm text-ion-dim/60 truncate">
                                {expense.description || '—'}
                            </span>
                        </div>
                        <span className="text-[11px] text-ion-dim/35 shrink-0 ml-3">
                            {formatTimestamp(expense.timestamp)}
                        </span>
                    </div>
                ))}
            </div>
        </div>
    );
};