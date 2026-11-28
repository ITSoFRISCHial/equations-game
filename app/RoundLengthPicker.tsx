"use client";

export default function RoundLengthPicker({ value, onChange }: { value: number; onChange: (value: number) => void }) {
  return (
    <fieldset className="mb-4 rounded-2xl bg-purple-50 p-3 text-gray-700">
      <legend className="sr-only">Equations per round</legend>
      <p className="mb-2 text-base font-bold">Equations per round</p>
      <div className="flex justify-center gap-1 sm:gap-2">
        {[3, 4, 5, 6, 7, 8, 9].map((count) => (
          <button
            key={count}
            type="button"
            onClick={() => onChange(count)}
            aria-pressed={value === count}
            className={`min-w-0 flex-1 rounded-full py-1.5 text-sm sm:text-base font-bold transition-colors ${
              value === count ? "bg-purple-600 text-white" : "bg-white text-purple-700 shadow hover:bg-purple-100"
            }`}
          >
            {count}
          </button>
        ))}
      </div>
    </fieldset>
  );
}
