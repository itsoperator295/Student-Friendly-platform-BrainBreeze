import React, { useState, useEffect, useRef, useCallback } from 'react';
import {
  Play,
  Pause,
  RotateCcw,
  Timer,
  BookOpen,
  Coffee,
  Headphones,
  Leaf,
  Sun,
  Moon,
  Feather,
  Music,
  CheckCircle2,
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  ArrowDown,
  Keyboard,
  Car,
  Shield,
} from 'lucide-react';
import { MiniGameId } from '../types';
import { playGentleChime, playSoftPop } from '../lib/sound';
import { FighterGame } from './FighterGame';

interface GameZoneViewProps {
  activeGame: MiniGameId;
  onSelectGame: (game: MiniGameId) => void;
}

/* ==================== GAME 1: BUBBLE POP ==================== */
interface Bubble {
  id: number;
  x: number;
  y: number;
  size: number;
  speed: number;
  driftPhase: number;
  color: string;
}

const BUBBLE_COLORS = [
  'rgba(167, 139, 250, 0.55)',
  'rgba(147, 197, 253, 0.58)',
  'rgba(196, 181, 253, 0.6)',
  'rgba(165, 243, 252, 0.55)',
  'rgba(253, 230, 138, 0.52)',
];

const BubblePopGame: React.FC = () => {
  const [bubbles, setBubbles] = useState<Bubble[]>([]);
  const [score, setScore] = useState(0);
  const [poppedRing, setPoppedRing] = useState<{ id: number; x: number; y: number } | null>(null);
  const nextIdRef = useRef(1);

  const spawnBubble = useCallback((initialY?: number): Bubble => {
    const id = nextIdRef.current++;
    return {
      id,
      x: 10 + Math.random() * 80,
      y: initialY ?? 95 + Math.random() * 15,
      size: 46 + Math.random() * 28,
      speed: 0.14 + Math.random() * 0.14,
      driftPhase: Math.random() * Math.PI * 2,
      color: BUBBLE_COLORS[id % BUBBLE_COLORS.length],
    };
  }, []);

  const initBubbles = useCallback(() => {
    const initial = Array.from({ length: 10 }, (_, idx) =>
      spawnBubble(15 + ((idx * 8) % 80)),
    );
    setBubbles(initial);
    setScore(0);
  }, [spawnBubble]);

  useEffect(() => {
    initBubbles();
  }, [initBubbles]);

  useEffect(() => {
    let frameId: number;
    let tick = 0;

    const animate = () => {
      tick += 0.03;
      setBubbles((prev) =>
        prev.map((b) => {
          const nextY = b.y - b.speed;
          if (nextY < -12) {
            return spawnBubble(105);
          }
          const sway = Math.sin(tick + b.driftPhase) * 0.08;
          return {
            ...b,
            y: nextY,
            x: Math.max(6, Math.min(94, b.x + sway)),
          };
        }),
      );
      frameId = window.requestAnimationFrame(animate);
    };

    frameId = window.requestAnimationFrame(animate);
    return () => window.cancelAnimationFrame(frameId);
  }, [spawnBubble]);

  const handlePop = (bubble: Bubble) => {
    playSoftPop((bubble.id % 5) - 2);
    setScore((s) => s + 1);
    setPoppedRing({ id: bubble.id, x: bubble.x, y: bubble.y });
    setBubbles((prev) => prev.map((b) => (b.id === bubble.id ? spawnBubble(105) : b)));
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-semibold text-[var(--text-primary)]">Bubble Pop</h2>
          <p className="text-xs text-[var(--text-muted)]">
            Click or tap floating pastel bubbles at your own pace to unwind
          </p>
        </div>
        <div className="flex items-center gap-3">
          <span className="font-mono-nums text-sm font-semibold text-[var(--text-primary)]">
            Popped: {score}
          </span>
          <button
            type="button"
            onClick={initBubbles}
            className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl border border-[var(--border-hairline)] text-xs font-medium text-[var(--text-secondary)] hover:bg-[var(--bg-subtle)]"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Restart</span>
          </button>
        </div>
      </div>

      <div className="relative h-[360px] w-full rounded-2xl bg-gradient-to-b from-[var(--bg-sky)] to-[var(--bg-subtle)] border border-[var(--border-hairline)] overflow-hidden select-none">
        {bubbles.map((b) => (
          <button
            key={b.id}
            type="button"
            onClick={() => handlePop(b)}
            aria-label="Pop floating bubble"
            style={{
              left: `${b.x}%`,
              top: `${b.y}%`,
              width: `${b.size}px`,
              height: `${b.size}px`,
              backgroundColor: b.color,
              transform: 'translate(-50%, -50%)',
            }}
            className="absolute rounded-full border border-white/70 shadow-sm backdrop-blur-xs hover:scale-110 active:scale-90 transition-transform duration-150 cursor-pointer flex items-start justify-start p-2"
          >
            <span className="w-2.5 h-2.5 rounded-full bg-white/70 block" />
          </button>
        ))}

        {poppedRing && (
          <span
            key={poppedRing.id}
            style={{ left: `${poppedRing.x}%`, top: `${poppedRing.y}%` }}
            className="pointer-events-none absolute -translate-x-1/2 -translate-y-1/2 w-12 h-12 rounded-full border-2 border-[var(--accent-primary)]/40 animate-ping"
          />
        )}
      </div>
    </div>
  );
};

/* ==================== GAME 2: MEMORY MATCH ==================== */
const MEMORY_ICONS = [
  { key: 'book', label: 'Textbook', Icon: BookOpen },
  { key: 'coffee', label: 'Coffee', Icon: Coffee },
  { key: 'headphones', label: 'Focus Audio', Icon: Headphones },
  { key: 'leaf', label: 'Calm Leaf', Icon: Leaf },
  { key: 'sun', label: 'Sunshine', Icon: Sun },
  { key: 'moon', label: 'Night Study', Icon: Moon },
  { key: 'feather', label: 'Notes', Icon: Feather },
  { key: 'music', label: 'Lo-Fi', Icon: Music },
];

interface MemoryCard {
  id: number;
  pairKey: string;
  label: string;
  Icon: React.ComponentType<{ className?: string }>;
  flipped: boolean;
  matched: boolean;
}

