"use client";

import { useState, useEffect, useCallback, useMemo, useRef, useSyncExternalStore } from "react";
import RoundLengthPicker from "../RoundLengthPicker";
import SunBadge, { POP_DURATION_MS, type SunState } from "./SunBadge";
import { ConfettiTornado, Fireworks, RainStorm } from "./Effects";

interface Equation {
  num1: number;
  num2: number;
  operator: "+" | "-";
  answer: number;
}

interface CountingEmoji {
  emoji: string;
  name: string;
}

const COUNTING_EMOJIS: CountingEmoji[] = [
  { emoji: "🍎", name: "apple" },
  { emoji: "🍌", name: "banana" },
  { emoji: "🍪", name: "cookie" },
  { emoji: "🍕", name: "pizza" },
  { emoji: "🧁", name: "cupcake" },
  { emoji: "🍦", name: "ice cream" },
  { emoji: "🐶", name: "dog" },
  { emoji: "🐱", name: "cat" },
  { emoji: "🐰", name: "rabbit" },
  { emoji: "🐟", name: "fish" },
  { emoji: "🧸", name: "teddy bear" },
  { emoji: "🎈", name: "balloon" },
  { emoji: "⚽", name: "soccer ball" },
  { emoji: "🚗", name: "car" },
  { emoji: "🚌", name: "bus" },
  { emoji: "✈️", name: "airplane" },
  { emoji: "🚀", name: "rocket" },
  { emoji: "⭐", name: "star" },
  { emoji: "❤️", name: "heart" },
  { emoji: "🌸", name: "flower" },
  { emoji: "☀️", name: "sun" },
  { emoji: "🏠", name: "house" },
  { emoji: "🎁", name: "gift" },
  { emoji: "🧦", name: "sock" },
];


const MIN_MAX_SUM = 5;
const MAX_MAX_SUM = 200;
const DEFAULT_MAX_SUM = 20;
const MAX_SUM_PRESETS = [10, 20, 50, 100, 200];
const MAX_SUM_STORAGE_KEY = "add-game-max-sum";

// On a correct answer the suns pop one at a time: the equation tokens left to
// right, then the answer buttons left to right.
const POP_INTERVAL_MS = 450;
const EQUATION_TOKEN_COUNT = 5;
const CHOICE_COUNT = 5;
const LAST_POP_DELAY_MS = (EQUATION_TOKEN_COUNT + CHOICE_COUNT - 1) * POP_INTERVAL_MS;

const equationPopDelay = (index: number) => index * POP_INTERVAL_MS;
const choicePopDelay = (index: number) => (EQUATION_TOKEN_COUNT + index) * POP_INTERVAL_MS;

function clampMaxSum(value: string): number {
  const parsed = Math.round(Number(value));
  if (value.trim() === "" || !Number.isFinite(parsed)) return DEFAULT_MAX_SUM;
  return Math.min(MAX_MAX_SUM, Math.max(MIN_MAX_SUM, parsed));
}

function saveMaxSum(value: number) {
  try {
    window.localStorage.setItem(MAX_SUM_STORAGE_KEY, String(value));
  } catch {
    // Storage can be unavailable (private browsing); the setting still works for this visit.
  }
}

const NARROW_QUERY = "(max-width: 639px)";

function subscribeNarrow(onChange: () => void) {
  const query = window.matchMedia(NARROW_QUERY);
  query.addEventListener("change", onChange);
  return () => query.removeEventListener("change", onChange);
}

function useIsNarrow() {
  return useSyncExternalStore(
    subscribeNarrow,
    () => window.matchMedia(NARROW_QUERY).matches,
    () => false
  );
}

const TITLE_LETTERS = [
  { char: "E", color: "#FF0000" },
  { char: "q", color: "#FF7F00" },
  { char: "u", color: "#FFFF00" },
  { char: "a", color: "#00FF00" },
  { char: "+", color: "#0000FF" },
  { char: "i", color: "#4B0082" },
  { char: "o", color: "#9400D3" },
  { char: "n", color: "#FF0000" },
  { char: "s", color: "#FF7F00" },
];

interface FloatingSymbol {
  id: number;
  x: number;
  y: number;
  symbol: "+" | "-";
  size: number;
  opacity: number;
  speed: number;
  rotation: number;
  rotationSpeed: number;
}

