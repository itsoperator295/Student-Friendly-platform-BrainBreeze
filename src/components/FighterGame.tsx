import React, { useEffect, useRef, useState, useCallback } from 'react';
import {
  Play,
  Pause,
  RotateCcw,
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  Shield,
  Zap,
  Swords,
} from 'lucide-react';
import { playGentleChime, playSoftPop } from '../lib/sound';

type Difficulty = 'Chill' | 'Normal' | 'Pro';
type FighterAction = 'idle' | 'walk' | 'jump' | 'block' | 'punch' | 'kick' | 'special' | 'hit';

interface FighterState {
  x: number;
  y: number;
  vx: number;
  vy: number;
  facing: 1 | -1;
  hp: number;
  energy: number;
  action: FighterAction;
  actionTimer: number;
  actionDuration: number;
  attackHitApplied: boolean;
  hitFlash: number;
  comboCount: number;
  comboResetTimer: number;
  roundsWon: number;
}

interface EnergyWave {
  id: number;
  owner: 'player' | 'cpu';
  x: number;
  y: number;
  vx: number;
  color: string;
}

interface HitSpark {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  maxLife: number;
  color: string;
}

interface FloatingPopup {
  x: number;
  y: number;
  text: string;
  color: string;
  life: number;
}

const ARENA_W = 760;
const ARENA_H = 360;
const GROUND_Y = 304;
const GRAVITY = 1580;
const FIGHTER_BEST_KEY = 'brainbreeze_fighter_wins';

function createFighter(x: number, facing: 1 | -1, roundsWon = 0): FighterState {
  return {
    x,
    y: GROUND_Y,
    vx: 0,
    vy: 0,
    facing,
    hp: 100,
    energy: 25,
    action: 'idle',
    actionTimer: 0,
    actionDuration: 0,
    attackHitApplied: false,
    hitFlash: 0,
    comboCount: 0,
    comboResetTimer: 0,
    roundsWon,
  };
}

