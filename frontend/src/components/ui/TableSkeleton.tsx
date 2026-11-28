import { RotateCcw, SearchX } from 'lucide-react';

interface EmptyStateProps {
  title: string;
  description: string;
  onReset?: () => void;
  resetLabel?: string;
}

export function EmptyState({
  title,
  description,
  onReset,
  resetLabel = 'Limpiar filtros',
}: EmptyStateProps) {
  return (
    <div className="flex flex-col items-center justify-center rounded-md border border-dashed border-[#D5DCF0] bg-[#F3F5FF]/60 px-6 py-10 text-center">
      <SearchX className="h-5 w-5 text-[#2447FF]" strokeWidth={1.85} aria-hidden="true" />
      <p className="mt-2.5 font-display text-sm font-semibold text-[#0B1026]">{title}</p>
      <p className="mt-1 max-w-sm text-xs leading-relaxed text-[#4E597B]">{description}</p>
      {onReset && (
        <button
          type="button"
          onClick={onReset}
          className="mt-4 inline-flex min-h-[44px] cursor-pointer items-center gap-1.5 rounded-md border border-[#2447FF] bg-white px-4 py-2 text-xs font-semibold text-[#2447FF] hover:bg-[#EEF2FF]"
        >
          <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
          {resetLabel}
        </button>
      )}
    </div>
  );
}
