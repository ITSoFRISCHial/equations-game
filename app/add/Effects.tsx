"use client";

import { useEffect, useRef } from "react";
import { createPortal } from "react-dom";

const EMOJIS = ["🎉", "⭐", "🌈", "🍭", "🎈", "💖", "🦄", "🍬", "✨", "🎊", "🍩", "🌟", "🧁", "🍓", "💜", "🎀"];
const COLORS = ["#ff1f5a", "#ff9500", "#00b878", "#0b7fab", "#8338ec", "#ff2fc0", "#1f6bff", "#fb5607", "#ffc400", "#00a6e0"];
const BAND_COLORS = ["#7b2ff7", "#2563eb", "#db2777", "#0891b2"];
const BAND_COUNT = 14;

const SPIN_MS = 5000;
const BOOM_MS = 1000;

type Particle = {
  el: HTMLDivElement;
  isEmoji: boolean;
  h: number; // 0..1 height in funnel
  angle: number;
  speed: number; // radians per second base
  bobPhase: number;
  bobAmp: number;
  spinX: number;
  spinY: number;
  // explosion
  vx: number;
  vy: number;
  vz: number;
  spinBoom: number;
  // last position
  x: number;
  y: number;
  z: number;
};

function rand(a: number, b: number) {
  return a + Math.random() * (b - a);
}
function pick<T>(arr: T[]): T {
  return arr[Math.floor(Math.random() * arr.length)];
}

