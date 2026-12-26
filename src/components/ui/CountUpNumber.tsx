import React, { useEffect, useMemo, useRef, useState } from 'react';

interface CountUpValueProps {
  value: string | number;
  duration?: number;
  className?: string;
}

interface ParsedMetric {
  prefix: string;
  target: number;
  suffix: string;
  decimals: number;
  useGrouping: boolean;
}

function parseMetric(raw: string | number): ParsedMetric | null {
  if (typeof raw === 'number' && Number.isFinite(raw)) {
    const decimals = Number.isInteger(raw) ? 0 : Math.min(2, (String(raw).split('.')[1] || '').length);
    return { prefix: '', target: raw, suffix: '', decimals, useGrouping: true };
  }
  const str = String(raw).trim();
  const match = str.match(/^([^0-9-]*)(-?[0-9][0-9,]*(?:\.[0-9]+)?)(.*)$/);
  if (!match) return null;
  const [, prefix, numPart, suffix] = match;
  const cleaned = numPart.replace(/,/g, '');
  const target = Number(cleaned);
  if (!Number.isFinite(target)) return null;
  const decimals = cleaned.includes('.') ? (cleaned.split('.')[1] || '').length : 0;
  const useGrouping = numPart.includes(',') || Math.abs(target) >= 1000;
  return { prefix, target, suffix, decimals, useGrouping };
}

export function CountUpValue({ value, duration = 900, className }: CountUpValueProps) {
  const parsed = useMemo(() => parseMetric(value), [value]);
  const [display, setDisplay] = useState<string>(() => {
    if (!parsed) return String(value);
    if (typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      return String(value);
    }
    const zeroFormatted = (0).toLocaleString('en-US', {
      minimumFractionDigits: parsed.decimals,
      maximumFractionDigits: parsed.decimals,
      useGrouping: parsed.useGrouping,
    });
    return `${parsed.prefix}${zeroFormatted}${parsed.suffix}`;
  });
  const rafRef = useRef<number | null>(null);

  useEffect(() => {
    if (!parsed) {
      setDisplay(String(value));
      return;
    }

    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    if (prefersReduced || parsed.target === 0) {
      const formatted = parsed.target.toLocaleString('en-US', {
        minimumFractionDigits: parsed.decimals,
        maximumFractionDigits: parsed.decimals,
        useGrouping: parsed.useGrouping,
      });
      setDisplay(`${parsed.prefix}${formatted}${parsed.suffix}`);
      return;
    }

    const start = performance.now();

    const tick = (now: number) => {
      const elapsed = now - start;
      const t = Math.min(1, elapsed / duration);
      // Smooth easeOutExpo curve
      const eased = t === 1 ? 1 : 1 - Math.pow(2, -10 * t);
      const current = parsed.target * eased;
      const formatted = current.toLocaleString('en-US', {
        minimumFractionDigits: parsed.decimals,
        maximumFractionDigits: parsed.decimals,
        useGrouping: parsed.useGrouping,
      });
      setDisplay(`${parsed.prefix}${formatted}${parsed.suffix}`);
      if (t < 1) {
        rafRef.current = window.requestAnimationFrame(tick);
      }
    };

    rafRef.current = window.requestAnimationFrame(tick);
    return () => {
      if (rafRef.current) window.cancelAnimationFrame(rafRef.current);
    };
  }, [parsed, value, duration]);

  return <span className={className}>{display}</span>;
}