const MemoryMatchGame: React.FC = () => {
  const [cards, setCards] = useState<MemoryCard[]>([]);
  const [selectedIds, setSelectedIds] = useState<number[]>([]);
  const [moves, setMoves] = useState(0);
  const [elapsedSec, setElapsedSec] = useState(0);
  const [locked, setLocked] = useState(false);

  const setupDeck = useCallback(() => {
    const doubled = [...MEMORY_ICONS, ...MEMORY_ICONS].map((item, index) => ({
      id: index,
      pairKey: item.key,
      label: item.label,
      Icon: item.Icon,
      flipped: false,
      matched: false,
    }));
    for (let i = doubled.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [doubled[i], doubled[j]] = [doubled[j], doubled[i]];
    }
    setCards(doubled);
    setSelectedIds([]);
    setMoves(0);
    setElapsedSec(0);
    setLocked(false);
  }, []);

  useEffect(() => {
    setupDeck();
  }, [setupDeck]);

  const allMatched = cards.length > 0 && cards.every((c) => c.matched);

  useEffect(() => {
    if (allMatched || cards.length === 0) return;
    const timer = window.setInterval(() => {
      setElapsedSec((s) => s + 1);
    }, 1000);
    return () => window.clearInterval(timer);
  }, [allMatched, cards.length]);

  const handleFlip = (card: MemoryCard) => {
    if (locked || card.flipped || card.matched) return;
    playSoftPop(1);

    const updated = cards.map((c) => (c.id === card.id ? { ...c, flipped: true } : c));
    setCards(updated);

    const nextSelected = [...selectedIds, card.id];
    setSelectedIds(nextSelected);

    if (nextSelected.length === 2) {
      setMoves((m) => m + 1);
      setLocked(true);
      const [firstId, secondId] = nextSelected;
      const first = updated.find((c) => c.id === firstId);
      const second = updated.find((c) => c.id === secondId);

      if (first && second && first.pairKey === second.pairKey) {
        window.setTimeout(() => {
          setCards((prev) => {
            const next = prev.map((c) =>
              c.id === firstId || c.id === secondId ? { ...c, matched: true } : c,
            );
            if (next.every((c) => c.matched)) {
              playGentleChime();
            }
            return next;
          });
          setSelectedIds([]);
          setLocked(false);
        }, 280);
      } else {
        window.setTimeout(() => {
          setCards((prev) =>
            prev.map((c) =>
              c.id === firstId || c.id === secondId ? { ...c, flipped: false } : c,
            ),
          );
          setSelectedIds([]);
          setLocked(false);
        }, 720);
      }
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-semibold text-[var(--text-primary)]">Memory Match</h2>
          <p className="text-xs text-[var(--text-muted)]">
            Flip cards gently to match all 8 cozy study pairs
          </p>
        </div>
        <div className="flex items-center gap-4">
          <span className="font-mono-nums text-xs text-[var(--text-secondary)]">
            Moves: <strong className="text-[var(--text-primary)]">{moves}</strong>
          </span>
          <span className="font-mono-nums text-xs text-[var(--text-secondary)]">
            Time: <strong className="text-[var(--text-primary)]">{elapsedSec}s</strong>
          </span>
          <button
            type="button"
            onClick={setupDeck}
            className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl border border-[var(--border-hairline)] text-xs font-medium text-[var(--text-secondary)] hover:bg-[var(--bg-subtle)]"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Restart</span>
          </button>
        </div>
      </div>

      {allMatched && (
        <div className="p-3.5 rounded-xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 flex items-center justify-between gap-3 text-sm text-emerald-700 dark:text-emerald-300">
          <div className="flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 shrink-0" />
            <span>
              All pairs matched in {moves} moves and {elapsedSec} seconds!
            </span>
          </div>
          <button
            type="button"
            onClick={setupDeck}
            className="px-3 py-1 rounded-lg bg-emerald-600 text-white text-xs font-medium"
          >
            Play Again
          </button>
        </div>
      )}

      <div className="grid grid-cols-4 gap-3 max-w-md mx-auto py-2">
        {cards.map((card) => {
          const IconComp = card.Icon;
          const isOpen = card.flipped || card.matched;
          return (
            <button
              key={card.id}
              type="button"
              onClick={() => handleFlip(card)}
              aria-label={isOpen ? card.label : 'Hidden memory card'}
              className={`aspect-square rounded-2xl border transition-all duration-200 flex flex-col items-center justify-center gap-1.5 cursor-pointer ${
                card.matched
                  ? 'bg-[var(--bg-sky)] border-[var(--accent-sky)]/50 text-[var(--accent-sky)]'
                  : isOpen
                    ? 'bg-[var(--bg-surface)] border-[var(--accent-primary)] text-[var(--accent-primary)]'
                    : 'bg-[var(--bg-subtle)] border-[var(--border-hairline)] hover:border-[var(--accent-primary)]/60 text-[var(--text-muted)]'
              }`}
            >
              {isOpen ? (
                <>
                  <IconComp className="w-6 h-6" />
                  <span className="text-[10px] font-medium truncate max-w-[90%]">{card.label}</span>
                </>
              ) : (
                <span className="w-3 h-3 rounded-full bg-[var(--accent-primary)]/25" />
              )}
            </button>
          );
        })}
      </div>
    </div>
  );
};

/* ==================== GAME 3: COLOR HARMONY ==================== */
interface HarmonyRound {
  targetHsl: string;
  options: { hsl: string; isTarget: boolean }[];
  paletteName: string;
}

const PALETTE_NAMES = [
  'Lavender Mist',
  'Sky Horizon',
  'Soft Sage',
  'Warm Cream',
  'Periwinkle Dusk',
  'Rose Quartz',
];

function buildHarmonyRound(roundNumber: number): HarmonyRound {
  const hue = Math.floor(Math.random() * 360);
  const sat = 42 + Math.floor(Math.random() * 28);
  const light = 64 + Math.floor(Math.random() * 14);
  const targetHsl = `hsl(${hue}, ${sat}%, ${light}%)`;

  const spread = Math.max(8, 22 - Math.min(12, roundNumber));
  const offsets = [
    { dh: spread, ds: 0, dl: 3 },
    { dh: -spread, ds: 4, dl: -3 },
    { dh: Math.round(spread * 0.7), ds: -10, dl: 6 },
    { dh: -Math.round(spread * 0.7), ds: 8, dl: -6 },
    { dh: 0, ds: -14, dl: 8 },
  ];

  const options = [
    { hsl: targetHsl, isTarget: true },
    ...offsets.map((o) => ({
      hsl: `hsl(${(hue + o.dh + 360) % 360}, ${Math.max(20, Math.min(85, sat + o.ds))}%, ${Math.max(40, Math.min(88, light + o.dl))}%)`,
      isTarget: false,
    })),
  ];

  for (let i = options.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [options[i], options[j]] = [options[j], options[i]];
  }

  return {
    targetHsl,
    options,
    paletteName: PALETTE_NAMES[roundNumber % PALETTE_NAMES.length],
  };
}

const ColorHarmonyGame: React.FC = () => {
  const [roundNum, setRoundNum] = useState(1);
  const [score, setScore] = useState(0);
  const [round, setRound] = useState<HarmonyRound>(() => buildHarmonyRound(1));
  const [feedback, setFeedback] = useState<string | null>(null);

  const handlePick = (isTarget: boolean) => {
    if (isTarget) {
      playGentleChime();
      setScore((s) => s + 10);
      setFeedback('Exact harmonic match! +10 points');
      window.setTimeout(() => {
        const nextRound = roundNum + 1;
        setRoundNum(nextRound);
        setRound(buildHarmonyRound(nextRound));
        setFeedback(null);
      }, 650);
    } else {
      playSoftPop(-2);
      setFeedback('Close tone—try another swatch in the palette.');
    }
  };

  const handleRestart = () => {
    setRoundNum(1);
    setScore(0);
    setFeedback(null);
    setRound(buildHarmonyRound(1));
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-semibold text-[var(--text-primary)]">Color Harmony</h2>
          <p className="text-xs text-[var(--text-muted)]">
            Match the exact target shade from the calm pastel palette
          </p>
        </div>
        <div className="flex items-center gap-4">
          <span className="font-mono-nums text-xs text-[var(--text-secondary)]">
            Round <strong className="text-[var(--text-primary)]">{roundNum}</strong>
          </span>
          <span className="font-mono-nums text-xs text-[var(--text-secondary)]">
            Score <strong className="text-[var(--text-primary)]">{score}</strong>
          </span>
          <button
            type="button"
            onClick={handleRestart}
            className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl border border-[var(--border-hairline)] text-xs font-medium text-[var(--text-secondary)] hover:bg-[var(--bg-subtle)]"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Restart</span>
          </button>
        </div>
      </div>

      <div className="max-w-lg mx-auto space-y-5 py-2">
        <div className="rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-canvas)] p-5 flex items-center gap-5">
          <div
            className="w-24 h-24 rounded-2xl border border-black/10 shrink-0 shadow-xs"
            style={{ backgroundColor: round.targetHsl }}
          />
          <div>
            <p className="text-xs text-[var(--text-muted)]">Target Tone · {round.paletteName}</p>
            <p className="text-base font-semibold text-[var(--text-primary)] mt-1">
              Find this exact color below
            </p>
            {feedback && (
              <p className="text-xs font-medium text-[var(--accent-primary)] mt-2">{feedback}</p>
            )}
          </div>
        </div>

        <div className="grid grid-cols-3 gap-3">
          {round.options.map((opt, idx) => (
            <button
              key={idx}
              type="button"
              onClick={() => handlePick(opt.isTarget)}
              aria-label={`Color option ${idx + 1}`}
              style={{ backgroundColor: opt.hsl }}
              className="h-24 rounded-2xl border border-black/10 hover:scale-[1.03] active:scale-95 transition-transform cursor-pointer shadow-xs"
            />
          ))}
        </div>
      </div>
    </div>
  );
};

/* ==================== GAME 4: CAMPUS RUNNER (SUBWAY SURFERS STYLE) ==================== */
interface RunnerEntity {
  id: number;
  lane: 0 | 1 | 2;
  z: number; // 0 (horizon) -> 1 (player plane)
  kind: 'barrier' | 'tall_locker' | 'star';
  collected?: boolean;
}

const CampusRunnerGame: React.FC = () => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [status, setStatus] = useState<'ready' | 'playing' | 'paused' | 'gameover'>('ready');
  const [score, setScore] = useState(0);
  const [stars, setStars] = useState(0);
  const [bestScore, setBestScore] = useState(() => {
    try {
      return Number(localStorage.getItem('brainbreeze_runner_best') || '0');
    } catch {
      return 0;
    }
  });

  const gameRef = useRef({
    lane: 1 as 0 | 1 | 2,
    visualLane: 1,
    jumpY: 0,
    jumpVel: 0,
    isJumping: false,
    speed: 0.011,
    distance: 0,
    stars: 0,
    spawnTimer: 0,
    nextId: 1,
    entities: [] as RunnerEntity[],
    status: 'ready' as 'ready' | 'playing' | 'paused' | 'gameover',
  });

  const touchStartRef = useRef<{ x: number; y: number } | null>(null);

  const resetAndStart = useCallback(() => {
    gameRef.current = {
      lane: 1,
      visualLane: 1,
      jumpY: 0,
      jumpVel: 0,
      isJumping: false,
      speed: 0.011,
      distance: 0,
      stars: 0,
      spawnTimer: 0.35,
      nextId: 1,
      entities: [],
      status: 'playing',
    };
    setScore(0);
    setStars(0);
    setStatus('playing');
    playSoftPop(2);
  }, []);

  const moveLane = useCallback((dir: -1 | 1) => {
    if (gameRef.current.status !== 'playing') return;
    const next = Math.max(0, Math.min(2, gameRef.current.lane + dir)) as 0 | 1 | 2;
    if (next !== gameRef.current.lane) {
      gameRef.current.lane = next;
      playSoftPop(dir);
    }
  }, []);

  const triggerJump = useCallback(() => {
    if (gameRef.current.status !== 'playing') return;
    if (!gameRef.current.isJumping) {
      gameRef.current.isJumping = true;
      gameRef.current.jumpVel = 0.058;
      playSoftPop(3);
    }
  }, []);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (gameRef.current.status !== 'playing') return;
      if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') {
        e.preventDefault();
        moveLane(-1);
      } else if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') {
        e.preventDefault();
        moveLane(1);
      } else if (e.key === 'ArrowUp' || e.key === 'w' || e.key === 'W' || e.key === ' ') {
        e.preventDefault();
        triggerJump();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [moveLane, triggerJump]);

  useEffect(() => {
    let rafId: number;
    let lastTime = performance.now();

    const getPalette = () => {
      const styles = getComputedStyle(document.documentElement);
      const isDark = document.documentElement.classList.contains('dark');
      return {
        bgTop: styles.getPropertyValue('--bg-sky').trim() || '#EFF6FF',
        bgBottom: styles.getPropertyValue('--bg-subtle').trim() || '#F3EFFA',
        accent: styles.getPropertyValue('--accent-primary').trim() || '#6D5BD0',
        text: styles.getPropertyValue('--text-primary').trim() || '#1F1B2E',
        track: isDark ? '#232033' : '#EDE9F8',
        rail: isDark ? '#4B4470' : '#C4B5FD',
        barrier: '#E11D48',
        tallLocker: '#7C3AED',
        star: '#F59E0B',
      };
    };

    const loop = (now: number) => {
      const dt = Math.min(0.05, (now - lastTime) / 1000);
      lastTime = now;

      const g = gameRef.current;
      const canvas = canvasRef.current;
      if (canvas) {
        const ctx = canvas.getContext('2d');
        if (ctx) {
          const W = canvas.width;
          const H = canvas.height;
          const pal = getPalette();

          if (g.status === 'playing') {
            g.distance += dt * 18;
            g.speed = Math.min(0.023, 0.011 + g.distance * 0.000018);
            g.visualLane += (g.lane - g.visualLane) * Math.min(1, dt * 15);

            // Jump physics
            if (g.isJumping) {
              g.jumpY += g.jumpVel;
              g.jumpVel -= 0.0034;
              if (g.jumpY <= 0) {
                g.jumpY = 0;
                g.jumpVel = 0;
                g.isJumping = false;
              }
            }

            // Spawn waves
            g.spawnTimer -= dt;
            if (g.spawnTimer <= 0) {
              const lane = Math.floor(Math.random() * 3) as 0 | 1 | 2;
              const roll = Math.random();
              const kind: RunnerEntity['kind'] =
                roll < 0.45 ? 'star' : roll < 0.8 ? 'barrier' : 'tall_locker';
              g.entities.push({ id: g.nextId++, lane, z: 0.02, kind });

              // Occasionally add a bonus star in another lane
              if (kind !== 'star' && Math.random() < 0.55) {
                const otherLane = ((lane + (Math.random() < 0.5 ? 1 : 2)) % 3) as 0 | 1 | 2;
                g.entities.push({ id: g.nextId++, lane: otherLane, z: 0.02, kind: 'star' });
              }
              g.spawnTimer = Math.max(0.45, 0.95 - g.distance * 0.0006);
            }

            // Advance entities & check collisions
            const nextEntities: RunnerEntity[] = [];
            for (const ent of g.entities) {
              ent.z += g.speed * (dt * 60);

              if (ent.z >= 0.84 && ent.z <= 0.96 && !ent.collected) {
                const sameLane = Math.abs(g.visualLane - ent.lane) < 0.42;
                if (sameLane) {
                  if (ent.kind === 'star') {
                    ent.collected = true;
                    g.stars += 1;
                    setStars(g.stars);
                    playSoftPop(4);
                  } else if (ent.kind === 'barrier' && g.jumpY > 0.28) {
                    // Cleared low barrier by jumping!
                  } else {
                    g.status = 'gameover';
                    setStatus('gameover');
                    const finalScore = Math.floor(g.distance) + g.stars * 15;
                    setScore(finalScore);
                    setBestScore((prev) => {
                      const nextBest = Math.max(prev, finalScore);
                      try {
                        localStorage.setItem('brainbreeze_runner_best', String(nextBest));
                      } catch {
                        // Ignore
                      }
                      return nextBest;
                    });
                    playSoftPop(-3);
                  }
                }
              }

              if (ent.z < 1.08 && !ent.collected) {
                nextEntities.push(ent);
              }
            }
            g.entities = nextEntities;

            if (g.status === 'playing') {
              setScore(Math.floor(g.distance) + g.stars * 15);
            }
          }

          // Render Scene
          const horizonY = H * 0.24;
          const skyGrad = ctx.createLinearGradient(0, 0, 0, horizonY);
          skyGrad.addColorStop(0, pal.bgTop);
          skyGrad.addColorStop(1, pal.bgBottom);
          ctx.fillStyle = skyGrad;
          ctx.fillRect(0, 0, W, horizonY);

          // Ground
          ctx.fillStyle = pal.bgBottom;
          ctx.fillRect(0, horizonY, W, H - horizonY);

          // Perspective 3-lane track trapezoid
          const topHalfW = W * 0.14;
          const botHalfW = W * 0.44;
          const cx = W / 2;

          ctx.fillStyle = pal.track;
          ctx.beginPath();
          ctx.moveTo(cx - topHalfW, horizonY);
          ctx.lineTo(cx + topHalfW, horizonY);
          ctx.lineTo(cx + botHalfW, H);
          ctx.lineTo(cx - botHalfW, H);
          ctx.closePath();
          ctx.fill();

          // Lane dividers
          ctx.strokeStyle = pal.rail;
          ctx.lineWidth = 2;
          [-1, -1 / 3, 1 / 3, 1].forEach((ratio) => {
            ctx.beginPath();
            ctx.moveTo(cx + topHalfW * ratio, horizonY);
            ctx.lineTo(cx + botHalfW * ratio, H);
            ctx.stroke();
          });

          // Animated sleeper ties for speed illusion
          const tieOffset = (g.distance * 0.08) % 1;
          ctx.strokeStyle = pal.rail;
          ctx.globalAlpha = 0.28;
          for (let i = 0; i < 8; i++) {
            const z = ((i + tieOffset) / 8) ** 1.6;
            const y = horizonY + z * (H - horizonY);
            const hw = topHalfW + z * (botHalfW - topHalfW);
            ctx.beginPath();
            ctx.moveTo(cx - hw, y);
            ctx.lineTo(cx + hw, y);
            ctx.stroke();
          }
          ctx.globalAlpha = 1;

          // Helper for lane X at depth z
          const laneCenterX = (laneVal: number, z: number) => {
            const hw = topHalfW + z * (botHalfW - topHalfW);
            const laneOffset = (laneVal - 1) * ((hw * 2) / 3);
            return cx + laneOffset;
          };

          // Sort entities far-to-near
          const sorted = [...g.entities].sort((a, b) => a.z - b.z);
          for (const ent of sorted) {
            const scale = 0.25 + ent.z * 0.95;
            const x = laneCenterX(ent.lane, ent.z);
            const y = horizonY + ent.z * (H - horizonY);

            if (ent.kind === 'star') {
              const r = 13 * scale;
              ctx.fillStyle = pal.star;
              ctx.beginPath();
              ctx.arc(x, y - r * 1.4, r, 0, Math.PI * 2);
              ctx.fill();
              ctx.fillStyle = '#FFFFFF';
              ctx.beginPath();
              ctx.arc(x - r * 0.28, y - r * 1.65, r * 0.28, 0, Math.PI * 2);
              ctx.fill();
            } else if (ent.kind === 'barrier') {
              const bw = 64 * scale;
              const bh = 28 * scale;
              ctx.fillStyle = pal.barrier;
              ctx.fillRect(x - bw / 2, y - bh, bw, bh);
              ctx.fillStyle = '#FFFFFF';
              ctx.globalAlpha = 0.4;
              ctx.fillRect(x - bw / 2 + 4 * scale, y - bh + 5 * scale, bw - 8 * scale, 5 * scale);
              ctx.globalAlpha = 1;
            } else {
              const lw = 56 * scale;
              const lh = 68 * scale;
              ctx.fillStyle = pal.tallLocker;
              ctx.fillRect(x - lw / 2, y - lh, lw, lh);
              ctx.strokeStyle = '#FFFFFF';
              ctx.globalAlpha = 0.35;
              ctx.strokeRect(x - lw / 2 + 4 * scale, y - lh + 4 * scale, lw - 8 * scale, lh - 8 * scale);
              ctx.globalAlpha = 1;
            }
          }

          // Player Runner
          const pz = 0.9;
          const px = laneCenterX(g.visualLane, pz);
          const groundY = horizonY + pz * (H - horizonY);
          const py = groundY - g.jumpY * 145;

          // Shadow
          ctx.fillStyle = 'rgba(0,0,0,0.18)';
          ctx.beginPath();
          const shadowScale = Math.max(0.45, 1 - g.jumpY * 0.7);
          ctx.ellipse(px, groundY + 4, 22 * shadowScale, 7 * shadowScale, 0, 0, Math.PI * 2);
          ctx.fill();

          // Runner Body (Backpack Student)
          ctx.fillStyle = pal.accent;
          ctx.beginPath();
          ctx.roundRect(px - 16, py - 44, 32, 34, 8);
          ctx.fill();

          // Head
          ctx.fillStyle = pal.text;
          ctx.beginPath();
          ctx.arc(px, py - 54, 11, 0, Math.PI * 2);
          ctx.fill();

          // Stride legs
          const stride = g.status === 'playing' && !g.isJumping ? Math.sin(now * 0.018) * 6 : 0;
          ctx.strokeStyle = pal.text;
          ctx.lineWidth = 5;
          ctx.lineCap = 'round';
          ctx.beginPath();
          ctx.moveTo(px - 7, py - 10);
          ctx.lineTo(px - 7, py + stride);
          ctx.moveTo(px + 7, py - 10);
          ctx.lineTo(px + 7, py - stride);
          ctx.stroke();
        }
      }

      rafId = window.requestAnimationFrame(loop);
    };

    rafId = window.requestAnimationFrame(loop);
    return () => window.cancelAnimationFrame(rafId);
  }, []);

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-semibold text-[var(--text-primary)]">Campus Runner</h2>
          <p className="text-xs text-[var(--text-muted)]">
            Dodge library stacks, jump low barriers (Space / Up), and collect stars (Left / Right or A / D)
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-4">
          <span className="font-mono-nums text-xs text-[var(--text-secondary)]">
            Score <strong className="text-[var(--text-primary)]">{score}</strong>
          </span>
          <span className="font-mono-nums text-xs text-[var(--text-secondary)]">
            Stars <strong className="text-[var(--text-primary)]">{stars}</strong>
          </span>
          <span className="font-mono-nums text-xs text-[var(--text-secondary)]">
            Best <strong className="text-[var(--text-primary)]">{bestScore}</strong>
          </span>
          {status === 'playing' ? (
            <button
              type="button"
              onClick={() => {
                gameRef.current.status = 'paused';
                setStatus('paused');
              }}
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl border border-[var(--border-hairline)] text-xs font-medium text-[var(--text-secondary)] hover:bg-[var(--bg-subtle)]"
            >
              <Pause className="w-3.5 h-3.5" />
              <span>Pause</span>
            </button>
          ) : status === 'paused' ? (
            <button
              type="button"
              onClick={() => {
                gameRef.current.status = 'playing';
                setStatus('playing');
              }}
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-[var(--accent-primary)] text-white text-xs font-medium"
            >
              <Play className="w-3.5 h-3.5" />
              <span>Resume</span>
            </button>
          ) : null}
          <button
            type="button"
            onClick={resetAndStart}
            className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl border border-[var(--border-hairline)] text-xs font-medium text-[var(--text-secondary)] hover:bg-[var(--bg-subtle)]"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Restart</span>
          </button>
        </div>
      </div>

      <div className="relative rounded-2xl border border-[var(--border-hairline)] overflow-hidden bg-[var(--bg-canvas)]">
        <canvas
          ref={canvasRef}
          width={760}
          height={360}
          onTouchStart={(e) => {
            const t = e.touches[0];
            touchStartRef.current = { x: t.clientX, y: t.clientY };
          }}
          onTouchEnd={(e) => {
            if (!touchStartRef.current) return;
            const t = e.changedTouches[0];
            const dx = t.clientX - touchStartRef.current.x;
            const dy = t.clientY - touchStartRef.current.y;
            if (Math.abs(dx) > Math.abs(dy) && Math.abs(dx) > 24) {
              moveLane(dx > 0 ? 1 : -1);
            } else if (dy < -24) {
              triggerJump();
            }
            touchStartRef.current = null;
          }}
          className="w-full h-[320px] sm:h-[360px] block object-cover"
        />

        {(status === 'ready' || status === 'gameover' || status === 'paused') && (
          <div className="absolute inset-0 bg-black/35 backdrop-blur-xs flex items-center justify-center p-4">
            <div className="rounded-2xl bg-[var(--bg-surface)] border border-[var(--border-hairline)] p-6 text-center max-w-sm space-y-4 shadow-lg">
              <h3 className="text-lg font-semibold text-[var(--text-primary)]">
                {status === 'ready'
                  ? 'Ready for Campus Runner?'
                  : status === 'paused'
                    ? 'Game Paused'
                    : 'Nice Run!'}
              </h3>
              <p className="text-xs text-[var(--text-secondary)] leading-relaxed">
                {status === 'gameover'
                  ? `You scored ${score} points and collected ${stars} stars.`
                  : 'Use Left / Right arrows (or A / D) to switch lanes, and Space or Up arrow to jump over low barriers.'}
              </p>
              <button
                type="button"
                onClick={
                  status === 'paused'
                    ? () => {
                        gameRef.current.status = 'playing';
                        setStatus('playing');
                      }
                    : resetAndStart
                }
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[var(--accent-primary)] hover:bg-[var(--accent-primary-hover)] text-white text-sm font-medium"
              >
                <Play className="w-4 h-4" />
                <span>
                  {status === 'ready'
                    ? 'Start Run'
                    : status === 'paused'
                      ? 'Resume'
                      : 'Play Again'}
                </span>
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Touch / Click Controls for Mobile & Mouse */}
      <div className="flex items-center justify-center gap-3">
        <button
          type="button"
          onClick={() => moveLane(-1)}
          className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-canvas)] hover:bg-[var(--bg-subtle)] text-xs font-medium text-[var(--text-primary)]"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Left</span>
        </button>
        <button
          type="button"
          onClick={triggerJump}
          className="inline-flex items-center gap-1.5 px-6 py-2.5 rounded-xl bg-[var(--accent-primary)] text-white text-xs font-medium hover:bg-[var(--accent-primary-hover)]"
        >
          <ArrowUp className="w-4 h-4" />
          <span>Jump</span>
        </button>
        <button
          type="button"
          onClick={() => moveLane(1)}
          className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-canvas)] hover:bg-[var(--bg-subtle)] text-xs font-medium text-[var(--text-primary)]"
        >
          <span>Right</span>
          <ArrowRight className="w-4 h-4" />
        </button>
      </div>
    </div>
  );
};