export function ConfettiTornado({ onDone }: { onDone: () => void }) {
  const stageRef = useRef<HTMLDivElement>(null);
  const flashRef = useRef<HTMLDivElement>(null);
  const ringRef = useRef<HTMLDivElement>(null);
  const onDoneRef = useRef(onDone);

  useEffect(() => {
    onDoneRef.current = onDone;
  }, [onDone]);

  useEffect(() => {
    const stage = stageRef.current;
    if (!stage) return;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const count = reduced ? 40 : 180;
    const vw = window.innerWidth;
    const vh = window.innerHeight;
    const height = vh * 0.85;
    const minR = Math.min(vw, vh) * 0.03;
    const maxR = Math.min(vw * 0.42, vh * 0.4);

    const particles: Particle[] = [];
    for (let i = 0; i < count; i++) {
      const el = document.createElement("div");
      const isEmoji = Math.random() < 0.45;
      el.className = "fx-tp";
      if (isEmoji) {
        el.textContent = pick(EMOJIS);
        el.style.fontSize = `${rand(22, 44)}px`;
        el.style.lineHeight = "1";
      } else {
        const circle = Math.random() < 0.3;
        const w = circle ? rand(10, 16) : rand(8, 14);
        const hgt = circle ? w : rand(14, 24);
        el.style.width = `${w}px`;
        el.style.height = `${hgt}px`;
        el.style.background = pick(COLORS);
        el.style.borderRadius = circle ? "50%" : "2px";
        el.style.boxShadow = "0 0 0 1.5px rgba(50,15,90,0.7)";
      }
      stage.appendChild(el);
      const h = Math.pow(Math.random(), 0.8);
      particles.push({
        el,
        isEmoji,
        h,
        angle: rand(0, Math.PI * 2),
        speed: rand(2.2, 4.2) * (1.3 - h * 0.5),
        bobPhase: rand(0, Math.PI * 2),
        bobAmp: rand(4, 14),
        spinX: rand(200, 720),
        spinY: rand(200, 720),
        vx: 0,
        vy: 0,
        vz: 0,
        spinBoom: rand(-1080, 1080),
        x: 0,
        y: 0,
        z: 0,
      });
    }

    // Swirling wind bands give the funnel a solid outline over the white card.
    const bands = Array.from({ length: BAND_COUNT }, (_, i) => {
      const el = document.createElement("div");
      el.className = "fx-band";
      const color = BAND_COLORS[i % BAND_COLORS.length];
      const h = i / (BAND_COUNT - 1);
      const r = minR + (maxR - minR) * h;
      el.style.width = el.style.height = `${r * 2}px`;
      el.style.borderWidth = `${5 + h * 9}px`;
      el.style.borderTopColor = color;
      el.style.borderBottomColor = color;
      el.style.borderLeftColor = `${color}99`;
      el.style.borderRightColor = "transparent";
      stage.appendChild(el);
      return { el, h, r, angle: rand(0, 360), speed: rand(380, 620), x: 0, y: 0 };
    });

    let raf = 0;
    let exploded = false;
    let done = false;
    const start = performance.now();
    let last = start;
    let spinTime = 0; // accumulated angle-time with speed-up

    const frame = (now: number) => {
      const t = now - start;
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;

      if (t < SPIN_MS) {
        const p = t / SPIN_MS;
        const accel = 1 + p * p * 3.5; // spins up to ~4.5x
        spinTime += dt * accel;
        const secs = t / 1000;
        const grow = Math.min(1, t / 600); // tornado grows in
        // sway: the top leans more than the bottom
        const swayAt = (h: number) =>
          Math.sin(secs * 1.6) * vw * 0.08 * (0.3 + h) + Math.sin(secs * 3.1 + h * 3) * 12;
        for (const b of bands) {
          b.x = swayAt(b.h);
          b.y = -b.h * height * grow;
          b.el.style.opacity = String(0.85 * grow);
          b.el.style.transform = `translate3d(${b.x - b.r}px, ${b.y - b.r}px, 0) scale(${grow}) rotateX(78deg) rotateZ(${b.angle + spinTime * b.speed}deg)`;
        }
        for (const q of particles) {
          const a = q.angle + spinTime * q.speed;
          const r = (minR + (maxR - minR) * q.h) * grow;
          const x = Math.cos(a) * r + swayAt(q.h);
          const z = Math.sin(a) * r;
          const y = -q.h * height * grow + Math.sin(secs * 4 + q.bobPhase) * q.bobAmp;
          q.x = x;
          q.y = y;
          q.z = z;
          const depth = (z + maxR) / (2 * maxR); // 0 back, 1 front
          q.el.style.opacity = String(0.75 + 0.25 * depth);
          q.el.style.transform = q.isEmoji
            ? `translate3d(${x}px, ${y}px, ${z}px)`
            : `translate3d(${x}px, ${y}px, ${z}px) rotateX(${secs * q.spinX}deg) rotateY(${secs * q.spinY}deg)`;
        }
      } else {
        if (!exploded) {
          exploded = true;
          for (const q of particles) {
            const len = Math.hypot(q.x, q.z) || 1;
            const out = rand(900, 1800);
            q.vx = (q.x / len) * out + rand(-500, 500);
            q.vz = (q.z / len) * out + rand(-600, 900);
            q.vy = rand(-1400, 500);
          }
          flashRef.current?.classList.add("fx-flash-on");
          ringRef.current?.classList.add("fx-ring-on");
        }
        const e = Math.min(1, (t - SPIN_MS) / BOOM_MS);
        const ease = 1 - Math.pow(1 - e, 3);
        for (const b of bands) {
          const s = 1 + ease * 1.8;
          b.el.style.opacity = String(0.85 * (1 - e));
          b.el.style.transform = `translate3d(${b.x - b.r}px, ${b.y - b.r}px, 0) scale(${s}) rotateX(78deg) rotateZ(${b.angle + spinTime * b.speed + ease * 180}deg)`;
        }
        for (const q of particles) {
          const x = q.x + q.vx * ease;
          const y = q.y + q.vy * ease + 500 * e * e; // a little gravity
          const z = q.z + q.vz * ease;
          const s = 1 + ease * 0.6;
          q.el.style.opacity = String(1 - e);
          q.el.style.transform = `translate3d(${x}px, ${y}px, ${z}px) rotateZ(${q.spinBoom * ease}deg) rotateX(${q.spinBoom * ease * 0.7}deg) scale(${s})`;
        }
        if (e >= 1) {
          if (!done) {
            done = true;
            onDoneRef.current();
          }
          return;
        }
      }
      raf = requestAnimationFrame(frame);
    };
    raf = requestAnimationFrame(frame);

    return () => {
      cancelAnimationFrame(raf);
      for (const q of particles) q.el.remove();
      for (const b of bands) b.el.remove();
    };
  }, []);

  // Only ever mounted after user interaction; the guard keeps prerendering safe.
  if (typeof document === "undefined") return null;

  // Portalled to <body> so it sits in front of the game card and everything else.
  return createPortal(
    <div className="fx-tornado-root" aria-hidden="true">
      <style>{`
        .fx-tornado-root {
          position: fixed; inset: 0; pointer-events: none; z-index: 100; overflow: hidden;
          perspective: 900px; perspective-origin: 50% 40%;
        }
        .fx-tornado-stage {
          position: absolute; left: 50%; bottom: 6%; width: 0; height: 0;
          transform-style: preserve-3d; transform: rotateX(-8deg);
        }
        .fx-tp {
          position: absolute; left: 0; top: 0; margin: -10px 0 0 -10px;
          will-change: transform, opacity; backface-visibility: visible;
          filter: drop-shadow(0 2px 3px rgba(0,0,0,0.18));
        }
        .fx-band {
          position: absolute; left: 0; top: 0; box-sizing: border-box; border-style: solid; border-radius: 50%;
          opacity: 0; will-change: transform, opacity;
        }
        .fx-flash {
          position: absolute; inset: 0; opacity: 0;
          background: radial-gradient(circle at 50% 55%, #fff 0%, rgba(255,250,200,0.85) 25%, rgba(255,200,240,0.3) 55%, transparent 75%);
        }
        .fx-flash-on { animation: fx-flash 700ms ease-out forwards; }
        @keyframes fx-flash { 0% { opacity: 0; } 12% { opacity: 1; } 100% { opacity: 0; } }
        .fx-ring {
          position: absolute; left: 50%; top: 55%; width: 40px; height: 40px; margin: -20px 0 0 -20px;
          border-radius: 50%; opacity: 0;
          border: 10px solid #ff2fc0;
          box-shadow: 0 0 40px 10px rgba(255,220,120,0.8), inset 0 0 30px 6px rgba(255,120,220,0.6);
        }
        .fx-ring-on { animation: fx-ring 900ms cubic-bezier(.15,.7,.3,1) forwards; }
        @keyframes fx-ring {
          0% { opacity: 1; transform: scale(0.2); border-width: 18px; }
          100% { opacity: 0; transform: scale(40); border-width: 1px; }
        }
        @media (prefers-reduced-motion: reduce) {
          .fx-ring-on { animation-duration: 500ms; }
        }
      `}</style>
      <div ref={stageRef} className="fx-tornado-stage" />
      <div ref={flashRef} className="fx-flash" />
      <div ref={ringRef} className="fx-ring" />
    </div>,
    document.body
  );
}

