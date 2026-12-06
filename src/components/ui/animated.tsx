"use client";

import * as React from "react";
import { cn } from "@/lib/utils";

/**
 * React Bits-style word-by-word blur-to-sharp text entrance.
 */
export function BlurText({
  text,
  className,
  delayStepMs = 45,
}: {
  text: string;
  className?: string;
  delayStepMs?: number;
}) {
  const words = text.split(" ");
  return (
    <span className={cn("inline", className)}>
      {words.map((word, idx) => (
        <span
          key={`${word}-${idx}`}
          style={{ animationDelay: `${idx * delayStepMs}ms` }}
          className="animate-rk-blur-in inline-block"
        >
          {word}
          {idx < words.length - 1 ? "\u00A0" : ""}
        </span>
      ))}
    </span>
  );
}

/**
 * Magic UI / React Bits intersection-observer scroll reveal wrapper.
 */
export function Reveal({
  children,
  className,
  delayMs = 0,
}: {
  children: React.ReactNode;
  className?: string;
  delayMs?: number;
}) {
  const ref = React.useRef<HTMLDivElement>(null);
  const [visible, setVisible] = React.useState(false);

  React.useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0]?.isIntersecting) {
          setVisible(true);
          observer.disconnect();
        }
      },
      { threshold: 0.12, rootMargin: "0px 0px -30px 0px" }
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  return (
    <div
      ref={ref}
      style={{ transitionDelay: `${delayMs}ms` }}
      className={cn(
        "transition-all duration-700 ease-out",
        visible ? "translate-y-0 opacity-100" : "translate-y-5 opacity-0",
        className
      )}
    >
      {children}
    </div>
  );
}

/**
 * Magic UI-style animated perimeter border beam.
 */
export function BorderBeam({
  className,
  colorFrom = "#a8741a",
  colorTo = "#1f5fa8",
}: {
  className?: string;
  colorFrom?: string;
  colorTo?: string;
}) {
  return (
    <div
      aria-hidden="true"
      className={cn(
        "pointer-events-none absolute inset-0 rounded-[inherit] p-[1.5px]",
        "[mask:linear-gradient(#fff_0_0)_content-box,linear-gradient(#fff_0_0)]",
        "[mask-composite:exclude] [-webkit-mask-composite:xor]",
        className
      )}
    >
      <div
        className="animate-rk-border-spin absolute top-1/2 left-1/2 aspect-square w-[180%]"
        style={{
          background: `conic-gradient(from 0deg, transparent 0deg 260deg, ${colorFrom} 300deg, ${colorTo} 335deg, transparent 360deg)`,
        }}
      />
    </div>
  );
}

/**
 * React Bits / Aceternity-style cursor-tracking spotlight card (zero re-renders).
 */
export function SpotlightCard({
  children,
  className,
  spotlightColor = "rgba(168, 116, 26, 0.10)",
}: {
  children: React.ReactNode;
  className?: string;
  spotlightColor?: string;
}) {
  const cardRef = React.useRef<HTMLDivElement>(null);

  function handleMouseMove(e: React.MouseEvent<HTMLDivElement>) {
    const el = cardRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    el.style.setProperty("--mx", `${e.clientX - rect.left}px`);
    el.style.setProperty("--my", `${e.clientY - rect.top}px`);
  }

  return (
    <div
      ref={cardRef}
      onMouseMove={handleMouseMove}
      className={cn(
        "group relative overflow-hidden rounded-[10px] border border-border bg-surface transition-colors duration-300 hover:border-navy/30",
        className
      )}
    >
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -inset-px opacity-0 transition-opacity duration-300 group-hover:opacity-100"
        style={{
          background: `radial-gradient(420px circle at var(--mx, 50%) var(--my, 50%), ${spotlightColor}, transparent 70%)`,
        }}
      />
      <div className="relative z-10 flex h-full flex-col justify-between">{children}</div>
    </div>
  );
}

/**
 * Aceternity / Magic UI masked grid pattern with gentle radial falloff and optional mouse spotlight.
 */
