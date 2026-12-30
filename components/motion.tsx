"use client";

/**
 * VaraKhata motion primitives — premium micro-interactions, zero deps.
 *
 *   AnimatedNumber   counts to a value (tabular, reduced-motion aware)
 *   Skeleton         shimmer placeholder block (+ DashboardSkeleton screen)
 *   SlidingTabs      segmented control with a pill that slides between options
 *   ProgressButton   fills while busy, then flashes a success check
 *   HoldToConfirm    press-and-hold ~900ms destructive confirm
 *   OriginPopover    menu that grows out of its trigger's corner
 *
 * Everything respects prefers-reduced-motion: values land instantly,
 * fills/pills jump instead of travelling. Styling leans on globals.css
 * (.vk-skeleton, .vk-pop-in, keyframes) plus Tailwind utilities.
 */

import {
  useCallback,
  useEffect,
  useId,
  useLayoutEffect,
  useRef,
  useState,
  type ButtonHTMLAttributes,
  type CSSProperties,
  type KeyboardEvent as ReactKeyboardEvent,
  type PointerEvent as ReactPointerEvent,
  type ReactNode,
} from "react";

/* ------------------------------------------------------------------ utils */

export function usePrefersReducedMotion(): boolean {
  const [reduced, setReduced] = useState(false);
  useEffect(() => {
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    setReduced(mq.matches);
    const onChange = (e: MediaQueryListEvent) => setReduced(e.matches);
    mq.addEventListener("change", onChange);
    return () => mq.removeEventListener("change", onChange);
  }, []);
  return reduced;
}

/** useLayoutEffect on the client, useEffect during SSR (avoids the warning). */
const useIsoLayoutEffect =
  typeof window !== "undefined" ? useLayoutEffect : useEffect;

const easeOutExpo = (t: number) => (t >= 1 ? 1 : 1 - Math.pow(2, -10 * t));

/* ---------------------------------------------------------- AnimatedNumber */

export interface AnimatedNumberProps {
  value: number;
  /** Format the (possibly fractional, mid-count) number for display. */
  format?: (n: number) => string;
  /** Count duration in ms. Default 900. */
  duration?: number;
  className?: string;
}

/**
 * Counts from the previously shown value to `value` whenever it changes
 * (first mount counts up from 0). Pass `format` for taka/percent/etc —
 * it receives the raw interpolated number, so round inside it if needed:
 *   <AnimatedNumber value={collected} format={(n) => taka(Math.round(n))} />
 */
export function AnimatedNumber({
  value,
  format,
  duration = 900,
  className = "",
}: AnimatedNumberProps) {
  const reduced = usePrefersReducedMotion();
  const [display, setDisplay] = useState(reduced ? value : 0);
  const fromRef = useRef(0);
  const rafRef = useRef<number | null>(null);

  useEffect(() => {
    if (reduced || duration <= 0) {
      fromRef.current = value;
      setDisplay(value);
      return;
    }
    const from = fromRef.current;
    if (from === value) {
      setDisplay(value);
      return;
    }
    let start: number | null = null;
    const tick = (now: number) => {
      if (start === null) start = now;
      const t = Math.min((now - start) / duration, 1);
      const current = from + (value - from) * easeOutExpo(t);
      fromRef.current = current;
      setDisplay(current);
      if (t < 1) rafRef.current = requestAnimationFrame(tick);
    };
    rafRef.current = requestAnimationFrame(tick);
    return () => {
      if (rafRef.current !== null) cancelAnimationFrame(rafRef.current);
    };
  }, [value, duration, reduced]);

  const text = format ? format(display) : String(Math.round(display));
  return (
    <span className={`vk-num ${className}`}>
      <span aria-hidden="true">{text}</span>
      <span className="sr-only">{format ? format(value) : String(value)}</span>
    </span>
  );
}

/* ---------------------------------------------------------------- Skeleton */

