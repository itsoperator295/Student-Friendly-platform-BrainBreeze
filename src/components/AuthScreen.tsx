import React, { useState } from 'react';
import { LogIn, UserPlus, Sparkles, ArrowRight, X } from 'lucide-react';
import { StudentAccount } from '../types';

interface AuthScreenProps {
  savedAccounts: StudentAccount[];
  isModal?: boolean;
  onClose?: () => void;
  onLogin: (name: string, email: string, major: string, isGuest?: boolean) => void;
  onSelectSavedAccount: (accountId: string) => void;
}

export const AuthScreen: React.FC<AuthScreenProps> = ({
  savedAccounts,
  isModal = false,
  onClose,
  onLogin,
  onSelectSavedAccount,
}) => {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [major, setMajor] = useState('');
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) {
      setError('Please enter your name to sign in.');
      return;
    }
    if (!email.trim() || !email.includes('@')) {
      setError('Please enter a valid email address.');
      return;
    }
    setError(null);
    onLogin(name.trim(), email.trim(), major.trim() || 'University Student', false);
  };

  const content = (
    <div className="w-full max-w-md rounded-2xl bg-[var(--bg-surface)] border border-[var(--border-hairline)] shadow-xl p-6 sm:p-8 space-y-6">
      <div className="flex items-start justify-between gap-4">
        <div>
          <span className="font-display text-2xl font-bold tracking-tight text-[var(--text-primary)]">
            BrainBreeze
          </span>
          <p className="text-xs text-[var(--text-muted)] mt-1">
            Study Smarter. Relax Better. Sign in to save your personal timetable, assignments, and game scores.
          </p>
        </div>
        {isModal && onClose && (
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-[var(--text-muted)] hover:bg-[var(--bg-subtle)]"
            aria-label="Close sign in dialog"
          >
            <X className="w-4 h-4" />
          </button>
        )}
      </div>

      {/* Saved Accounts Quick Switch */}
      {savedAccounts.length > 0 && (
        <div className="space-y-2">
          <p className="text-xs font-medium text-[var(--text-secondary)]">
            Continue with a saved account
          </p>
          <div className="space-y-2 max-h-40 overflow-y-auto">
            {savedAccounts.map((acct) => (
              <button
                key={acct.id}
                type="button"
                onClick={() => onSelectSavedAccount(acct.id)}
                className="w-full flex items-center justify-between gap-3 px-3.5 py-2.5 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-canvas)] hover:bg-[var(--bg-subtle)] text-left transition-colors"
              >
                <div className="min-w-0">
                  <p className="text-sm font-semibold text-[var(--text-primary)] truncate">
                    {acct.name}
                  </p>
                  <p className="text-xs text-[var(--text-muted)] truncate">
                    {acct.isGuest ? 'Guest Workspace' : acct.email} · {acct.major}
                  </p>
                </div>
                <ArrowRight className="w-4 h-4 text-[var(--text-muted)] shrink-0" />
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Open Sign-In Form for Anyone */}
      <form onSubmit={handleSubmit} className="space-y-3.5">
        <div className="flex items-center gap-2 text-xs font-semibold text-[var(--text-secondary)]">
          <UserPlus className="w-3.5 h-3.5 text-[var(--accent-primary)]" />
          <span>{savedAccounts.length > 0 ? 'Or sign in with another student profile' : 'Student Sign In'}</span>
        </div>

        <label className="block">
          <span className="text-xs font-medium text-[var(--text-secondary)]">Full Name</span>
          <input
            type="text"
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="e.g. Maya Patel"
            maxLength={40}
            className="mt-1 w-full px-3.5 py-2.5 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-canvas)] text-sm text-[var(--text-primary)]"
          />
        </label>

        <label className="block">
          <span className="text-xs font-medium text-[var(--text-secondary)]">Email Address</span>
          <input
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="you@university.edu"
            maxLength={80}
            className="mt-1 w-full px-3.5 py-2.5 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-canvas)] text-sm text-[var(--text-primary)]"
          />
        </label>

        <label className="block">
          <span className="text-xs font-medium text-[var(--text-secondary)]">
            Major / Course (optional)
          </span>
          <input
            type="text"
            value={major}
            onChange={(e) => setMajor(e.target.value)}
            placeholder="e.g. Computer Science"
            maxLength={60}
            className="mt-1 w-full px-3.5 py-2.5 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-canvas)] text-sm text-[var(--text-primary)]"
          />
        </label>

        {error && <p className="text-xs text-rose-600">{error}</p>}

        <button
          type="submit"
          className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-[var(--accent-primary)] hover:bg-[var(--accent-primary-hover)] text-white text-sm font-medium transition-colors"
        >
          <LogIn className="w-4 h-4" />
          <span>Sign In to BrainBreeze</span>
        </button>
      </form>

      <div className="pt-3 border-t border-[var(--border-hairline)] flex items-center justify-between gap-3">
        <span className="text-xs text-[var(--text-muted)]">Just exploring?</span>
        <button
          type="button"
          onClick={() => onLogin('Alex', 'guest@brainbreeze.local', 'Computer Science & Cognitive Science', true)}
          className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl border border-[var(--border-hairline)] text-xs font-medium text-[var(--text-primary)] hover:bg-[var(--bg-subtle)]"
        >
          <Sparkles className="w-3.5 h-3.5 text-[var(--accent-primary)]" />
          <span>Continue as Guest</span>
        </button>
      </div>
    </div>
  );

  if (isModal) {
    return (
      <div
        className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-xs p-4"
        role="dialog"
        aria-modal="true"
      >
        {content}
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[var(--bg-canvas)] flex items-center justify-center p-4">
      {content}
    </div>
  );
};
