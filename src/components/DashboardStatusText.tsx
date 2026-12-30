import { useState } from 'react';
import { Check, Copy } from 'lucide-react';
import type { CheckStatus, EvidenceType, PriorityLevel } from '../types/audit';

export function StatusText({ status }: { status: CheckStatus }) {
  const color =
    status === 'Passed'
      ? 'text-[#15803D]'
      : status === 'Warning'
        ? 'text-[#B45309]'
        : status === 'Failed'
          ? 'text-[#B91C1C]'
          : 'text-slate-500';
  return <span className={`font-semibold text-xs whitespace-nowrap ${color}`}>{status}</span>;
}

export function PriorityText({ priority }: { priority: PriorityLevel }) {
  const color =
    priority === 'High'
      ? 'text-[#B91C1C]'
      : priority === 'Medium'
        ? 'text-[#B45309]'
        : 'text-slate-600';
  return <span className={`font-medium text-xs whitespace-nowrap ${color}`}>{priority}</span>;
}

export function EvidenceText({ evidence }: { evidence: EvidenceType }) {
  const color =
    evidence === 'Verified'
      ? 'text-[#111827]'
      : evidence === 'Inferred'
        ? 'text-[#6D5DFB]'
        : 'text-slate-500';
  return <span className={`text-xs font-medium whitespace-nowrap ${color}`}>{evidence}</span>;
}

export function CopyButton({ text, label = 'Copy' }: { text: string; label?: string }) {
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // Clipboard API unavailable
    }
  };

  return (
    <button
      type="button"
      onClick={handleCopy}
      className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-600 hover:text-[#111827] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
    >
      {copied ? (
        <>
          <Check className="w-3.5 h-3.5 text-[#16A34A]" aria-hidden="true" />
          Copied
        </>
      ) : (
        <>
          <Copy className="w-3.5 h-3.5" aria-hidden="true" />
          {label}
        </>
      )}
    </button>
  );
}