export interface SkeletonProps {
  className?: string;
  /** Dark variant for pine surfaces (sidebar). */
  dark?: boolean;
  style?: CSSProperties;
}

/** One shimmering placeholder block. Size it with Tailwind classes. */
export function Skeleton({ className = "", dark = false, style }: SkeletonProps) {
  return (
    <div
      aria-hidden="true"
      style={style}
      className={`vk-skeleton ${dark ? "vk-skeleton-dark" : ""} ${className}`}
    />
  );
}

/**
 * Full dashboard loading screen mirroring the real shell: pine sidebar,
 * topbar, stat cards, then a list card. Used by app/dashboard/loading.tsx
 * (inside the layout, so the real sidebar/topbar stay put — pass
 * `withShell={false}` there) and anywhere a cold dashboard state is needed.
 */
export function DashboardSkeleton({ withShell = true }: { withShell?: boolean }) {
  const content = (
    <div className="mx-auto w-full max-w-6xl px-5 py-8 sm:px-8" role="status" aria-label="Loading">
      <Skeleton className="h-9 w-56 rounded-xl" />
      <Skeleton className="mt-3 h-4 w-72 max-w-full" />
      <div className="mt-8 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {Array.from({ length: 4 }).map((_, i) => (
          <div key={i} className="vk-card p-5">
            <Skeleton className="h-3.5 w-24" />
            <Skeleton className="mt-4 h-8 w-32 rounded-lg" />
            <Skeleton className="mt-3 h-3.5 w-20" />
          </div>
        ))}
      </div>
      <div className="vk-card mt-4 p-5">
        <div className="flex items-center justify-between">
          <Skeleton className="h-5 w-40" />
          <Skeleton className="h-8 w-28 rounded-full" />
        </div>
        <div className="mt-5 space-y-4">
          {Array.from({ length: 5 }).map((_, i) => (
            <div key={i} className="flex items-center gap-4">
              <Skeleton className="h-10 w-10 shrink-0 rounded-full" />
              <div className="min-w-0 flex-1">
                <Skeleton className="h-4 w-44 max-w-full" />
                <Skeleton className="mt-2 h-3.5 w-28" />
              </div>
              <Skeleton className="h-5 w-20 shrink-0" />
            </div>
          ))}
        </div>
      </div>
    </div>
  );

  if (!withShell) return content;

  return (
    <main className="min-h-screen bg-stone lg:grid lg:grid-cols-[260px_1fr]" aria-busy="true">
      <aside className="sticky top-0 hidden h-screen bg-pine px-6 py-7 lg:block">
        <div className="flex items-center gap-3">
          <Skeleton dark className="h-10 w-10 rounded-[0.85rem]" />
          <Skeleton dark className="h-6 w-28" />
        </div>
        <Skeleton dark className="mt-5 h-4 w-40" />
        <Skeleton dark className="mt-2 h-4 w-32" />
        <div className="mt-10 space-y-2">
          {Array.from({ length: 9 }).map((_, i) => (
            <Skeleton key={i} dark className="h-10 w-full rounded-xl" />
          ))}
        </div>
        <Skeleton dark className="mt-10 h-24 w-full rounded-2xl" />
      </aside>
      <section className="min-w-0">
        <header className="flex items-center justify-between border-b border-line bg-white/80 px-5 py-4 sm:px-8">
          <Skeleton className="h-5 w-32" />
          <div className="flex items-center gap-3">
            <Skeleton className="h-9 w-36 rounded-full" />
            <Skeleton className="h-9 w-24 rounded-full" />
            <Skeleton className="h-9 w-9 rounded-full" />
          </div>
        </header>
        {content}
      </section>
    </main>
  );
}

/* ------------------------------------------------------------- SlidingTabs */

export interface SlidingTabOption<T extends string> {
  value: T;
  label: ReactNode;
}

