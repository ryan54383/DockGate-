import { formatStatusLabel } from '../lib/format.js';

const BADGE_STYLES = {
  AVAILABLE: { wrap: 'bg-[#ecfdf5] text-[#065f46] border-[#a7f3d0]', dot: 'bg-[#16a34a]' },
  OCCUPIED: { wrap: 'bg-[#f5f2ec] text-[#4f4f5c] border-[#16161d]/10', dot: 'bg-[#8b8b97]' },
  REQUESTED: { wrap: 'bg-[#fff7ed] text-[#9a3412] border-[#fed7aa]', dot: 'bg-[#e8862a]' },
  APPROVED: { wrap: 'bg-[#fdf4ec] text-[#8a3f14] border-[#f0d2bd]', dot: 'bg-[#8a3f14]' },
  CHECKED_IN: { wrap: 'bg-[#ecfdf5] text-[#065f46] border-[#a7f3d0]', dot: 'bg-[#16a34a]' },
  COMPLETED: { wrap: 'bg-[#f5f2ec] text-[#2a2a33] border-[#16161d]/10', dot: 'bg-[#4f4f5c]' },
  REJECTED: { wrap: 'bg-[#fef2f2] text-[#991b1b] border-[#fecaca]', dot: 'bg-[#dc2626]' },
  NO_SHOW: { wrap: 'bg-[#fff7ed] text-[#9a3412] border-[#fed7aa]', dot: 'bg-[#e8862a]' },
  CANCELLED: { wrap: 'bg-[#f5f2ec] text-[#4f4f5c] border-[#16161d]/10', dot: 'bg-[#8b8b97]' },
  ACTIVE: { wrap: 'bg-[#ecfdf5] text-[#065f46] border-[#a7f3d0]', dot: 'bg-[#16a34a]' },
  MAINTENANCE: { wrap: 'bg-[#fff7ed] text-[#9a3412] border-[#fed7aa]', dot: 'bg-[#e8862a]' },
};

export default function StatusBadge({ status }) {
  const style = BADGE_STYLES[status] || {
    wrap: 'bg-[#f5f2ec] text-[#4f4f5c] border-[#16161d]/10',
    dot: 'bg-[#8b8b97]',
  };

  return (
    <span
      className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-semibold border whitespace-nowrap ${style.wrap}`}
    >
      <span className={`w-1.5 h-1.5 rounded-full ${style.dot}`} />
      {formatStatusLabel(status)}
    </span>
  );
}
