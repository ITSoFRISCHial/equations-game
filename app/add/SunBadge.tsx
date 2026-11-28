"use client";

import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from "react";
import { createPortal } from "react-dom";

export type SunState = "idle" | "explode" | "cloud";

type SunBadgeProps = {
  state: SunState;
  children: ReactNode;
  /** Sun size in px. Default 96. */
  size?: number;
  /** Idle/cloud animation stagger in ms. Default 0. */
  delay?: number;
  /** In "explode" state, how long the sun stays intact before it pops, in ms. Default 0. */
  popDelay?: number;
  className?: string;
};

/** Swell-and-wobble time before the sun snaps. */
const CHARGE_MS = 300;
/** Length of the burst after the snap. */
const BURST_MS = 600;
/** Time from the start of a sun's pop until its burst is essentially finished. */
export const POP_DURATION_MS = CHARGE_MS + BURST_MS;

type Phase = "intact" | "charge" | "popped";

type Particle = {
  id: number;
  shape: "rect" | "circle" | "star";
  color: string;
  x: number;
  y: number;
  rot: number;
  w: number;
};

type Burst = { x: number; y: number; tilt: number; particles: Particle[] };

// Saturated colors only: the game card is white.
const COLORS = ["#ff1f5a", "#ff7a00", "#ffc400", "#1f6bff", "#00b878", "#a100d6", "#00a6e0"];
const SHAPES: Particle["shape"][] = ["rect", "circle", "star"];
const RAY_COUNT = 12;

function makeParticles(size: number): Particle[] {
  return Array.from({ length: 22 }, (_, i) => {
    const angle = (i / 22) * Math.PI * 2 + (Math.random() - 0.5) * 0.4;
    const dist = size * (0.9 + Math.random() * 0.8);
    return {
      id: i,
      shape: SHAPES[i % 3],
      color: COLORS[Math.floor(Math.random() * COLORS.length)],
      x: Math.cos(angle) * dist,
      y: Math.sin(angle) * dist,
      rot: (Math.random() - 0.5) * 900,
      w: Math.max(11, size * (0.18 + Math.random() * 0.1)),
    };
  });
}