/* ==================== GAME 5: SPEED TYPE (FAST KEYBOARD WRITING) ==================== */
const TYPING_PASSAGES = [
  'Consistent daily study sessions beat all-night cramming because spaced repetition strengthens long-term recall.',
  'Good code reads like clear prose: pick meaningful variable names, keep functions focused, and test edge cases early.',
  'Take a five-minute break every twenty-five minutes to stretch your shoulders, drink water, and reset your attention.',
  'Algorithms describe clear step-by-step recipes for solving problems efficiently even as your dataset grows large.',
  'Organizing upcoming deadlines into small thirty-minute subtasks turns an overwhelming project into steady progress.',
];

const SpeedTypeGame: React.FC = () => {
  const [passageIdx, setPassageIdx] = useState(0);
  const [typed, setTyped] = useState('');
  const [startTime, setStartTime] = useState<number | null>(null);
  const [elapsedSec, setElapsedSec] = useState(0);
  const [finished, setFinished] = useState(false);
  const [bestWpm, setBestWpm] = useState(() => {
    try {
      return Number(localStorage.getItem('brainbreeze_wpm_best') || '0');
    } catch {
      return 0;
    }
  });
  const inputRef = useRef<HTMLInputElement | null>(null);

  const target = TYPING_PASSAGES[passageIdx];

  useEffect(() => {
    if (!startTime || finished) return;
    const id = window.setInterval(() => {
      setElapsedSec((Date.now() - startTime) / 1000);
    }, 100);
    return () => window.clearInterval(id);
  }, [startTime, finished]);

  let correctChars = 0;
  for (let i = 0; i < typed.length; i++) {
    if (typed[i] === target[i]) correctChars++;
  }

  const accuracy = typed.length > 0 ? Math.round((correctChars / typed.length) * 100) : 100;
  const minutesElapsed = Math.max(elapsedSec / 60, 0.02);
  const wpm = startTime ? Math.round(correctChars / 5 / minutesElapsed) : 0;

  const handleChange = (val: string) => {
    if (finished) return;
    if (!startTime && val.length > 0) {
      setStartTime(Date.now());
    }
    const clamped = val.slice(0, target.length);
    setTyped(clamped);

    if (clamped.length === target.length) {
      const totalSec = startTime ? Math.max(1, (Date.now() - startTime) / 1000) : 1;
      setElapsedSec(totalSec);
      setFinished(true);
      playGentleChime();
      const finalCorrect = clamped.split('').filter((ch, i) => ch === target[i]).length;
      const finalWpm = Math.round(finalCorrect / 5 / (totalSec / 60));
      setBestWpm((prev) => {
        const nextBest = Math.max(prev, finalWpm);
        try {
          localStorage.setItem('brainbreeze_wpm_best', String(nextBest));
        } catch {
          // Ignore
        }
        return nextBest;
      });
    }
  };

  const resetTyping = (nextIdx = passageIdx) => {
    setPassageIdx(nextIdx);
    setTyped('');
    setStartTime(null);
    setElapsedSec(0);
    setFinished(false);
    window.setTimeout(() => inputRef.current?.focus(), 20);
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-semibold text-[var(--text-primary)]">Speed Type Sprint</h2>
          <p className="text-xs text-[var(--text-muted)]">
            Start typing below to test your keyboard speed and accuracy
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-4">
          <span className="font-mono-nums text-xs text-[var(--text-secondary)]">
            WPM <strong className="text-[var(--text-primary)]">{wpm}</strong>
          </span>
          <span className="font-mono-nums text-xs text-[var(--text-secondary)]">
            Accuracy <strong className="text-[var(--text-primary)]">{accuracy}%</strong>
          </span>
          <span className="font-mono-nums text-xs text-[var(--text-secondary)]">
            Best <strong className="text-[var(--text-primary)]">{bestWpm} WPM</strong>
          </span>
          <button
            type="button"
            onClick={() => resetTyping((passageIdx + 1) % TYPING_PASSAGES.length)}
            className="px-3.5 py-1.5 rounded-xl border border-[var(--border-hairline)] text-xs font-medium text-[var(--text-secondary)] hover:bg-[var(--bg-subtle)]"
          >
            New Passage
          </button>
          <button
            type="button"
            onClick={() => resetTyping(passageIdx)}
            className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl border border-[var(--border-hairline)] text-xs font-medium text-[var(--text-secondary)] hover:bg-[var(--bg-subtle)]"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Restart</span>
          </button>
        </div>
      </div>

      {/* Passage Display */}
      <div
        onClick={() => inputRef.current?.focus()}
        className="rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-canvas)] p-6 font-mono text-base sm:text-lg leading-relaxed tracking-wide cursor-text select-none"
      >
        {target.split('').map((char, idx) => {
          const isTyped = idx < typed.length;
          const isCurrent = idx === typed.length && !finished;
          const isCorrect = isTyped && typed[idx] === char;
          const isWrong = isTyped && typed[idx] !== char;
          return (
            <span
              key={idx}
              className={
                isCurrent
                  ? 'underline decoration-2 decoration-[var(--accent-primary)] underline-offset-4 bg-[var(--accent-soft)] text-[var(--text-primary)]'
                  : isCorrect
                    ? 'text-emerald-600 dark:text-emerald-400'
                    : isWrong
                      ? 'bg-rose-500/20 text-rose-600 dark:text-rose-400 underline decoration-rose-500'
                      : 'text-[var(--text-muted)]'
              }
            >
              {char}
            </span>
          );
        })}
      </div>

      <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
        <div className="relative flex-1">
          <Keyboard className="w-4 h-4 text-[var(--text-muted)] absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            ref={inputRef}
            type="text"
            value={typed}
            onChange={(e) => handleChange(e.target.value)}
            disabled={finished}
            placeholder="Click here and type the passage above..."
            autoComplete="off"
            autoCapitalize="off"
            spellCheck={false}
            className="w-full pl-10 pr-4 py-3 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] text-sm font-mono text-[var(--text-primary)] focus:outline-none focus:ring-2 focus:ring-[var(--accent-primary)]/40"
          />
        </div>
        <span className="font-mono-nums text-xs text-[var(--text-muted)] whitespace-nowrap px-2">
          {typed.length}/{target.length} chars · {elapsedSec.toFixed(1)}s
        </span>
      </div>

      {finished && (
        <div className="p-4 rounded-xl bg-[var(--bg-sky)] border border-[var(--border-hairline)] flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2 text-sm text-[var(--text-primary)]">
            <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
            <span>
              Completed in <strong>{elapsedSec.toFixed(1)}s</strong> at{' '}
              <strong className="font-mono-nums">{wpm} WPM</strong> with{' '}
              <strong className="font-mono-nums">{accuracy}%</strong> accuracy!
            </span>
          </div>
          <button
            type="button"
            onClick={() => resetTyping((passageIdx + 1) % TYPING_PASSAGES.length)}
            className="px-4 py-1.5 rounded-xl bg-[var(--accent-primary)] text-white text-xs font-medium hover:bg-[var(--accent-primary-hover)]"
          >
            Next Passage
          </button>
        </div>
      )}
    </div>
  );
};