export interface SlidingTabsProps<T extends string> {
  options: readonly SlidingTabOption<T>[];
  value: T;
  onChange: (value: T) => void;
  /** Accessible name for the tablist. */
  ariaLabel?: string;
  /** Dark variant for pine surfaces. */
  dark?: boolean;
  className?: string;
}

/**
 * Segmented control whose active pill slides (and stretches) between
 * options. Keyboard: ←/→ move + select, Home/End jump to ends.
 *
 *   <SlidingTabs options={[{value:"all",label:"All"},…]} value={f} onChange={setF} />
 */
export function SlidingTabs<T extends string>({
  options,
  value,
  onChange,
  ariaLabel,
  dark = false,
  className = "",
}: SlidingTabsProps<T>) {
  const reduced = usePrefersReducedMotion();
  const listRef = useRef<HTMLDivElement>(null);
  const btnRefs = useRef(new Map<T, HTMLButtonElement>());
  const [pill, setPill] = useState<{ left: number; width: number } | null>(null);

  const measure = useCallback(() => {
    const btn = btnRefs.current.get(value);
    const list = listRef.current;
    if (!btn || !list) return;
    setPill({ left: btn.offsetLeft, width: btn.offsetWidth });
  }, [value]);

  useIsoLayoutEffect(measure, [measure, options]);
  useEffect(() => {
    const list = listRef.current;
    if (!list || typeof ResizeObserver === "undefined") return;
    const ro = new ResizeObserver(measure);
    ro.observe(list);
    return () => ro.disconnect();
  }, [measure]);
  // Fonts loading late can shift widths — re-measure once they settle.
  useEffect(() => {
    let live = true;
    document.fonts?.ready.then(() => {
      if (live) measure();
    });
    return () => {
      live = false;
    };
  }, [measure]);

  const onKeyDown = (e: ReactKeyboardEvent) => {
    const idx = options.findIndex((o) => o.value === value);
    let next: number | null = null;
    if (e.key === "ArrowRight") next = (idx + 1) % options.length;
    else if (e.key === "ArrowLeft") next = (idx - 1 + options.length) % options.length;
    else if (e.key === "Home") next = 0;
    else if (e.key === "End") next = options.length - 1;
    if (next === null) return;
    e.preventDefault();
    const opt = options[next];
    onChange(opt.value);
    btnRefs.current.get(opt.value)?.focus();
  };

  return (
    <div
      ref={listRef}
      role="tablist"
      aria-label={ariaLabel}
      onKeyDown={onKeyDown}
      className={`relative inline-flex max-w-full items-center gap-1 overflow-x-auto rounded-full border p-1 ${
        dark ? "border-white/15 bg-white/5" : "border-line bg-white"
      } ${className}`}
    >
      {pill && (
        <span
          aria-hidden="true"
          className={`absolute bottom-1 top-1 rounded-full ${
            dark ? "bg-mint" : "bg-pine"
          }`}
          style={{
            left: pill.left,
            width: pill.width,
            transition: reduced
              ? "none"
              : "left 320ms cubic-bezier(0.22,1,0.36,1), width 320ms cubic-bezier(0.22,1,0.36,1)",
          }}
        />
      )}
      {options.map((opt) => {
        const active = opt.value === value;
        return (
          <button
            key={opt.value}
            ref={(el) => {
              if (el) btnRefs.current.set(opt.value, el);
              else btnRefs.current.delete(opt.value);
            }}
            type="button"
            role="tab"
            aria-selected={active}
            tabIndex={active ? 0 : -1}
            onClick={() => onChange(opt.value)}
            className={`relative z-10 shrink-0 rounded-full px-4 py-1.5 text-sm font-semibold ${
              active
                ? dark
                  ? "text-pine"
                  : "text-white"
                : dark
                  ? "text-white/65 hover:text-white"
                  : "text-muted hover:text-pine"
            }`}
          >
            {opt.label}
          </button>
        );
      })}
    </div>
  );
}

