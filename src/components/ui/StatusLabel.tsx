import { CheckCircle2, Clock, AlertCircle } from 'lucide-react';

interface StatusLabelProps {
  tone: 'success' | 'warning' | 'info' | 'neutral';
  text: string;
}

export function StatusLabel({ tone, text }: StatusLabelProps) {
  const styles = {
    success: 'text-[#267A56]',
    warning: 'text-[#B84A76]',
    info: 'text-[#5A6BD8]',
    neutral: 'text-[#5E6480]',
  }[tone];

  const Icon =
    tone === 'success' ? CheckCircle2 : tone === 'warning' ? AlertCircle : Clock;

  return (
    <span className={`inline-flex items-center gap-1.5 text-xs font-medium whitespace-nowrap ${styles}`}>
      <Icon className="w-3.5 h-3.5 shrink-0" />
      <span>{text}</span>
    </span>
  );
}