/* ==================== GAME 6: SCENIC CRUISE (HIGHWAY TRAFFIC & RASH DRIVING) ==================== */
interface ScenicOrb {
  id: number;
  z: number; // 0 (horizon) -> 1 (car)
  offset: number; // -0.75 to 0.75 across road width
  collected?: boolean;
}

interface TrafficCar {
  id: number;
  lane: 0 | 1 | 2;
  z: number; // 0 (horizon) -> 1.1 (past player)
  ownSpeed: number; // lane traffic speed
  kind: 'sedan' | 'suv' | 'sports';
  color: string;
  roofColor: string;
  passedChecked?: boolean;
  collided?: boolean;
}

const TRAFFIC_PALETTE: Array<{
  kind: TrafficCar['kind'];
  color: string;
  roofColor: string;
  speedRange: [number, number];
}> = [
  { kind: 'sedan', color: '#38BDF8', roofColor: '#BAE6FD', speedRange: [0.16, 0.28] },
  { kind: 'suv', color: '#FB7185', roofColor: '#FECDD3', speedRange: [0.1, 0.2] },
  { kind: 'sports', color: '#FBBF24', roofColor: '#FEF08A', speedRange: [0.24, 0.36] },
  { kind: 'sedan', color: '#34D399', roofColor: '#A7F3D0', speedRange: [0.15, 0.26] },
  { kind: 'suv', color: '#F97316', roofColor: '#FED7AA', speedRange: [0.11, 0.22] },
];

