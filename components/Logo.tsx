type LogoProps = {
  className?: string;
  markClassName?: string;
  wordmark?: boolean;
  tone?: "dark" | "light";
};

export function LogoMark({ className = "h-7 w-7" }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 48 48"
      fill="none"
      aria-hidden="true"
      className={className}
    >
      <path
        d="M8 14 L24 36 L40 14"
        stroke="#C6A15B"
        strokeWidth="3.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M14 14 H34"
        stroke="currentColor"
        strokeWidth="3.5"
        strokeLinecap="round"
      />
    </svg>
  );
}

export default function Logo({
  className = "",
  markClassName = "h-11 w-11",
  wordmark = true,
  tone = "dark",
}: LogoProps) {
  const isLight = tone === "light";

  return (
    <span className={`inline-flex items-center gap-3 ${className}`}>
      <span
        className={`flex items-center justify-center rounded-xl border ${
          isLight
            ? "border-brass/70 text-stone"
            : "border-deep/15 bg-deep text-stone"
        } ${markClassName}`}
      >
        <LogoMark className="h-[62%] w-[62%]" />
      </span>
      {wordmark ? (
        <span
          className={`font-display text-[1.65rem] font-semibold leading-none tracking-[-0.02em] ${
            isLight ? "text-stone" : "text-deep"
          }`}
        >
          Vara<span className="text-brass">Khata</span>
        </span>
      ) : null}
    </span>
  );
}
