import { JSX } from 'react';
import { formatCurrency } from '../utils/formatters';

interface Props {
    today: number;
    week: number;
    month: number;
}

export const TallyDisplay = ({ today, week, month }: Props): JSX.Element => (
    <div className="shrink-0 flex items-start justify-between w-full px-8">
        <div className="flex-1 text-center">
            <div className="text-4xl font-extrabold text-white tabular-nums tracking-tighter leading-none drop-shadow-sm">
                {formatCurrency(today)}
            </div>
            <div className="text-[10px] text-ion-dim/80 tracking-[0.25em] mt-2 font-semibold uppercase">
                Today
            </div>
        </div>

        <div className="w-px h-10 bg-white/10 self-center mx-2" />

        <div className="flex-1 text-center">
            <div className="text-3xl font-semibold text-white/85 tabular-nums tracking-tighter leading-none">
                {formatCurrency(week)}
            </div>
            <div className="text-[10px] text-ion-dim/80 tracking-[0.25em] mt-2 font-semibold uppercase">
                This Week
            </div>
        </div>

        <div className="w-px h-10 bg-white/10 self-center mx-2" />

        <div className="flex-1 text-center">
            <div className="text-2xl font-medium text-white/65 tabular-nums tracking-tighter leading-none">
                {formatCurrency(month)}
            </div>
            <div className="text-[10px] text-ion-dim/60 tracking-[0.25em] mt-2 font-semibold uppercase">
                This Month
            </div>
        </div>
    </div>
);