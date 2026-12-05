import React from 'react';

export type BadgeTone = 'ready' | 'upcoming' | 'ai' | 'success' | 'warning' | 'error' | 'neutral';

const TONE_CLASSES: Record<BadgeTone, string> = {
  ready: 'bg-[#34A853]/12 text-[#166534] border-[#34A853]/35',
  success: 'bg-[#34A853]/12 text-[#166534] border-[#34A853]/35',
  upcoming: 'bg-[#FBBC05]/18 text-[#854D0E] border-[#FBBC05]/45',
  warning: 'bg-[#FBBC05]/18 text-[#854D0E] border-[#FBBC05]/45',
  ai: 'bg-[#4285F4]/12 text-[#1E40AF] border-[#4285F4]/35',
  error: 'bg-[#EA4335]/12 text-[#991B1B] border-[#EA4335]/35',
  neutral: 'bg-slate-100 text-slate-700 border-slate-200',
};

const DOT_CLASSES: Record<BadgeTone, string> = {
  ready: 'bg-[#34A853]',
  success: 'bg-[#34A853]',
  upcoming: 'bg-[#FBBC05]',
  warning: 'bg-[#FBBC05]',
  ai: 'bg-[#4285F4]',
  error: 'bg-[#EA4335]',
  neutral: 'bg-slate-400',
};

interface StatusBadgeProps {
  tone: BadgeTone;
  children: React.ReactNode;
  showDot?: boolean;
  className?: string;
}

export function StatusBadge({ tone, children, showDot = true, className = '' }: StatusBadgeProps) {
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-semibold whitespace-nowrap ${TONE_CLASSES[tone]} ${className}`}
    >
      {showDot && <span className={`h-1.5 w-1.5 rounded-full ${DOT_CLASSES[tone]}`} aria-hidden="true" />}
      <span>{children}</span>
    </span>
  );
}