/* ---------------------------------------------------------- ProgressButton */

export interface ProgressButtonProps
  extends Omit<ButtonHTMLAttributes<HTMLButtonElement>, "onClick"> {
  /** While true the button fills left→right; when it flips back to false
   *  after being busy, a success check shows briefly. */
  busy?: boolean;
  /** Explicit 0–1 progress. Omit for an indeterminate ease toward ~90%. */
  progress?: number;
  /** Label shown with the check after busy completes. Default "Done". */
  successLabel?: ReactNode;
  /** How long the check stays, ms. Default 1400. */
  successMs?: number;
  onClick?: () => void | Promise<void>;
  children: ReactNode;
}

/**
 * Submit button with a built-in progress fill + success state.
 * If onClick returns a promise, busy is managed for you (and a rejection
 * skips the success check). Or drive `busy`/`progress` yourself.
 */
export function ProgressButton({
  busy: busyProp,
  progress,
  successLabel = "Done",
  successMs = 1400,
  onClick,
  children,
  className = "",
  disabled,
  type = "button",
  ...rest
}: ProgressButtonProps) {
  const reduced = usePrefersReducedMotion();
  const [internalBusy, setInternalBusy] = useState(false);
  const [success, setSuccess] = useState(false);
  const [fill, setFill] = useState(0);
  const busy = busyProp ?? internalBusy;
  const wasBusy = useRef(false);
  const successTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  // Indeterminate fill: ease toward 90% while busy, snap to 100% on done.
  useEffect(() => {
    if (progress !== undefined) {
      setFill(Math.max(0, Math.min(1, progress)));
      return;
    }
    if (!busy) return;
    setFill((f) => (f > 0 && f < 0.9 ? f : 0.08));
    const id = setInterval(() => {
      setFill((f) => f + (0.9 - f) * 0.12);
    }, 120);
    return () => clearInterval(id);
  }, [busy, progress]);

  // busy true→false transition = success flash.
  useEffect(() => {
    if (busy) {
      wasBusy.current = true;
      setSuccess(false);
      return;
    }
    if (wasBusy.current) {
      wasBusy.current = false;
      setFill(1);
      setSuccess(true);
      if (successTimer.current) clearTimeout(successTimer.current);
      successTimer.current = setTimeout(() => {
        setSuccess(false);
        setFill(0);
      }, successMs);
    }
  }, [busy, successMs]);

  useEffect(
    () => () => {
      if (successTimer.current) clearTimeout(successTimer.current);
    },
    [],
  );

  const handleClick = async () => {
    if (busy || success || disabled) return;
    if (!onClick) return;
    const result = onClick();
    if (result && typeof result.then === "function") {
      setInternalBusy(true);
      try {
        await result;
      } catch {
        wasBusy.current = false; // failed: no success check
        setFill(0);
      } finally {
        setInternalBusy(false);
      }
    }
  };

  const showFill = busy || success;
  return (
    <button
      {...rest}
      type={type}
      disabled={disabled || busy}
      aria-busy={busy || undefined}
      onClick={handleClick}
      className={`vk-btn vk-btn-primary relative overflow-hidden ${className}`}
    >
      <span
        aria-hidden="true"
        className="absolute inset-y-0 left-0 bg-jade"
        style={{
          width: `${(showFill ? fill : 0) * 100}%`,
          opacity: showFill ? 1 : 0,
          transition: reduced
            ? "none"
            : "width 240ms cubic-bezier(0.22,1,0.36,1), opacity 200ms ease",
        }}
      />
      <span className="relative z-10 inline-flex items-center gap-2">
        {success ? (
          <>
            <svg
              viewBox="0 0 24 24"
              className="h-4 w-4"
              fill="none"
              stroke="currentColor"
              strokeWidth="3"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              <path
                d="M4 12.5 L9.5 18 L20 6"
                strokeDasharray="24"
                style={
                  reduced
                    ? undefined
                    : { animation: "vk-check-draw 380ms cubic-bezier(0.22,1,0.36,1) both" }
                }
              />
            </svg>
            {successLabel}
          </>
        ) : (
          children
        )}
      </span>
    </button>
  );
}

