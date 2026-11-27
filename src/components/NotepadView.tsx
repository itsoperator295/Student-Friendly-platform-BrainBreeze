import React, { useState } from 'react';
import {
  Plus,
  Search,
  Pin,
  Trash2,
  Download,
  Copy,
  Check,
  NotebookPen,
} from 'lucide-react';
import { NoteItem } from '../types';

interface NotepadViewProps {
  notes: NoteItem[];
  onAddNote: (note: NoteItem) => void;
  onUpdateNote: (note: NoteItem) => void;
  onDeleteNote: (id: string) => void;
}

const NOTE_CATEGORIES: NoteItem['category'][] = [
  'Important',
  'Lecture',
  'Exam Formula',
  'Personal',
];

export const NotepadView: React.FC<NotepadViewProps> = ({
  notes,
  onAddNote,
  onUpdateNote,
  onDeleteNote,
}) => {
  const [selectedId, setSelectedId] = useState<string | null>(notes[0]?.id ?? null);
  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<'all' | NoteItem['category']>('all');
  const [copied, setCopied] = useState(false);

  const filteredNotes = notes
    .filter((n) => {
      if (categoryFilter !== 'all' && n.category !== categoryFilter) return false;
      if (
        search.trim() &&
        !`${n.title} ${n.content}`.toLowerCase().includes(search.trim().toLowerCase())
      ) {
        return false;
      }
      return true;
    })
    .sort((a, b) => {
      if (a.pinned !== b.pinned) return a.pinned ? -1 : 1;
      return b.updatedAt.localeCompare(a.updatedAt);
    });

  const activeNote =
    notes.find((n) => n.id === selectedId) ?? filteredNotes[0] ?? notes[0] ?? null;

  const handleCreateNote = () => {
    const fresh: NoteItem = {
      id: `note-${Date.now()}`,
      title: 'Untitled Important Note',
      content: '',
      category: 'Important',
      pinned: false,
      updatedAt: new Date().toISOString(),
    };
    onAddNote(fresh);
    setSelectedId(fresh.id);
  };

  const handleDelete = (id: string) => {
    const remaining = notes.filter((n) => n.id !== id);
    onDeleteNote(id);
    if (activeNote?.id === id) {
      setSelectedId(remaining[0]?.id ?? null);
    }
  };

  const handleCopy = async () => {
    if (!activeNote) return;
    try {
      await navigator.clipboard.writeText(`${activeNote.title}\n\n${activeNote.content}`);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      // Clipboard unavailable
    }
  };

  const handleDownloadTxt = () => {
    if (!activeNote) return;
    const blob = new Blob([`${activeNote.title}\n${'='.repeat(activeNote.title.length)}\n\n${activeNote.content}`], {
      type: 'text/plain;charset=utf-8',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${(activeNote.title || 'note').toLowerCase().replace(/[^a-z0-9]+/g, '-')}.txt`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const wordCount = activeNote?.content.trim()
    ? activeNote.content.trim().split(/\s+/).length
    : 0;
  const charCount = activeNote?.content.length ?? 0;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold text-[var(--text-primary)]">Notepad</h1>
          <p className="text-sm text-[var(--text-secondary)] mt-0.5">
            Capture important reminders, key formulas, and lecture takeaways with instant auto-save
          </p>
        </div>

        <button
          type="button"
          onClick={handleCreateNote}
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[var(--accent-primary)] hover:bg-[var(--accent-primary-hover)] text-white text-xs font-medium whitespace-nowrap self-start sm:self-auto"
        >
          <Plus className="w-4 h-4" />
          <span>New Note</span>
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left Sidebar List */}
        <section className="lg:col-span-4 rounded-2xl bg-[var(--bg-surface)] border border-[var(--border-hairline)] p-4 space-y-3">
          <div className="relative">
            <Search className="w-3.5 h-3.5 text-[var(--text-muted)] absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search notes..."
              className="w-full pl-8 pr-3 py-2 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-canvas)] text-xs text-[var(--text-primary)]"
            />
          </div>

          <div className="flex flex-wrap gap-1">
            {(['all', ...NOTE_CATEGORIES] as const).map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => setCategoryFilter(cat)}
                className={`px-2.5 py-1 rounded-lg text-[11px] font-medium transition-colors ${
                  categoryFilter === cat
                    ? 'bg-[var(--accent-primary)] text-white'
                    : 'bg-[var(--bg-subtle)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                }`}
              >
                {cat === 'all' ? 'All' : cat}
              </button>
            ))}
          </div>

          <div className="divide-y divide-[var(--border-hairline)] max-h-[480px] overflow-y-auto">
            {filteredNotes.length === 0 ? (
              <div className="py-10 text-center space-y-2">
                <p className="text-xs text-[var(--text-muted)]">No notes match your search.</p>
                <button
                  type="button"
                  onClick={handleCreateNote}
                  className="text-xs font-medium text-[var(--accent-primary)] hover:underline"
                >
                  Create a note
                </button>
              </div>
            ) : (
              filteredNotes.map((note) => {
                const isSelected = activeNote?.id === note.id;
                return (
                  <button
                    key={note.id}
                    type="button"
                    onClick={() => setSelectedId(note.id)}
                    className={`w-full text-left py-3 px-3 rounded-xl transition-colors my-1 ${
                      isSelected
                        ? 'bg-[var(--accent-soft)]'
                        : 'hover:bg-[var(--bg-subtle)]'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-sm font-semibold text-[var(--text-primary)] truncate">
                        {note.title || 'Untitled Note'}
                      </span>
                      {note.pinned && (
                        <Pin className="w-3.5 h-3.5 text-[var(--accent-primary)] shrink-0" />
                      )}
                    </div>
                    <p className="text-xs text-[var(--text-secondary)] truncate mt-0.5">
                      {note.content.trim() || 'Empty note...'}
                    </p>
                    <p className="text-[11px] text-[var(--text-muted)] mt-1">
                      {note.category} ·{' '}
                      {new Date(note.updatedAt).toLocaleDateString(undefined, {
                        month: 'short',
                        day: 'numeric',
                      })}
                    </p>
                  </button>
                );
              })
            )}
          </div>
        </section>

        {/* Right Editor Workspace */}
        <section className="lg:col-span-8 rounded-2xl bg-[var(--bg-surface)] border border-[var(--border-hairline)] p-6">
          {activeNote ? (
            <div className="space-y-4">
              {/* Editor Toolbar */}
              <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-[var(--border-hairline)]">
                <div className="flex items-center gap-2">
                  <select
                    value={activeNote.category}
                    onChange={(e) =>
                      onUpdateNote({
                        ...activeNote,
                        category: e.target.value as NoteItem['category'],
                        updatedAt: new Date().toISOString(),
                      })
                    }
                    aria-label="Note category"
                    className="px-3 py-1.5 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-canvas)] text-xs font-medium text-[var(--text-primary)]"
                  >
                    {NOTE_CATEGORIES.map((cat) => (
                      <option key={cat} value={cat}>
                        {cat}
                      </option>
                    ))}
                  </select>

                  <button
                    type="button"
                    onClick={() =>
                      onUpdateNote({
                        ...activeNote,
                        pinned: !activeNote.pinned,
                        updatedAt: new Date().toISOString(),
                      })
                    }
                    className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border text-xs font-medium transition-colors ${
                      activeNote.pinned
                        ? 'border-[var(--accent-primary)] bg-[var(--accent-soft)] text-[var(--accent-primary)]'
                        : 'border-[var(--border-hairline)] text-[var(--text-secondary)] hover:bg-[var(--bg-subtle)]'
                    }`}
                  >
                    <Pin className="w-3.5 h-3.5" />
                    <span>{activeNote.pinned ? 'Pinned' : 'Pin Note'}</span>
                  </button>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={handleCopy}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-[var(--border-hairline)] text-xs font-medium text-[var(--text-secondary)] hover:bg-[var(--bg-subtle)]"
                  >
                    {copied ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
                    <span>{copied ? 'Copied' : 'Copy'}</span>
                  </button>
                  <button
                    type="button"
                    onClick={handleDownloadTxt}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-[var(--border-hairline)] text-xs font-medium text-[var(--text-secondary)] hover:bg-[var(--bg-subtle)]"
                  >
                    <Download className="w-3.5 h-3.5" />
                    <span>Save .txt</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDelete(activeNote.id)}
                    className="p-2 rounded-xl border border-[var(--border-hairline)] text-[var(--text-muted)] hover:text-rose-600 hover:bg-[var(--bg-subtle)]"
                    aria-label="Delete note"
                    title="Delete note"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>

              {/* Title Input */}
              <input
                type="text"
                value={activeNote.title}
                onChange={(e) =>
                  onUpdateNote({
                    ...activeNote,
                    title: e.target.value,
                    updatedAt: new Date().toISOString(),
                  })
                }
                placeholder="Note title..."
                maxLength={120}
                className="w-full font-display text-xl sm:text-2xl font-semibold text-[var(--text-primary)] bg-transparent focus:outline-none placeholder:text-[var(--text-muted)]"
              />

              {/* Writing Area */}
              <textarea
                rows={14}
                value={activeNote.content}
                onChange={(e) =>
                  onUpdateNote({
                    ...activeNote,
                    content: e.target.value,
                    updatedAt: new Date().toISOString(),
                  })
                }
                placeholder="Write important formulas, exam checklists, lecture notes, or quick reminders here..."
                className="w-full rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-canvas)] p-4 text-sm text-[var(--text-primary)] leading-relaxed focus:outline-none focus:ring-2 focus:ring-[var(--accent-primary)]/30 resize-y"
              />

              <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[var(--text-muted)]">
                <span className="font-mono-nums">
                  {wordCount} words · {charCount} characters
                </span>
                <span>
                  Auto-saved ·{' '}
                  {new Date(activeNote.updatedAt).toLocaleTimeString([], {
                    hour: '2-digit',
                    minute: '2-digit',
                  })}
                </span>
              </div>
            </div>
          ) : (
            <div className="py-20 text-center space-y-3">
              <NotebookPen className="w-8 h-8 text-[var(--text-muted)] mx-auto" />
              <p className="text-sm text-[var(--text-secondary)]">
                No notes yet. Create one to jot down something important.
              </p>
              <button
                type="button"
                onClick={handleCreateNote}
                className="px-4 py-2 rounded-xl bg-[var(--accent-primary)] text-white text-xs font-medium hover:bg-[var(--accent-primary-hover)]"
              >
                Create First Note
              </button>
            </div>
          )}
        </section>
      </div>
    </div>
  );
};
