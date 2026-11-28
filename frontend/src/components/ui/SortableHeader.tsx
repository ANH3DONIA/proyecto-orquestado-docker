import { ArrowDown, ArrowUp, ArrowUpDown } from 'lucide-react';

export type SortDirection = 'asc' | 'desc';

interface SortableHeaderProps<T extends string> {
  label: string;
  field: T;
  activeField: T;
  direction: SortDirection;
  onSort: (field: T) => void;
  align?: 'left' | 'right';
  className?: string;
}

export function SortableHeader<T extends string>({
  label,
  field,
  activeField,
  direction,
  onSort,
  align = 'left',
  className = '',
}: SortableHeaderProps<T>) {
  const isActive = activeField === field;
  const ariaSort = isActive ? (direction === 'asc' ? 'ascending' : 'descending') : undefined;

  return (
    <th
      scope="col"
      aria-sort={ariaSort}
      className={`${align === 'right' ? 'text-right' : 'text-left'} ${className}`}
    >
      <button
        type="button"
        onClick={() => onSort(field)}
        className={`group inline-flex min-h-[44px] w-full cursor-pointer items-center gap-1.5 rounded px-1.5 py-2 text-xs font-semibold hover:bg-[#2447FF]/8 hover:text-[#0B1026] ${
          align === 'right' ? 'justify-end' : 'justify-start'
        } ${isActive ? 'text-[#2447FF]' : 'text-[#0B1026]/76'}`}
      >
        <span>{label}</span>
        {isActive ? (
          direction === 'asc' ? (
            <ArrowUp className="h-3.5 w-3.5 text-[#2447FF]" strokeWidth={2.2} aria-hidden="true" />
          ) : (
            <ArrowDown
              className="h-3.5 w-3.5 text-[#2447FF]"
              strokeWidth={2.2}
              aria-hidden="true"
            />
          )
        ) : (
          <ArrowUpDown
            className="h-3.5 w-3.5 text-[#0B1026]/60 transition group-hover:text-[#0B1026]"
            strokeWidth={1.85}
            aria-hidden="true"
          />
        )}
      </button>
    </th>
  );
}
