import { JSX, useState } from 'react';
import { useExpenses } from './hooks/useExpenses';
import { DynamicBackground } from './components/DynamicBackground';
import { TitleBar } from './components/TitleBar';
import { WeeklyLimitModal } from './components/WeeklyLimitModal';
import { TallyDisplay } from './components/TallyDisplay';
import { AllowanceBar } from './components/AllowanceBar';
import { InputBar } from './components/InputBar';
import { UndoButton } from './components/UndoButton';
import { RecentTransactions } from './components/RecentTransactions';

const App = (): JSX.Element => {
    const {
        tally,
        needsLimit,
        percentage,
        inputValue,
        setInputValue,
        submitExpense,
        undoExpense,
        setLimit,
        recentExpenses,
    } = useExpenses();

    const [isEditingLimit, setIsEditingLimit] = useState(false);

    const handleSetLimit = async (amount: number) => {
        await setLimit(amount);
        setIsEditingLimit(false);
    };


    const showLimitModal = needsLimit || isEditingLimit;

    return (
        <DynamicBackground percentage={percentage}>
            <TitleBar />

            {showLimitModal ? (
                <div className="flex-1 flex items-center justify-center px-8">
                    <WeeklyLimitModal
                        onConfirm={handleSetLimit}
                        isEditing={isEditingLimit}
                    />
                </div>
            ) : (
                <div className="flex-1 flex flex-col gap-4 pb-5 overflow-hidden">
                    {/* ── Tallies ── */}
                    <TallyDisplay
                        today={tally.today}
                        week={tally.week}
                        month={tally.month}
                    />

                    {/* ── Allowance Bar ── */}
                    <AllowanceBar
                        percentage={percentage}
                        onEditLimit={() => setIsEditingLimit(true)}
                    />

                    {/* ── Input ── */}
                    <InputBar
                        value={inputValue}
                        onChange={setInputValue}
                        onSubmit={submitExpense}
                    />

                    {/* ── Recent Transactions (fills remaining space) ── */}
                    <RecentTransactions expenses={recentExpenses} />

                    {/* ── Undo pinned to bottom ── */}
                    <div className="shrink-0 flex justify-end px-8">
                        <UndoButton onClick={undoExpense} />
                    </div>
                </div>
            )}
        </DynamicBackground>
    );
};

export default App;