function generateFloatingSymbols(count: number): FloatingSymbol[] {
  return Array.from({ length: count }, (_, i) => ({
    id: i,
    x: Math.random() * 100,
    y: Math.random() * 100,
    symbol: Math.random() > 0.5 ? "+" : "-",
    size: Math.random() * 40 + 30,
    opacity: Math.random() * 0.15 + 0.05,
    speed: Math.random() * 0.5 + 0.2,
    rotation: Math.random() * 360,
    rotationSpeed: (Math.random() - 0.5) * 2,
  }));
}

function FloatingBackground() {
  const [symbols, setSymbols] = useState<FloatingSymbol[]>([]);

  useEffect(() => {
    setSymbols(generateFloatingSymbols(15));

    const interval = setInterval(() => {
      setSymbols((prev) =>
        prev.map((s) => ({
          ...s,
          y: s.y - s.speed,
          rotation: s.rotation + s.rotationSpeed,
          ...(s.y < -10 ? { y: 110, x: Math.random() * 100 } : {}),
        }))
      );
    }, 50);

    return () => clearInterval(interval);
  }, []);

  return (
    <div className="fixed inset-0 pointer-events-none overflow-hidden z-0">
      {symbols.map((s) => (
        <div
          key={s.id}
          className="absolute font-bold text-white"
          style={{
            left: `${s.x}%`,
            top: `${s.y}%`,
            fontSize: `${s.size}px`,
            opacity: s.opacity,
            transform: `rotate(${s.rotation}deg)`,
            transition: "top 0.05s linear",
          }}
        >
          {s.symbol}
        </div>
      ))}
    </div>
  );
}

function IntroAnimation({ onComplete }: { onComplete: () => void }) {
  const [isForming, setIsForming] = useState(false);

  const initialPositions = useMemo(() =>
    TITLE_LETTERS.map(() => ({
      x: Math.random() * 80 + 10,
      y: Math.random() * 80 + 10,
      rotation: Math.random() * 720 - 360,
      scale: Math.random() * 0.5 + 0.8,
    })),
    []
  );

  const finalPositions = useMemo(() =>
    TITLE_LETTERS.map((_, i) => ({
      x: 50 + (i - 4) * 6,
      y: 50,
      rotation: 0,
      scale: 1,
    })),
    []
  );

  useEffect(() => {
    const formTimeout = setTimeout(() => {
      setIsForming(true);
    }, 100);

    const completeTimeout = setTimeout(() => {
      onComplete();
    }, 3000);

    return () => {
      clearTimeout(formTimeout);
      clearTimeout(completeTimeout);
    };
  }, [onComplete]);

  const positions = isForming ? finalPositions : initialPositions;

  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center">
      <FloatingBackground />
      {TITLE_LETTERS.map((letter, index) => (
        <div
          key={index}
          className="absolute font-bold text-6xl md:text-8xl"
          style={{
            left: `${positions[index]?.x || 50}%`,
            top: `${positions[index]?.y || 50}%`,
            color: letter.color,
            transform: `translate(-50%, -50%) rotate(${positions[index]?.rotation || 0}deg) scale(${positions[index]?.scale || 1})`,
            transition: "all 2.5s cubic-bezier(0.34, 1.56, 0.64, 1)",
            textShadow: `0 0 20px ${letter.color}, 0 0 40px ${letter.color}`,
          }}
        >
          {letter.char}
        </div>
      ))}
    </div>
  );
}

function randomInt(maxInclusive: number): number {
  return Math.floor(Math.random() * (maxInclusive + 1));
}

// maxSum caps the total for addition and the starting number for subtraction.
function generateEquation(maxSum: number): Equation {
  const isAddition = Math.random() > 0.5;

  if (isAddition) {
    const answer = randomInt(maxSum);
    const num1 = randomInt(answer);
    const num2 = answer - num1;
    return { num1, num2, operator: "+", answer };
  } else {
    const num1 = randomInt(maxSum);
    const num2 = randomInt(num1);
    const answer = num1 - num2;
    return { num1, num2, operator: "-", answer };
  }
}

function shuffle<T>(items: T[]): T[] {
  const result = [...items];
  for (let i = result.length - 1; i > 0; i--) {
    const j = randomInt(i);
    [result[i], result[j]] = [result[j], result[i]];
  }
  return result;
}

