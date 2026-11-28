"use client";

import { useEffect, useState, type CSSProperties, type ReactNode } from "react";

export type SunState = "idle" | "explode" | "cloud";

type SunBadgeProps = {
  state: SunState;
  children: ReactNode;
  /** Sun size in px. Default 96. */
  size?: number;
  /** Animation stagger in ms. Default 0. */
  delay?: number;
  className?: string;
};

type Particle = {
  id: number;
  shape: "rect" | "circle" | "star";
  color: string;
  x: number;
  y: number;
  z: number;
  rx: number;
  ry: number;
  rz: number;
  w: number;
  d: number;
};

const COLORS = ["#ff4d6d", "#ffd60a", "#3a86ff", "#06d6a0", "#ff9f1c", "#b5179e", "#4cc9f0"];
const SHAPES: Particle["shape"][] = ["rect", "circle", "star"];

function makeParticles(size: number): Particle[] {
  return Array.from({ length: 24 }, (_, i) => {
    const angle = (i / 24) * Math.PI * 2 + (Math.random() - 0.5) * 0.5;
    const dist = size * (0.8 + Math.random() * 0.9);
    return {
      id: i,
      shape: SHAPES[i % 3],
      color: COLORS[Math.floor(Math.random() * COLORS.length)],
      x: Math.cos(angle) * dist,
      y: Math.sin(angle) * dist - size * 0.3,
      z: (Math.random() - 0.5) * size * 3,
      rx: (Math.random() - 0.5) * 1440,
      ry: (Math.random() - 0.5) * 1440,
      rz: (Math.random() - 0.5) * 720,
      w: Math.max(6, size * (0.07 + Math.random() * 0.06)),
      d: Math.random() * 120,
    };
  });
}

const STYLES = `
.sunb-root{position:relative;display:inline-flex;align-items:center;justify-content:center;perspective:600px;isolation:isolate}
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
.sunb-is-explode .sunb-sun{animation:sunb-pop .5s ease-out forwards}
.sunb-is-explode .sunb-glow{animation:sunb-flash .5s ease-out forwards}
.sunb-burst{position:absolute;left:50%;top:50%;width:0;height:0;transform-style:preserve-3d;pointer-events:none;z-index:2}
.sunb-p{position:absolute;left:0;top:0;opacity:0;background:var(--c);width:var(--w);height:var(--w);margin:calc(var(--w) / -2) 0 0 calc(var(--w) / -2);animation:sunb-fly 1.2s cubic-bezier(.2,.6,.4,1) forwards;animation-delay:calc(var(--d) + 280ms)}
.sunb-p-rect{height:calc(var(--w) * .5);border-radius:2px}
.sunb-p-circle{border-radius:9999px}
.sunb-p-star{clip-path:polygon(50% 0,61% 35%,98% 35%,68% 57%,79% 91%,50% 70%,21% 91%,32% 57%,2% 35%,39% 35%)}
@keyframes sunb-spin{
 0%{transform:rotateZ(0deg) rotateY(0deg) rotateX(0deg) scale(1)}
 25%{transform:rotateZ(90deg) rotateY(18deg) rotateX(-10deg) scale(1.05)}
 50%{transform:rotateZ(180deg) rotateY(0deg) rotateX(12deg) scale(1)}
 75%{transform:rotateZ(270deg) rotateY(-18deg) rotateX(-6deg) scale(1.05)}
 100%{transform:rotateZ(360deg) rotateY(0deg) rotateX(0deg) scale(1)}}
@keyframes sunb-breathe{0%,100%{transform:scale(.9);opacity:.75}50%{transform:scale(1.12);opacity:1}}
@keyframes sunb-pop{0%{transform:scale(1);opacity:1;filter:brightness(1)}50%{transform:scale(1.5);opacity:1;filter:brightness(2)}100%{transform:scale(1.9);opacity:0;filter:brightness(3)}}
@keyframes sunb-flash{0%{transform:scale(1);opacity:1}55%{transform:scale(2.2);opacity:1}100%{transform:scale(2.6);opacity:0}}
@keyframes sunb-fly{
 0%{opacity:1;transform:translate3d(0,0,0) rotateX(0) rotateY(0) rotateZ(0) scale(.4)}
 15%{opacity:1;transform:translate3d(calc(var(--x) * .45),calc(var(--y) * .45),calc(var(--z) * .45)) rotateX(calc(var(--rx) * .2)) rotateY(calc(var(--ry) * .2)) rotateZ(calc(var(--rz) * .2)) scale(1)}
 70%{opacity:1}
 100%{opacity:0;transform:translate3d(var(--x),calc(var(--y) + var(--fall)),var(--z)) rotateX(var(--rx)) rotateY(var(--ry)) rotateZ(var(--rz)) scale(.8)}}
@keyframes sunb-bob{0%,100%{transform:translateY(0)}50%{transform:translateY(-8%)}}
@keyframes sunb-rain{0%{opacity:0;transform:translateY(0)}15%{opacity:.9}100%{opacity:0;transform:translateY(var(--rain))}}
@media (prefers-reduced-motion: reduce){
 .sunb-sun .sunb-emoji{animation-duration:40s}
 .sunb-glow{animation:none}
 .sunb-cloud .sunb-emoji{animation-duration:6s}
}
`;

export default function SunBadge({
  state,
  children,
  size = 96,
  delay = 0,
  className = "",
}: SunBadgeProps) {
  const [particles, setParticles] = useState<Particle[]>([]);

  useEffect(() => {
    // Random values are generated client-side only, after mount, to avoid hydration mismatch.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setParticles(state === "explode" ? makeParticles(size) : []);
  }, [state, size]);

  const d = `${-delay}ms`;
  const emojiStyle: CSSProperties = { fontSize: size, animationDelay: d };

  return (
    <span
      className={`sunb-root sunb-is-${state} ${className}`}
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
      {particles.length > 0 && (
        <span className="sunb-burst" aria-hidden>
          {particles.map((p) => (
            <span
              key={p.id}
              className={`sunb-p sunb-p-${p.shape}`}
              style={
                {
                  "--c": p.color,
                  "--x": `${p.x}px`,
                  "--y": `${p.y}px`,
                  "--z": `${p.z}px`,
                  "--rx": `${p.rx}deg`,
                  "--ry": `${p.ry}deg`,
                  "--rz": `${p.rz}deg`,
                  "--w": `${p.w}px`,
                  "--d": `${p.d + delay}ms`,
                  "--fall": `${size * 1.2}px`,
                } as CSSProperties
              }
            />
          ))}
        </span>
      )}
      <span className="sunb-content">{children}</span>
    </span>
  );
}
