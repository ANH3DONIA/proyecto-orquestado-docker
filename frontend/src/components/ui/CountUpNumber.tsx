interface CountUpNumberProps {
  value: number;
  durationMs?: number;
  prefix?: string;
  suffix?: string;
  formatLocale?: boolean;
}

export function CountUpNumber({
  value,
  prefix = '',
  suffix = '',
  formatLocale = true,
}: CountUpNumberProps) {
  const formatted = formatLocale ? value.toLocaleString('es-MX') : String(value);

  return (
    <span className="tabular-nums">
      {prefix}
      {formatted}
      {suffix}
    </span>
  );
}
