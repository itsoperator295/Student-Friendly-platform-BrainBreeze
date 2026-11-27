import React, { useState } from 'react';
import { Laugh, RefreshCw, Bookmark, Trash2, Sparkles } from 'lucide-react';
import { AppState, FunQuote } from '../types';

interface FunCornerViewProps {
  state: AppState;
  onSaveQuote: (quote: FunQuote) => void;
  onRemoveSavedQuote: (id: string) => void;
  onUpdateDailyQuote: (quote: FunQuote) => void;
}

const CATEGORIES = [
  { id: 'all', label: 'All Humour' },
  { id: 'assignments', label: 'Assignments' },
  { id: 'exams', label: 'Exam Season' },
  { id: 'attendance', label: 'Attendance' },
  { id: 'campus', label: 'University Life' },
  { id: 'motivation', label: 'Motivational' },
  { id: 'surprise', label: 'Daily Surprise' },
];

export const FunCornerView: React.FC<FunCornerViewProps> = ({
  state,
  onSaveQuote,
  onRemoveSavedQuote,
  onUpdateDailyQuote,
}) => {
  const [category, setCategory] = useState('all');
  const [currentQuote, setCurrentQuote] = useState<FunQuote>(
    state.dailyQuote ?? {
      id: 'q-default',
      quote: 'My GPA and my sleep schedule are currently negotiating a peace treaty.',
      category: 'Exam Season',
      punchlineOrNote: 'Spoiler: coffee is acting as the mediator.',
    },
  );
  const [recentHistory, setRecentHistory] = useState<string[]>([currentQuote.quote]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const isSaved = state.savedQuotes.some((q) => q.quote === currentQuote.quote);

  const handleAnotherJoke = async (overrideCategory?: string) => {
    const activeCat = overrideCategory ?? category;
    setLoading(true);
    setError(null);
    try {
      const res = await fetch('/api/ai/fun-quote', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          category: activeCat,
          recentQuotes: recentHistory,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Could not fetch a new joke right now.');
      }

      const nextQuote: FunQuote = {
        id: `fq-${Date.now()}`,
        quote: data.quote,
        category: data.category || 'University Life',
        punchlineOrNote: data.punchlineOrNote || '',
      };
      setCurrentQuote(nextQuote);
      setRecentHistory((prev) => [nextQuote.quote, ...prev].slice(0, 10));
      onUpdateDailyQuote(nextQuote);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to generate joke.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold text-[var(--text-primary)]">Fun Corner</h1>
        <p className="text-sm text-[var(--text-secondary)] mt-0.5">
          Fresh AI-crafted university humour, motivational smiles, and daily surprises
        </p>
      </div>

      {/* Category Filter */}
      <div className="flex flex-wrap items-center gap-1.5">
        {CATEGORIES.map((cat) => (
          <button
            key={cat.id}
            type="button"
            onClick={() => {
              setCategory(cat.id);
              handleAnotherJoke(cat.id);
            }}
            className={`px-3.5 py-1.5 rounded-xl text-xs font-medium transition-colors whitespace-nowrap ${
              category === cat.id
                ? 'bg-[var(--accent-primary)] text-white'
                : 'bg-[var(--bg-surface)] border border-[var(--border-hairline)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
            }`}
          >
            {cat.label}
          </button>
        ))}
      </div>

      {/* Main Illustrated Quote Card */}
      <section className="rounded-2xl bg-[var(--bg-surface)] border border-[var(--border-hairline)] overflow-hidden">
        <div className="grid grid-cols-1 lg:grid-cols-12 items-stretch">
          <div className="lg:col-span-5 relative min-h-[210px] bg-[var(--bg-subtle)]">
            <img
              src="/src/assets/images/fun_corner_banner_1795765714260.jpg"
              alt="Playful illustration of stacked university books, coffee, and paper airplanes"
              referrerPolicy="no-referrer"
              className="w-full h-full object-cover lg:absolute lg:inset-0"
            />
          </div>

          <div className="lg:col-span-7 p-6 sm:p-8 flex flex-col justify-between gap-6">
            <div className="space-y-4">
              <div className="flex items-center justify-between gap-3">
                <span className="inline-flex items-center gap-1.5 text-xs font-medium text-[var(--accent-primary)]">
                  <Laugh className="w-4 h-4" />
                  {currentQuote.category}
                </span>
                <button
                  type="button"
                  onClick={() => !isSaved && onSaveQuote(currentQuote)}
                  disabled={isSaved}
                  className="inline-flex items-center gap-1.5 px-3 py-1 rounded-lg border border-[var(--border-hairline)] text-xs font-medium text-[var(--text-secondary)] hover:bg-[var(--bg-subtle)] disabled:opacity-60"
                >
                  <Bookmark className="w-3.5 h-3.5" />
                  <span>{isSaved ? 'Saved' : 'Save Quote'}</span>
                </button>
              </div>

              {error && (
                <div className="p-3 rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800 text-xs text-rose-700 dark:text-rose-300">
                  {error}
                </div>
              )}

              <blockquote className="text-xl sm:text-2xl font-display font-medium text-[var(--text-primary)] leading-snug text-balance">
                “{currentQuote.quote}”
              </blockquote>

              {currentQuote.punchlineOrNote && (
                <p className="text-sm text-[var(--text-secondary)] leading-relaxed">
                  {currentQuote.punchlineOrNote}
                </p>
              )}
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 pt-4 border-t border-[var(--border-hairline)]">
              <button
                type="button"
                onClick={() => handleAnotherJoke()}
                disabled={loading}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[var(--accent-primary)] hover:bg-[var(--accent-primary-hover)] text-white text-sm font-medium transition-colors disabled:opacity-60 whitespace-nowrap"
              >
                {loading ? (
                  <RefreshCw className="w-4 h-4 animate-spin" />
                ) : (
                  <Sparkles className="w-4 h-4" />
                )}
                <span>{loading ? 'Thinking of a good one...' : 'Give Me Another Joke'}</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  setCategory('surprise');
                  handleAnotherJoke('surprise');
                }}
                disabled={loading}
                className="px-4 py-2.5 rounded-xl border border-[var(--border-hairline)] text-xs font-medium text-[var(--text-secondary)] hover:bg-[var(--bg-subtle)] hover:text-[var(--text-primary)] whitespace-nowrap"
              >
                Random Daily Surprise
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* Saved Quotes */}
      <section className="rounded-2xl bg-[var(--bg-surface)] border border-[var(--border-hairline)] p-6">
        <div className="flex items-center justify-between mb-4">
          <div>
            <h2 className="text-base font-semibold text-[var(--text-primary)]">
              Saved Favourites ({state.savedQuotes.length})
            </h2>
            <p className="text-xs text-[var(--text-muted)]">
              Quotes you bookmarked for exam week morale
            </p>
          </div>
        </div>

        {state.savedQuotes.length === 0 ? (
          <p className="text-xs text-[var(--text-muted)] py-4">
            Click “Save Quote” on any card above to keep your favourites here.
          </p>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {state.savedQuotes.map((q) => (
              <div
                key={q.id}
                className="p-4 rounded-xl bg-[var(--bg-canvas)] border border-[var(--border-hairline)] flex items-start justify-between gap-3"
              >
                <div className="space-y-1">
                  <p className="text-xs text-[var(--accent-primary)] font-medium">{q.category}</p>
                  <p className="text-sm text-[var(--text-primary)] leading-relaxed">“{q.quote}”</p>
                  {q.punchlineOrNote && (
                    <p className="text-xs text-[var(--text-muted)]">{q.punchlineOrNote}</p>
                  )}
                </div>
                <button
                  type="button"
                  onClick={() => onRemoveSavedQuote(q.id)}
                  className="p-1.5 rounded-lg text-[var(--text-muted)] hover:text-rose-600 shrink-0"
                  aria-label="Remove saved quote"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
};
