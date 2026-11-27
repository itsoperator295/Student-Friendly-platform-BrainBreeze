import React, { useState } from 'react';
import {
  PiggyBank,
  Wallet,
  TrendingDown,
  ShoppingBag,
  Target,
  Plus,
  Minus,
  Trash2,
  CheckCircle2,
  ArrowUpRight,
  ArrowDownRight,
  Pencil,
  X,
} from 'lucide-react';
import { PiggyBankData, PiggyCategory, PiggyGoal, PiggyTransaction } from '../types';
import { getTodayDateString } from '../lib/storage';
import { playGentleChime, playSoftPop } from '../lib/sound';

interface PiggyBankViewProps {
  piggyBank: PiggyBankData;
  onUpdatePiggyBank: (next: PiggyBankData) => void;
}

const CURRENCY_OPTIONS = [
  { value: '$', label: 'USD ($)' },
  { value: 'Rs ', label: 'PKR (Rs)' },
  { value: '₹', label: 'INR (₹)' },
  { value: '€', label: 'EUR (€)' },
  { value: '£', label: 'GBP (£)' },
  { value: 'AED ', label: 'AED' },
];

const INCOME_CATEGORIES: PiggyCategory[] = ['Pocket Money', 'Part-Time', 'Other'];
const EXPENSE_CATEGORIES: PiggyCategory[] = [
  'Food & Chai',
  'Books & Study',
  'Transport',
  'Shopping',
  'Other',
];

function formatMoney(currency: string, amount: number): string {
  const safe = Number.isFinite(amount) ? amount : 0;
  const formatted = Number.isInteger(safe)
    ? safe.toLocaleString()
    : safe.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  return `${currency}${formatted}`;
}

