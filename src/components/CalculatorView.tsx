import React, { useState, useEffect, useCallback } from 'react';
import {
  Delete,
  RotateCcw,
  Copy,
  Check,
  History,
  Trash2,
} from 'lucide-react';
import {
  AngleMode,
  evaluateScientificExpression,
  formatCalculatorNumber,
} from '../lib/calculator';
import { playSoftPop } from '../lib/sound';

interface HistoryItem {
  id: string;
  expression: string;
  result: string;
  angleMode: AngleMode;
}

const HISTORY_KEY = 'brainbreeze_calc_history_v1';

export const CalculatorView: React.FC = () => {
  const [expression, setExpression] = useState('');
  const [displayResult, setDisplayResult] = useState('0');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [angleMode, setAngleMode] = useState<AngleMode>('DEG');
  const [secondMode, setSecondMode] = useState(false);
  const [ansValue, setAnsValue] = useState(0);
  const [memory, setMemory] = useState<number>(0);
  const [hasMemory, setHasMemory] = useState(false);
  const [copied, setCopied] = useState(false);
  const [justEvaluated, setJustEvaluated] = useState(false);
  const [history, setHistory] = useState<HistoryItem[]>(() => {
    try {
      const raw = localStorage.getItem(HISTORY_KEY);
      if (!raw) return [];
      const parsed = JSON.parse(raw);
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  });

  useEffect(() => {
    try {
      localStorage.setItem(HISTORY_KEY, JSON.stringify(history.slice(0, 25)));
    } catch {
      // ignore storage errors
    }
  }, [history]);

  // Live preview evaluation when expression changes cleanly
  useEffect(() => {
    if (!expression.trim()) {
      setErrorMsg(null);
      if (!justEvaluated) setDisplayResult('0');
      return;
    }
    try {
      const val = evaluateScientificExpression(expression, angleMode, ansValue);
      setDisplayResult(formatCalculatorNumber(val));
      setErrorMsg(null);
    } catch {
      // Keep previous display while user is mid-typing e.g. "sin("
      setErrorMsg(null);
    }
  }, [expression, angleMode, ansValue, justEvaluated]);

  const appendToken = useCallback(
    (token: string, isOperator = false) => {
      setErrorMsg(null);
      setExpression((prev) => {
        if (justEvaluated) {
          setJustEvaluated(false);
          if (isOperator) {
            return `Ans${token}`;
          }
          return token;
        }
        return prev + token;
      });
    },
    [justEvaluated],
  );

  const handleClear = useCallback(() => {
    setExpression('');
    setDisplayResult('0');
    setErrorMsg(null);
    setJustEvaluated(false);
  }, []);

  const handleBackspace = useCallback(() => {
    setErrorMsg(null);
    if (justEvaluated) {
      setJustEvaluated(false);
    }
    setExpression((prev) => {
      const multiTokens = ['asin(', 'acos(', 'atan(', 'sqrt(', 'cbrt(', 'sin(', 'cos(', 'tan(', 'log(', 'abs(', 'exp(', 'ln(', 'Ans'];
      for (const tok of multiTokens) {
        if (prev.endsWith(tok)) {
          return prev.slice(0, -tok.length);
        }
      }
      return prev.slice(0, -1);
    });
  }, [justEvaluated]);

  const handleEvaluate = useCallback(() => {
    if (!expression.trim()) return;
    try {
      const value = evaluateScientificExpression(expression, angleMode, ansValue);
      const formatted = formatCalculatorNumber(value);
      setDisplayResult(formatted);
      setAnsValue(value);
      setErrorMsg(null);
      setJustEvaluated(true);
      playSoftPop(2);

      setHistory((prev) => [
        {
          id: `calc-${Date.now()}`,
          expression,
          result: formatted,
          angleMode,
        },
        ...prev.slice(0, 24),
      ]);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Invalid expression');
      playSoftPop(-2);
    }
  }, [expression, angleMode, ansValue]);

  const handleToggleSign = () => {
    setErrorMsg(null);
    if (!expression.trim()) {
      setExpression('-');
      return;
    }
    if (justEvaluated) {
      setJustEvaluated(false);
      setExpression(ansValue < 0 ? String(Math.abs(ansValue)) : `-${ansValue}`);
      return;
    }
    if (expression.startsWith('-(') && expression.endsWith(')')) {
      setExpression(expression.slice(2, -1));
    } else if (expression.startsWith('-')) {
      setExpression(expression.slice(1));
    } else {
      setExpression(`-(${expression})`);
    }
  };

  const handleWrapExpression = (prefix: string, suffix = ')') => {
    setErrorMsg(null);
    if (justEvaluated) {
      setJustEvaluated(false);
      setExpression(`${prefix}Ans${suffix}`);
      return;
    }
    if (!expression.trim()) {
      setExpression(prefix);
    } else {
      setExpression(`${prefix}${expression}${suffix}`);
    }
  };

  // Physical keyboard support
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
      if (e.ctrlKey || e.metaKey || e.altKey) return;

      if (e.key >= '0' && e.key <= '9') {
        appendToken(e.key, false);
      } else if (e.key === '.') {
        appendToken('.', false);
      } else if (e.key === '+' || e.key === '-' || e.key === '*' || e.key === '/' || e.key === '^') {
        e.preventDefault();
        appendToken(e.key === '*' ? '×' : e.key === '/' ? '÷' : e.key, true);
      } else if (e.key === '(' || e.key === ')' || e.key === '!' || e.key === '%') {
        appendToken(e.key, e.key === '!' || e.key === '%');
      } else if (e.key === 'Enter' || e.key === '=') {
        e.preventDefault();
        handleEvaluate();
      } else if (e.key === 'Backspace') {
        e.preventDefault();
        handleBackspace();
      } else if (e.key === 'Escape') {
        e.preventDefault();
        handleClear();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [appendToken, handleEvaluate, handleBackspace, handleClear]);

  const handleCopyResult = async () => {
    try {
      await navigator.clipboard.writeText(displayResult);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1600);
    } catch {
      // Clipboard unavailable
    }
  };

  const getCurrentNumericValue = (): number => {
    try {
      if (expression.trim()) {
        return evaluateScientificExpression(expression, angleMode, ansValue);
      }
    } catch {
      // fallback to ans
    }
    return Number(displayResult) || 0;
  };

  const sciBtnClass =
    'py-2.5 px-2 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-subtle)] hover:bg-[var(--accent-soft)] text-xs font-medium text-[var(--text-primary)] transition-colors select-none';
  const numBtnClass =
    'py-3 px-2 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-canvas)] hover:bg-[var(--bg-subtle)] text-sm font-semibold font-mono-nums text-[var(--text-primary)] transition-colors select-none';
  const opBtnClass =
    'py-3 px-2 rounded-xl border border-[var(--border-hairline)] bg-[var(--accent-soft)] hover:opacity-90 text-sm font-semibold text-[var(--accent-primary)] transition-colors select-none';

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold text-[var(--text-primary)]">
            Scientific Calculator
          </h1>
          <p className="text-sm text-[var(--text-secondary)] mt-0.5">
            Compute algebra, trigonometry, logarithms, powers, and factorials with keyboard support
          </p>
        </div>

        <div className="flex items-center gap-2">
          <div className="inline-flex rounded-xl bg-[var(--bg-subtle)] border border-[var(--border-hairline)] p-1">
            {(['DEG', 'RAD'] as const).map((mode) => (
              <button
                key={mode}
                type="button"
                onClick={() => setAngleMode(mode)}
                className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-colors ${
                  angleMode === mode
                    ? 'bg-[var(--accent-primary)] text-white'
                    : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                }`}
              >
                {mode}
              </button>
            ))}
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Main Calculator Body */}
        <section className="lg:col-span-8 rounded-2xl bg-[var(--bg-surface)] border border-[var(--border-hairline)] p-5 sm:p-6 space-y-4">
          {/* Display Screen */}
          <div className="rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-canvas)] p-4 sm:p-5 space-y-2">
            <div className="flex items-center justify-between gap-2 text-[11px] text-[var(--text-muted)]">
              <div className="flex items-center gap-2">
                <span className="font-semibold text-[var(--accent-primary)]">{angleMode}</span>
                {hasMemory && (
                  <span className="font-mono-nums px-2 py-0.5 rounded-md bg-[var(--accent-soft)] text-[var(--accent-primary)] font-medium">
                    M = {formatCalculatorNumber(memory)}
                  </span>
                )}
                {secondMode && (
                  <span className="px-2 py-0.5 rounded-md bg-amber-500/15 text-amber-700 dark:text-amber-300 font-semibold">
                    2nd
                  </span>
                )}
              </div>

              <button
                type="button"
                onClick={handleCopyResult}
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)] text-[11px] font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
              >
                {copied ? <Check className="w-3 h-3 text-emerald-600" /> : <Copy className="w-3 h-3" />}
                <span>{copied ? 'Copied' : 'Copy'}</span>
              </button>
            </div>

            <input
              type="text"
              value={expression}
              onChange={(e) => {
                setJustEvaluated(false);
                setErrorMsg(null);
                setExpression(e.target.value);
              }}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  e.preventDefault();
                  handleEvaluate();
                } else if (e.key === 'Escape') {
                  e.preventDefault();
                  handleClear();
                }
              }}
              placeholder="Type or tap an expression, e.g. sin(30) + 2^3"
              aria-label="Calculator expression"
              className="w-full text-right font-mono-nums text-base sm:text-lg text-[var(--text-secondary)] bg-transparent focus:outline-none placeholder:text-[var(--text-muted)]/60"
            />

            <div className="flex items-baseline justify-between gap-3 pt-1 border-t border-[var(--border-hairline)]">
              <span className="text-xs text-rose-500 font-medium truncate">
                {errorMsg ?? ''}
              </span>
              <span className="font-mono-nums text-3xl sm:text-4xl font-bold text-[var(--text-primary)] truncate">
                {errorMsg ? 'Error' : displayResult}
              </span>
            </div>
          </div>

          {/* Memory Row */}
          <div className="grid grid-cols-5 gap-2">
            <button
              type="button"
              onClick={() => {
                setMemory(0);
                setHasMemory(false);
              }}
              className={sciBtnClass}
              title="Memory Clear"
            >
              MC
            </button>
            <button
              type="button"
              onClick={() => appendToken(formatCalculatorNumber(memory), false)}
              className={sciBtnClass}
              title="Memory Recall"
            >
              MR
            </button>
            <button
              type="button"
              onClick={() => {
                setMemory((m) => m + getCurrentNumericValue());
                setHasMemory(true);
              }}
              className={sciBtnClass}
              title="Memory Add"
            >
              M+
            </button>
            <button
              type="button"
              onClick={() => {
                setMemory((m) => m - getCurrentNumericValue());
                setHasMemory(true);
              }}
              className={sciBtnClass}
              title="Memory Subtract"
            >
              M−
            </button>
            <button
              type="button"
              onClick={() => setSecondMode((s) => !s)}
              className={`py-2.5 px-2 rounded-xl border text-xs font-semibold transition-colors select-none ${
                secondMode
                  ? 'border-[var(--accent-primary)] bg-[var(--accent-primary)] text-white'
                  : 'border-[var(--border-hairline)] bg-[var(--bg-subtle)] text-[var(--text-primary)] hover:bg-[var(--accent-soft)]'
              }`}
            >
              2nd
            </button>
          </div>

          {/* Scientific Functions Grid */}
          <div className="grid grid-cols-5 gap-2">
            <button
              type="button"
              onClick={() => appendToken(secondMode ? 'asin(' : 'sin(', false)}
              className={sciBtnClass}
            >
              {secondMode ? 'sin⁻¹' : 'sin'}
            </button>
            <button
              type="button"
              onClick={() => appendToken(secondMode ? 'acos(' : 'cos(', false)}
              className={sciBtnClass}
            >
              {secondMode ? 'cos⁻¹' : 'cos'}
            </button>
            <button
              type="button"
              onClick={() => appendToken(secondMode ? 'atan(' : 'tan(', false)}
              className={sciBtnClass}
            >
              {secondMode ? 'tan⁻¹' : 'tan'}
            </button>
            <button type="button" onClick={() => appendToken('π', false)} className={sciBtnClass}>
              π
            </button>
            <button type="button" onClick={() => appendToken('e', false)} className={sciBtnClass}>
              e
            </button>

            <button
              type="button"
              onClick={() =>
                expression.trim()
                  ? handleWrapExpression('(', secondMode ? ')^3' : ')^2')
                  : appendToken(secondMode ? '^3' : '^2', true)
              }
              className={sciBtnClass}
            >
              {secondMode ? 'x³' : 'x²'}
            </button>
            <button
              type="button"
              onClick={() => appendToken(secondMode ? 'cbrt(' : 'sqrt(', false)}
              className={sciBtnClass}
            >
              {secondMode ? '³√x' : '√x'}
            </button>
            <button
              type="button"
              onClick={() => appendToken(secondMode ? '10^' : '^', !secondMode)}
              className={sciBtnClass}
            >
              {secondMode ? '10ˣ' : 'xʸ'}
            </button>
            <button
              type="button"
              onClick={() => appendToken(secondMode ? 'exp(' : 'log(', false)}
              className={sciBtnClass}
            >
              {secondMode ? 'eˣ' : 'log'}
            </button>
            <button type="button" onClick={() => appendToken('ln(', false)} className={sciBtnClass}>
              ln
            </button>

            <button type="button" onClick={() => appendToken('(', false)} className={sciBtnClass}>
              (
            </button>
            <button type="button" onClick={() => appendToken(')', true)} className={sciBtnClass}>
              )
            </button>
            <button type="button" onClick={() => appendToken('abs(', false)} className={sciBtnClass}>
              |x|
            </button>
            <button
              type="button"
              onClick={() => handleWrapExpression('1/(', ')')}
              className={sciBtnClass}
            >
              1/x
            </button>
            <button type="button" onClick={() => appendToken('!', true)} className={sciBtnClass}>
              n!
            </button>
          </div>

          {/* Standard Keypad Grid */}
          <div className="grid grid-cols-5 gap-2">
            <button type="button" onClick={() => appendToken('7', false)} className={numBtnClass}>
              7
            </button>
            <button type="button" onClick={() => appendToken('8', false)} className={numBtnClass}>
              8
            </button>
            <button type="button" onClick={() => appendToken('9', false)} className={numBtnClass}>
              9
            </button>
            <button
              type="button"
              onClick={handleBackspace}
              className="py-3 px-2 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-subtle)] hover:bg-[var(--accent-soft)] text-[var(--text-primary)] inline-flex items-center justify-center"
              aria-label="Backspace"
            >
              <Delete className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={handleClear}
              className="py-3 px-2 rounded-xl border border-rose-500/30 bg-rose-500/10 hover:bg-rose-500/20 text-xs font-semibold text-rose-600 dark:text-rose-400"
            >
              AC
            </button>

            <button type="button" onClick={() => appendToken('4', false)} className={numBtnClass}>
              4
            </button>
            <button type="button" onClick={() => appendToken('5', false)} className={numBtnClass}>
              5
            </button>
            <button type="button" onClick={() => appendToken('6', false)} className={numBtnClass}>
              6
            </button>
            <button type="button" onClick={() => appendToken('×', true)} className={opBtnClass}>
              ×
            </button>
            <button type="button" onClick={() => appendToken('÷', true)} className={opBtnClass}>
              ÷
            </button>

            <button type="button" onClick={() => appendToken('1', false)} className={numBtnClass}>
              1
            </button>
            <button type="button" onClick={() => appendToken('2', false)} className={numBtnClass}>
              2
            </button>
            <button type="button" onClick={() => appendToken('3', false)} className={numBtnClass}>
              3
            </button>
            <button type="button" onClick={() => appendToken('+', true)} className={opBtnClass}>
              +
            </button>
            <button type="button" onClick={() => appendToken('-', true)} className={opBtnClass}>
              −
            </button>

            <button type="button" onClick={handleToggleSign} className={numBtnClass}>
              ±
            </button>
            <button type="button" onClick={() => appendToken('0', false)} className={numBtnClass}>
              0
            </button>
            <button type="button" onClick={() => appendToken('.', false)} className={numBtnClass}>
              .
            </button>
            <button type="button" onClick={() => appendToken('%', true)} className={opBtnClass}>
              %
            </button>
            <button
              type="button"
              onClick={() => appendToken('Ans', false)}
              className={sciBtnClass}
            >
              Ans
            </button>
          </div>

          <button
            type="button"
            onClick={handleEvaluate}
            className="w-full py-3 rounded-xl bg-[var(--accent-primary)] hover:bg-[var(--accent-primary-hover)] text-white text-base font-semibold transition-colors"
          >
            = Calculate
          </button>
        </section>

        {/* Right Side: History & Quick Constants */}
        <aside className="lg:col-span-4 space-y-6">
          <div className="rounded-2xl bg-[var(--bg-surface)] border border-[var(--border-hairline)] p-5 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <History className="w-4 h-4 text-[var(--accent-primary)]" />
                <h2 className="text-sm font-semibold text-[var(--text-primary)]">
                  Calculation History
                </h2>
              </div>
              {history.length > 0 && (
                <button
                  type="button"
                  onClick={() => setHistory([])}
                  className="inline-flex items-center gap-1 text-xs text-[var(--text-muted)] hover:text-rose-600"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  <span>Clear</span>
                </button>
              )}
            </div>

            {history.length === 0 ? (
              <p className="text-xs text-[var(--text-muted)] py-8 text-center">
                No calculations yet. Tap a result or press Enter to save history here.
              </p>
            ) : (
              <div className="divide-y divide-[var(--border-hairline)] max-h-[360px] overflow-y-auto">
                {history.map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => {
                      setExpression(item.expression);
                      setAngleMode(item.angleMode);
                      setJustEvaluated(false);
                    }}
                    className="w-full text-right py-2.5 px-2 rounded-xl hover:bg-[var(--bg-subtle)] transition-colors space-y-0.5"
                  >
                    <div className="flex items-center justify-between text-[11px] text-[var(--text-muted)]">
                      <span>{item.angleMode}</span>
                      <span className="font-mono-nums truncate max-w-[200px]">
                        {item.expression}
                      </span>
                    </div>
                    <div className="font-mono-nums text-sm font-semibold text-[var(--text-primary)]">
                      = {item.result}
                    </div>
                  </button>
                ))}
              </div>
            )}
          </div>

          <div className="rounded-2xl bg-[var(--bg-surface)] border border-[var(--border-hairline)] p-5 space-y-3">
            <h2 className="text-sm font-semibold text-[var(--text-primary)]">
              Quick Tips & Shortcuts
            </h2>
            <ul className="space-y-1.5 text-xs text-[var(--text-secondary)]">
              <li className="flex items-center justify-between">
                <span>Evaluate expression</span>
                <span className="font-mono-nums text-[var(--text-primary)] font-medium">Enter / =</span>
              </li>
              <li className="flex items-center justify-between">
                <span>Clear display</span>
                <span className="font-mono-nums text-[var(--text-primary)] font-medium">Esc</span>
              </li>
              <li className="flex items-center justify-between">
                <span>Power / Exponent</span>
                <span className="font-mono-nums text-[var(--text-primary)] font-medium">^</span>
              </li>
              <li className="flex items-center justify-between">
                <span>Implicit multiply</span>
                <span className="font-mono-nums text-[var(--text-primary)] font-medium">2π, 3sin(30)</span>
              </li>
            </ul>
            <button
              type="button"
              onClick={() => {
                setExpression('sin(30)^2 + cos(30)^2');
                setAngleMode('DEG');
                setJustEvaluated(false);
              }}
              className="w-full inline-flex items-center justify-center gap-1.5 py-2 rounded-xl border border-[var(--border-hairline)] text-xs font-medium text-[var(--text-secondary)] hover:bg-[var(--bg-subtle)]"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Try Sample: sin(30)^2 + cos(30)^2</span>
            </button>
          </div>
        </aside>
      </div>
    </div>
  );
};