export function GridPatternBackground({
  className,
}: {
  className?: string;
}) {
  return (
    <div
      aria-hidden="true"
      className={cn("pointer-events-none absolute inset-0 overflow-hidden", className)}
    >
      <div
        className="absolute inset-0 bg-[linear-gradient(to_right,rgba(14,27,44,0.045)_1px,transparent_1px),linear-gradient(to_bottom,rgba(14,27,44,0.045)_1px,transparent_1px)] bg-[size:44px_44px]"
        style={{
          maskImage: "radial-gradient(ellipse 75% 60% at 50% 25%, #000 35%, transparent 100%)",
          WebkitMaskImage:
            "radial-gradient(ellipse 75% 60% at 50% 25%, #000 35%, transparent 100%)",
        }}
      />
      <div className="absolute -top-24 left-1/2 h-[380px] w-[760px] -translate-x-1/2 rounded-full bg-[radial-gradient(circle,rgba(168,116,26,0.11)_0%,rgba(31,95,168,0.05)_45%,transparent_72%)] blur-2xl" />
    </div>
  );
}

/**
 * Aceternity-style subtle SVG light beams for dark precision sections.
 */
export function BackgroundBeams({ className }: { className?: string }) {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 1200 600"
      fill="none"
      preserveAspectRatio="none"
      className={cn("pointer-events-none absolute inset-0 h-full w-full opacity-55", className)}
    >
      <defs>
        <linearGradient id="rk-beam-gold" x1="0%" y1="0%" x2="100%" y2="0%">
          <stop offset="0%" stopColor="rgba(168,116,26,0)" />
          <stop offset="50%" stopColor="rgba(217,155,46,0.55)" />
          <stop offset="100%" stopColor="rgba(168,116,26,0)" />
        </linearGradient>
        <linearGradient id="rk-beam-blue" x1="0%" y1="0%" x2="100%" y2="0%">
          <stop offset="0%" stopColor="rgba(56,189,248,0)" />
          <stop offset="50%" stopColor="rgba(56,189,248,0.35)" />
          <stop offset="100%" stopColor="rgba(56,189,248,0)" />
        </linearGradient>
      </defs>

      <path
        d="M-80 120 C 260 60, 560 220, 1280 90"
        stroke="rgba(255,255,255,0.05)"
        strokeWidth="1"
      />
      <path
        d="M-80 120 C 260 60, 560 220, 1280 90"
        stroke="url(#rk-beam-gold)"
        strokeWidth="1.5"
        strokeDasharray="120 520"
        className="animate-rk-beam-dash"
      />

      <path
        d="M-80 340 C 380 420, 760 230, 1280 360"
        stroke="rgba(255,255,255,0.04)"
        strokeWidth="1"
      />
      <path
        d="M-80 340 C 380 420, 760 230, 1280 360"
        stroke="url(#rk-beam-blue)"
        strokeWidth="1.5"
        strokeDasharray="110 560"
        style={{ animationDelay: "-4s" }}
        className="animate-rk-beam-dash"
      />

      <path
        d="M-80 510 C 320 460, 820 560, 1280 440"
        stroke="rgba(255,255,255,0.04)"
        strokeWidth="1"
      />
      <path
        d="M-80 510 C 320 460, 820 560, 1280 440"
        stroke="url(#rk-beam-gold)"
        strokeWidth="1.2"
        strokeDasharray="90 580"
        style={{ animationDelay: "-2s" }}
        className="animate-rk-beam-dash"
      />
    </svg>
  );
}

/**
 * Magic UI-style animated count-up ticker when visible in viewport.
 */
export function NumberTicker({
  value,
  prefix = "",
  suffix = "",
  locale = "en-IN",
  className,
}: {
  value: number;
  prefix?: string;
  suffix?: string;
  locale?: string;
  className?: string;
}) {
  const ref = React.useRef<HTMLSpanElement>(null);
  const [display, setDisplay] = React.useState(0);
  const startedRef = React.useRef(false);

  React.useEffect(() => {
    const el = ref.current;
    if (!el) return;

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0]?.isIntersecting && !startedRef.current) {
          startedRef.current = true;
          const duration = 900;
          const start = performance.now();

          function tick(now: number) {
            const elapsed = now - start;
            const progress = Math.min(1, elapsed / duration);
            const eased = 1 - Math.pow(1 - progress, 3);
            setDisplay(Math.round(value * eased));
            if (progress < 1) {
              requestAnimationFrame(tick);
            }
          }

          requestAnimationFrame(tick);
          observer.disconnect();
        }
      },
      { threshold: 0.3 }
    );

    observer.observe(el);
    return () => observer.disconnect();
  }, [value]);

  return (
    <span ref={ref} className={cn("tabular-nums-data", className)}>
      {prefix}
      {display.toLocaleString(locale)}
      {suffix}
    </span>
  );
}