const STYLES = `
.sunb-root{position:relative;display:inline-flex;align-items:center;justify-content:center;perspective:600px;isolation:isolate}
.sunb-phase-charge{z-index:20}
.sunb-layer{position:absolute;left:50%;top:50%;width:0;height:0;display:flex;align-items:center;justify-content:center;pointer-events:none;z-index:0}
.sunb-emoji{display:block;line-height:1;user-select:none;transform-style:preserve-3d}
.sunb-sun{transition:opacity .4s ease, transform .4s ease}
.sunb-sun .sunb-emoji{filter:drop-shadow(0 0 10px rgba(255,200,40,.9)) drop-shadow(0 0 24px rgba(255,150,0,.55));animation:sunb-spin 9s linear infinite}
.sunb-glow{position:absolute;border-radius:9999px;background:radial-gradient(circle,rgba(255,230,120,.75) 0%,rgba(255,190,40,.35) 45%,rgba(255,170,0,0) 70%);animation:sunb-breathe 3s ease-in-out infinite}
.sunb-content{position:relative;z-index:1;color:inherit;paint-order:stroke fill;-webkit-text-stroke:4px #fff;text-shadow:0 0 3px #fff,0 0 6px #fff,0 2px 0 #fff}
.sunb-cloud{opacity:0;transform:scale(.4);transition:opacity .5s ease, transform .5s cubic-bezier(.34,1.56,.64,1)}
.sunb-cloud .sunb-emoji{animation:sunb-bob 2.4s ease-in-out infinite;filter:drop-shadow(0 4px 6px rgba(60,80,120,.35))}
.sunb-is-cloud .sunb-cloud{opacity:1;transform:scale(1)}
.sunb-is-cloud .sunb-sun{opacity:0;transform:scale(.5)}
.sunb-drop{position:absolute;width:5px;height:10px;border-radius:50% 50% 50% 50%/60% 60% 40% 40%;background:#3a86ff;opacity:0;animation:sunb-rain 1s linear infinite}
.sunb-phase-charge .sunb-sun{animation:sunb-charge ${CHARGE_MS}ms ease-in forwards}
.sunb-phase-popped .sunb-sun{opacity:0;transition:none}
.sunb-burst{position:fixed;width:0;height:0;pointer-events:none;z-index:90}
.sunb-burst>*{position:absolute;left:0;top:0;pointer-events:none}
.sunb-flash{width:var(--s);height:var(--s);margin:calc(var(--s) / -2) 0 0 calc(var(--s) / -2);border-radius:9999px;background:radial-gradient(circle,#fff 0%,#ffe100 32%,#ff8a00 55%,rgba(255,80,0,0) 72%);animation:sunb-flash 280ms ease-out both}
.sunb-boom{width:var(--s);height:var(--s);margin:calc(var(--s) / -2) 0 0 calc(var(--s) / -2);display:flex;align-items:center;justify-content:center;font-size:calc(var(--s) * .85);line-height:1;animation:sunb-boom 340ms ease-out both}
.sunb-ring{width:var(--s);height:var(--s);margin:calc(var(--s) / -2) 0 0 calc(var(--s) / -2);box-sizing:border-box;border-radius:9999px;border:7px solid #ff7a00;box-shadow:0 0 0 2px #9a2c00,inset 0 0 0 2px #9a2c00;animation:sunb-ring ${BURST_MS}ms cubic-bezier(.15,.7,.3,1) both}
.sunb-ray{width:calc(var(--s) * .5);height:8px;margin-top:-4px;transform-origin:0 50%;box-sizing:border-box;border-radius:9999px;background:#ffb000;border:2px solid #a83200;animation:sunb-ray ${BURST_MS * 0.8}ms cubic-bezier(.2,.7,.4,1) both}
.sunb-p{width:var(--w);height:var(--w);margin:calc(var(--w) / -2) 0 0 calc(var(--w) / -2);animation:sunb-fly ${BURST_MS}ms cubic-bezier(.15,.7,.4,1) both}
.sunb-p>span,.sunb-p>svg{display:block;width:100%;height:100%;box-sizing:border-box;background:var(--c);border:2px solid #3b1060}
.sunb-p>svg{background:none;border:0;overflow:visible}
.sunb-p-rect>span{height:60%;margin-top:20%;border-radius:2px}
.sunb-p-circle>span{border-radius:9999px}
.sunb-word{white-space:nowrap;font-weight:900;font-size:calc(var(--s) * .42);line-height:1;color:#ffe100;-webkit-text-stroke:6px #7a0b45;paint-order:stroke fill;text-shadow:0 4px 0 rgba(122,11,69,.45);animation:sunb-word ${BURST_MS}ms ease-out both}
@keyframes sunb-spin{
 0%{transform:rotateZ(0deg) rotateY(0deg) rotateX(0deg) scale(1)}
 25%{transform:rotateZ(90deg) rotateY(18deg) rotateX(-10deg) scale(1.05)}
 50%{transform:rotateZ(180deg) rotateY(0deg) rotateX(12deg) scale(1)}
 75%{transform:rotateZ(270deg) rotateY(-18deg) rotateX(-6deg) scale(1.05)}
 100%{transform:rotateZ(360deg) rotateY(0deg) rotateX(0deg) scale(1)}}
@keyframes sunb-breathe{0%,100%{transform:scale(.9);opacity:.75}50%{transform:scale(1.12);opacity:1}}
@keyframes sunb-charge{
 0%{transform:scale(1) rotate(0deg);filter:brightness(1) saturate(1)}
 25%{transform:scale(1.2) rotate(-16deg)}
 45%{transform:scale(1.15) rotate(15deg)}
 65%{transform:scale(1.4) rotate(-14deg)}
 82%{transform:scale(1.38) rotate(12deg)}
 100%{transform:scale(1.65) rotate(0deg);filter:brightness(1.15) saturate(1.8) hue-rotate(-14deg)}}
@keyframes sunb-flash{0%{opacity:1;transform:scale(.7)}35%{opacity:1;transform:scale(1.8)}100%{opacity:0;transform:scale(2.1)}}
@keyframes sunb-boom{0%{opacity:1;transform:scale(.5)}45%{opacity:1;transform:scale(1.35)}100%{opacity:0;transform:scale(1.55)}}
@keyframes sunb-ring{0%{opacity:1;transform:scale(.4)}70%{opacity:1}100%{opacity:0;transform:scale(2.7)}}
@keyframes sunb-ray{
 0%{opacity:1;transform:rotate(var(--a)) translateX(calc(var(--s) * .3)) scaleX(.4)}
 40%{opacity:1;transform:rotate(var(--a)) translateX(calc(var(--s) * .8)) scaleX(1.3)}
 100%{opacity:0;transform:rotate(var(--a)) translateX(calc(var(--s) * 1.45)) scaleX(.3)}}
@keyframes sunb-fly{
 0%{opacity:1;transform:translate(0,0) rotate(0deg) scale(.5)}
 55%{opacity:1;transform:translate(calc(var(--x) * .85),calc(var(--y) * .85)) rotate(calc(var(--rot) * .65)) scale(1.15)}
 80%{opacity:1}
 100%{opacity:0;transform:translate(var(--x),calc(var(--y) + var(--s) * .45)) rotate(var(--rot)) scale(.8)}}
@keyframes sunb-word{
 0%{opacity:0;transform:translate(-50%,-50%) rotate(var(--tilt)) scale(.3)}
 18%{opacity:1;transform:translate(-50%,-50%) rotate(var(--tilt)) scale(1.35)}
 32%{transform:translate(-50%,-50%) rotate(var(--tilt)) scale(1)}
 75%{opacity:1}
 100%{opacity:0;transform:translate(-50%,-80%) rotate(var(--tilt)) scale(1)}}
@keyframes sunb-soft{0%{opacity:0}15%,70%{opacity:1}100%{opacity:0}}
@keyframes sunb-bob{0%,100%{transform:translateY(0)}50%{transform:translateY(-8%)}}
@keyframes sunb-rain{0%{opacity:0;transform:translateY(0)}15%{opacity:.9}100%{opacity:0;transform:translateY(var(--rain))}}
@media (prefers-reduced-motion: reduce){
 .sunb-sun .sunb-emoji{animation-duration:40s}
 .sunb-glow{animation:none}
 .sunb-cloud .sunb-emoji{animation-duration:6s}
 .sunb-phase-charge .sunb-sun{animation:none;transform:scale(1.35)}
 .sunb-burst .sunb-p,.sunb-burst .sunb-ray,.sunb-burst .sunb-ring,.sunb-burst .sunb-flash{display:none}
 .sunb-boom{animation:sunb-soft ${BURST_MS}ms linear both}
 .sunb-word{transform:translate(-50%,-50%);animation:sunb-soft ${BURST_MS}ms linear both}
}
`;