// Deterministic pseudo-random so server and client markup match.
function seeded(seed: number) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

const RAIN_COUNT = 90;
const SPLASH_COUNT = 14;

const rng = seeded(42);
const DROPS = Array.from({ length: RAIN_COUNT }, (_, i) => {
  const layer = i % 3; // 0 far, 1 mid, 2 near
  return {
    left: rng() * 120 - 10,
    delay: -rng() * 2,
    dur: [1.1, 0.8, 0.55][layer] * (0.85 + rng() * 0.3),
    len: [30, 55, 85][layer] * (0.8 + rng() * 0.4),
    width: [1, 1.6, 2.4][layer],
    opacity: [0.3, 0.5, 0.75][layer] * (0.8 + rng() * 0.2),
    blur: [1, 0.4, 0][layer],
    extra: i >= 25,
  };
});
const SPLASHES = Array.from({ length: SPLASH_COUNT }, (_, i) => ({
  left: 4 + rng() * 92,
  bottom: 2 + rng() * 8,
  delay: rng() * 1.2,
  dur: 0.7 + rng() * 0.5,
  extra: i >= 5,
}));

export function RainStorm({ onDone, durationMs = 2500 }: { onDone: () => void; durationMs?: number }) {
  const onDoneRef = useRef(onDone);
  useEffect(() => {
    onDoneRef.current = onDone;
  }, [onDone]);

  useEffect(() => {
    const id = window.setTimeout(() => onDoneRef.current(), durationMs);
    return () => window.clearTimeout(id);
  }, [durationMs]);

  const fadeOut = Math.min(600, durationMs * 0.3);

  return (
    <div
      className="fx-rain-root"
      aria-hidden="true"
      style={{
        animation: `fx-rain-in 400ms ease-out both, fx-rain-out ${fadeOut}ms ease-in ${durationMs - fadeOut}ms forwards`,
      }}
    >
      <style>{`
        .fx-rain-root {
          position: fixed; inset: 0; pointer-events: none; z-index: 40; overflow: hidden;
          background: linear-gradient(180deg, rgba(40,55,80,0.45) 0%, rgba(70,90,120,0.28) 60%, rgba(60,80,110,0.35) 100%);
        }
        @keyframes fx-rain-in { from { opacity: 0; } to { opacity: 1; } }
        @keyframes fx-rain-out { from { opacity: 1; } to { opacity: 0; } }
        .fx-rain-sheet { position: absolute; inset: -10% -20%; transform: rotate(14deg); }
        .fx-drop {
          position: absolute; top: -15%; border-radius: 999px;
          background: linear-gradient(180deg, rgba(220,235,255,0) 0%, rgba(220,235,255,0.95) 100%);
          animation-name: fx-fall; animation-timing-function: linear; animation-iteration-count: infinite;
        }
        @keyframes fx-fall { from { transform: translateY(0); } to { transform: translateY(135vh); } }
        .fx-cloud {
          position: absolute; top: 2%; font-size: 96px; line-height: 1;
          filter: drop-shadow(0 8px 12px rgba(30,40,60,0.35)) saturate(0.6) brightness(0.9);
          animation: fx-drift 6s ease-in-out infinite alternate;
        }
        .fx-cloud-b { top: 6%; font-size: 72px; animation-duration: 7.5s; animation-direction: alternate-reverse; opacity: 0.85; }
        .fx-cloud-c { top: 0; font-size: 60px; animation-duration: 9s; opacity: 0.7; }
        @keyframes fx-drift { from { transform: translateX(-40px); } to { transform: translateX(40px); } }
        .fx-splash {
          position: absolute; width: 34px; height: 8px; margin-left: -17px; border-radius: 50%;
          border: 2px solid rgba(220,235,255,0.8); opacity: 0;
          animation: fx-splash ease-out infinite;
        }
        @keyframes fx-splash {
          0% { transform: scale(0.1); opacity: 0.9; }
          100% { transform: scale(1.6); opacity: 0; }
        }
        @media (prefers-reduced-motion: reduce) {
          .fx-extra { display: none; }
          .fx-cloud { animation: none; }
        }
      `}</style>
      <div className="fx-rain-sheet">
        {DROPS.map((d, i) => (
          <span
            key={i}
            className={`fx-drop${d.extra ? " fx-extra" : ""}`}
            style={{
              left: `${d.left}%`,
              width: d.width,
              height: d.len,
              opacity: d.opacity,
              filter: d.blur ? `blur(${d.blur}px)` : undefined,
              animationDuration: `${d.dur}s`,
              animationDelay: `${d.delay}s`,
            }}
          />
        ))}
      </div>
      <div className="fx-cloud" style={{ left: "8%" }}>☁️</div>
      <div className="fx-cloud fx-cloud-b" style={{ left: "62%" }}>☁️</div>
      <div className="fx-cloud fx-cloud-c fx-extra" style={{ left: "36%" }}>☁️</div>
      {SPLASHES.map((s, i) => (
        <span
          key={i}
          className={`fx-splash${s.extra ? " fx-extra" : ""}`}
          style={{
            left: `${s.left}%`,
            bottom: `${s.bottom}%`,
            animationDuration: `${s.dur}s`,
            animationDelay: `${s.delay}s`,
          }}
        />
      ))}
    </div>
  );
}

