import React, { useState, useRef, useEffect } from 'react';
import {
  Send,
  Trash2,
  Check,
  X,
  Sparkles,
  BookOpen,
  CalendarClock,
  HeartHandshake,
} from 'lucide-react';
import { AppState, ChatMessage, ChatProposedAction } from '../types';

interface CompanionViewProps {
  state: AppState;
  messages: ChatMessage[];
  onSetMessages: React.Dispatch<React.SetStateAction<ChatMessage[]>>;
  onApplyProposedAction: (action: ChatProposedAction) => string;
}

const STARTER_PROMPTS = [
  'Which assignment should I tackle first today?',
  'Review my study timetable for today and suggest improvements',
  'Explain dynamic programming in simple terms with a quick quiz question',
  'I am feeling a bit overwhelmed — help me make a calm 1-hour plan',
];

export const CompanionView: React.FC<CompanionViewProps> = ({
  state,
  messages,
  onSetMessages,
  onApplyProposedAction,
}) => {
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const bottomRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, loading]);

  const buildStudentContext = () => ({
    studentName: state.profile.name,
    major: state.profile.major,
    subjects: state.subjects.map((s) => ({
      id: s.id,
      name: s.name,
      examDate: s.examDate || 'Not set',
    })),
    timetable: state.timetable.map((t) => ({
      id: t.id,
      subjectName: t.subjectName,
      day: t.day,
      startTime: t.startTime,
      endTime: t.endTime,
      topic: t.topic,
      type: t.type,
      completed: t.completed,
    })),
    assignments: state.assignments.map((a) => ({
      id: a.id,
      title: a.title,
      subject: a.subject,
      deadline: a.deadline,
      priority: a.priority,
      completed: a.completed,
      subtasksCount: a.subtasks.length,
    })),
    plannerPreferences: state.plannerPreferences,
  });

  const sendMessage = async (text: string) => {
    const trimmed = text.trim();
    if (!trimmed || loading) return;

    const userMsg: ChatMessage = {
      id: `msg-${Date.now()}`,
      role: 'user',
      content: trimmed,
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    };

    const nextMessages = [...messages, userMsg];
    onSetMessages(nextMessages);
    setInput('');
    setLoading(true);
    setError(null);

    try {
      const res = await fetch('/api/ai/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          messages: nextMessages.map((m) => ({ role: m.role, content: m.content })),
          context: buildStudentContext(),
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Could not reach BrainBreeze AI Companion.');
      }

      const proposed =
        data.proposedAction && data.proposedAction.type && data.proposedAction.type !== 'none'
          ? (data.proposedAction as ChatProposedAction)
          : undefined;

      const assistantMsg: ChatMessage = {
        id: `msg-${Date.now() + 1}`,
        role: 'assistant',
        content: data.reply || 'Here to help! What would you like to work on next?',
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        suggestedFollowUps: Array.isArray(data.suggestedFollowUps)
          ? data.suggestedFollowUps.slice(0, 3)
          : [],
        proposedAction: proposed,
        actionStatus: proposed ? 'pending' : undefined,
      };

      onSetMessages((prev) => [...prev, assistantMsg]);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to connect right now.');
    } finally {
      setLoading(false);
    }
  };

  const handleConfirmAction = (msgId: string, action: ChatProposedAction) => {
    const resultText = onApplyProposedAction(action);
    onSetMessages((prev) => [
      ...prev.map((m) => (m.id === msgId ? { ...m, actionStatus: 'confirmed' as const } : m)),
      {
        id: `msg-${Date.now()}`,
        role: 'assistant',
        content: resultText,
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      },
    ]);
  };

  const handleCancelAction = (msgId: string) => {
    onSetMessages((prev) => [
      ...prev.map((m) => (m.id === msgId ? { ...m, actionStatus: 'cancelled' as const } : m)),
      {
        id: `msg-${Date.now()}`,
        role: 'assistant',
        content: 'No problem—I kept your saved timetable and assignments unchanged.',
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      },
    ]);
  };

  const handleClearChat = () => {
    setError(null);
    onSetMessages([
      {
        id: `msg-welcome-${Date.now()}`,
        role: 'assistant',
        content: `Hey ${state.profile.name || 'there'}! Chat cleared and ready for a fresh start. Ask me about your coursework, deadlines, study schedule, or a quick study break.`,
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        suggestedFollowUps: [
          'What is due soonest?',
          'Quiz me on one of my subjects',
        ],
      },
    ]);
  };

  return (
    <div className="flex flex-col h-[calc(100vh-10rem)] min-h-[540px] max-h-[820px] rounded-2xl bg-[var(--bg-surface)] border border-[var(--border-hairline)] overflow-hidden">
      {/* Header */}
      <div className="px-6 py-4 border-b border-[var(--border-hairline)] flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <img
            src="/src/assets/images/student_avatar_1795765714677.jpg"
            alt="BrainBreeze AI Companion"
            referrerPolicy="no-referrer"
            className="w-10 h-10 rounded-xl object-cover border border-[var(--border-hairline)]"
          />
          <div>
            <h1 className="text-lg font-semibold text-[var(--text-primary)]">
              BrainBreeze AI Companion
            </h1>
            <p className="text-xs text-[var(--text-muted)]">
              Context synced · {state.subjects.length} subjects · {state.timetable.length} timetable blocks ·{' '}
              {state.assignments.filter((a) => !a.completed).length} pending assignments
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={handleClearChat}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-[var(--border-hairline)] text-xs font-medium text-[var(--text-secondary)] hover:bg-[var(--bg-subtle)] hover:text-[var(--text-primary)]"
        >
          <Trash2 className="w-3.5 h-3.5" />
          <span>Clear Chat</span>
        </button>
      </div>

      {/* Capability Strip */}
      <div className="px-6 py-2.5 bg-[var(--bg-subtle)]/70 border-b border-[var(--border-hairline)] flex flex-wrap items-center gap-x-5 gap-y-1 text-xs text-[var(--text-secondary)]">
        <span className="inline-flex items-center gap-1.5">
          <BookOpen className="w-3.5 h-3.5 text-[var(--accent-primary)]" />
          Topic explanations & quizzes
        </span>
        <span className="inline-flex items-center gap-1.5">
          <CalendarClock className="w-3.5 h-3.5 text-[var(--accent-sky)]" />
          Schedule & deadline edits (with your confirmation)
        </span>
        <span className="inline-flex items-center gap-1.5">
          <HeartHandshake className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
          Calm break suggestions
        </span>
      </div>

      {/* Messages Area */}
      <div className="flex-1 overflow-y-auto p-6 space-y-5">
        {messages.map((msg) => (
          <div
            key={msg.id}
            className={`flex flex-col ${msg.role === 'user' ? 'items-end' : 'items-start'}`}
          >
            <div
              className={`max-w-[85%] sm:max-w-[75%] rounded-2xl px-4 py-3 text-sm leading-relaxed whitespace-pre-wrap ${
                msg.role === 'user'
                  ? 'bg-[var(--accent-primary)] text-white'
                  : 'bg-[var(--bg-subtle)] text-[var(--text-primary)] border border-[var(--border-hairline)]'
              }`}
            >
              {msg.content}
            </div>
            <span className="text-[11px] text-[var(--text-muted)] mt-1 px-1 tabular-nums">
              {msg.timestamp}
            </span>

            {/* Proposed Timetable / Assignment Mutation Confirmation Card */}
            {msg.proposedAction && msg.proposedAction.type !== 'none' && (
              <div className="mt-2 max-w-[85%] sm:max-w-[75%] rounded-xl bg-[var(--bg-canvas)] border border-[var(--accent-primary)]/40 p-4 space-y-3">
                <div className="flex items-center gap-2 text-xs font-semibold text-[var(--accent-primary)]">
                  <Sparkles className="w-3.5 h-3.5" />
                  <span>Confirm Saved Workspace Update</span>
                </div>
                <p className="text-xs text-[var(--text-primary)] leading-relaxed">
                  {msg.proposedAction.summary}
                </p>

                {msg.actionStatus === 'pending' ? (
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => handleConfirmAction(msg.id, msg.proposedAction!)}
                      className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-[var(--accent-primary)] hover:bg-[var(--accent-primary-hover)] text-white text-xs font-medium"
                    >
                      <Check className="w-3.5 h-3.5" />
                      <span>Confirm & Apply</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => handleCancelAction(msg.id)}
                      className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg border border-[var(--border-hairline)] text-xs font-medium text-[var(--text-secondary)] hover:bg-[var(--bg-subtle)]"
                    >
                      <X className="w-3.5 h-3.5" />
                      <span>Cancel</span>
                    </button>
                  </div>
                ) : (
                  <p className="text-xs font-medium text-[var(--text-muted)]">
                    {msg.actionStatus === 'confirmed' ? 'Applied to your workspace' : 'Cancelled'}
                  </p>
                )}
              </div>
            )}

            {/* Follow-up suggestions */}
            {msg.role === 'assistant' &&
              msg.suggestedFollowUps &&
              msg.suggestedFollowUps.length > 0 && (
                <div className="mt-2.5 flex flex-wrap gap-1.5 max-w-[85%]">
                  {msg.suggestedFollowUps.map((q, idx) => (
                    <button
                      key={idx}
                      type="button"
                      disabled={loading}
                      onClick={() => sendMessage(q)}
                      className="px-3 py-1.5 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] hover:bg-[var(--bg-subtle)] text-xs text-[var(--text-secondary)] hover:text-[var(--text-primary)] transition-colors text-left"
                    >
                      {q}
                    </button>
                  ))}
                </div>
              )}
          </div>
        ))}

        {loading && (
          <div className="flex items-start gap-2">
            <div className="rounded-2xl px-4 py-3 bg-[var(--bg-subtle)] border border-[var(--border-hairline)] flex items-center gap-1.5">
              <span className="w-2 h-2 rounded-full bg-[var(--accent-primary)] animate-bounce" />
              <span
                className="w-2 h-2 rounded-full bg-[var(--accent-primary)] animate-bounce"
                style={{ animationDelay: '150ms' }}
              />
              <span
                className="w-2 h-2 rounded-full bg-[var(--accent-primary)] animate-bounce"
                style={{ animationDelay: '300ms' }}
              />
              <span className="text-xs text-[var(--text-muted)] ml-1.5">Thinking...</span>
            </div>
          </div>
        )}

        {error && (
          <div className="p-3 rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800 text-xs text-rose-700 dark:text-rose-300">
            {error}
          </div>
        )}

        <div ref={bottomRef} />
      </div>

      {/* Starter Questions Bar (when chat is short) */}
      {messages.length <= 2 && (
        <div className="px-6 py-2.5 border-t border-[var(--border-hairline)] flex flex-wrap gap-2 bg-[var(--bg-canvas)]">
          {STARTER_PROMPTS.map((prompt) => (
            <button
              key={prompt}
              type="button"
              onClick={() => sendMessage(prompt)}
              disabled={loading}
              className="px-3 py-1.5 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] hover:bg-[var(--bg-subtle)] text-xs text-[var(--text-secondary)] hover:text-[var(--text-primary)] transition-colors"
            >
              {prompt}
            </button>
          ))}
        </div>
      )}

      {/* Input Form */}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          sendMessage(input);
        }}
        className="p-4 border-t border-[var(--border-hairline)] bg-[var(--bg-surface)] flex items-center gap-3"
      >
        <input
          type="text"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder="Ask about a topic, your deadlines, or ask to reschedule a session..."
          disabled={loading}
          className="flex-1 px-4 py-2.5 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-canvas)] text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:outline-none focus:ring-2 focus:ring-[var(--accent-primary)]/40"
        />
        <button
          type="submit"
          disabled={loading || !input.trim()}
          className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[var(--accent-primary)] hover:bg-[var(--accent-primary-hover)] text-white text-sm font-medium transition-colors disabled:opacity-50 whitespace-nowrap shrink-0"
        >
          <Send className="w-4 h-4" />
          <span className="hidden sm:inline">Send</span>
        </button>
      </form>
    </div>
  );
};
