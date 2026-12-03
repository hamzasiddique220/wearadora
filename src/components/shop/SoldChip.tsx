import { Flame } from 'lucide-react';
import { formatSold } from '@/lib/utils';

/** "11 sold" as a small chip. Renders nothing when no sold count is set. */
export default function SoldChip({
  count,
  className = '',
}: {
  count?: number;
  className?: string;
}) {
  const label = formatSold(count);
  if (!label) return null;
  return (
    <span
      className={`inline-flex items-center gap-1 rounded-full border border-[#f0c9a4] bg-[#fff4e8] px-2.5 py-1 text-[11px] font-semibold leading-none text-[#9a3f12] ${className}`}
    >
      <Flame size={12} fill="currentColor" strokeWidth={1.5} aria-hidden="true" />
      {label}
    </span>
  );
}
