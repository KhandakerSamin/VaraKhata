type LogoProps = {
  className?: string;
  markClassName?: string;
  wordmark?: boolean;
  tone?: "dark" | "light";
};

export function LogoMark({
  className = "h-7 w-7",
  roof = "#FFFFFF",
  v = "#5EE2B0",
}: {
  className?: string;
  roof?: string;
  v?: string;
}) {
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
        stroke={roof}
        strokeWidth="4.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      {/* V beneath the roof */}
      <path
        d="M14 26 L24 39 L34 26"
        stroke={v}
        strokeWidth="4.5"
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
    <span
      className={`inline-flex items-center gap-3 ${className}`}
      {...(wordmark ? {} : { role: "img", "aria-label": "VaraKhata" })}
    >
      <span
        className={`flex items-center justify-center rounded-[0.85rem] ${
          isLight ? "bg-mint" : "bg-pine"
        } ${markClassName}`}
      >
        <LogoMark
          className="h-[68%] w-[68%]"
          roof={isLight ? "#0C2B26" : "#FFFFFF"}
          v={isLight ? "#0C2B26" : "#5EE2B0"}
        />
      </span>
      {wordmark ? (
        <span
          className={`font-display text-[1.7rem] font-semibold leading-none tracking-[-0.02em] ${
            isLight ? "text-white" : "text-pine"
          }`}
        >
          Vara<span className={isLight ? "text-mint" : "text-jade"}>Khata</span>
        </span>
      ) : null}
    </span>
  );
}