function PopBurst({ burst, size }: { burst: Burst; size: number }) {
  return createPortal(
    <div
      className="sunb-burst"
      aria-hidden
      style={{ left: burst.x, top: burst.y, "--s": `${size}px` } as CSSProperties}
    >
      <span className="sunb-flash" />
      <span className="sunb-ring" />
      {Array.from({ length: RAY_COUNT }, (_, i) => (
        <span
          key={`ray-${i}`}
          className="sunb-ray"
          style={{ "--a": `${(i / RAY_COUNT) * 360 + 15}deg` } as CSSProperties}
        />
      ))}
      <span className="sunb-boom">💥</span>
      {burst.particles.map((p) => (
        <span
          key={p.id}
          className={`sunb-p sunb-p-${p.shape}`}
          style={
            {
              "--c": p.color,
              "--x": `${p.x}px`,
              "--y": `${p.y}px`,
              "--rot": `${p.rot}deg`,
              "--w": `${p.w}px`,
            } as CSSProperties
          }
        >
          {p.shape === "star" ? (
            <svg viewBox="0 0 100 100">
              <polygon
                points="50,0 63,34 100,36 71,59 82,96 50,74 18,96 29,59 0,36 37,34"
                fill={p.color}
                stroke="#3b1060"
                strokeWidth="9"
                strokeLinejoin="round"
              />
            </svg>
          ) : (
            <span />
          )}
        </span>
      ))}
      <span
        className="sunb-word"
        style={{ top: -size * 0.72, "--tilt": `${burst.tilt}deg` } as CSSProperties}
      >
        POP!
      </span>
    </div>,
    document.body
  );
}

