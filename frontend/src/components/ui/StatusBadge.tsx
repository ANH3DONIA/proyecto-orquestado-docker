import React from 'react';
import { AlertTriangle, CheckCircle2, Flame, Info, Sparkles, XCircle } from 'lucide-react';

export type BadgeTone = 'success' | 'warning' | 'danger' | 'info' | 'brand' | 'magenta' | 'neutral';

interface StatusBadgeProps {
  tone: BadgeTone;
  children: React.ReactNode;
  className?: string;
}

const TONE_STYLES: Record<BadgeTone, { tag: string; iconColor: string }> = {
  success: {
    tag: 'bg-[#E6F6EC] text-[#1B7F45] border-[#1B7F45]/30',
    iconColor: 'text-[#1B7F45]',
  },
  warning: {
    tag: 'bg-[#FFF3E0] text-[#0B1026] border-[#F08A00]/45',
    iconColor: 'text-[#9A5500]',
  },
  danger: {
    tag: 'bg-[#FDECEC] text-[#A62424] border-[#D63B3B]/35',
    iconColor: 'text-[#A62424]',
  },
  info: {
    tag: 'bg-[#E6F5FA] text-[#075E7B] border-[#0A7EA4]/35',
    iconColor: 'text-[#075E7B]',
  },
  brand: {
    tag: 'bg-[#EEF2FF] text-[#2447FF] border-[#2447FF]/25',
    iconColor: 'text-[#2447FF]',
  },
  magenta: {
    tag: 'bg-[#FDECF6] text-[#0B1026] border-[#F0239A]/40',
    iconColor: 'text-[#F0239A]',
  },
  neutral: {
    tag: 'bg-[#F3F5FF] text-[#0B1026]/80 border-[#D5DCF0]',
    iconColor: 'text-[#0B1026]/70',
  },
};

export function StatusBadge({ tone, children, className = '' }: StatusBadgeProps) {
  const styles = TONE_STYLES[tone];

  const Icon =
    tone === 'success'
      ? CheckCircle2
      : tone === 'warning'
        ? AlertTriangle
        : tone === 'danger'
          ? XCircle
          : tone === 'info'
            ? Info
            : tone === 'magenta'
              ? Flame
              : Sparkles;

  return (
    <span
      className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded border px-2 py-0.5 text-xs font-medium ${styles.tag} ${className}`}
    >
      <Icon
        className={`h-3.5 w-3.5 shrink-0 ${styles.iconColor}`}
        strokeWidth={2}
        aria-hidden="true"
      />
      {children}
    </span>
  );
}
