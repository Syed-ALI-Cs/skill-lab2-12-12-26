import { AlertCircle, AlertTriangle, CheckCircle2 } from 'lucide-react';
import { ValidationStatus } from '../types/invoice';

interface StatusBadgeProps {
  status: ValidationStatus;
  compact?: boolean;
}

export function StatusBadge({ status, compact = false }: StatusBadgeProps) {
  if (status === 'valid') {
    return (
      <span className="inline-flex items-center gap-1.5 text-xs font-medium text-emerald-700 whitespace-nowrap shrink-0">
        <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
        <span>{compact ? 'Valid' : 'Valid Invoice'}</span>
      </span>
    );
  }

  if (status === 'invalid') {
    return (
      <span className="inline-flex items-center gap-1.5 text-xs font-medium text-red-700 whitespace-nowrap shrink-0">
        <AlertCircle className="w-3.5 h-3.5 text-red-600 shrink-0" />
        <span>{compact ? 'Invalid' : 'Calculation / Schema Error'}</span>
      </span>
    );
  }

  return (
    <span className="inline-flex items-center gap-1.5 text-xs font-medium text-amber-700 whitespace-nowrap shrink-0">
      <AlertTriangle className="w-3.5 h-3.5 text-amber-600 shrink-0" />
      <span>{compact ? 'Review' : 'Needs Review'}</span>
    </span>
  );
}