// The correct answer plus nearby wrong ones, all within 0..maxSum.
// maxSum is at least MIN_MAX_SUM, so there are always enough distinct values.
function generateAnswerChoices(correctAnswer: number, maxSum: number): number[] {
  let nearby: number[] = [];
  for (let radius = 5; nearby.length < CHOICE_COUNT - 1 && radius <= maxSum + 5; radius++) {
    nearby = [];
    const low = Math.max(0, correctAnswer - radius);
    const high = Math.min(maxSum, correctAnswer + radius);
    for (let value = low; value <= high; value++) {
      if (value !== correctAnswer) nearby.push(value);
    }
  }

  return shuffle([correctAnswer, ...shuffle(nearby).slice(0, CHOICE_COUNT - 1)]);
}

function getRandomEmoji(): CountingEmoji {
  return COUNTING_EMOJIS[Math.floor(Math.random() * COUNTING_EMOJIS.length)];
}

function pluralize(name: string, count: number): string {
  if (count === 1) return name;
  if (name.endsWith("s") || name.endsWith("sh") || name.endsWith("ch")) {
    return name + "es";
  }
  if (name.endsWith("y") && !["a", "e", "i", "o", "u"].includes(name[name.length - 2])) {
    return name.slice(0, -1) + "ies";
  }
  return name + "s";
}

function EmojiRows({
  count,
  emoji,
  itemClassName,
  maxPerRow = 5,
}: {
  count: number;
  emoji: string;
  itemClassName: string;
  maxPerRow?: number;
}) {
  const rows: string[][] = [];
  let remaining = count;

  while (remaining > 0) {
    const rowCount = Math.min(remaining, maxPerRow);
    rows.push(Array(rowCount).fill(emoji));
    remaining -= rowCount;
  }

  return (
    <div className="flex flex-col items-center gap-0.5">
      {rows.map((row, i) => (
        <div key={i} className="flex gap-0.5">
          {row.map((e, j) => (
            <span key={j} className={itemClassName}>{e}</span>
          ))}
        </div>
      ))}
    </div>
  );
}

// A 2x5 frame holding exactly ten tiny emojis.
function TenFrame({ emoji }: { emoji: string }) {
  return (
    <div className="grid grid-cols-5 rounded border border-purple-400 bg-white p-px">
      {Array.from({ length: 10 }, (_, i) => (
        <span
          key={i}
          className="flex h-2 w-2 items-center justify-center text-[6px] leading-none sm:h-2.5 sm:w-2.5 sm:text-[8px]"
        >
          {emoji}
        </span>
      ))}
    </div>
  );
}

// Up to 20 items are shown one by one. Larger counts are grouped into
// hundreds tiles, ten-frames and loose ones so they stay countable and fit.
function EmojiGroup({ count, emoji }: { count: number; emoji: string }) {
  if (count <= 20) {
    return (
      <EmojiRows count={count} emoji={emoji} itemClassName="text-[13px] sm:text-lg md:text-xl" />
    );
  }

  const hundreds = Math.floor(count / 100);
  const tens = Math.floor((count % 100) / 10);
  const ones = count % 10;

  return (
    <div className="flex flex-col items-center gap-1">
      {Array.from({ length: hundreds }, (_, i) => (
        <div
          key={i}
          className="whitespace-nowrap rounded-md border-2 border-purple-600 bg-purple-100 px-2 text-xs font-bold text-purple-900 sm:text-sm"
        >
          100 × {emoji}
        </div>
      ))}
      {tens > 0 && (
        <div className="flex flex-wrap justify-center gap-0.5">
          {Array.from({ length: tens }, (_, i) => (
            <TenFrame key={i} emoji={emoji} />
          ))}
        </div>
      )}
      {ones > 0 && <EmojiRows count={ones} emoji={emoji} itemClassName="text-[11px] sm:text-sm" />}
    </div>
  );
}

function EmojiNumberGroup({
  count,
  emoji,
  sunState,
  delay,
  popDelay,
  size,
}: {
  count: number;
  emoji: string;
  sunState: SunState;
  delay: number;
  popDelay: number;
  size: number;
}) {
  return (
    <div className="flex min-w-0 flex-1 flex-col items-center">
      <SunBadge
        state={sunState}
        size={size}
        delay={delay}
        popDelay={popDelay}
        className="text-3xl sm:text-4xl font-bold text-gray-800 mb-1"
      >
        {count}
      </SunBadge>
      <div className="bg-gray-100 rounded-xl p-1 sm:p-1.5 min-h-[48px] sm:min-h-[60px] max-w-full flex items-center justify-center">
        <EmojiGroup count={count} emoji={emoji} />
      </div>
    </div>
  );
}