const LANE_OFFSETS = [-0.62, 0, 0.62] as const;
const CRUISE_BEST_KEY = 'brainbreeze_cruise_best';

const CarCruiseGame: React.FC = () => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [cruising, setCruising] = useState(true);
  const [gameOver, setGameOver] = useState(false);
  const [distanceKm, setDistanceKm] = useState(0);
  const [score, setScore] = useState(0);
  const [bestScore, setBestScore] = useState<number>(() => {
    try {
      const saved = localStorage.getItem(CRUISE_BEST_KEY);
      return saved ? Number(saved) || 0 : 0;
    } catch {
      return 0;
    }
  });
  const [overtakes, setOvertakes] = useState(0);
  const [lives, setLives] = useState(3);
  const [speedKmh, setSpeedKmh] = useState(98);

  const keysRef = useRef({ left: false, right: false, up: false, down: false });
  const cruiseRef = useRef({
    carX: 0, // -0.95 to 0.95 across road
    steerTilt: 0,
    speed: 0.62, // 0.28 (~69 km/h) to 1.45 (~168 km/h)
    distance: 0,
    score: 0,
    overtakes: 0,
    lives: 3,
    invulnTimer: 0,
    shakeTimer: 0,
    bannerText: '',
    bannerTone: 'bonus' as 'bonus' | 'hit',
    bannerTimer: 0,
    curvePhase: 0,
    orbTimer: 0.9,
    trafficTimer: 0.75,
    nextId: 1,
    checkpoints: [] as ScenicOrb[],
    traffic: [] as TrafficCar[],
    cruising: true,
    gameOver: false,
  });

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA') return;

      if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') {
        if (e.key === 'ArrowLeft') e.preventDefault();
        keysRef.current.left = true;
      } else if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') {
        if (e.key === 'ArrowRight') e.preventDefault();
        keysRef.current.right = true;
      } else if (e.key === 'ArrowUp' || e.key === 'w' || e.key === 'W') {
        if (e.key === 'ArrowUp') e.preventDefault();
        keysRef.current.up = true;
      } else if (e.key === 'ArrowDown' || e.key === 's' || e.key === 'S') {
        if (e.key === 'ArrowDown') e.preventDefault();
        keysRef.current.down = true;
      }
    };
    const onKeyUp = (e: KeyboardEvent) => {
      if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') {
        keysRef.current.left = false;
      } else if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') {
        keysRef.current.right = false;
      } else if (e.key === 'ArrowUp' || e.key === 'w' || e.key === 'W') {
        keysRef.current.up = false;
      } else if (e.key === 'ArrowDown' || e.key === 's' || e.key === 'S') {
        keysRef.current.down = false;
      }
    };
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
    };
  }, []);

  const handleRestart = () => {
    cruiseRef.current = {
      carX: 0,
      steerTilt: 0,
      speed: 0.62,
      distance: 0,
      score: 0,
      overtakes: 0,
      lives: 3,
      invulnTimer: 0,
      shakeTimer: 0,
      bannerText: '',
      bannerTone: 'bonus',
      bannerTimer: 0,
      curvePhase: 0,
      orbTimer: 0.8,
      trafficTimer: 0.55,
      nextId: 1,
      checkpoints: [],
      traffic: [],
      cruising: true,
      gameOver: false,
    };
    setCruising(true);
    setGameOver(false);
    setDistanceKm(0);
    setScore(0);
    setOvertakes(0);
    setLives(3);
    setSpeedKmh(98);
  };

  const toggleCruising = () => {
    if (cruiseRef.current.gameOver) {
      handleRestart();
      return;
    }
    const next = !cruiseRef.current.cruising;
    cruiseRef.current.cruising = next;
    setCruising(next);
  };

  useEffect(() => {
    let rafId: number;
    let lastTime = performance.now();

    const loop = (now: number) => {
      const dt = Math.min(0.05, (now - lastTime) / 1000);
      lastTime = now;

      const c = cruiseRef.current;
      const k = keysRef.current;
      const canvas = canvasRef.current;

      if (c.cruising && !c.gameOver) {
        let steerInput = 0;
        if (k.left) steerInput -= 1;
        if (k.right) steerInput += 1;

        c.carX += steerInput * dt * 2.05;
        c.steerTilt += (steerInput * 0.14 - c.steerTilt) * Math.min(1, dt * 12);

        if (k.up) c.speed = Math.min(1.45, c.speed + dt * 0.68);
        else if (k.down) c.speed = Math.max(0.28, c.speed - dt * 0.85);
        else if (c.speed > 0.68) c.speed = Math.max(0.68, c.speed - dt * 0.08);

        // Subtle road curve feel
        c.curvePhase += dt * c.speed * 1.35;
        const curveAmount = Math.sin(c.curvePhase * 0.5) * 0.35;
        c.carX -= curveAmount * dt * 0.18;

        // Guardrail shoulder limit
        if (c.carX < -0.96) c.carX = -0.96;
        if (c.carX > 0.96) c.carX = 0.96;

        if (c.invulnTimer > 0) c.invulnTimer = Math.max(0, c.invulnTimer - dt);
        if (c.shakeTimer > 0) c.shakeTimer = Math.max(0, c.shakeTimer - dt);
        if (c.bannerTimer > 0) c.bannerTimer = Math.max(0, c.bannerTimer - dt);

        const prevDist = c.distance;
        c.distance += dt * c.speed * 1.8;
        if (Math.floor(c.distance * 10) > Math.floor(prevDist * 10)) {
          c.score += c.speed >= 1.0 ? 4 : 2;
          setScore(c.score);
        }

        const currentKmh = Math.round(45 + c.speed * 85);
        setDistanceKm(Number(c.distance.toFixed(1)));
        setSpeedKmh(currentKmh);

        // Spawn collectible orbs
        c.orbTimer -= dt * Math.max(0.5, c.speed);
        if (c.orbTimer <= 0) {
          const orbLane = Math.floor(Math.random() * 3) as 0 | 1 | 2;
          c.checkpoints.push({
            id: c.nextId++,
            z: 0.02,
            offset: LANE_OFFSETS[orbLane],
          });
          c.orbTimer = 1.2 + Math.random() * 0.8;
        }

        // Spawn highway traffic ensuring at least one passable lane near horizon
        c.trafficTimer -= dt * Math.max(0.55, c.speed * 1.15);
        if (c.trafficTimer <= 0) {
          const blockedNearby = new Set(
            c.traffic.filter((car) => car.z < 0.32).map((car) => car.lane)
          );
          const candidateLanes = ([0, 1, 2] as const).filter((ln) => !blockedNearby.has(ln));
          if (candidateLanes.length > 0) {
            const lane = candidateLanes[Math.floor(Math.random() * candidateLanes.length)];
            const spec = TRAFFIC_PALETTE[Math.floor(Math.random() * TRAFFIC_PALETTE.length)];
            const ownSpeed =
              spec.speedRange[0] + Math.random() * (spec.speedRange[1] - spec.speedRange[0]);
            c.traffic.push({
              id: c.nextId++,
              lane,
              z: 0.02,
              ownSpeed,
              kind: spec.kind,
              color: spec.color,
              roofColor: spec.roofColor,
            });

            // Occasional double-car cluster when all 3 lanes were clear ahead (still leaves 1 lane open!)
            if (candidateLanes.length === 3 && Math.random() < 0.36) {
              const remaining = candidateLanes.filter((ln) => ln !== lane);
              const lane2 = remaining[Math.floor(Math.random() * remaining.length)];
              const spec2 = TRAFFIC_PALETTE[Math.floor(Math.random() * TRAFFIC_PALETTE.length)];
              c.traffic.push({
                id: c.nextId++,
                lane: lane2,
                z: 0.02,
                ownSpeed:
                  spec2.speedRange[0] + Math.random() * (spec2.speedRange[1] - spec2.speedRange[0]),
                kind: spec2.kind,
                color: spec2.color,
                roofColor: spec2.roofColor,
              });
            }
          }
          const densityScale = Math.max(0.42, 0.92 - c.distance * 0.012);
          c.trafficTimer = densityScale + Math.random() * 0.45;
        }

        // Update orbs
        const nextOrbs: ScenicOrb[] = [];
        for (const orb of c.checkpoints) {
          orb.z += dt * Math.max(0.25, c.speed * 0.85);
          if (orb.z >= 0.84 && orb.z <= 0.96 && !orb.collected) {
            if (Math.abs(c.carX - orb.offset) < 0.34) {
              orb.collected = true;
              c.score += 15;
              setScore(c.score);
              playGentleChime();
            }
          }
          if (orb.z < 1.06 && !orb.collected) {
            nextOrbs.push(orb);
          }
        }
        c.checkpoints = nextOrbs;

        // Update traffic cars, overtakes & collisions
        const nextTraffic: TrafficCar[] = [];
        for (const car of c.traffic) {
          const approachRate = Math.max(0.2, c.speed * 1.12 - car.ownSpeed);
          car.z += dt * approachRate;
          const carOffset = LANE_OFFSETS[car.lane];

          // Collision detection with player at carZ = 0.89
          if (
            !car.collided &&
            car.z >= 0.82 &&
            car.z <= 0.935 &&
            Math.abs(c.carX - carOffset) < 0.34
          ) {
            car.collided = true;
            car.passedChecked = true;
            if (c.invulnTimer <= 0) {
              c.lives -= 1;
              c.invulnTimer = 1.3;
              c.shakeTimer = 0.35;
              c.speed = Math.max(0.32, c.speed * 0.55);
              c.bannerText = c.lives > 0 ? 'BUMP! Watch Traffic' : 'CRASHED!';
              c.bannerTone = 'hit';
              c.bannerTimer = 1.1;
              setLives(c.lives);
              playSoftPop(-3);

              if (c.lives <= 0) {
                c.gameOver = true;
                c.cruising = false;
                setGameOver(true);
                setCruising(false);
                setBestScore((prev) => {
                  const nextBest = Math.max(prev, c.score);
                  try {
                    localStorage.setItem(CRUISE_BEST_KEY, String(nextBest));
                  } catch {
                    // ignore storage quota errors
                  }
                  return nextBest;
                });
              }
            }
          } else if (!car.passedChecked && !car.collided && car.z > 0.94) {
            car.passedChecked = true;
            const distFromPlayer = Math.abs(c.carX - carOffset);
            if (c.speed >= 0.72 && distFromPlayer < 0.8) {
              const rashBonus = c.speed >= 1.15 ? 40 : 25;
              c.score += rashBonus;
              c.overtakes += 1;
              c.bannerText =
                c.speed >= 1.15 ? `RASH OVERTAKE +${rashBonus}` : `CLOSE PASS +${rashBonus}`;
              c.bannerTone = 'bonus';
              c.bannerTimer = 0.9;
              setScore(c.score);
              setOvertakes(c.overtakes);
              playSoftPop(3);
            } else {
              c.score += 5;
              setScore(c.score);
            }
          }

          if (car.z < 1.12 && !car.collided) {
            nextTraffic.push(car);
          }
        }
        c.traffic = nextTraffic;
      }

      if (canvas) {
        const ctx = canvas.getContext('2d');
        if (ctx) {
          const W = canvas.width;
          const H = canvas.height;
          const horizonY = H * 0.36;
          const isDark = document.documentElement.classList.contains('dark');

          ctx.save();
          if (c.shakeTimer > 0) {
            const mag = (c.shakeTimer / 0.35) * 6;
            ctx.translate((Math.random() - 0.5) * mag, (Math.random() - 0.5) * mag);
          }

          // Sunset / Twilight Pastel Sky
          const skyGrad = ctx.createLinearGradient(0, 0, 0, horizonY);
          if (isDark) {
            skyGrad.addColorStop(0, '#1B1932');
            skyGrad.addColorStop(1, '#3B2F63');
          } else {
            skyGrad.addColorStop(0, '#C7D2FE');
            skyGrad.addColorStop(0.55, '#E9D5FF');
            skyGrad.addColorStop(1, '#FDE68A');
          }
          ctx.fillStyle = skyGrad;
          ctx.fillRect(0, 0, W, horizonY);

          // Sun / Moon glow on horizon
          const curveShift = Math.sin(c.curvePhase * 0.5) * 84;
          ctx.fillStyle = isDark ? 'rgba(224, 231, 255, 0.85)' : 'rgba(255, 247, 237, 0.9)';
          ctx.beginPath();
          ctx.arc(W / 2 + curveShift * 0.35, horizonY - 18, 36, 0, Math.PI * 2);
          ctx.fill();

          // Rolling hills silhouette
          ctx.fillStyle = isDark ? '#252140' : '#DDD6FE';
          ctx.beginPath();
          ctx.moveTo(0, horizonY);
          ctx.quadraticCurveTo(W * 0.25, horizonY - 26, W * 0.5, horizonY - 6);
          ctx.quadraticCurveTo(W * 0.78, horizonY - 30, W, horizonY);
          ctx.lineTo(W, horizonY);
          ctx.closePath();
          ctx.fill();

          // Meadow ground
          ctx.fillStyle = isDark ? '#1A242B' : '#DCFCE7';
          ctx.fillRect(0, horizonY, W, H - horizonY);

          // Winding 3-lane perspective highway
          const segments = 32;
          const topHalfW = W * 0.052;
          const botHalfW = W * 0.41;

          for (let i = 0; i < segments; i++) {
            const z0 = i / segments;
            const z1 = (i + 1) / segments;
            const y0 = horizonY + Math.pow(z0, 1.45) * (H - horizonY);
            const y1 = horizonY + Math.pow(z1, 1.45) * (H - horizonY);
            const cx0 = W / 2 + Math.pow(1 - z0, 1.5) * curveShift;
            const cx1 = W / 2 + Math.pow(1 - z1, 1.5) * curveShift;
            const hw0 = topHalfW + z0 * (botHalfW - topHalfW);
            const hw1 = topHalfW + z1 * (botHalfW - topHalfW);

            // Road surface
            ctx.fillStyle = isDark ? '#2E2B42' : '#475569';
            ctx.beginPath();
            ctx.moveTo(cx0 - hw0, y0);
            ctx.lineTo(cx0 + hw0, y0);
            ctx.lineTo(cx1 + hw1, y1);
            ctx.lineTo(cx1 - hw1, y1);
            ctx.closePath();
            ctx.fill();

            // Outer road edge strips
            ctx.strokeStyle = isDark ? 'rgba(167, 139, 250, 0.35)' : 'rgba(248, 250, 252, 0.55)';
            ctx.lineWidth = Math.max(1, z1 * 3);
            ctx.beginPath();
            ctx.moveTo(cx0 - hw0 * 0.96, y0);
            ctx.lineTo(cx1 - hw1 * 0.96, y1);
            ctx.moveTo(cx0 + hw0 * 0.96, y0);
            ctx.lineTo(cx1 + hw1 * 0.96, y1);
            ctx.stroke();

            // 3-lane dashed dividers (-0.31 and +0.31)
            const stripeTick = Math.floor((z0 * 10 - c.distance * 1.45) * 2) % 2 === 0;
            if (stripeTick) {
              ctx.strokeStyle = isDark ? '#A5B4FC' : '#F8FAFC';
              ctx.lineWidth = Math.max(1.2, z1 * 3.4);
              ctx.beginPath();
              ctx.moveTo(cx0 - hw0 * 0.31, y0);
              ctx.lineTo(cx1 - hw1 * 0.31, y1);
              ctx.moveTo(cx0 + hw0 * 0.31, y0);
              ctx.lineTo(cx1 + hw1 * 0.31, y1);
              ctx.stroke();

              // Roadside trees passing by
              if (i % 3 === 0) {
                const treeSize = 6 + z1 * 22;
                ctx.fillStyle = isDark ? '#312E59' : '#86EFAC';
                ctx.beginPath();
                ctx.arc(cx1 - hw1 - treeSize * 1.4, y1 - treeSize * 0.8, treeSize * 0.7, 0, Math.PI * 2);
                ctx.arc(cx1 + hw1 + treeSize * 1.4, y1 - treeSize * 0.8, treeSize * 0.7, 0, Math.PI * 2);
                ctx.fill();
              }
            }
          }

          // Collectibles (Glowing Sunset Orbs)
          for (const orb of c.checkpoints) {
            const py = horizonY + Math.pow(orb.z, 1.45) * (H - horizonY);
            const cx = W / 2 + Math.pow(1 - orb.z, 1.5) * curveShift;
            const hw = topHalfW + orb.z * (botHalfW - topHalfW);
            const ox = cx + orb.offset * hw * 0.8;
            const r = 5 + orb.z * 10;

            ctx.fillStyle = 'rgba(251, 191, 36, 0.32)';
            ctx.beginPath();
            ctx.arc(ox, py - r, r * 1.5, 0, Math.PI * 2);
            ctx.fill();

            ctx.fillStyle = '#F59E0B';
            ctx.beginPath();
            ctx.arc(ox, py - r, r, 0, Math.PI * 2);
            ctx.fill();
          }

          // Helper to draw a perspective traffic car
          const drawTrafficCar = (car: TrafficCar) => {
            const scale = 0.14 + Math.pow(car.z, 1.25) * 0.95;
            const py = horizonY + Math.pow(car.z, 1.45) * (H - horizonY);
            const cx = W / 2 + Math.pow(1 - car.z, 1.5) * curveShift;
            const hw = topHalfW + car.z * (botHalfW - topHalfW);
            const px = cx + LANE_OFFSETS[car.lane] * hw * 0.8;

            const bodyW = (car.kind === 'suv' ? 74 : 68) * scale;
            const bodyH = (car.kind === 'suv' ? 32 : 25) * scale;
            const cabinW = (car.kind === 'suv' ? 54 : 46) * scale;
            const cabinH = (car.kind === 'suv' ? 22 : 17) * scale;

            // Shadow
            ctx.fillStyle = 'rgba(0,0,0,0.22)';
            ctx.beginPath();
            ctx.ellipse(px, py + 4 * scale, bodyW * 0.56, 8 * scale, 0, 0, Math.PI * 2);
            ctx.fill();

            // Lower body
            ctx.fillStyle = car.color;
            ctx.beginPath();
            ctx.roundRect(px - bodyW / 2, py - bodyH, bodyW, bodyH, Math.max(3, 8 * scale));
            ctx.fill();

            // Cabin / rear glass
            ctx.fillStyle = car.roofColor;
            ctx.beginPath();
            ctx.roundRect(
              px - cabinW / 2,
              py - bodyH - cabinH * 0.72,
              cabinW,
              cabinH,
              Math.max(2, 6 * scale)
            );
            ctx.fill();

            // Rear window tint
            ctx.fillStyle = isDark ? '#1E1B4B' : '#334155';
            ctx.beginPath();
            ctx.roundRect(
              px - cabinW * 0.38,
              py - bodyH - cabinH * 0.52,
              cabinW * 0.76,
              cabinH * 0.55,
              Math.max(1.5, 4 * scale)
            );
            ctx.fill();

            // Taillights
            ctx.fillStyle = '#EF4444';
            ctx.beginPath();
            ctx.roundRect(
              px - bodyW * 0.44,
              py - bodyH * 0.62,
              bodyW * 0.16,
              Math.max(2, 5 * scale),
              2
            );
            ctx.roundRect(
              px + bodyW * 0.28,
              py - bodyH * 0.62,
              bodyW * 0.16,
              Math.max(2, 5 * scale),
              2
            );
            ctx.fill();
          };

          const sortedTraffic = [...c.traffic].sort((a, b) => a.z - b.z);
          for (const car of sortedTraffic) {
            if (car.z <= 0.89) drawTrafficCar(car);
          }

          // High-speed rash driving wind streaks
          if (c.speed > 0.95 && c.cruising) {
            ctx.strokeStyle = isDark ? 'rgba(196, 181, 253, 0.24)' : 'rgba(255, 255, 255, 0.42)';
            ctx.lineWidth = 1.5;
            const streakSeed = Math.floor(now / 60);
            for (let s = 0; s < 6; s++) {
              const side = s % 2 === 0 ? 1 : -1;
              const sx = side < 0 ? 24 + ((s * 37 + streakSeed * 19) % 90) : W - 24 - ((s * 41 + streakSeed * 23) % 90);
              const sy = horizonY + 30 + ((s * 53 + streakSeed * 31) % 160);
              ctx.beginPath();
              ctx.moveTo(sx, sy);
              ctx.lineTo(sx + side * 10, sy + 28);
              ctx.stroke();
            }
          }

          // Player Car (at carZ = 0.89)
          const carZ = 0.89;
          const carY = horizonY + Math.pow(carZ, 1.45) * (H - horizonY);
          const roadCenterAtCar = W / 2 + Math.pow(1 - carZ, 1.5) * curveShift;
          const roadHwAtCar = topHalfW + carZ * (botHalfW - topHalfW);
          const carPx = roadCenterAtCar + c.carX * roadHwAtCar * 0.8;

          const blinkHide = c.invulnTimer > 0 && Math.floor(c.invulnTimer * 12) % 2 === 0;
          if (!blinkHide) {
            ctx.save();
            ctx.translate(carPx, carY - 12);
            ctx.rotate(c.steerTilt);

            // Car shadow
            ctx.fillStyle = 'rgba(0,0,0,0.24)';
            ctx.beginPath();
            ctx.ellipse(0, 20, 42, 10, 0, 0, Math.PI * 2);
            ctx.fill();

            // Car body
            ctx.fillStyle = isDark ? '#8B7AE8' : '#6D5BD0';
            ctx.beginPath();
            ctx.roundRect(-36, -12, 72, 28, 10);
            ctx.fill();

            // Cabin / rear window
            ctx.fillStyle = isDark ? '#C4B5FD' : '#EDE9FE';
            ctx.beginPath();
            ctx.roundRect(-24, -28, 48, 20, 8);
            ctx.fill();

            // Taillights (glow brighter when braking or speeding)
            ctx.fillStyle = k.down ? '#EF4444' : '#FDA4AF';
            ctx.beginPath();
            ctx.roundRect(-32, -3, 11, 6, 3);
            ctx.roundRect(21, -3, 11, 6, 3);
            ctx.fill();

            ctx.restore();
          }

          // Draw traffic cars that already passed slightly below player bumper
          for (const car of sortedTraffic) {
            if (car.z > 0.89) drawTrafficCar(car);
          }

          // Floating overtake / bump callout on canvas
          if (c.bannerTimer > 0 && c.bannerText) {
            ctx.save();
            ctx.globalAlpha = Math.min(1, c.bannerTimer * 1.4);
            ctx.font = '700 15px Outfit, sans-serif';
            ctx.textAlign = 'center';
            const pillW = ctx.measureText(c.bannerText).width + 28;
            ctx.fillStyle =
              c.bannerTone === 'bonus'
                ? 'rgba(16, 185, 129, 0.92)'
                : 'rgba(239, 68, 68, 0.92)';
            ctx.beginPath();
            ctx.roundRect(W / 2 - pillW / 2, 24, pillW, 30, 12);
            ctx.fill();
            ctx.fillStyle = '#FFFFFF';
            ctx.fillText(c.bannerText, W / 2, 44);
            ctx.restore();
          }

          ctx.restore();
        }
      }

      rafId = window.requestAnimationFrame(loop);
    };

    rafId = window.requestAnimationFrame(loop);
    return () => window.cancelAnimationFrame(rafId);
  }, []);

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-semibold text-[var(--text-primary)]">Highway Rush</h2>
          <p className="text-xs text-[var(--text-muted)]">
            Weave through highway traffic at high speed—steer with Left / Right (A / D) and push pace with Up / Down (W / S) for close overtake bonuses
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-4">
          <span className="font-mono-nums text-xs text-[var(--text-secondary)]">
            Speed <strong className="text-[var(--text-primary)]">{speedKmh} km/h</strong>
          </span>
          <span className="font-mono-nums text-xs text-[var(--text-secondary)]">
            Overtakes <strong className="text-[var(--text-primary)]">{overtakes}</strong>
          </span>
          <span className="font-mono-nums text-xs text-[var(--text-secondary)]">
            Score <strong className="text-[var(--text-primary)]">{score}</strong>
          </span>
          <span className="font-mono-nums text-xs text-[var(--text-secondary)] inline-flex items-center gap-1">
            <Shield className="w-3.5 h-3.5 text-[var(--accent-primary)]" />
            <strong className="text-[var(--text-primary)]">{lives}/3</strong>
          </span>
          <span className="font-mono-nums text-xs text-[var(--text-secondary)]">
            Best <strong className="text-[var(--text-primary)]">{bestScore}</strong>
          </span>
          <button
            type="button"
            onClick={toggleCruising}
            className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-[var(--accent-primary)] text-white text-xs font-medium hover:bg-[var(--accent-primary-hover)]"
          >
            {cruising ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
            <span>{cruising ? 'Pause' : gameOver ? 'Drive Again' : 'Resume'}</span>
          </button>
          <button
            type="button"
            onClick={handleRestart}
            className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl border border-[var(--border-hairline)] text-xs font-medium text-[var(--text-secondary)] hover:bg-[var(--bg-subtle)]"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Restart</span>
          </button>
        </div>
      </div>

      <div className="relative rounded-2xl border border-[var(--border-hairline)] overflow-hidden bg-[var(--bg-canvas)]">
        <canvas
          ref={canvasRef}
          width={760}
          height={360}
          className="w-full h-[320px] sm:h-[360px] block object-cover"
        />

        {gameOver && (
          <div className="absolute inset-0 bg-slate-950/60 backdrop-blur-xs flex items-center justify-center p-4">
            <div className="rounded-2xl bg-[var(--bg-surface)] border border-[var(--border-hairline)] p-6 max-w-sm w-full text-center space-y-4 shadow-xl">
              <div>
                <h3 className="text-lg font-semibold text-[var(--text-primary)]">Traffic Collision</h3>
                <p className="text-xs text-[var(--text-secondary)] mt-1">
                  Great rash driving run! Catch a breath and hit the road again.
                </p>
              </div>
              <div className="grid grid-cols-3 gap-2 rounded-xl bg-[var(--bg-subtle)] p-3 text-center">
                <div>
                  <div className="text-[11px] text-[var(--text-muted)]">Score</div>
                  <div className="font-mono-nums text-base font-semibold text-[var(--text-primary)]">{score}</div>
                </div>
                <div>
                  <div className="text-[11px] text-[var(--text-muted)]">Overtakes</div>
                  <div className="font-mono-nums text-base font-semibold text-[var(--text-primary)]">{overtakes}</div>
                </div>
                <div>
                  <div className="text-[11px] text-[var(--text-muted)]">Distance</div>
                  <div className="font-mono-nums text-base font-semibold text-[var(--text-primary)]">{distanceKm.toFixed(1)} km</div>
                </div>
              </div>
              <button
                type="button"
                onClick={handleRestart}
                className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-[var(--accent-primary)] text-white text-sm font-medium hover:bg-[var(--accent-primary-hover)]"
              >
                <RotateCcw className="w-4 h-4" />
                <span>Drive Again</span>
              </button>
            </div>
          </div>
        )}
      </div>

      <div className="flex flex-wrap items-center justify-center gap-2.5">
        <button
          type="button"
          onMouseDown={() => (keysRef.current.left = true)}
          onMouseUp={() => (keysRef.current.left = false)}
          onMouseLeave={() => (keysRef.current.left = false)}
          onTouchStart={() => (keysRef.current.left = true)}
          onTouchEnd={() => (keysRef.current.left = false)}
          className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-canvas)] hover:bg-[var(--bg-subtle)] text-xs font-medium text-[var(--text-primary)] select-none"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Steer Left</span>
        </button>
        <button
          type="button"
          onMouseDown={() => (keysRef.current.down = true)}
          onMouseUp={() => (keysRef.current.down = false)}
          onMouseLeave={() => (keysRef.current.down = false)}
          onTouchStart={() => (keysRef.current.down = true)}
          onTouchEnd={() => (keysRef.current.down = false)}
          className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-canvas)] hover:bg-[var(--bg-subtle)] text-xs font-medium text-[var(--text-secondary)] select-none"
        >
          <ArrowDown className="w-4 h-4" />
          <span>Brake</span>
        </button>
        <button
          type="button"
          onMouseDown={() => (keysRef.current.up = true)}
          onMouseUp={() => (keysRef.current.up = false)}
          onMouseLeave={() => (keysRef.current.up = false)}
          onTouchStart={() => (keysRef.current.up = true)}
          onTouchEnd={() => (keysRef.current.up = false)}
          className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-[var(--accent-primary)] text-white text-xs font-medium hover:bg-[var(--accent-primary-hover)] select-none"
        >
          <Car className="w-4 h-4" />
          <span>Boost Speed</span>
        </button>
        <button
          type="button"
          onMouseDown={() => (keysRef.current.right = true)}
          onMouseUp={() => (keysRef.current.right = false)}
          onMouseLeave={() => (keysRef.current.right = false)}
          onTouchStart={() => (keysRef.current.right = true)}
          onTouchEnd={() => (keysRef.current.right = false)}
          className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-canvas)] hover:bg-[var(--bg-subtle)] text-xs font-medium text-[var(--text-primary)] select-none"
        >
          <span>Steer Right</span>
          <ArrowRight className="w-4 h-4" />
        </button>
      </div>
    </div>
  );
};