/** A short, full-screen fireworks show launched from two little cannons. */
export function Fireworks({ onDone }: { onDone: () => void }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const onDoneRef = useRef(onDone);
  useEffect(() => { onDoneRef.current = onDone; }, [onDone]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let width = 0, height = 0, raf = 0;
    const resize = () => {
      width = window.innerWidth; height = window.innerHeight;
      canvas.width = width * window.devicePixelRatio;
      canvas.height = height * window.devicePixelRatio;
      ctx.setTransform(window.devicePixelRatio, 0, 0, window.devicePixelRatio, 0, 0);
    };
    resize();
    window.addEventListener("resize", resize);
    const faces = ["😀", "😄", "😍", "😎", "🥳", "😊"];
    type Spark = { x: number; y: number; vx: number; vy: number; color: string; life: number; max: number; face?: string; size: number; gravity: number };
    const sparks: Spark[] = [];
    const launches = Array.from({ length: reduced ? 4 : 8 }, (_, i) => ({
      at: i * 440, from: i % 2 ? 0.87 : 0.13,
      x: rand(0.2, 0.8), y: rand(0.12, 0.5), color: pick(COLORS),
      face: pick(faces), style: i % 3, exploded: false,
    }));
    const start = performance.now();
    let last = start;
    const frame = (now: number) => {
      const elapsed = now - start;
      const dt = Math.min((now - last) / 16.67, 2); last = now;
      ctx.clearRect(0, 0, width, height);
      for (const shot of launches) {
        const progress = (elapsed - shot.at) / 650;
        if (progress >= 0 && progress < 1) {
          const x = (shot.from + (shot.x - shot.from) * progress) * width;
          const y = height - (height - shot.y * height) * (1 - (1 - progress) ** 2);
          ctx.beginPath(); ctx.moveTo(x, y + 25); ctx.lineTo(x, y);
          ctx.strokeStyle = shot.color; ctx.lineWidth = 4; ctx.shadowBlur = 15; ctx.shadowColor = shot.color; ctx.stroke(); ctx.shadowBlur = 0;
        } else if (progress >= 1 && !shot.exploded) {
          shot.exploded = true;
          const count = reduced ? 20 : 48;
          for (let i = 0; i < count; i++) {
            const angle = i / count * Math.PI * 2;
            const speed = shot.style === 1 ? (i % 2 ? 2 : 5) : rand(2, 5);
            sparks.push({ x: shot.x * width, y: shot.y * height, vx: Math.cos(angle) * speed, vy: Math.sin(angle) * speed, color: shot.style === 2 ? pick(COLORS) : shot.color, life: 0, max: rand(45, 75), size: rand(2, 5), gravity: shot.style === 1 ? 0.025 : 0.045 });
          }
          sparks.push({ x: shot.x * width, y: shot.y * height, vx: 0, vy: -0.3, color: shot.color, life: 0, max: 75, face: shot.face, size: 42, gravity: 0.01 });
        }
      }
      for (const p of sparks) {
        p.life += dt; if (p.life >= p.max) continue;
        p.x += p.vx * dt; p.y += p.vy * dt; p.vy += p.gravity * dt;
        ctx.globalAlpha = Math.min(1, (p.max - p.life) / 20);
        if (p.face) { ctx.font = `${p.size}px sans-serif`; ctx.textAlign = "center"; ctx.fillText(p.face, p.x, p.y); }
        else { ctx.beginPath(); ctx.fillStyle = p.color; ctx.shadowColor = p.color; ctx.shadowBlur = 12; ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2); ctx.fill(); ctx.shadowBlur = 0; }
      }
      ctx.globalAlpha = 1;
      if (elapsed < 5200) raf = requestAnimationFrame(frame); else onDoneRef.current();
    };
    raf = requestAnimationFrame(frame);
    return () => { cancelAnimationFrame(raf); window.removeEventListener("resize", resize); };
  }, []);

  return createPortal(
    <div aria-hidden="true" style={{ position: "fixed", inset: 0, zIndex: 100, pointerEvents: "none", overflow: "hidden" }}>
      <canvas ref={canvasRef} style={{ position: "absolute", inset: 0, width: "100%", height: "100%" }} />
      {[false, true].map((right) => (
        <svg key={String(right)} viewBox="0 0 100 85" style={{ position: "absolute", bottom: 0, [right ? "right" : "left"]: "7%", width: "clamp(65px, 12vw, 110px)", transform: right ? "scaleX(-1)" : undefined, filter: "drop-shadow(0 3px 3px #602050)" }}>
          <path d="M28 53 L55 8 L74 20 L49 65 Z" fill="#7139b6" stroke="#3d175e" strokeWidth="4" />
          <path d="M52 13 L57 5 L78 18 L73 26 Z" fill="#ffc83d" stroke="#803e18" strokeWidth="3" />
          <path d="M12 65 Q35 45 62 63 L74 76 H10 Z" fill="#ff6d8d" stroke="#80345f" strokeWidth="4" />
          <circle cx="36" cy="67" r="14" fill="#ffca40" stroke="#803e18" strokeWidth="4" />
          <circle cx="36" cy="67" r="4" fill="#803e18" />
        </svg>
      ))}
    </div>, document.body,
  );
}