/* ----------------------------------------------------------- HoldToConfirm */

export interface HoldToConfirmProps {
  onConfirm: () => void;
  /** Hold duration in ms. Default 900. */
  holdMs?: number;
  /** Idle label, e.g. "Hold to delete". */
  children: ReactNode;
  /** Label while holding. Defaults to children. */
  holdingLabel?: ReactNode;
  /** Danger styling (red fill) vs jade. Default true — this is for
   *  destructive actions. */
  danger?: boolean;
  disabled?: boolean;
  className?: string;
  ariaLabel?: string;
}

/**
 * Press-and-hold to confirm a destructive action. The fill tracks the
 * hold; releasing early cancels. Keyboard fallback: focus + hold
 * Enter/Space the same way (a plain tap does nothing), with an
 * aria-describedby hint so the gesture is discoverable.
 */
export function HoldToConfirm({
  onConfirm,
  holdMs = 900,
  children,
  holdingLabel,
  danger = true,
  disabled = false,
  className = "",
  ariaLabel,
}: HoldToConfirmProps) {
  const reduced = usePrefersReducedMotion();
  const hintId = useId();
  const [progress, setProgress] = useState(0);
  const [holding, setHolding] = useState(false);
  const rafRef = useRef<number | null>(null);
  const startRef = useRef(0);
  const firedRef = useRef(false);

  const stop = useCallback((reset: boolean) => {
    if (rafRef.current !== null) cancelAnimationFrame(rafRef.current);
    rafRef.current = null;
    setHolding(false);
    if (reset) setProgress(0);
  }, []);

  const begin = useCallback(() => {
    if (disabled || holding) return;
    firedRef.current = false;
    setHolding(true);
    startRef.current = performance.now();
    const tick = (now: number) => {
      const t = Math.min((now - startRef.current) / holdMs, 1);
      setProgress(t);
      if (t >= 1) {
        if (!firedRef.current) {
          firedRef.current = true;
          onConfirm();
        }
        stop(false);
        // Let the full fill linger a beat, then drain.
        setTimeout(() => setProgress(0), 350);
        return;
      }
      rafRef.current = requestAnimationFrame(tick);
    };
    rafRef.current = requestAnimationFrame(tick);
  }, [disabled, holding, holdMs, onConfirm, stop]);

  const cancel = useCallback(() => {
    if (!firedRef.current) stop(true);
  }, [stop]);

  useEffect(
    () => () => {
      if (rafRef.current !== null) cancelAnimationFrame(rafRef.current);
    },
    [],
  );

  const onPointerDown = (e: ReactPointerEvent<HTMLButtonElement>) => {
    if (e.pointerType === "mouse" && e.button !== 0) return;
    e.currentTarget.setPointerCapture?.(e.pointerId);
    begin();
  };

  const onKeyDown = (e: ReactKeyboardEvent<HTMLButtonElement>) => {
    if ((e.key === "Enter" || e.key === " ") && !e.repeat) {
      e.preventDefault();
      begin();
    }
  };
  const onKeyUp = (e: ReactKeyboardEvent<HTMLButtonElement>) => {
    if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      cancel();
    }
  };

  return (
    <>
      <button
        type="button"
        disabled={disabled}
        aria-label={ariaLabel}
        aria-describedby={hintId}
        onPointerDown={onPointerDown}
        onPointerUp={cancel}
        onPointerCancel={cancel}
        onPointerLeave={cancel}
        onKeyDown={onKeyDown}
        onKeyUp={onKeyUp}
        onClick={(e) => e.preventDefault()}
        onContextMenu={(e) => e.preventDefault()}
        className={`vk-btn relative touch-none select-none overflow-hidden border ${
          danger
            ? "border-[#E5B4B0] bg-white text-[#93302A]"
            : "border-line bg-white text-pine"
        } ${className}`}
        style={{ WebkitUserSelect: "none" }}
      >
        <span
          aria-hidden="true"
          className={`absolute inset-y-0 left-0 ${danger ? "bg-[#C0392B]" : "bg-jade"}`}
          style={{
            width: `${progress * 100}%`,
            transition: reduced || holding ? "none" : "width 180ms ease-out",
          }}
        />
        <span
          className={`relative z-10 inline-flex items-center gap-2 ${
            progress > 0.45 ? "text-white" : ""
          }`}
        >
          {holding && holdingLabel !== undefined ? holdingLabel : children}
        </span>
      </button>
      <span id={hintId} className="sr-only">
        Press and hold for {Math.round(holdMs / 100) / 10} seconds to confirm.
        Releasing early cancels.
      </span>
    </>
  );
}