function EmojiEquationDisplay({
  equation,
  currentEmoji,
  sunState,
}: {
  equation: Equation;
  currentEmoji: CountingEmoji;
  sunState: SunState;
}) {
  const isNarrow = useIsNarrow();
  const numberSize = isNarrow ? 52 : 64;
  const symbolSize = 40;
  const symbolClassName = "text-3xl sm:text-4xl font-bold text-gray-800";

  return (
    <div className="flex items-center justify-center gap-1 sm:gap-2 w-full">
      {/* First group */}
      <EmojiNumberGroup
        count={equation.num1}
        emoji={currentEmoji.emoji}
        sunState={sunState}
        size={numberSize}
        delay={0}
        popDelay={equationPopDelay(0)}
      />

      {/* Operator */}
      <SunBadge state={sunState} size={symbolSize} delay={80} popDelay={equationPopDelay(1)} className={symbolClassName}>
        {equation.operator === "-" ? "−" : "+"}
      </SunBadge>

      {/* Second group */}
      <EmojiNumberGroup
        count={equation.num2}
        emoji={currentEmoji.emoji}
        sunState={sunState}
        size={numberSize}
        delay={160}
        popDelay={equationPopDelay(2)}
      />

      {/* Equals */}
      <SunBadge state={sunState} size={symbolSize} delay={240} popDelay={equationPopDelay(3)} className={symbolClassName}>
        =
      </SunBadge>

      {/* Question mark */}
      <SunBadge state={sunState} size={symbolSize} delay={320} popDelay={equationPopDelay(4)} className={symbolClassName}>
        ?
      </SunBadge>
    </div>
  );
}

function TextEquationDisplay({ equation, sunState }: { equation: Equation; sunState: SunState }) {
  const isNarrow = useIsNarrow();
  const tokens = [
    String(equation.num1),
    equation.operator === "-" ? "−" : "+",
    String(equation.num2),
    "=",
    "?",
  ];
  // Three-digit numbers use a smaller font on wide screens so the row still fits the card.
  const isLong = Math.max(equation.num1, equation.num2) >= 100;
  return (
    <div className="flex items-center justify-center gap-0 md:gap-2">
      {tokens.map((t, i) => (
        <SunBadge
          key={i}
          state={sunState}
          size={isNarrow ? 56 : 76}
          delay={i * 80}
          popDelay={equationPopDelay(i)}
          className={`text-3xl sm:text-5xl ${isLong ? "" : "md:text-6xl"} font-bold text-gray-800`}
        >
          {t}
        </SunBadge>
      ))}
    </div>
  );
}

function PlayButton({
  equation,
  isEmojiMode,
  currentEmoji
}: {
  equation: Equation;
  isEmojiMode: boolean;
  currentEmoji: CountingEmoji;
}) {
  const [isSpeaking, setIsSpeaking] = useState(false);

  const speak = useCallback(() => {
    if (typeof window === "undefined" || !window.speechSynthesis) return;

    window.speechSynthesis.cancel();

    let text: string;
    if (isEmojiMode) {
      const pluralName = pluralize(currentEmoji.name, equation.num1);
      const pluralName2 = pluralize(currentEmoji.name, equation.num2);
      if (equation.operator === "+") {
        text = `If I have ${equation.num1} ${pluralName} and add ${equation.num2} ${pluralName2}, how many ${pluralName} do I have?`;
      } else {
        text = `If I have ${equation.num1} ${pluralName} and take away ${equation.num2} ${pluralName2}, how many ${pluralName} do I have?`;
      }
    } else {
      const operatorWord = equation.operator === "+" ? "plus" : "minus";
      text = `What is ${equation.num1} ${operatorWord} ${equation.num2}?`;
    }

    const utterance = new SpeechSynthesisUtterance(text);
    utterance.rate = 0.9;
    utterance.onstart = () => setIsSpeaking(true);
    utterance.onend = () => setIsSpeaking(false);
    utterance.onerror = () => setIsSpeaking(false);

    window.speechSynthesis.speak(utterance);
  }, [equation, isEmojiMode, currentEmoji]);

  return (
    <button
      onClick={speak}
      disabled={isSpeaking}
      className={`flex items-center justify-center w-12 h-12 rounded-full transition-all ${
        isSpeaking
          ? "bg-purple-300 scale-110"
          : "bg-purple-500 hover:bg-purple-600 hover:scale-110"
      } shadow-lg`}
      aria-label="Read equation aloud"
    >
      <svg
        className="w-6 h-6 text-white"
        fill="currentColor"
        viewBox="0 0 24 24"
      >
        <path d="M8 5v14l11-7z"/>
      </svg>
    </button>
  );
}

