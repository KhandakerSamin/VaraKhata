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
      {/* Roofline */}
      <path
        d="M6 22 L24 8 L42 22"
        stroke="currentColor"
        strokeWidth="4"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      {/* V beneath the roof */}
      <path
        d="M14 26 L24 39 L34 26"
        stroke="#C6A15B"
        strokeWidth="4"
        strokeLinecap="round"
        strokeLinejoin="round"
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
        className={`flex items-center justify-center rounded-[0.85rem] ${
          isLight ? "bg-stone/10 text-stone" : "bg-deep text-stone"
        } ${markClassName}`}
      >
        <LogoMark className="h-[68%] w-[68%]" />
      </span>
      {wordmark ? (
        <span className="flex flex-col justify-center">
          <span
            className={`font-display text-[1.7rem] font-semibold leading-none tracking-[-0.02em] ${
              isLight ? "text-stone" : "text-deep"
            }`}
          >
            Vara<span className="text-brass">Khata</span>
          </span>
          <span
            className={`mt-1 text-[0.58rem] font-semibold uppercase tracking-[0.32em] ${
              isLight ? "text-stone/60" : "text-deep/50"
            }`}
          >
            Rent, kept properly
          </span>
        </span>
      ) : null}
    </span>
  );
}