/* ------------------------------------------------------------ OriginPopover */

export interface OriginPopoverProps {
  /** The trigger element (rendered inside a button we own). */
  trigger: ReactNode;
  /** Panel content. Receives a `close` fn for menu-item clicks. */
  children: ReactNode | ((close: () => void) => ReactNode);
  /** Corner the panel grows from / aligns to. Default "top-right"
   *  (panel hangs below the trigger, right edges aligned). */
  origin?: "top-right" | "top-left" | "bottom-right" | "bottom-left";
  triggerClassName?: string;
  panelClassName?: string;
  ariaLabel?: string;
}

const ORIGIN_PANEL: Record<NonNullable<OriginPopoverProps["origin"]>, string> = {
  "top-right": "right-0 top-full mt-2 origin-top-right",
  "top-left": "left-0 top-full mt-2 origin-top-left",
  "bottom-right": "right-0 bottom-full mb-2 origin-bottom-right",
  "bottom-left": "left-0 bottom-full mb-2 origin-bottom-left",
};

/**
 * Popover that scales out of its trigger's corner (transform-origin at
 * the corner nearest the trigger), so it feels attached to the button.
 * Closes on Esc (focus returns to trigger), outside click, or via the
 * `close` fn handed to function-children.
 */
export function OriginPopover({
  trigger,
  children,
  origin = "top-right",
  triggerClassName = "",
  panelClassName = "",
  ariaLabel,
}: OriginPopoverProps) {
  const [open, setOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const panelId = useId();

  const close = useCallback((refocus = false) => {
    setOpen(false);
    if (refocus) triggerRef.current?.focus();
  }, []);

  useEffect(() => {
    if (!open) return;
    const onPointerDown = (e: PointerEvent) => {
      if (rootRef.current && !rootRef.current.contains(e.target as Node)) {
        close();
      }
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") close(true);
    };
    document.addEventListener("pointerdown", onPointerDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("pointerdown", onPointerDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [open, close]);

  return (
    <div ref={rootRef} className="relative inline-block">
      <button
        ref={triggerRef}
        type="button"
        aria-haspopup="menu"
        aria-expanded={open}
        aria-controls={panelId}
        aria-label={ariaLabel}
        onClick={() => setOpen((o) => !o)}
        className={triggerClassName}
      >
        {trigger}
      </button>
      {open && (
        <div
          id={panelId}
          role="menu"
          className={`vk-pop-in absolute z-50 min-w-56 rounded-2xl border border-[#E7EFEB] bg-white p-2 shadow-[0_24px_48px_-16px_rgba(12,43,38,0.28)] ${ORIGIN_PANEL[origin]} ${panelClassName}`}
          style={{
            transformOrigin: origin.replace("-", " "),
          }}
        >
          {typeof children === "function" ? children(() => close()) : children}
        </div>
      )}
    </div>
  );
}