export const FighterGame: React.FC = () => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [difficulty, setDifficulty] = useState<Difficulty>('Normal');
  const [paused, setPaused] = useState(false);
  const [roundNumber, setRoundNumber] = useState(1);
  const [roundTimer, setRoundTimer] = useState(60);
  const [matchWinner, setMatchWinner] = useState<'player' | 'cpu' | null>(null);
  const [playerRounds, setPlayerRounds] = useState(0);
  const [cpuRounds, setCpuRounds] = useState(0);
  const [playerEnergy, setPlayerEnergy] = useState(25);
  const [totalWins, setTotalWins] = useState<number>(() => {
    try {
      const saved = localStorage.getItem(FIGHTER_BEST_KEY);
      return saved ? Number(saved) || 0 : 0;
    } catch {
      return 0;
    }
  });

  const keysRef = useRef({
    left: false,
    right: false,
    up: false,
    block: false,
  });

  const difficultyRef = useRef<Difficulty>('Normal');
  useEffect(() => {
    difficultyRef.current = difficulty;
  }, [difficulty]);

  const gameRef = useRef({
    player: createFighter(180, 1, 0),
    cpu: createFighter(580, -1, 0),
    waves: [] as EnergyWave[],
    sparks: [] as HitSpark[],
    popups: [] as FloatingPopup[],
    nextWaveId: 1,
    round: 1,
    timer: 60,
    paused: false,
    matchWinner: null as 'player' | 'cpu' | null,
    roundBanner: 'ROUND 1 — FIGHT!',
    roundBannerTimer: 1.4,
    betweenRoundsTimer: 0,
    shakeTimer: 0,
    cpuDecisionTimer: 0.25,
    cpuBlockTimer: 0,
  });

  const spawnSparks = (x: number, y: number, color: string, count = 10) => {
    const g = gameRef.current;
    for (let i = 0; i < count; i++) {
      const angle = Math.random() * Math.PI * 2;
      const speed = 70 + Math.random() * 190;
      g.sparks.push({
        x,
        y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed - 40,
        life: 0.35 + Math.random() * 0.2,
        maxLife: 0.55,
        color,
      });
    }
  };

  const addPopup = (x: number, y: number, text: string, color: string) => {
    gameRef.current.popups.push({ x, y, text, color, life: 0.85 });
  };

  const triggerAttack = useCallback((who: 'player' | 'cpu', kind: 'punch' | 'kick' | 'special') => {
    const g = gameRef.current;
    if (g.paused || g.matchWinner || g.betweenRoundsTimer > 0) return;

    const f = who === 'player' ? g.player : g.cpu;
    if (f.action === 'hit' || f.action === 'punch' || f.action === 'kick' || f.action === 'special') {
      return;
    }

    if (kind === 'special') {
      if (f.energy < 100) return;
      f.energy = 0;
      if (who === 'player') setPlayerEnergy(0);
      f.action = 'special';
      f.actionDuration = 0.42;
      f.actionTimer = 0.42;
      f.attackHitApplied = false;
      g.waves.push({
        id: g.nextWaveId++,
        owner: who,
        x: f.x + f.facing * 42,
        y: f.y - 54,
        vx: f.facing * 520,
        color: who === 'player' ? '#8B7AE8' : '#F43F5E',
      });
      playSoftPop(4);
      return;
    }

    f.action = kind;
    f.actionDuration = kind === 'punch' ? 0.24 : 0.36;
    f.actionTimer = f.actionDuration;
    f.attackHitApplied = false;
  }, []);

  const handleRestartMatch = useCallback(() => {
    const g = gameRef.current;
    g.player = createFighter(180, 1, 0);
    g.cpu = createFighter(580, -1, 0);
    g.waves = [];
    g.sparks = [];
    g.popups = [];
    g.round = 1;
    g.timer = 60;
    g.paused = false;
    g.matchWinner = null;
    g.roundBanner = 'ROUND 1 — FIGHT!';
    g.roundBannerTimer = 1.4;
    g.betweenRoundsTimer = 0;
    g.shakeTimer = 0;
    g.cpuBlockTimer = 0;

    setPaused(false);
    setMatchWinner(null);
    setRoundNumber(1);
    setRoundTimer(60);
    setPlayerRounds(0);
    setCpuRounds(0);
    setPlayerEnergy(25);
  }, []);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;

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
        keysRef.current.block = true;
      } else if (e.key === 'j' || e.key === 'J' || e.key === 'z' || e.key === 'Z') {
        triggerAttack('player', 'punch');
      } else if (e.key === 'k' || e.key === 'K' || e.key === 'x' || e.key === 'X') {
        triggerAttack('player', 'kick');
      } else if (e.key === 'l' || e.key === 'L' || e.key === ' ') {
        if (e.key === ' ') e.preventDefault();
        triggerAttack('player', 'special');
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
        keysRef.current.block = false;
      }
    };

    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
    };
  }, [triggerAttack]);

  useEffect(() => {
    let rafId: number;
    let lastTime = performance.now();

    const applyHit = (
      attacker: FighterState,
      defender: FighterState,
      rawDamage: number,
      knockback: number,
      attackerOwner: 'player' | 'cpu',
      labelPrefix = '',
    ) => {
      const g = gameRef.current;
      const isBlocking =
        defender.action === 'block' &&
        defender.facing !== attacker.facing &&
        defender.y >= GROUND_Y - 5;

      const finalDamage = isBlocking ? Math.max(2, Math.round(rawDamage * 0.2)) : rawDamage;
      defender.hp = Math.max(0, defender.hp - finalDamage);
      defender.vx = attacker.facing * (isBlocking ? knockback * 0.45 : knockback);
      defender.hitFlash = 0.18;

      if (!isBlocking) {
        defender.action = 'hit';
        defender.actionTimer = 0.2;
        defender.actionDuration = 0.2;
        attacker.comboCount += 1;
        attacker.comboResetTimer = 1.6;
        g.shakeTimer = rawDamage >= 14 ? 0.22 : 0.1;
      } else {
        attacker.comboCount = 0;
      }

      // Energy gain
      attacker.energy = Math.min(100, attacker.energy + (isBlocking ? 8 : rawDamage + 8));
      defender.energy = Math.min(100, defender.energy + 10);
      setPlayerEnergy(Math.round(g.player.energy));

      const hitX = (attacker.x + defender.x) / 2;
      const hitY = defender.y - 62;
      spawnSparks(hitX, hitY, isBlocking ? '#38BDF8' : '#FBBF24', isBlocking ? 6 : 12);

      if (isBlocking) {
        addPopup(defender.x, defender.y - 108, `BLOCKED (-${finalDamage})`, '#38BDF8');
        playSoftPop(0);
      } else {
        const comboSuffix = attacker.comboCount >= 2 ? ` · ${attacker.comboCount}x!` : '';
        addPopup(
          defender.x,
          defender.y - 108,
          `${labelPrefix}-${finalDamage}${comboSuffix}`,
          attackerOwner === 'player' ? '#A78BFA' : '#FB7185',
        );
        playSoftPop(rawDamage >= 14 ? -2 : 1);
      }
    };

    const resolveRoundEnd = (winner: 'player' | 'cpu', reason: string) => {
      const g = gameRef.current;
      if (winner === 'player') {
        g.player.roundsWon += 1;
        setPlayerRounds(g.player.roundsWon);
      } else {
        g.cpu.roundsWon += 1;
        setCpuRounds(g.cpu.roundsWon);
      }

      if (g.player.roundsWon >= 2 || g.cpu.roundsWon >= 2) {
        g.matchWinner = winner;
        setMatchWinner(winner);
        g.roundBanner = winner === 'player' ? 'MATCH VICTORY!' : 'RIVAL WINS!';
        g.roundBannerTimer = 2.0;
        if (winner === 'player') {
          playGentleChime();
          setTotalWins((prev) => {
            const next = prev + 1;
            try {
              localStorage.setItem(FIGHTER_BEST_KEY, String(next));
            } catch {
              // ignore storage errors
            }
            return next;
          });
        }
      } else {
        g.roundBanner = `${reason} — ${winner === 'player' ? 'YOU TAKE THE ROUND' : 'RIVAL TAKES ROUND'}`;
        g.roundBannerTimer = 1.8;
        g.betweenRoundsTimer = 1.9;
      }
    };

    const loop = (now: number) => {
      const dt = Math.min(0.05, (now - lastTime) / 1000);
      lastTime = now;

      const g = gameRef.current;
      const k = keysRef.current;

      if (!g.paused) {
        if (g.roundBannerTimer > 0) g.roundBannerTimer = Math.max(0, g.roundBannerTimer - dt);
        if (g.shakeTimer > 0) g.shakeTimer = Math.max(0, g.shakeTimer - dt);

        // Between-rounds transition
        if (g.betweenRoundsTimer > 0) {
          g.betweenRoundsTimer -= dt;
          if (g.betweenRoundsTimer <= 0 && !g.matchWinner) {
            g.round += 1;
            g.timer = 60;
            g.player = createFighter(180, 1, g.player.roundsWon);
            g.cpu = createFighter(580, -1, g.cpu.roundsWon);
            g.waves = [];
            g.roundBanner = `ROUND ${g.round} — FIGHT!`;
            g.roundBannerTimer = 1.4;
            setRoundNumber(g.round);
            setRoundTimer(60);
            setPlayerEnergy(25);
          }
        } else if (!g.matchWinner) {
          // Round countdown
          const prevSec = Math.ceil(g.timer);
          g.timer = Math.max(0, g.timer - dt);
          const currSec = Math.ceil(g.timer);
          if (currSec !== prevSec) setRoundTimer(currSec);

          const p = g.player;
          const c = g.cpu;

          // Auto-face opponent when idle/walking/blocking
          if (p.action === 'idle' || p.action === 'walk' || p.action === 'block') {
            p.facing = c.x >= p.x ? 1 : -1;
          }
          if (c.action === 'idle' || c.action === 'walk' || c.action === 'block') {
            c.facing = p.x >= c.x ? 1 : -1;
          }

          // Player Controls
          const pBusy = p.action === 'hit' || p.action === 'punch' || p.action === 'kick' || p.action === 'special';
          if (!pBusy) {
            if (k.block && p.y >= GROUND_Y - 1) {
              p.action = 'block';
              p.vx *= 0.7;
            } else {
              let moveDir = 0;
              if (k.left) moveDir -= 1;
              if (k.right) moveDir += 1;
              p.vx = moveDir * 270;
              if (p.y >= GROUND_Y - 1) {
                p.action = moveDir !== 0 ? 'walk' : 'idle';
              }
              if (k.up && p.y >= GROUND_Y - 1) {
                p.vy = -610;
                p.action = 'jump';
              }
            }
          }

          // CPU AI
          const diff = difficultyRef.current;
          const reactSpeed = diff === 'Chill' ? 0.42 : diff === 'Normal' ? 0.22 : 0.12;
          const cpuSpeed = diff === 'Chill' ? 185 : diff === 'Normal' ? 235 : 275;
          const blockChance = diff === 'Chill' ? 0.14 : diff === 'Normal' ? 0.34 : 0.54;

          g.cpuDecisionTimer -= dt;
          if (g.cpuBlockTimer > 0) g.cpuBlockTimer -= dt;

          const cBusy = c.action === 'hit' || c.action === 'punch' || c.action === 'kick' || c.action === 'special';
          const dist = Math.abs(p.x - c.x);

          if (!cBusy && g.cpuDecisionTimer <= 0) {
            g.cpuDecisionTimer = reactSpeed + Math.random() * 0.14;

            // React to incoming player wave
            const incomingWave = g.waves.find(
              (w) => w.owner === 'player' && Math.abs(w.x - c.x) < 170,
            );
            if (incomingWave && c.y >= GROUND_Y - 1 && Math.random() < (diff === 'Pro' ? 0.75 : 0.45)) {
              c.vy = -610;
              c.action = 'jump';
            } else if (
              (p.action === 'punch' || p.action === 'kick') &&
              dist < 95 &&
              Math.random() < blockChance
            ) {
              g.cpuBlockTimer = 0.35;
            } else if (c.energy >= 100 && dist > 110 && Math.random() < 0.6) {
              triggerAttack('cpu', 'special');
            } else if (dist < 76) {
              c.vx = 0;
              const roll = Math.random();
              if (roll < 0.48) triggerAttack('cpu', 'punch');
              else if (roll < 0.85) triggerAttack('cpu', 'kick');
              else g.cpuBlockTimer = 0.25;
            } else {
              const dirToPlayer = p.x > c.x ? 1 : -1;
              c.vx = dirToPlayer * cpuSpeed;
              if (c.y >= GROUND_Y - 1) c.action = 'walk';
            }
          }

          if (!cBusy && g.cpuBlockTimer > 0 && c.y >= GROUND_Y - 1) {
            c.action = 'block';
            c.vx *= 0.65;
          } else if (!cBusy && dist > 78 && g.cpuBlockTimer <= 0) {
            const dirToPlayer = p.x > c.x ? 1 : -1;
            c.vx = dirToPlayer * cpuSpeed;
            if (c.y >= GROUND_Y - 1) c.action = 'walk';
          }

          // Update Fighter Physics & Attack Timers
          const updateFighter = (f: FighterState, opp: FighterState, owner: 'player' | 'cpu') => {
            if (f.hitFlash > 0) f.hitFlash = Math.max(0, f.hitFlash - dt);
            if (f.comboResetTimer > 0) {
              f.comboResetTimer -= dt;
              if (f.comboResetTimer <= 0) f.comboCount = 0;
            }

            if (f.actionTimer > 0) {
              f.actionTimer -= dt;

              // Melee hit check mid-swing
              if ((f.action === 'punch' || f.action === 'kick') && !f.attackHitApplied) {
                const progress = 1 - f.actionTimer / f.actionDuration;
                if (progress >= 0.32 && progress <= 0.72) {
                  const reach = f.action === 'punch' ? 76 : 92;
                  const dx = (opp.x - f.x) * f.facing;
                  const dy = Math.abs(opp.y - f.y);
                  if (dx >= -14 && dx <= reach && dy < 70) {
                    f.attackHitApplied = true;
                    const dmg = f.action === 'punch' ? 8 : 14;
                    const kb = f.action === 'punch' ? 160 : 250;
                    applyHit(f, opp, dmg, kb, owner);
                  }
                }
              }

              if (f.actionTimer <= 0) {
                f.action = f.y < GROUND_Y - 1 ? 'jump' : 'idle';
              }
            }

            // Physics integration
            f.x += f.vx * dt;
            if (f.action === 'hit' || f.action === 'punch' || f.action === 'kick' || f.action === 'special') {
              f.vx *= Math.pow(0.05, dt);
            }
            f.vy += GRAVITY * dt;
            f.y += f.vy * dt;

            if (f.y >= GROUND_Y) {
              f.y = GROUND_Y;
              f.vy = 0;
              if (f.action === 'jump') f.action = 'idle';
            }

            if (f.x < 46) f.x = 46;
            if (f.x > ARENA_W - 46) f.x = ARENA_W - 46;
          };

          updateFighter(p, c, 'player');
          updateFighter(c, p, 'cpu');

          // Soft body separation so fighters don't overlap completely
          const minSep = 42;
          const overlap = minSep - Math.abs(p.x - c.x);
          if (overlap > 0 && Math.abs(p.y - c.y) < 65) {
            const push = overlap / 2;
            if (p.x <= c.x) {
              p.x = Math.max(46, p.x - push);
              c.x = Math.min(ARENA_W - 46, c.x + push);
            } else {
              p.x = Math.min(ARENA_W - 46, p.x + push);
              c.x = Math.max(46, c.x - push);
            }
          }

          // Update Special Energy Waves
          const nextWaves: EnergyWave[] = [];
          for (const w of g.waves) {
            w.x += w.vx * dt;
            const target = w.owner === 'player' ? c : p;
            const attacker = w.owner === 'player' ? p : c;
            if (Math.abs(w.x - target.x) < 34 && Math.abs(w.y - (target.y - 54)) < 56) {
              applyHit(attacker, target, 26, 320, w.owner, 'SPECIAL ');
              continue;
            }
            if (w.x > -30 && w.x < ARENA_W + 30) {
              nextWaves.push(w);
            }
          }
          g.waves = nextWaves;

          // Check Round End (KO or Time Over)
          if (p.hp <= 0) {
            resolveRoundEnd('cpu', 'K.O.');
          } else if (c.hp <= 0) {
            resolveRoundEnd('player', 'K.O.');
          } else if (g.timer <= 0) {
            resolveRoundEnd(p.hp >= c.hp ? 'player' : 'cpu', 'TIME UP');
          }
        }

        // Sparks & Popups
        g.sparks = g.sparks
          .map((s) => ({
            ...s,
            x: s.x + s.vx * dt,
            y: s.y + s.vy * dt,
            vy: s.vy + 450 * dt,
            life: s.life - dt,
          }))
          .filter((s) => s.life > 0);

        g.popups = g.popups
          .map((pop) => ({
            ...pop,
            y: pop.y - 38 * dt,
            life: pop.life - dt,
          }))
          .filter((pop) => pop.life > 0);
      }

      // Render Arena
      const canvas = canvasRef.current;
      if (canvas) {
        const ctx = canvas.getContext('2d');
        if (ctx) {
          const isDark = document.documentElement.classList.contains('dark');
          ctx.save();
          if (g.shakeTimer > 0) {
            const mag = (g.shakeTimer / 0.22) * 7;
            ctx.translate((Math.random() - 0.5) * mag, (Math.random() - 0.5) * mag);
          }

          // Sky Backdrop
          const sky = ctx.createLinearGradient(0, 0, 0, GROUND_Y);
          if (isDark) {
            sky.addColorStop(0, '#17152B');
            sky.addColorStop(1, '#31255A');
          } else {
            sky.addColorStop(0, '#E0E7FF');
            sky.addColorStop(0.6, '#F3E8FF');
            sky.addColorStop(1, '#FDE68A');
          }
          ctx.fillStyle = sky;
          ctx.fillRect(0, 0, ARENA_W, GROUND_Y);

          // Glowing Sun/Moon & Dojo Rooftop Silhouettes
          ctx.fillStyle = isDark ? 'rgba(196, 181, 253, 0.25)' : 'rgba(255, 255, 255, 0.72)';
          ctx.beginPath();
          ctx.arc(ARENA_W / 2, 162, 64, 0, Math.PI * 2);
          ctx.fill();

          ctx.fillStyle = isDark ? '#231F42' : '#DDD6FE';
          ctx.fillRect(40, 210, 120, GROUND_Y - 210);
          ctx.fillRect(600, 195, 130, GROUND_Y - 195);
          ctx.fillStyle = isDark ? '#1E1A36' : '#C4B5FD';
          ctx.fillRect(210, 240, 340, GROUND_Y - 240);

          // Dojo Floor
          ctx.fillStyle = isDark ? '#272440' : '#475569';
          ctx.fillRect(0, GROUND_Y, ARENA_W, ARENA_H - GROUND_Y);
          ctx.fillStyle = isDark ? '#6D5BD0' : '#A78BFA';
          ctx.fillRect(0, GROUND_Y, ARENA_W, 4);

          // Arena HUD (HP + Energy + Timer)
          const drawBar = (
            x: number,
            y: number,
            w: number,
            h: number,
            pct: number,
            color: string,
            alignRight = false,
          ) => {
            ctx.fillStyle = isDark ? 'rgba(15, 23, 42, 0.75)' : 'rgba(255, 255, 255, 0.85)';
            ctx.beginPath();
            ctx.roundRect(x, y, w, h, 6);
            ctx.fill();

            const fillW = Math.max(0, (w - 4) * Math.min(1, Math.max(0, pct)));
            ctx.fillStyle = color;
            ctx.beginPath();
            ctx.roundRect(
              alignRight ? x + w - 2 - fillW : x + 2,
              y + 2,
              fillW,
              h - 4,
              4,
            );
            ctx.fill();
          };

          // Player HP & Energy (left)
          ctx.font = '700 12px Outfit, sans-serif';
          ctx.textAlign = 'left';
          ctx.fillStyle = isDark ? '#F8FAFC' : '#1E293B';
          ctx.fillText('YOU', 24, 24);
          drawBar(24, 30, 270, 18, g.player.hp / 100, '#7C3AED', false);
          drawBar(24, 52, 180, 9, g.player.energy / 100, '#F59E0B', false);

          // CPU HP & Energy (right)
          ctx.textAlign = 'right';
          ctx.fillStyle = isDark ? '#F8FAFC' : '#1E293B';
          ctx.fillText(`RIVAL (${difficultyRef.current})`, ARENA_W - 24, 24);
          drawBar(ARENA_W - 24 - 270, 30, 270, 18, g.cpu.hp / 100, '#F43F5E', true);
          drawBar(ARENA_W - 24 - 180, 52, 180, 9, g.cpu.energy / 100, '#38BDF8', true);

          // Center Timer & Round Dots
          ctx.fillStyle = isDark ? '#1E1B4B' : '#FFFFFF';
          ctx.beginPath();
          ctx.roundRect(ARENA_W / 2 - 30, 18, 60, 36, 10);
          ctx.fill();
          ctx.strokeStyle = isDark ? '#6D5BD0' : '#CBD5E1';
          ctx.lineWidth = 1.5;
          ctx.stroke();

          ctx.font = '700 18px JetBrains Mono, monospace';
          ctx.textAlign = 'center';
          ctx.fillStyle = isDark ? '#F8FAFC' : '#1E293B';
          ctx.fillText(String(Math.ceil(g.timer)), ARENA_W / 2, 42);

          // Draw Fighter helper
          const drawFighter = (
            f: FighterState,
            bodyColor: string,
            accentColor: string,
          ) => {
            ctx.save();
            // Ground shadow
            const heightFactor = Math.max(0.45, 1 - (GROUND_Y - f.y) / 220);
            ctx.fillStyle = 'rgba(0,0,0,0.22)';
            ctx.beginPath();
            ctx.ellipse(f.x, GROUND_Y + 6, 26 * heightFactor, 7 * heightFactor, 0, 0, Math.PI * 2);
            ctx.fill();

            ctx.translate(f.x, f.y);
            ctx.scale(f.facing, 1);

            const hitTint = f.hitFlash > 0 ? '#FFFFFF' : bodyColor;
            const walkSwing =
              f.action === 'walk' ? Math.sin(now * 0.018) * 12 : 0;

            // Legs
            ctx.strokeStyle = hitTint;
            ctx.lineWidth = 10;
            ctx.lineCap = 'round';
            ctx.beginPath();
            ctx.moveTo(-7, -34);
            ctx.lineTo(-10 - walkSwing, -4);
            ctx.stroke();

            if (f.action === 'kick') {
              // Extended high kick
              ctx.beginPath();
              ctx.moveTo(6, -38);
              ctx.lineTo(44, -52);
              ctx.stroke();
            } else {
              ctx.beginPath();
              ctx.moveTo(7, -34);
              ctx.lineTo(10 + walkSwing, -4);
              ctx.stroke();
            }

            // Torso
            ctx.fillStyle = hitTint;
            ctx.beginPath();
            ctx.roundRect(-16, -78, 32, 46, 10);
            ctx.fill();

            // Belt / Sash
            ctx.fillStyle = accentColor;
            ctx.fillRect(-16, -46, 32, 7);

            // Head + Headband
            ctx.fillStyle = f.hitFlash > 0 ? '#FFFFFF' : '#FDE68A';
            ctx.beginPath();
            ctx.arc(0, -92, 15, 0, Math.PI * 2);
            ctx.fill();

            ctx.fillStyle = accentColor;
            ctx.beginPath();
            ctx.roundRect(-15, -100, 30, 8, 4);
            ctx.fill();
            // Flowing headband tail
            ctx.beginPath();
            ctx.moveTo(-14, -96);
            ctx.lineTo(-27, -92 + Math.sin(now * 0.012) * 3);
            ctx.lineTo(-24, -86 + Math.sin(now * 0.012) * 3);
            ctx.closePath();
            ctx.fill();

            // Visor / Eyes
            ctx.fillStyle = '#0F172A';
            ctx.beginPath();
            ctx.roundRect(4, -95, 9, 4, 2);
            ctx.fill();

            // Arms
            ctx.strokeStyle = hitTint;
            ctx.lineWidth = 9;
            if (f.action === 'punch') {
              ctx.beginPath();
              ctx.moveTo(6, -68);
              ctx.lineTo(46, -68);
              ctx.stroke();

              // Punch impact glow
              ctx.fillStyle = accentColor;
              ctx.beginPath();
              ctx.arc(48, -68, 7, 0, Math.PI * 2);
              ctx.fill();
            } else if (f.action === 'special') {
              ctx.beginPath();
              ctx.moveTo(4, -68);
              ctx.lineTo(36, -62);
              ctx.stroke();
            } else if (f.action === 'block') {
              ctx.beginPath();
              ctx.moveTo(6, -66);
              ctx.lineTo(18, -82);
              ctx.stroke();

              // Block aura shield
              ctx.strokeStyle = 'rgba(56, 189, 248, 0.78)';
              ctx.lineWidth = 4;
              ctx.beginPath();
              ctx.arc(14, -56, 40, -Math.PI * 0.42, Math.PI * 0.42);
              ctx.stroke();
            } else {
              ctx.beginPath();
              ctx.moveTo(8, -68);
              ctx.lineTo(20, -54 + Math.sin(now * 0.008) * 3);
              ctx.stroke();
            }

            ctx.restore();
          };

          drawFighter(g.player, '#6D5BD0', '#FBBF24');
          drawFighter(g.cpu, '#E11D48', '#38BDF8');

          // Energy Waves
          for (const w of g.waves) {
            ctx.save();
            ctx.fillStyle = w.color;
            ctx.shadowColor = w.color;
            ctx.shadowBlur = 16;
            ctx.beginPath();
            ctx.ellipse(w.x, w.y, 20, 12, 0, 0, Math.PI * 2);
            ctx.fill();
            ctx.fillStyle = '#FFFFFF';
            ctx.beginPath();
            ctx.ellipse(w.x, w.y, 10, 6, 0, 0, Math.PI * 2);
            ctx.fill();
            ctx.restore();
          }

          // Sparks
          for (const s of g.sparks) {
            ctx.save();
            ctx.globalAlpha = Math.max(0, s.life / s.maxLife);
            ctx.fillStyle = s.color;
            ctx.beginPath();
            ctx.arc(s.x, s.y, 3.5, 0, Math.PI * 2);
            ctx.fill();
            ctx.restore();
          }

          // Floating Damage / Combo Popups
          for (const pop of g.popups) {
            ctx.save();
            ctx.globalAlpha = Math.min(1, pop.life * 1.6);
            ctx.font = '700 14px Outfit, sans-serif';
            ctx.textAlign = 'center';
            ctx.fillStyle = pop.color;
            ctx.fillText(pop.text, pop.x, pop.y);
            ctx.restore();
          }

          // Round Banner
          if (g.roundBannerTimer > 0 && g.roundBanner) {
            ctx.save();
            ctx.globalAlpha = Math.min(1, g.roundBannerTimer * 1.3);
            ctx.font = '700 20px Outfit, sans-serif';
            ctx.textAlign = 'center';
            const bw = ctx.measureText(g.roundBanner).width + 44;
            ctx.fillStyle = 'rgba(15, 23, 42, 0.82)';
            ctx.beginPath();
            ctx.roundRect(ARENA_W / 2 - bw / 2, ARENA_H / 2 - 24, bw, 44, 14);
            ctx.fill();
            ctx.fillStyle = '#FFFFFF';
            ctx.fillText(g.roundBanner, ARENA_W / 2, ARENA_H / 2 + 5);
            ctx.restore();
          }

          ctx.restore();
        }
      }

      rafId = window.requestAnimationFrame(loop);
    };

    rafId = window.requestAnimationFrame(loop);
    return () => window.cancelAnimationFrame(rafId);
  }, [triggerAttack]);

  const togglePause = () => {
    const next = !gameRef.current.paused;
    gameRef.current.paused = next;
    setPaused(next);
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-semibold text-[var(--text-primary)]">Shadow Fighter</h2>
          <p className="text-xs text-[var(--text-muted)]">
            Move with A / D (or Arrows), W / Up to Jump, S / Down to Block, J / Z Punch, K / X Kick, Space / L Special
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <span className="font-mono-nums text-xs text-[var(--text-secondary)]">
            Round <strong className="text-[var(--text-primary)]">{roundNumber}</strong> ·{' '}
            <strong className="text-[var(--text-primary)]">{playerRounds}-{cpuRounds}</strong>
          </span>
          <span className="font-mono-nums text-xs text-[var(--text-secondary)]">
            Time <strong className="text-[var(--text-primary)]">{roundTimer}s</strong>
          </span>
          <span className="font-mono-nums text-xs text-[var(--text-secondary)]">
            Wins <strong className="text-[var(--text-primary)]">{totalWins}</strong>
          </span>

          <select
            value={difficulty}
            onChange={(e) => setDifficulty(e.target.value as Difficulty)}
            aria-label="CPU Difficulty"
            className="px-2.5 py-1.5 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-canvas)] text-xs font-medium text-[var(--text-primary)]"
          >
            <option value="Chill">Chill CPU</option>
            <option value="Normal">Normal CPU</option>
            <option value="Pro">Pro CPU</option>
          </select>

          <button
            type="button"
            onClick={togglePause}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-[var(--border-hairline)] text-xs font-medium text-[var(--text-secondary)] hover:bg-[var(--bg-subtle)]"
          >
            {paused ? <Play className="w-3.5 h-3.5" /> : <Pause className="w-3.5 h-3.5" />}
            <span>{paused ? 'Resume' : 'Pause'}</span>
          </button>

          <button
            type="button"
            onClick={handleRestartMatch}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[var(--accent-primary)] text-white text-xs font-medium hover:bg-[var(--accent-primary-hover)]"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>New Match</span>
          </button>
        </div>
      </div>

      <div className="relative rounded-2xl border border-[var(--border-hairline)] overflow-hidden bg-[var(--bg-canvas)]">
        <canvas
          ref={canvasRef}
          width={ARENA_W}
          height={ARENA_H}
          className="w-full h-[300px] sm:h-[360px] block object-cover"
        />

        {matchWinner && (
          <div className="absolute inset-0 bg-slate-950/60 backdrop-blur-xs flex items-center justify-center p-4">
            <div className="rounded-2xl bg-[var(--bg-surface)] border border-[var(--border-hairline)] p-6 max-w-sm w-full text-center space-y-4 shadow-xl">
              <div>
                <h3 className="text-lg font-semibold text-[var(--text-primary)]">
                  {matchWinner === 'player' ? 'You Won the Match!' : 'Rival Won the Match'}
                </h3>
                <p className="text-xs text-[var(--text-secondary)] mt-1">
                  Final score {playerRounds} – {cpuRounds} on {difficulty} difficulty.
                </p>
              </div>
              <button
                type="button"
                onClick={handleRestartMatch}
                className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-[var(--accent-primary)] text-white text-sm font-medium hover:bg-[var(--accent-primary-hover)]"
              >
                <RotateCcw className="w-4 h-4" />
                <span>Fight Again</span>
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Touch & Mouse Arcade Controls */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onMouseDown={() => (keysRef.current.left = true)}
            onMouseUp={() => (keysRef.current.left = false)}
            onMouseLeave={() => (keysRef.current.left = false)}
            onTouchStart={() => (keysRef.current.left = true)}
            onTouchEnd={() => (keysRef.current.left = false)}
            className="inline-flex items-center gap-1 px-4 py-2.5 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-canvas)] hover:bg-[var(--bg-subtle)] text-xs font-medium text-[var(--text-primary)] select-none"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Left</span>
          </button>
          <button
            type="button"
            onMouseDown={() => (keysRef.current.up = true)}
            onMouseUp={() => (keysRef.current.up = false)}
            onMouseLeave={() => (keysRef.current.up = false)}
            onTouchStart={() => (keysRef.current.up = true)}
            onTouchEnd={() => (keysRef.current.up = false)}
            className="inline-flex items-center gap-1 px-4 py-2.5 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-canvas)] hover:bg-[var(--bg-subtle)] text-xs font-medium text-[var(--text-primary)] select-none"
          >
            <ArrowUp className="w-4 h-4" />
            <span>Jump</span>
          </button>
          <button
            type="button"
            onMouseDown={() => (keysRef.current.block = true)}
            onMouseUp={() => (keysRef.current.block = false)}
            onMouseLeave={() => (keysRef.current.block = false)}
            onTouchStart={() => (keysRef.current.block = true)}
            onTouchEnd={() => (keysRef.current.block = false)}
            className="inline-flex items-center gap-1 px-4 py-2.5 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-canvas)] hover:bg-[var(--bg-subtle)] text-xs font-medium text-[var(--text-primary)] select-none"
          >
            <Shield className="w-4 h-4 text-sky-500" />
            <span>Block</span>
          </button>
          <button
            type="button"
            onMouseDown={() => (keysRef.current.right = true)}
            onMouseUp={() => (keysRef.current.right = false)}
            onMouseLeave={() => (keysRef.current.right = false)}
            onTouchStart={() => (keysRef.current.right = true)}
            onTouchEnd={() => (keysRef.current.right = false)}
            className="inline-flex items-center gap-1 px-4 py-2.5 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-canvas)] hover:bg-[var(--bg-subtle)] text-xs font-medium text-[var(--text-primary)] select-none"
          >
            <span>Right</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => triggerAttack('player', 'punch')}
            className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl border border-[var(--border-hairline)] bg-[var(--accent-soft)] text-xs font-semibold text-[var(--accent-primary)] hover:opacity-90 select-none"
          >
            <Swords className="w-4 h-4" />
            <span>Punch (J)</span>
          </button>
          <button
            type="button"
            onClick={() => triggerAttack('player', 'kick')}
            className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl border border-[var(--border-hairline)] bg-[var(--accent-soft)] text-xs font-semibold text-[var(--accent-primary)] hover:opacity-90 select-none"
          >
            <span>Kick (K)</span>
          </button>
          <button
            type="button"
            onClick={() => triggerAttack('player', 'special')}
            disabled={playerEnergy < 100}
            className={`inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl text-xs font-semibold transition-colors select-none ${
              playerEnergy >= 100
                ? 'bg-[var(--accent-primary)] hover:bg-[var(--accent-primary-hover)] text-white'
                : 'border border-[var(--border-hairline)] bg-[var(--bg-subtle)] text-[var(--text-muted)] cursor-not-allowed'
            }`}
          >
            <Zap className="w-4 h-4" />
            <span>Special ({playerEnergy}%)</span>
          </button>
        </div>
      </div>
    </div>
  );
};