/* ==================== MAIN GAME ZONE WRAPPER ==================== */
export const GameZoneView: React.FC<GameZoneViewProps> = ({ activeGame, onSelectGame }) => {
  const [breakSeconds, setBreakSeconds] = useState(5 * 60);
  const [breakRunning, setBreakRunning] = useState(false);
  const [breakFinished, setBreakFinished] = useState(false);

  useEffect(() => {
    if (!breakRunning) return;
    const id = window.setInterval(() => {
      setBreakSeconds((prev) => {
        if (prev <= 1) {
          window.clearInterval(id);
          setBreakRunning(false);
          setBreakFinished(true);
          playGentleChime();
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(id);
  }, [breakRunning]);

  const mins = String(Math.floor(breakSeconds / 60)).padStart(2, '0');
  const secs = String(breakSeconds % 60).padStart(2, '0');

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold text-[var(--text-primary)]">Game Zone</h1>
          <p className="text-sm text-[var(--text-secondary)] mt-0.5">
            Light, mindful 5-minute break games designed to refresh your focus
          </p>
        </div>

        {/* 5-Minute Break Timer Bar */}
        <div className="flex flex-wrap items-center gap-3 rounded-2xl bg-[var(--bg-surface)] border border-[var(--border-hairline)] px-4 py-2.5">
          <div className="flex items-center gap-2">
            <Timer className="w-4 h-4 text-[var(--accent-primary)]" />
            <span className="text-xs font-medium text-[var(--text-secondary)]">Break Timer</span>
            <span className="font-mono-nums text-base font-semibold text-[var(--text-primary)] ml-1">
              {mins}:{secs}
            </span>
          </div>

          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => {
                setBreakFinished(false);
                setBreakRunning((r) => !r);
              }}
              className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-[var(--accent-primary)] text-white text-xs font-medium hover:bg-[var(--accent-primary-hover)]"
            >
              {breakRunning ? <Pause className="w-3 h-3" /> : <Play className="w-3 h-3" />}
              <span>{breakRunning ? 'Pause' : 'Start'}</span>
            </button>
            <button
              type="button"
              onClick={() => {
                setBreakRunning(false);
                setBreakFinished(false);
                setBreakSeconds(5 * 60);
              }}
              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-[var(--border-hairline)] text-xs font-medium text-[var(--text-secondary)] hover:bg-[var(--bg-subtle)]"
            >
              <RotateCcw className="w-3 h-3" />
              <span>Restart</span>
            </button>
          </div>
        </div>
      </div>

      {breakFinished && (
        <div className="p-4 rounded-xl bg-[var(--bg-sky)] border border-[var(--border-hairline)] text-sm text-[var(--text-primary)]">
          Your 5-minute BrainBreeze break is complete! Whenever you are ready, ease back into your next study block.
        </div>
      )}

      {/* Game Switcher Tabs */}
      <div className="flex flex-wrap items-center gap-1 p-1 rounded-xl bg-[var(--bg-subtle)] border border-[var(--border-hairline)] w-fit">
        {[
          { id: 'car-cruise' as MiniGameId, label: 'Highway Rush' },
          { id: 'fighter' as MiniGameId, label: 'Shadow Fighter' },
          { id: 'campus-runner' as MiniGameId, label: 'Campus Runner' },
          { id: 'speed-type' as MiniGameId, label: 'Speed Type' },
          { id: 'bubble-pop' as MiniGameId, label: 'Bubble Pop' },
          { id: 'memory-match' as MiniGameId, label: 'Memory Match' },
          { id: 'color-harmony' as MiniGameId, label: 'Color Harmony' },
        ].map((game) => (
          <button
            key={game.id}
            type="button"
            onClick={() => onSelectGame(game.id)}
            className={`px-3.5 py-2 rounded-lg text-xs font-medium transition-colors whitespace-nowrap ${
              activeGame === game.id
                ? 'bg-[var(--bg-surface)] text-[var(--text-primary)] shadow-xs'
                : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
            }`}
          >
            {game.label}
          </button>
        ))}
      </div>

      {/* Active Game Container */}
      <section className="rounded-2xl bg-[var(--bg-surface)] border border-[var(--border-hairline)] p-6">
        {activeGame === 'car-cruise' && <CarCruiseGame />}
        {activeGame === 'fighter' && <FighterGame />}
        {activeGame === 'campus-runner' && <CampusRunnerGame />}
        {activeGame === 'speed-type' && <SpeedTypeGame />}
        {activeGame === 'bubble-pop' && <BubblePopGame />}
        {activeGame === 'memory-match' && <MemoryMatchGame />}
        {activeGame === 'color-harmony' && <ColorHarmonyGame />}
      </section>
    </div>
  );
};