function ModeToggle({
  isEmojiMode,
  onToggle
}: {
  isEmojiMode: boolean;
  onToggle: () => void;
}) {
  return (
    <button
      onClick={onToggle}
      className="flex items-center gap-2 px-3 py-1.5 bg-white/80 rounded-full shadow-md hover:bg-white transition-colors text-sm"
    >
      <span className={!isEmojiMode ? "font-bold" : "text-gray-500"}>123</span>
      <div
        className={`w-10 h-5 rounded-full relative transition-colors ${
          isEmojiMode ? "bg-purple-500" : "bg-gray-300"
        }`}
      >
        <div
          className={`absolute top-0.5 w-4 h-4 bg-white rounded-full shadow transition-transform ${
            isEmojiMode ? "translate-x-5" : "translate-x-0.5"
          }`}
        />
      </div>
      <span className={isEmojiMode ? "font-bold" : "text-gray-500"}>🍎</span>
    </button>
  );
}

function RainbowTitle() {
  return (
    <h1 className="text-3xl sm:text-4xl md:text-6xl font-bold mb-4 sm:mb-6 md:mb-8 [@media(max-height:700px)]:mb-2 [@media(max-height:700px)]:text-4xl text-center">
      {TITLE_LETTERS.map((letter, index) => (
        <span key={index} style={{ color: letter.color }}>
          {letter.char}
        </span>
      ))}
    </h1>
  );
}

function MaxSumSetting({
  draft,
  onDraftChange,
  onCommit,
}: {
  draft: string;
  onDraftChange: (value: string) => void;
  onCommit: (value: string) => void;
}) {
  const value = clampMaxSum(draft);

  return (
    <fieldset className="mb-4 sm:mb-6 [@media(max-height:700px)]:mb-3 rounded-2xl bg-purple-50 p-3 text-gray-700">
      <legend className="sr-only">Biggest total</legend>
      <div className="flex items-center justify-center gap-2">
        <label htmlFor="max-sum" className="text-base sm:text-lg font-bold">
          Numbers up to
        </label>
        <input
          id="max-sum"
          type="number"
          inputMode="numeric"
          min={MIN_MAX_SUM}
          max={MAX_MAX_SUM}
          value={draft}
          onChange={(e) => onDraftChange(e.target.value)}
          onBlur={() => onCommit(draft)}
          onKeyDown={(e) => {
            if (e.key === "Enter") e.currentTarget.blur();
          }}
          className="w-20 rounded-lg border-2 border-purple-300 bg-white py-1 text-center text-xl font-bold text-gray-900 focus:border-purple-600 focus:outline-none"
        />
      </div>
      <input
        type="range"
        min={MIN_MAX_SUM}
        max={MAX_MAX_SUM}
        value={value}
        onChange={(e) => onCommit(e.target.value)}
        aria-label="Biggest total slider"
        className="my-2 block w-full cursor-pointer accent-purple-600"
      />
      <div className="flex justify-center gap-1 sm:gap-2">
        {MAX_SUM_PRESETS.map((preset) => (
          <button
            key={preset}
            type="button"
            onClick={() => onCommit(String(preset))}
            aria-pressed={value === preset}
            className={`min-w-0 flex-1 rounded-full py-1.5 text-sm sm:text-base font-bold transition-colors ${
              value === preset
                ? "bg-purple-600 text-white"
                : "bg-white text-purple-700 shadow hover:bg-purple-100"
            }`}
          >
            {preset}
          </button>
        ))}
      </div>
      <p className="mt-2 text-xs text-gray-500">Biggest total when adding, or starting number when subtracting.</p>
    </fieldset>
  );
}

function randomCelebration() {
  return (["pop", "tornado", "fireworks"] as const)[Math.floor(Math.random() * 3)];
}

