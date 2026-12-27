import { CheckCircle2, Clock, Flag, XCircle } from 'lucide-react';
import type { BookingStatus } from '../types.ts';

interface StatusLabelProps {
  status: BookingStatus;
}

const STATUS_META: Record<
  BookingStatus,
  { label: string; colorClass: string; icon: typeof Clock }
> = {
  pending: {
    label: 'Pending Review',
    colorClass: 'text-[#8C5214]',
    icon: Clock,
  },
  confirmed: {
    label: 'Confirmed',
    colorClass: 'text-[#1D5B4C]',
    icon: CheckCircle2,
  },
  completed: {
    label: 'Completed',
    colorClass: 'text-[#2B4366]',
    icon: Flag,
  },
  cancelled: {
    label: 'Cancelled',
    colorClass: 'text-[#8E2A2A]',
    icon: XCircle,
  },
};

export function StatusLabel({ status }: StatusLabelProps) {
  const meta = STATUS_META[status] ?? STATUS_META.pending;
  const Icon = meta.icon;

  return (
    <span
      className={`inline-flex items-center gap-1.5 text-xs font-semibold whitespace-nowrap ${meta.colorClass}`}
    >
      <Icon className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
      <span>{meta.label}</span>
    </span>
  );
}
