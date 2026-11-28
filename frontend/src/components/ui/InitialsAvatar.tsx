interface InitialsAvatarProps {
  name: string;
  size?: 'sm' | 'md' | 'lg';
  className?: string;
}

const AVATAR_TONES = [
  'bg-[#EEF2FF] text-[#2447FF] ring-[#2447FF]/15',
  'bg-[#E6F5FA] text-[#0A7EA4] ring-[#0A7EA4]/15',
  'bg-[#E6F6EC] text-[#1B7F45] ring-[#1B7F45]/15',
  'bg-[#FDECF6] text-[#0B1026] ring-[#F0239A]/25',
  'bg-[#F3F5FF] text-[#0B1026] ring-[#0B1026]/12',
];

function getInitials(name: string): string {
  const cleaned = name
    .replace(/^coach\s+/i, '')
    .trim()
    .split(/\s+/)
    .filter(Boolean);
  if (cleaned.length === 0) return 'FL';
  if (cleaned.length === 1) return cleaned[0].slice(0, 2).toUpperCase();
  return `${cleaned[0][0]}${cleaned[1][0]}`.toUpperCase();
}

function getToneIndex(name: string): number {
  let hash = 0;
  for (let i = 0; i < name.length; i++) {
    hash = (hash * 31 + name.charCodeAt(i)) % AVATAR_TONES.length;
  }
  return Math.abs(hash) % AVATAR_TONES.length;
}

export function InitialsAvatar({ name, size = 'md', className = '' }: InitialsAvatarProps) {
  const initials = getInitials(name);
  const tone = AVATAR_TONES[getToneIndex(name)];

  const sizeClass =
    size === 'sm'
      ? 'h-8 w-8 text-[11px]'
      : size === 'lg'
        ? 'h-11 w-11 text-sm'
        : 'h-9 w-9 text-xs';

  return (
    <span
      aria-hidden="true"
      className={`inline-flex shrink-0 items-center justify-center rounded-full font-display font-bold tracking-tight ring-1 ${sizeClass} ${tone} ${className}`}
    >
      {initials}
    </span>
  );
}