export default function MathGame() {
  const [gameState, setGameState] = useState<"intro" | "start" | "playing" | "feedback" | "roundEnd">("intro");
  const [equation, setEquation] = useState<Equation | null>(null);
  const [choices, setChoices] = useState<number[]>([]);
  const [selectedAnswer, setSelectedAnswer] = useState<number | null>(null);
  const [isCorrect, setIsCorrect] = useState<boolean | null>(null);
  const [score, setScore] = useState({ correct: 0, wrong: 0 });
  const [questionNumber, setQuestionNumber] = useState(0);
  const [equationsPerRound, setEquationsPerRound] = useState(4);
  const [celebration, setCelebration] = useState<"pop" | "tornado" | "fireworks" | null>(null);
  const [showRain, setShowRain] = useState(false);
  const [isEmojiMode, setIsEmojiMode] = useState(false);
  const [currentEmoji, setCurrentEmoji] = useState<CountingEmoji>(COUNTING_EMOJIS[0]);
  // The text in the number input; it is clamped on blur and when a round starts.
  const [maxSumDraft, setMaxSumDraft] = useState(String(DEFAULT_MAX_SUM));
  // The limit used by the round in progress.
  const [roundMaxSum, setRoundMaxSum] = useState(DEFAULT_MAX_SUM);
  const hasAdvancedRef = useRef(false);

  // Read the saved setting after mount to avoid a hydration mismatch.
  useEffect(() => {
    try {
      const saved = window.localStorage.getItem(MAX_SUM_STORAGE_KEY);
      // eslint-disable-next-line react-hooks/set-state-in-effect
      if (saved !== null) setMaxSumDraft(String(clampMaxSum(saved)));
    } catch {
      // Keep the default when storage is unavailable.
    }
  }, []);

  const commitMaxSum = (value: string) => {
    const next = clampMaxSum(value);
    setMaxSumDraft(String(next));
    saveMaxSum(next);
    return next;
  };

  const handleIntroComplete = useCallback(() => {
    setGameState("start");
  }, []);

  const startNewQuestion = useCallback((maxSum: number) => {
    const newEquation = generateEquation(maxSum);
    hasAdvancedRef.current = false;
    setEquation(newEquation);
    setChoices(generateAnswerChoices(newEquation.answer, maxSum));
    setSelectedAnswer(null);
    setIsCorrect(null);
    setCelebration(null);
    setCurrentEmoji(getRandomEmoji());
    setGameState("playing");
  }, []);

  const startGame = () => {
    const maxSum = commitMaxSum(maxSumDraft);
    setRoundMaxSum(maxSum);
    setScore({ correct: 0, wrong: 0 });
    setQuestionNumber(1);
    startNewQuestion(maxSum);
  };

  const handleAnswer = (answer: number) => {
    if (gameState !== "playing" || !equation) return;

    setSelectedAnswer(answer);
    const correct = answer === equation.answer;
    setIsCorrect(correct);
    setGameState("feedback");

    if (correct) {
      setCelebration(randomCelebration());
      setScore((prev) => ({ ...prev, correct: prev.correct + 1 }));
    } else {
      setScore((prev) => ({ ...prev, wrong: prev.wrong + 1 }));
      setShowRain(true);
    }
  };

  const nextQuestion = () => {
    if (hasAdvancedRef.current) return;
    hasAdvancedRef.current = true;

    if (questionNumber >= equationsPerRound) {
      setGameState("roundEnd");
    } else {
      setQuestionNumber((prev) => prev + 1);
      startNewQuestion(roundMaxSum);
    }
  };

  // The effects call onDone from timers, so route through a ref to always
  // run the latest nextQuestion (it reads questionNumber).
  const nextQuestionRef = useRef(nextQuestion);
  useEffect(() => {
    nextQuestionRef.current = nextQuestion;
  });
  const handleCelebrationDone = useCallback(() => {
    setCelebration(null);
    nextQuestionRef.current();
  }, []);
  useEffect(() => {
    if (celebration !== "pop") return;
    const timer = window.setTimeout(handleCelebrationDone, LAST_POP_DELAY_MS + POP_DURATION_MS);
    return () => window.clearTimeout(timer);
  }, [celebration, handleCelebrationDone]);
  const handleRainDone = useCallback(() => {
    setShowRain(false);
    nextQuestionRef.current();
  }, []);

  const sunState: SunState =
    gameState === "feedback" ? (isCorrect ? (celebration === "pop" ? "explode" : "idle") : "cloud") : "idle";

  const toggleMode = () => {
    setIsEmojiMode((prev) => !prev);
  };

  const getButtonColor = (index: number, choice: number) => {
    if (gameState === "feedback" && equation) {
      // Correct answer - always show green. It only bounces after a wrong guess,
      // so that nothing moves or covers the suns while they pop.
      if (choice === equation.answer) {
        return isCorrect
          ? "bg-green-500 hover:bg-green-500"
          : "bg-green-500 hover:bg-green-500 scale-110 animate-bounce";
      }
      // Wrong answer that was selected - show red
      if (choice === selectedAnswer && !isCorrect) {
        return "bg-red-500 hover:bg-red-500";
      }
      // Other answers when wrong - gray them out
      if (!isCorrect) {
        return "bg-gray-400 hover:bg-gray-400 opacity-50";
      }
    }
    const colors = [
      "bg-red-500 hover:bg-red-600",
      "bg-orange-500 hover:bg-orange-600",
      "bg-yellow-500 hover:bg-yellow-600",
      "bg-green-500 hover:bg-green-600",
      "bg-blue-500 hover:bg-blue-600",
    ];
    return colors[index];
  };

  const showFloatingBackground = gameState === "start" || gameState === "roundEnd";

  return (
    <div className="min-h-screen w-full overflow-x-hidden bg-gradient-to-br from-purple-400 via-pink-400 to-red-400 flex flex-col items-center justify-center p-2 sm:p-4 relative">
      {gameState === "intro" && <IntroAnimation onComplete={handleIntroComplete} />}

      {showFloatingBackground && <FloatingBackground />}

      {celebration === "tornado" && <ConfettiTornado onDone={handleCelebrationDone} />}
      {celebration === "fireworks" && <Fireworks onDone={handleCelebrationDone} />}
      {showRain && <RainStorm onDone={handleRainDone} durationMs={3000} />}

      {gameState !== "intro" && <RainbowTitle />}

      {gameState === "start" && (
        <div className="bg-white rounded-3xl p-5 sm:p-8 [@media(max-height:700px)]:p-5 shadow-2xl text-center relative z-10 w-full max-w-sm sm:max-w-md">
          <p className="text-xl sm:text-2xl mb-2 sm:mb-4 [@media(max-height:700px)]:mb-1 text-gray-700">Ready to play?</p>
          <p className="text-base sm:text-lg mb-3 sm:mb-4 [@media(max-height:700px)]:mb-2 text-gray-500">Answer {equationsPerRound} math questions!</p>
          <RoundLengthPicker value={equationsPerRound} onChange={setEquationsPerRound} />
          <MaxSumSetting draft={maxSumDraft} onDraftChange={setMaxSumDraft} onCommit={commitMaxSum} />
          <button
            onClick={startGame}
            className="bg-gradient-to-r from-green-400 to-blue-500 text-white text-2xl sm:text-3xl font-bold py-3 sm:py-4 [@media(max-height:700px)]:py-2 px-8 sm:px-12 rounded-full transform hover:scale-110 transition-transform shadow-lg"
          >
            Start!
          </button>
        </div>
      )}

      {(gameState === "playing" || gameState === "feedback") && equation && (
        <div className="bg-white rounded-2xl sm:rounded-3xl p-3 sm:p-6 md:p-8 [@media(max-height:700px)]:py-3 shadow-2xl text-center w-full max-w-sm sm:max-w-md md:max-w-lg relative z-50 flex flex-col">
          {/* Header with score, mode toggle, and play button */}
          <div className="flex items-center justify-between mb-2 sm:mb-4 [@media(max-height:700px)]:mb-1 gap-2">
            <span className="text-green-600 font-bold text-sm sm:text-lg">✓ {score.correct}</span>
            <div className="flex items-center gap-2">
              <ModeToggle isEmojiMode={isEmojiMode} onToggle={toggleMode} />
              <PlayButton equation={equation} isEmojiMode={isEmojiMode} currentEmoji={currentEmoji} />
            </div>
            <span className="text-red-600 font-bold text-sm sm:text-lg">✗ {score.wrong}</span>
          </div>

          <div className="text-xs sm:text-sm text-gray-500 mb-2 sm:mb-4 [@media(max-height:700px)]:mb-1">
            Question {questionNumber} of {equationsPerRound}
          </div>

          {/* Equation Display */}
          <div className="mb-4 sm:mb-6 md:mb-8 [@media(max-height:700px)]:mb-3 flex items-center justify-center min-h-[80px] sm:min-h-[120px] [@media(max-height:700px)]:min-h-[80px]">
            {isEmojiMode ? (
              <EmojiEquationDisplay equation={equation} currentEmoji={currentEmoji} sunState={sunState} />
            ) : (
              <TextEquationDisplay equation={equation} sunState={sunState} />
            )}
          </div>

          {/* Answer Choices */}
          <div className="grid grid-cols-5 gap-1 sm:gap-2 md:gap-3 mb-1 sm:mb-2">
            {choices.map((choice, index) => (
              <button
                key={index}
                onClick={() => handleAnswer(choice)}
                disabled={gameState === "feedback"}
                className={`${getButtonColor(index, choice)} flex min-w-0 items-center justify-center text-white text-lg sm:text-2xl md:text-3xl font-bold py-2 sm:py-4 [@media(max-height:700px)]:py-2 px-0 rounded-lg sm:rounded-xl transition-all duration-200 ${
                  gameState === "playing" ? "hover:scale-110 active:scale-95" : ""
                } shadow-lg disabled:cursor-not-allowed`}
              >
                <SunBadge
                  state={
                    gameState === "feedback"
                      ? isCorrect
                        ? "explode"
                        : choice === equation.answer
                        ? "idle"
                        : "cloud"
                      : "idle"
                  }
                  size={52}
                  delay={index * 120}
                  popDelay={choicePopDelay(index)}
                  className="text-gray-900"
                >
                  {choice}
                </SunBadge>
              </button>
            ))}
          </div>

          {/* Feedback (space is reserved so the card does not shift while suns pop) */}
          <div className="flex min-h-[32px] sm:min-h-[40px] items-center justify-center">
            {gameState === "feedback" &&
              (isCorrect ? (
                <div className="text-xl sm:text-3xl font-bold text-green-600 animate-bounce">
                  Correct!
                </div>
              ) : (
                <div className="text-lg sm:text-2xl font-bold text-red-600">
                  The answer was {equation.answer}
                </div>
              ))}
          </div>
        </div>
      )}

      {gameState === "roundEnd" && (
        <div className="bg-white rounded-3xl p-5 sm:p-8 [@media(max-height:700px)]:p-4 shadow-2xl text-center relative z-10 w-full max-w-sm sm:max-w-md">
          <h2 className="text-2xl sm:text-4xl font-bold mb-3 sm:mb-6 [@media(max-height:700px)]:mb-1 text-gray-800">Round Complete!</h2>
          <div className="text-4xl sm:text-6xl mb-3 [@media(max-height:700px)]:mb-1 [@media(max-height:700px)]:text-3xl">
            {score.correct === equationsPerRound ? "⭐" : score.correct >= 2 ? "👏" : "💪"}
          </div>
          <div className="text-xl sm:text-2xl mb-3 [@media(max-height:700px)]:mb-1">
            <span className="text-green-600 font-bold">{score.correct} correct</span>
            {" "}&{" "}
            <span className="text-red-600 font-bold">{score.wrong} wrong</span>
          </div>
          <p className="text-lg sm:text-xl text-gray-600 mb-3 sm:mb-4 [@media(max-height:700px)]:mb-2 [@media(max-height:700px)]:text-base">
            {score.correct === equationsPerRound
              ? "Perfect! You're a math superstar!"
              : score.correct >= 2
              ? "Great job! Keep practicing!"
              : "Good try! Let's practice more!"}
          </p>
          <RoundLengthPicker value={equationsPerRound} onChange={setEquationsPerRound} />
          <MaxSumSetting draft={maxSumDraft} onDraftChange={setMaxSumDraft} onCommit={commitMaxSum} />
          <button
            onClick={startGame}
            className="bg-gradient-to-r from-green-400 to-blue-500 text-white text-xl sm:text-2xl font-bold py-3 sm:py-4 [@media(max-height:700px)]:py-2 px-8 sm:px-10 rounded-full transform hover:scale-110 transition-transform shadow-lg"
          >
            Play Again!
          </button>
        </div>
      )}
    </div>
  );
}
