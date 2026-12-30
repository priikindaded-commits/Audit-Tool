import { CheckCircle2, Loader2 } from 'lucide-react';

interface AuditProgressOverlayProps {
  url: string;
  stage: string;
  detail: string;
  progress: number;
}

const STAGES = [
  { key: 'validate', label: 'Validate URL & security checks' },
  { key: 'fetch', label: 'Fetch live website HTML & headers' },
  { key: 'parse', label: 'Parse metadata, headings, images & schema' },
  { key: 'crawlability', label: 'Check robots.txt & sitemap.xml' },
  { key: 'links', label: 'Test sampled internal links & sub-pages' },
  { key: 'ai', label: 'Run Gemini AI analysis & GEO/AEO audit' },
  { key: 'score', label: 'Compute transparent audit scores' },
];

export function AuditProgressOverlay({ url, stage, detail, progress }: AuditProgressOverlayProps) {
  const activeIdx = Math.max(
    0,
    STAGES.findIndex((s) => s.key === stage || (stage === 'competitors' && s.key === 'links')),
  );

  return (
    <div className="min-h-screen bg-[#F8FAFC] flex items-center justify-center px-6 py-16">
      <div className="w-full max-w-2xl bg-white border border-slate-200 rounded-xl p-8 md:p-10">
        <div className="flex items-start justify-between gap-4">
          <div>
            <p className="text-sm font-medium text-[#6D5DFB]">MarketMind AI Audit</p>
            <h1 className="mt-1 font-display text-2xl font-bold tracking-tight text-[#111827]">
              Analyzing your website
            </h1>
            <p className="mt-1.5 text-sm text-slate-600 break-all">{url}</p>
          </div>
          <span className="font-mono text-2xl font-semibold text-[#111827] tabular-nums shrink-0">
            {Math.min(100, Math.round(progress))}%
          </span>
        </div>

        <div className="mt-6 h-2 w-full bg-slate-100 rounded-full overflow-hidden">
          <div
            className="h-full bg-[#6D5DFB] rounded-full transition-all duration-300 ease-out"
            style={{ width: `${Math.min(100, Math.max(4, progress))}%` }}
          />
        </div>
        <p className="mt-3 text-sm text-slate-700 font-medium">{detail}</p>

        <ol className="mt-8 space-y-3 border-t border-slate-100 pt-6">
          {STAGES.map((item, idx) => {
            const done = idx < activeIdx || progress >= 100;
            const current = idx === activeIdx && progress < 100;
            return (
              <li key={item.key} className="flex items-center gap-3 text-sm">
                {done ? (
                  <CheckCircle2 className="w-4 h-4 text-[#16A34A] shrink-0" aria-hidden="true" />
                ) : current ? (
                  <Loader2 className="w-4 h-4 text-[#6D5DFB] animate-spin shrink-0" aria-hidden="true" />
                ) : (
                  <span className="w-4 h-4 rounded-full border border-slate-300 shrink-0" aria-hidden="true" />
                )}
                <span
                  className={
                    done
                      ? 'text-slate-700'
                      : current
                        ? 'font-semibold text-[#111827]'
                        : 'text-slate-400'
                  }
                >
                  {item.label}
                </span>
              </li>
            );
          })}
        </ol>
      </div>
    </div>
  );
}