export const PiggyBankView: React.FC<PiggyBankViewProps> = ({
  piggyBank,
  onUpdatePiggyBank,
}) => {
  const today = getTodayDateString();

  // Transaction form state
  const [txType, setTxType] = useState<'income' | 'expense'>('income');
  const [txAmount, setTxAmount] = useState('');
  const [txTitle, setTxTitle] = useState('');
  const [txCategory, setTxCategory] = useState<PiggyCategory>('Pocket Money');
  const [txDate, setTxDate] = useState(today);
  const [txFilter, setTxFilter] = useState<'all' | 'income' | 'expense'>('all');

  // Goal form state
  const [goalFormOpen, setGoalFormOpen] = useState(false);
  const [editingGoalId, setEditingGoalId] = useState<string | null>(null);
  const [goalTitle, setGoalTitle] = useState('');
  const [goalTarget, setGoalTarget] = useState('');
  const [goalPriority, setGoalPriority] = useState<'Must Buy' | 'Future Goal'>('Must Buy');
  const [goalTargetDate, setGoalTargetDate] = useState('');
  const [goalNote, setGoalNote] = useState('');
  const [goalFilter, setGoalFilter] = useState<'active' | 'Must Buy' | 'Future Goal' | 'purchased'>(
    'active',
  );
  const [customAllocInputs, setCustomAllocInputs] = useState<Record<string, string>>({});
  const [feedback, setFeedback] = useState<string | null>(null);

  const showNotice = (msg: string) => {
    setFeedback(msg);
    window.setTimeout(() => {
      setFeedback((curr) => (curr === msg ? null : curr));
    }, 2800);
  };

  // Financial totals
  const totalAdded = piggyBank.transactions
    .filter((t) => t.type === 'income')
    .reduce((sum, t) => sum + t.amount, 0);

  const totalSpent = piggyBank.transactions
    .filter((t) => t.type === 'expense')
    .reduce((sum, t) => sum + t.amount, 0);

  const walletBalance = totalAdded - totalSpent;

  const activeGoals = piggyBank.goals.filter((g) => !g.purchased);
  const earmarkedInGoals = activeGoals.reduce((sum, g) => sum + g.savedAmount, 0);
  const freeToSpend = walletBalance - earmarkedInGoals;
  const totalGoalsRemaining = activeGoals.reduce(
    (sum, g) => sum + Math.max(0, g.targetAmount - g.savedAmount),
    0,
  );

  // Category breakdown for spending
  const expenseByCategory = EXPENSE_CATEGORIES.map((cat) => {
    const amount = piggyBank.transactions
      .filter((t) => t.type === 'expense' && t.category === cat)
      .reduce((sum, t) => sum + t.amount, 0);
    return { category: cat, amount };
  }).filter((item) => item.amount > 0);

  const handleSwitchTxType = (nextType: 'income' | 'expense') => {
    setTxType(nextType);
    setTxCategory(nextType === 'income' ? 'Pocket Money' : 'Food & Chai');
  };

  const handleAddTransaction = (e: React.FormEvent) => {
    e.preventDefault();
    const parsedAmount = Number(txAmount);
    if (!Number.isFinite(parsedAmount) || parsedAmount <= 0) {
      showNotice('Please enter an amount greater than 0.');
      return;
    }
    const cleanTitle =
      txTitle.trim() ||
      (txType === 'income' ? `Added ${txCategory}` : `Spent on ${txCategory}`);

    const newTx: PiggyTransaction = {
      id: `tx-${Date.now()}`,
      type: txType,
      amount: Math.round(parsedAmount * 100) / 100,
      title: cleanTitle,
      category: txCategory,
      date: txDate || today,
    };

    onUpdatePiggyBank({
      ...piggyBank,
      transactions: [newTx, ...piggyBank.transactions],
    });

    setTxAmount('');
    setTxTitle('');
    playSoftPop(txType === 'income' ? 2 : -1);
    showNotice(
      txType === 'income'
        ? `Added ${formatMoney(piggyBank.currency, newTx.amount)} to your Piggy Bank.`
        : `Logged ${formatMoney(piggyBank.currency, newTx.amount)} spent.`,
    );
  };

  const handleDeleteTransaction = (id: string) => {
    onUpdatePiggyBank({
      ...piggyBank,
      transactions: piggyBank.transactions.filter((t) => t.id !== id),
    });
  };

  const openNewGoalForm = () => {
    setEditingGoalId(null);
    setGoalTitle('');
    setGoalTarget('');
    setGoalPriority('Must Buy');
    setGoalTargetDate('');
    setGoalNote('');
    setGoalFormOpen(true);
  };

  const openEditGoal = (goal: PiggyGoal) => {
    setEditingGoalId(goal.id);
    setGoalTitle(goal.title);
    setGoalTarget(String(goal.targetAmount));
    setGoalPriority(goal.priority);
    setGoalTargetDate(goal.targetDate);
    setGoalNote(goal.note);
    setGoalFormOpen(true);
  };

  const handleSaveGoal = (e: React.FormEvent) => {
    e.preventDefault();
    const parsedTarget = Number(goalTarget);
    if (!goalTitle.trim()) {
      showNotice('Please enter what you want or need to purchase.');
      return;
    }
    if (!Number.isFinite(parsedTarget) || parsedTarget <= 0) {
      showNotice('Please enter a valid target price.');
      return;
    }

    if (editingGoalId) {
      const nextTarget = Math.round(parsedTarget * 100) / 100;
      onUpdatePiggyBank({
        ...piggyBank,
        goals: piggyBank.goals.map((g) =>
          g.id === editingGoalId
            ? {
                ...g,
                title: goalTitle.trim(),
                targetAmount: nextTarget,
                savedAmount: Math.min(g.savedAmount, nextTarget),
                priority: goalPriority,
                targetDate: goalTargetDate,
                note: goalNote.trim(),
              }
            : g,
        ),
      });
      showNotice('Updated purchase goal.');
    } else {
      const freshGoal: PiggyGoal = {
        id: `goal-${Date.now()}`,
        title: goalTitle.trim(),
        targetAmount: Math.round(parsedTarget * 100) / 100,
        savedAmount: 0,
        priority: goalPriority,
        targetDate: goalTargetDate,
        note: goalNote.trim(),
        purchased: false,
      };
      onUpdatePiggyBank({
        ...piggyBank,
        goals: [freshGoal, ...piggyBank.goals],
      });
      showNotice(`Added "${freshGoal.title}" to your purchase list.`);
    }

    setGoalFormOpen(false);
    setEditingGoalId(null);
    setGoalTitle('');
    setGoalTarget('');
    setGoalTargetDate('');
    setGoalNote('');
  };

  const handleAllocateToGoal = (goal: PiggyGoal, delta: number) => {
    if (delta > 0) {
      if (freeToSpend <= 0) {
        showNotice('No free cash available. Add money to your Piggy Bank first.');
        return;
      }
      const needed = Math.max(0, goal.targetAmount - goal.savedAmount);
      const actualAdd = Math.min(delta, freeToSpend, needed > 0 ? needed : delta);
      if (actualAdd <= 0) {
        showNotice('This goal is already 100% funded!');
        return;
      }
      onUpdatePiggyBank({
        ...piggyBank,
        goals: piggyBank.goals.map((g) =>
          g.id === goal.id
            ? { ...g, savedAmount: Math.round((g.savedAmount + actualAdd) * 100) / 100 }
            : g,
        ),
      });
      playSoftPop(2);
      showNotice(`Set aside ${formatMoney(piggyBank.currency, actualAdd)} for "${goal.title}".`);
    } else if (delta < 0) {
      const actualSub = Math.min(Math.abs(delta), goal.savedAmount);
      if (actualSub <= 0) return;
      onUpdatePiggyBank({
        ...piggyBank,
        goals: piggyBank.goals.map((g) =>
          g.id === goal.id
            ? { ...g, savedAmount: Math.round((g.savedAmount - actualSub) * 100) / 100 }
            : g,
        ),
      });
      showNotice(`Returned ${formatMoney(piggyBank.currency, actualSub)} to free cash.`);
    }
  };

  const handleCustomAllocate = (goal: PiggyGoal) => {
    const raw = customAllocInputs[goal.id] ?? '';
    const amount = Number(raw);
    if (!Number.isFinite(amount) || amount <= 0) {
      showNotice('Enter an amount to put toward this goal.');
      return;
    }
    handleAllocateToGoal(goal, amount);
    setCustomAllocInputs((prev) => ({ ...prev, [goal.id]: '' }));
  };

  const handleMarkPurchased = (goal: PiggyGoal) => {
    // Log purchase expense equal to targetAmount and clear earmarked hold so wallet math reconciles cleanly
    if (walletBalance < goal.targetAmount) {
      showNotice(
        `You need ${formatMoney(piggyBank.currency, goal.targetAmount - walletBalance)} more in your Piggy Bank to buy this.`,
      );
      return;
    }

    const purchaseTx: PiggyTransaction = {
      id: `tx-buy-${Date.now()}`,
      type: 'expense',
      amount: goal.targetAmount,
      title: `Purchased: ${goal.title}`,
      category: 'Shopping',
      date: today,
    };

    onUpdatePiggyBank({
      ...piggyBank,
      transactions: [purchaseTx, ...piggyBank.transactions],
      goals: piggyBank.goals.map((g) =>
        g.id === goal.id ? { ...g, purchased: true, savedAmount: g.targetAmount } : g,
      ),
    });
    playGentleChime();
    showNotice(`Purchased "${goal.title}" and logged it in your spending!`);
  };

  const handleDeleteGoal = (id: string) => {
    onUpdatePiggyBank({
      ...piggyBank,
      goals: piggyBank.goals.filter((g) => g.id !== id),
    });
  };

  const filteredTransactions = piggyBank.transactions.filter((t) =>
    txFilter === 'all' ? true : t.type === txFilter,
  );

  const filteredGoals = piggyBank.goals.filter((g) => {
    if (goalFilter === 'active') return !g.purchased;
    if (goalFilter === 'purchased') return g.purchased;
    return !g.purchased && g.priority === goalFilter;
  });

  const quickStep = piggyBank.currency === 'Rs ' || piggyBank.currency === '₹' ? 500 : 10;
  const quickBigStep = piggyBank.currency === 'Rs ' || piggyBank.currency === '₹' ? 1000 : 25;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold text-[var(--text-primary)]">Piggy Bank</h1>
          <p className="text-sm text-[var(--text-secondary)] mt-0.5">
            Track the money you have, how you spend it, and save for items you need or future goals
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <label className="inline-flex items-center gap-2 px-3 py-2 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] text-xs text-[var(--text-secondary)]">
            <span>Currency</span>
            <select
              value={piggyBank.currency}
              onChange={(e) =>
                onUpdatePiggyBank({ ...piggyBank, currency: e.target.value })
              }
              aria-label="Currency selector"
              className="bg-transparent font-medium text-[var(--text-primary)] focus:outline-none"
            >
              {CURRENCY_OPTIONS.map((c) => (
                <option key={c.value} value={c.value}>
                  {c.label}
                </option>
              ))}
            </select>
          </label>

          <button
            type="button"
            onClick={openNewGoalForm}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[var(--accent-primary)] hover:bg-[var(--accent-primary-hover)] text-white text-xs font-medium whitespace-nowrap"
          >
            <Plus className="w-4 h-4" />
            <span>Add Purchase Goal</span>
          </button>
        </div>
      </div>

      {feedback && (
        <div
          role="status"
          className="px-4 py-2.5 rounded-xl bg-[var(--accent-soft)] border border-[var(--border-hairline)] text-xs font-medium text-[var(--accent-primary)]"
        >
          {feedback}
        </div>
      )}

      {/* 4 Summary Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="rounded-2xl bg-[var(--bg-surface)] border border-[var(--border-hairline)] p-5">
          <div className="flex items-center justify-between text-xs text-[var(--text-muted)]">
            <span>Money You Have</span>
            <Wallet className="w-4 h-4 text-[var(--accent-primary)]" />
          </div>
          <p className="font-mono-nums text-2xl font-semibold text-[var(--text-primary)] mt-2">
            {formatMoney(piggyBank.currency, walletBalance)}
          </p>
          <p className="text-xs text-[var(--text-secondary)] mt-1 font-mono-nums">
            Free to spend: {formatMoney(piggyBank.currency, Math.max(0, freeToSpend))}
          </p>
        </div>

        <div className="rounded-2xl bg-[var(--bg-surface)] border border-[var(--border-hairline)] p-5">
          <div className="flex items-center justify-between text-xs text-[var(--text-muted)]">
            <span>Total Spent</span>
            <TrendingDown className="w-4 h-4 text-rose-500" />
          </div>
          <p className="font-mono-nums text-2xl font-semibold text-[var(--text-primary)] mt-2">
            {formatMoney(piggyBank.currency, totalSpent)}
          </p>
          <p className="text-xs text-[var(--text-secondary)] mt-1">
            {piggyBank.transactions.filter((t) => t.type === 'expense').length} spending entries
          </p>
        </div>

        <div className="rounded-2xl bg-[var(--bg-surface)] border border-[var(--border-hairline)] p-5">
          <div className="flex items-center justify-between text-xs text-[var(--text-muted)]">
            <span>Saved in Goals</span>
            <PiggyBank className="w-4 h-4 text-emerald-500" />
          </div>
          <p className="font-mono-nums text-2xl font-semibold text-[var(--text-primary)] mt-2">
            {formatMoney(piggyBank.currency, earmarkedInGoals)}
          </p>
          <p className="text-xs text-[var(--text-secondary)] mt-1">
            Across {activeGoals.length} active {activeGoals.length === 1 ? 'goal' : 'goals'}
          </p>
        </div>

        <div className="rounded-2xl bg-[var(--bg-surface)] border border-[var(--border-hairline)] p-5">
          <div className="flex items-center justify-between text-xs text-[var(--text-muted)]">
            <span>Still Needed for Goals</span>
            <Target className="w-4 h-4 text-amber-500" />
          </div>
          <p className="font-mono-nums text-2xl font-semibold text-[var(--text-primary)] mt-2">
            {formatMoney(piggyBank.currency, totalGoalsRemaining)}
          </p>
          <p className="text-xs text-[var(--text-secondary)] mt-1">
            {piggyBank.goals.filter((g) => g.purchased).length} items purchased
          </p>
        </div>
      </div>

      {/* Main 2-Column Workspace */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left: Add Money & Spending Log */}
        <section className="lg:col-span-5 space-y-6">
          {/* Quick Entry Card */}
          <div className="rounded-2xl bg-[var(--bg-surface)] border border-[var(--border-hairline)] p-5 space-y-4">
            <div className="grid grid-cols-2 gap-1 p-1 rounded-xl bg-[var(--bg-subtle)] border border-[var(--border-hairline)]">
              <button
                type="button"
                onClick={() => handleSwitchTxType('income')}
                className={`inline-flex items-center justify-center gap-1.5 py-2 rounded-lg text-xs font-medium transition-colors ${
                  txType === 'income'
                    ? 'bg-[var(--bg-surface)] text-[var(--text-primary)] shadow-xs'
                    : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                }`}
              >
                <ArrowUpRight className="w-3.5 h-3.5 text-emerald-500" />
                <span>Put Money In</span>
              </button>
              <button
                type="button"
                onClick={() => handleSwitchTxType('expense')}
                className={`inline-flex items-center justify-center gap-1.5 py-2 rounded-lg text-xs font-medium transition-colors ${
                  txType === 'expense'
                    ? 'bg-[var(--bg-surface)] text-[var(--text-primary)] shadow-xs'
                    : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                }`}
              >
                <ArrowDownRight className="w-3.5 h-3.5 text-rose-500" />
                <span>Log Spending</span>
              </button>
            </div>

            <form onSubmit={handleAddTransaction} className="space-y-3">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[11px] font-medium text-[var(--text-muted)] mb-1">
                    Amount ({piggyBank.currency.trim()})
                  </label>
                  <input
                    type="number"
                    min="0.01"
                    step="any"
                    required
                    value={txAmount}
                    onChange={(e) => setTxAmount(e.target.value)}
                    placeholder="0.00"
                    className="w-full px-3 py-2 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-canvas)] text-sm font-mono-nums text-[var(--text-primary)] focus:outline-none focus:ring-2 focus:ring-[var(--accent-primary)]/30"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-medium text-[var(--text-muted)] mb-1">
                    Category
                  </label>
                  <select
                    value={txCategory}
                    onChange={(e) => setTxCategory(e.target.value as PiggyCategory)}
                    className="w-full px-3 py-2 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-canvas)] text-xs font-medium text-[var(--text-primary)]"
                  >
                    {(txType === 'income' ? INCOME_CATEGORIES : EXPENSE_CATEGORIES).map((cat) => (
                      <option key={cat} value={cat}>
                        {cat}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div className="sm:col-span-2">
                  <label className="block text-[11px] font-medium text-[var(--text-muted)] mb-1">
                    Note / What for
                  </label>
                  <input
                    type="text"
                    value={txTitle}
                    onChange={(e) => setTxTitle(e.target.value)}
                    placeholder={
                      txType === 'income'
                        ? 'e.g. Weekly pocket money'
                        : 'e.g. Cafeteria lunch, pen & notes'
                    }
                    maxLength={80}
                    className="w-full px-3 py-2 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-canvas)] text-xs text-[var(--text-primary)] focus:outline-none focus:ring-2 focus:ring-[var(--accent-primary)]/30"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-medium text-[var(--text-muted)] mb-1">
                    Date
                  </label>
                  <input
                    type="date"
                    value={txDate}
                    onChange={(e) => setTxDate(e.target.value)}
                    className="w-full px-2.5 py-2 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-canvas)] text-xs text-[var(--text-primary)]"
                  />
                </div>
              </div>

              <button
                type="submit"
                className="w-full inline-flex items-center justify-center gap-2 py-2.5 rounded-xl bg-[var(--accent-primary)] hover:bg-[var(--accent-primary-hover)] text-white text-xs font-medium transition-colors"
              >
                {txType === 'income' ? <Plus className="w-4 h-4" /> : <Minus className="w-4 h-4" />}
                <span>{txType === 'income' ? 'Add to Piggy Bank' : 'Record Expense'}</span>
              </button>
            </form>
          </div>

          {/* Where Money Was Spent */}
          {expenseByCategory.length > 0 && (
            <div className="rounded-2xl bg-[var(--bg-surface)] border border-[var(--border-hairline)] p-5 space-y-3">
              <h2 className="text-sm font-semibold text-[var(--text-primary)]">
                Where Your Money Went
              </h2>
              <div className="space-y-2.5">
                {expenseByCategory.map((item) => {
                  const pct = totalSpent > 0 ? Math.round((item.amount / totalSpent) * 100) : 0;
                  return (
                    <div key={item.category} className="space-y-1">
                      <div className="flex items-center justify-between text-xs">
                        <span className="text-[var(--text-secondary)]">{item.category}</span>
                        <span className="font-mono-nums text-[var(--text-primary)] font-medium">
                          {formatMoney(piggyBank.currency, item.amount)} ({pct}%)
                        </span>
                      </div>
                      <div className="h-1.5 rounded-full bg-[var(--bg-subtle)] overflow-hidden">
                        <div
                          className="h-full rounded-full bg-[var(--accent-primary)]"
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* Recent Activity Ledger */}
          <div className="rounded-2xl bg-[var(--bg-surface)] border border-[var(--border-hairline)] p-5 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-sm font-semibold text-[var(--text-primary)]">
                Money History
              </h2>
              <div className="flex items-center gap-1">
                {(['all', 'income', 'expense'] as const).map((f) => (
                  <button
                    key={f}
                    type="button"
                    onClick={() => setTxFilter(f)}
                    className={`px-2.5 py-1 rounded-lg text-[11px] font-medium transition-colors ${
                      txFilter === f
                        ? 'bg-[var(--accent-soft)] text-[var(--accent-primary)]'
                        : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]'
                    }`}
                  >
                    {f === 'all' ? 'All' : f === 'income' ? 'Added' : 'Spent'}
                  </button>
                ))}
              </div>
            </div>

            {filteredTransactions.length === 0 ? (
              <p className="text-xs text-[var(--text-muted)] py-6 text-center">
                No transactions yet. Add your pocket money or log an expense above.
              </p>
            ) : (
              <div className="divide-y divide-[var(--border-hairline)] max-h-[340px] overflow-y-auto">
                {filteredTransactions.map((tx) => (
                  <div
                    key={tx.id}
                    className="py-2.5 flex items-center justify-between gap-3"
                  >
                    <div className="min-w-0">
                      <p className="text-xs font-medium text-[var(--text-primary)] truncate">
                        {tx.title}
                      </p>
                      <p className="text-[11px] text-[var(--text-muted)]">
                        {tx.category} · {tx.date}
                      </p>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <span
                        className={`font-mono-nums text-xs font-semibold ${
                          tx.type === 'income' ? 'text-emerald-600 dark:text-emerald-400' : 'text-rose-600 dark:text-rose-400'
                        }`}
                      >
                        {tx.type === 'income' ? '+' : '-'}
                        {formatMoney(piggyBank.currency, tx.amount)}
                      </span>
                      <button
                        type="button"
                        onClick={() => handleDeleteTransaction(tx.id)}
                        className="p-1 rounded-lg text-[var(--text-muted)] hover:text-rose-600 hover:bg-[var(--bg-subtle)]"
                        aria-label="Delete transaction"
                        title="Delete entry"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </section>

        {/* Right: Items to Purchase & Future Goals */}
        <section className="lg:col-span-7 space-y-4">
          <div className="rounded-2xl bg-[var(--bg-surface)] border border-[var(--border-hairline)] p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="text-base font-semibold text-[var(--text-primary)]">
                  Things to Purchase & Future Goals
                </h2>
                <p className="text-xs text-[var(--text-muted)] mt-0.5">
                  Save toward study essentials or future items you want to buy
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-1 p-1 rounded-xl bg-[var(--bg-subtle)] border border-[var(--border-hairline)]">
                {(
                  [
                    { id: 'active', label: 'All Active' },
                    { id: 'Must Buy', label: 'Must Buy' },
                    { id: 'Future Goal', label: 'Future Goals' },
                    { id: 'purchased', label: 'Purchased' },
                  ] as const
                ).map((tab) => (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setGoalFilter(tab.id)}
                    className={`px-2.5 py-1 rounded-lg text-[11px] font-medium transition-colors ${
                      goalFilter === tab.id
                        ? 'bg-[var(--bg-surface)] text-[var(--text-primary)] shadow-xs'
                        : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                    }`}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Add / Edit Goal Form */}
            {goalFormOpen && (
              <form
                onSubmit={handleSaveGoal}
                className="rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-canvas)] p-4 space-y-3"
              >
                <div className="flex items-center justify-between">
                  <h3 className="text-xs font-semibold text-[var(--text-primary)]">
                    {editingGoalId ? 'Edit Purchase Goal' : 'New Item to Purchase / Future Goal'}
                  </h3>
                  <button
                    type="button"
                    onClick={() => setGoalFormOpen(false)}
                    className="p-1 rounded-lg text-[var(--text-muted)] hover:bg-[var(--bg-subtle)]"
                    aria-label="Close goal form"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div className="sm:col-span-2">
                    <label className="block text-[11px] font-medium text-[var(--text-muted)] mb-1">
                      What do you want to purchase?
                    </label>
                    <input
                      type="text"
                      required
                      value={goalTitle}
                      onChange={(e) => setGoalTitle(e.target.value)}
                      placeholder="e.g. Graphing Calculator, Study Headphones, New Shoes"
                      maxLength={80}
                      className="w-full px-3 py-2 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] text-xs text-[var(--text-primary)]"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-medium text-[var(--text-muted)] mb-1">
                      Target Price ({piggyBank.currency.trim()})
                    </label>
                    <input
                      type="number"
                      min="1"
                      step="any"
                      required
                      value={goalTarget}
                      onChange={(e) => setGoalTarget(e.target.value)}
                      placeholder="50"
                      className="w-full px-3 py-2 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] text-xs font-mono-nums text-[var(--text-primary)]"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div>
                    <label className="block text-[11px] font-medium text-[var(--text-muted)] mb-1">
                      Type
                    </label>
                    <select
                      value={goalPriority}
                      onChange={(e) =>
                        setGoalPriority(e.target.value as 'Must Buy' | 'Future Goal')
                      }
                      className="w-full px-3 py-2 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] text-xs text-[var(--text-primary)]"
                    >
                      <option value="Must Buy">Must Buy Soon</option>
                      <option value="Future Goal">Future Goal</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-[11px] font-medium text-[var(--text-muted)] mb-1">
                      Target Date (Optional)
                    </label>
                    <input
                      type="date"
                      value={goalTargetDate}
                      onChange={(e) => setGoalTargetDate(e.target.value)}
                      className="w-full px-2.5 py-2 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] text-xs text-[var(--text-primary)]"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-medium text-[var(--text-muted)] mb-1">
                      Note (Optional)
                    </label>
                    <input
                      type="text"
                      value={goalNote}
                      onChange={(e) => setGoalNote(e.target.value)}
                      placeholder="Where to buy or why"
                      maxLength={80}
                      className="w-full px-3 py-2 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] text-xs text-[var(--text-primary)]"
                    />
                  </div>
                </div>

                <div className="flex justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => setGoalFormOpen(false)}
                    className="px-3.5 py-2 rounded-xl border border-[var(--border-hairline)] text-xs font-medium text-[var(--text-secondary)] hover:bg-[var(--bg-subtle)]"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="px-4 py-2 rounded-xl bg-[var(--accent-primary)] hover:bg-[var(--accent-primary-hover)] text-white text-xs font-medium"
                  >
                    {editingGoalId ? 'Save Changes' : 'Add Goal'}
                  </button>
                </div>
              </form>
            )}

            {/* Goals List */}
            {filteredGoals.length === 0 ? (
              <div className="py-12 text-center space-y-3">
                <ShoppingBag className="w-8 h-8 text-[var(--text-muted)] mx-auto" />
                <p className="text-xs text-[var(--text-secondary)]">
                  {goalFilter === 'purchased'
                    ? 'No purchased items yet. Mark a goal as purchased once you buy it!'
                    : 'No purchase goals here yet. Add something you need to buy or a future wishlist item.'}
                </p>
                {goalFilter !== 'purchased' && (
                  <button
                    type="button"
                    onClick={openNewGoalForm}
                    className="px-4 py-2 rounded-xl bg-[var(--accent-primary)] text-white text-xs font-medium hover:bg-[var(--accent-primary-hover)]"
                  >
                    Add First Purchase Goal
                  </button>
                )}
              </div>
            ) : (
              <div className="space-y-3">
                {filteredGoals.map((goal) => {
                  const pct =
                    goal.targetAmount > 0
                      ? Math.min(100, Math.round((goal.savedAmount / goal.targetAmount) * 100))
                      : 0;
                  const remaining = Math.max(0, goal.targetAmount - goal.savedAmount);
                  const readyToBuy = !goal.purchased && remaining === 0;

                  return (
                    <div
                      key={goal.id}
                      className="rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-canvas)] p-4 space-y-3"
                    >
                      <div className="flex items-start justify-between gap-3">
                        <div className="min-w-0">
                          <div className="flex flex-wrap items-center gap-2">
                            <h3 className="text-sm font-semibold text-[var(--text-primary)]">
                              {goal.title}
                            </h3>
                            <span
                              className={`text-[10px] font-semibold px-2 py-0.5 rounded-md ${
                                goal.purchased
                                  ? 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-400'
                                  : goal.priority === 'Must Buy'
                                    ? 'bg-amber-500/15 text-amber-700 dark:text-amber-300'
                                    : 'bg-[var(--accent-soft)] text-[var(--accent-primary)]'
                              }`}
                            >
                              {goal.purchased ? 'Purchased' : goal.priority}
                            </span>
                          </div>
                          {(goal.note || goal.targetDate) && (
                            <p className="text-xs text-[var(--text-muted)] mt-1">
                              {goal.note}
                              {goal.note && goal.targetDate ? ' · ' : ''}
                              {goal.targetDate ? `Target: ${goal.targetDate}` : ''}
                            </p>
                          )}
                        </div>

                        <div className="flex items-center gap-1 shrink-0">
                          {!goal.purchased && (
                            <button
                              type="button"
                              onClick={() => openEditGoal(goal)}
                              className="p-1.5 rounded-lg text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-subtle)]"
                              aria-label="Edit goal"
                              title="Edit goal"
                            >
                              <Pencil className="w-3.5 h-3.5" />
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() => handleDeleteGoal(goal.id)}
                            className="p-1.5 rounded-lg text-[var(--text-muted)] hover:text-rose-600 hover:bg-[var(--bg-subtle)]"
                            aria-label="Delete goal"
                            title="Delete goal"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>

                      {/* Progress Bar */}
                      <div className="space-y-1.5">
                        <div className="flex items-center justify-between text-xs">
                          <span className="font-mono-nums text-[var(--text-secondary)]">
                            Saved{' '}
                            <strong className="text-[var(--text-primary)]">
                              {formatMoney(piggyBank.currency, goal.savedAmount)}
                            </strong>{' '}
                            of {formatMoney(piggyBank.currency, goal.targetAmount)}
                          </span>
                          <span className="font-mono-nums text-[var(--text-muted)]">
                            {goal.purchased
                              ? '100% Bought'
                              : remaining === 0
                                ? 'Ready to buy!'
                                : `${formatMoney(piggyBank.currency, remaining)} left (${pct}%)`}
                          </span>
                        </div>
                        <div className="h-2 rounded-full bg-[var(--bg-subtle)] overflow-hidden">
                          <div
                            className={`h-full rounded-full transition-all ${
                              goal.purchased || readyToBuy
                                ? 'bg-emerald-500'
                                : 'bg-[var(--accent-primary)]'
                            }`}
                            style={{ width: `${pct}%` }}
                          />
                        </div>
                      </div>

                      {/* Allocation & Purchase Actions */}
                      {!goal.purchased && (
                        <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                          <div className="flex flex-wrap items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => handleAllocateToGoal(goal, quickStep)}
                              className="px-2.5 py-1.5 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)] hover:bg-[var(--bg-subtle)] text-[11px] font-mono-nums font-medium text-[var(--text-primary)]"
                            >
                              +{formatMoney(piggyBank.currency, quickStep)}
                            </button>
                            <button
                              type="button"
                              onClick={() => handleAllocateToGoal(goal, quickBigStep)}
                              className="px-2.5 py-1.5 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)] hover:bg-[var(--bg-subtle)] text-[11px] font-mono-nums font-medium text-[var(--text-primary)]"
                            >
                              +{formatMoney(piggyBank.currency, quickBigStep)}
                            </button>
                            <div className="inline-flex items-center gap-1">
                              <input
                                type="number"
                                min="1"
                                step="any"
                                value={customAllocInputs[goal.id] ?? ''}
                                onChange={(e) =>
                                  setCustomAllocInputs((prev) => ({
                                    ...prev,
                                    [goal.id]: e.target.value,
                                  }))
                                }
                                placeholder="Amount"
                                className="w-20 px-2 py-1 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)] text-[11px] font-mono-nums text-[var(--text-primary)]"
                              />
                              <button
                                type="button"
                                onClick={() => handleCustomAllocate(goal)}
                                className="px-2.5 py-1.5 rounded-lg bg-[var(--accent-soft)] text-[var(--accent-primary)] text-[11px] font-medium hover:opacity-90"
                              >
                                Save
                              </button>
                            </div>
                            {goal.savedAmount > 0 && (
                              <button
                                type="button"
                                onClick={() => handleAllocateToGoal(goal, -quickStep)}
                                className="px-2 py-1.5 rounded-lg text-[11px] text-[var(--text-muted)] hover:text-[var(--text-primary)]"
                                title="Return some money back to free cash"
                              >
                                -{formatMoney(piggyBank.currency, quickStep)}
                              </button>
                            )}
                          </div>

                          <button
                            type="button"
                            onClick={() => handleMarkPurchased(goal)}
                            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-medium transition-colors ${
                              readyToBuy
                                ? 'bg-emerald-600 hover:bg-emerald-700 text-white'
                                : 'border border-[var(--border-hairline)] bg-[var(--bg-surface)] text-[var(--text-primary)] hover:bg-[var(--bg-subtle)]'
                            }`}
                          >
                            <CheckCircle2 className="w-3.5 h-3.5" />
                            <span>Mark Purchased</span>
                          </button>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </section>
      </div>
    </div>
  );
};