export default function SunBadge({
  state,
  children,
  size = 96,
  delay = 0,
  popDelay = 0,
  className = "",
}: SunBadgeProps) {
  const rootRef = useRef<HTMLSpanElement>(null);
  const [phase, setPhase] = useState<Phase>("intact");
  const [burst, setBurst] = useState<Burst | null>(null);

  useEffect(() => {
    if (state !== "explode") return;

    // Answer buttons are transformed, so each is its own stacking context. Raise the
    // one holding this sun so neighbouring buttons do not cover the swelling sun.
    const button = rootRef.current?.closest("button") ?? null;
    const previousZ = button?.style.zIndex ?? "";
    const lower = () => {
      if (button) button.style.zIndex = previousZ;
    };

    const timers = [
      window.setTimeout(() => {
        if (button) button.style.zIndex = "20";
        setPhase("charge");
      }, popDelay),
      window.setTimeout(() => {
        lower();
        setPhase("popped");
        // Measured at the snap, since the button may be bouncing or scaled.
        const rect = rootRef.current?.getBoundingClientRect();
        if (!rect) return;
        // Random values are only generated client-side, so there is no hydration mismatch.
        setBurst({
          x: rect.left + rect.width / 2,
          y: rect.top + rect.height / 2,
          tilt: (Math.random() - 0.5) * 24,
          particles: makeParticles(size),
        });
      }, popDelay + CHARGE_MS),
      window.setTimeout(() => setBurst(null), popDelay + POP_DURATION_MS + 100),
    ];

    return () => {
      timers.forEach((id) => window.clearTimeout(id));
      lower();
      setPhase("intact");
      setBurst(null);
    };
  }, [state, popDelay, size]);

  const d = `${-delay}ms`;
  const emojiStyle: CSSProperties = { fontSize: size, animationDelay: d };

  return (
    <span
      ref={rootRef}
      className={`sunb-root sunb-is-${state} sunb-phase-${phase} ${className}`}
      style={{ minWidth: size, minHeight: size }}
    >
      <style>{STYLES}</style>
      <span className="sunb-layer sunb-sun" aria-hidden>
        <span
          className="sunb-glow"
          style={{ width: size * 1.3, height: size * 1.3, animationDelay: d }}
        />
        <span className="sunb-emoji" style={emojiStyle}>
          ☀️
        </span>
      </span>
      <span className="sunb-layer sunb-cloud" aria-hidden>
        <span className="sunb-emoji" style={{ ...emojiStyle, fontSize: size * 0.95 }}>
          🌧️
        </span>
        {state === "cloud" &&
          [-0.22, -0.05, 0.12, 0.28].map((off, i) => (
            <span
              key={i}
              className="sunb-drop"
              style={
                {
                  left: off * size,
                  top: size * 0.3,
                  animationDelay: `${i * 240 + delay}ms`,
                  "--rain": `${size * 0.4}px`,
                } as CSSProperties
              }
            />
          ))}
      </span>
      {burst && <PopBurst burst={burst} size={size} />}
      <span className="sunb-content">{children}</span>
    </span>
  );
}
