import React from 'react';
import { AlertTriangle, CheckCircle2, Info, XCircle } from 'lucide-react';

export type AlertBannerTone = 'success' | 'warning' | 'danger' | 'info';

export interface AlertBannerProps {
  tone: AlertBannerTone;
  title?: string;
  description: React.ReactNode;
  className?: string;
  role?: 'alert' | 'status';
}

const TONE_CONFIG: Record<
  AlertBannerTone,
  {
    container: string;
    iconBadge: string;
    titleColor: string;
    descriptionColor: string;
    Icon: typeof CheckCircle2;
  }
> = {
  success: {
    container: 'border-[#1B7F45]/25 border-l-[#1B7F45] bg-[#E6F6EC]',
    iconBadge: 'bg-white text-[#1B7F45] ring-1 ring-[#1B7F45]/20',
    titleColor: 'text-[#0B1026]',
    descriptionColor: 'text-[#0B1026]/85',
    Icon: CheckCircle2,
  },
  warning: {
    container: 'border-[#F08A00]/35 border-l-[#F08A00] bg-[#FFF3E0]',
    iconBadge: 'bg-white text-[#9A5500] ring-1 ring-[#F08A00]/30',
    titleColor: 'text-[#0B1026]',
    descriptionColor: 'text-[#0B1026]/85',
    Icon: AlertTriangle,
  },
  danger: {
    container: 'border-[#D63B3B]/30 border-l-[#D63B3B] bg-[#FDECEC]',
    iconBadge: 'bg-white text-[#A62424] ring-1 ring-[#D63B3B]/25',
    titleColor: 'text-[#A62424]',
    descriptionColor: 'text-[#0B1026]',
    Icon: XCircle,
  },
  info: {
    container: 'border-[#0A7EA4]/25 border-l-[#0A7EA4] bg-[#E6F5FA]',
    iconBadge: 'bg-white text-[#075E7B] ring-1 ring-[#0A7EA4]/25',
    titleColor: 'text-[#075E7B]',
    descriptionColor: 'text-[#0B1026]/85',
    Icon: Info,
  },
};

export function AlertBanner({
  tone,
  title,
  description,
  className = '',
  role,
}: AlertBannerProps) {
  const { container, iconBadge, titleColor, descriptionColor, Icon } = TONE_CONFIG[tone];

  return (
    <div
      role={role}
      className={`flex items-start gap-3 rounded-md border border-l-4 px-4 py-3 ${container} ${className}`}
    >
      <span
        className={`inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full ${iconBadge}`}
      >
        <Icon className="h-4 w-4" strokeWidth={2} aria-hidden="true" />
      </span>
      <div className="min-w-0 flex-1">
        {title && (
          <p className={`font-display text-sm font-semibold leading-snug ${titleColor}`}>
            {title}
          </p>
        )}
        <div
          className={`${title ? 'mt-0.5' : ''} text-xs leading-relaxed font-medium ${descriptionColor}`}
        >
          {description}
        </div>
      </div>
    </div>
  );
}
