import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { AlertTriangle, ArrowRight } from 'lucide-react';
import type { AuditReport } from '../../types/audit';
import { ScoreRing, getScoreTone } from '../ScoreRing';
import { PriorityText } from '../DashboardStatusText';

interface OverviewTabProps {
  report: AuditReport;
  onNavigateTab: (tab: string) => void;
}

export function OverviewTab({ report, onNavigateTab }: OverviewTabProps) {
  const scoreCards = [
    { key: 'overall', label: 'Overall Website Health', score: report.scores.overall, tab: 'overview' },
    { key: 'seo', label: 'SEO Score', score: report.scores.seo, tab: 'seo' },
    { key: 'technical', label: 'Technical SEO', score: report.scores.technical, tab: 'technical' },
    { key: 'content', label: 'Content Quality', score: report.scores.content, tab: 'content' },
    { key: 'aiSearch', label: 'AI Search Readiness', score: report.scores.aiSearch, tab: 'ai-search' },
  ];

  const barData = [
    { name: 'On-Page', score: report.scores.onPage, fill: '#3B82F6' },
    { name: 'Technical', score: report.scores.technical, fill: '#111827' },
    { name: 'Content', score: report.scores.content, fill: '#16A34A' },
    { name: 'AI Search', score: report.scores.aiSearch, fill: '#6D5DFB' },
    { name: 'Perf. Proxy', score: report.scores.performance, fill: '#0EA5E9' },
  ];

  const passedCount = report.technicalChecks.filter((c) => c.status === 'Passed').length;
  const warningCount = report.technicalChecks.filter((c) => c.status === 'Warning').length;
  const failedCount = report.technicalChecks.filter((c) => c.status === 'Failed').length;
  const notTestedCount = report.technicalChecks.filter((c) => c.status === 'Not Tested').length;

  const pieData = [
    { name: 'Passed', value: passedCount, color: '#16A34A' },
    { name: 'Warnings', value: warningCount, color: '#D97706' },
    { name: 'Critical', value: failedCount, color: '#DC2626' },
    { name: 'Not Tested', value: notTestedCount, color: '#94A3B8' },
  ].filter((d) => d.value > 0);

  const highActions = report.actionPlan.filter((a) => a.priority === 'High').slice(0, 4);
  const topActions = highActions.length > 0 ? highActions : report.actionPlan.slice(0, 4);

  const p = report.crawledPage;

  return (
    <div className="space-y-8">
      {(report.aiAnalysisError || report.crawlWarnings.length > 0) && (
        <div className="bg-amber-50 border border-amber-200 rounded-xl p-5 space-y-2">
          <div className="flex items-center gap-2 text-sm font-semibold text-[#92400E]">
            <AlertTriangle className="w-4 h-4 shrink-0" aria-hidden="true" />
            Audit notices
          </div>
          {report.aiAnalysisError && (
            <p className="text-sm text-[#92400E]">
              <strong>AI analysis unavailable:</strong> {report.aiAnalysisError} Verified technical checks and rule-based scores are still displayed accurately below.
            </p>
          )}
          {report.crawlWarnings.map((w, idx) => (
            <p key={idx} className="text-sm text-[#92400E]">
              {w}
            </p>
          ))}
        </div>
      )}

      {/* 5 Score Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
        {scoreCards.map((card) => {
          const tone = getScoreTone(card.score);
          return (
            <button
              key={card.key}
              type="button"
              onClick={() => onNavigateTab(card.tab)}
              className="bg-white border border-slate-200 hover:border-slate-300 rounded-xl p-5 flex flex-col items-center text-center transition-colors cursor-pointer"
            >
              <ScoreRing score={card.score} size={82} strokeWidth={7} />
              <p className="mt-3 text-sm font-semibold text-[#111827] leading-snug">{card.label}</p>
              <p className={`mt-1 text-xs font-medium ${tone.text}`}>{tone.label}</p>
            </button>
          );
        })}
      </div>

      {/* Executive Summary */}
      <section className="bg-white border border-slate-200 rounded-xl p-6 md:p-7">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h2 className="font-display text-lg font-bold text-[#111827]">Executive Audit Summary</h2>
          <span className="text-xs text-slate-500">
            HTTP {p.httpStatus} · {p.responseTimeMs} ms · {p.wordCount.toLocaleString()} words · {report.subPagesCrawled.length} page(s) crawled
          </span>
        </div>
        <p className="mt-3 text-sm leading-relaxed text-slate-700 max-w-4xl">
          {report.executiveSummary}
        </p>

        <div className="mt-6 pt-5 border-t border-slate-100 grid grid-cols-2 sm:grid-cols-4 gap-5 text-sm">
          <div>
            <p className="text-xs text-slate-500">Title Tag</p>
            <p className="mt-1 font-medium text-[#111827] truncate" title={p.title || 'Missing'}>
              {p.title ? `${p.titleLength} chars` : 'Missing'}
            </p>
          </div>
          <div>
            <p className="text-xs text-slate-500">Meta Description</p>
            <p className="mt-1 font-medium text-[#111827]">
              {p.metaDescription ? `${p.metaDescriptionLength} chars` : 'Missing'}
            </p>
          </div>
          <div>
            <p className="text-xs text-slate-500">Links (Int / Ext)</p>
            <p className="mt-1 font-mono font-medium text-[#111827] tabular-nums">
              {p.internalLinksCount} / {p.externalLinksCount}
            </p>
          </div>
          <div>
            <p className="text-xs text-slate-500">Structured Data</p>
            <p className="mt-1 font-medium text-[#111827] truncate">
              {p.hasSchema ? p.schemaTypes.join(', ') : 'None detected'}
            </p>
          </div>
        </div>
      </section>

      {/* Data Visualizations */}
      <div className="grid lg:grid-cols-12 gap-6">
        <section className="lg:col-span-7 bg-white border border-slate-200 rounded-xl p-6">
          <div className="flex items-baseline justify-between gap-2 mb-5">
            <h2 className="font-display text-base font-bold text-[#111827]">Category Score Breakdown</h2>
            <span className="text-xs text-slate-500">Scale 0–100</span>
          </div>
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={barData} margin={{ top: 8, right: 12, left: -16, bottom: 4 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" vertical={false} />
                <XAxis dataKey="name" tick={{ fill: '#475569', fontSize: 12 }} axisLine={false} tickLine={false} />
                <YAxis domain={[0, 100]} tick={{ fill: '#64748B', fontSize: 11 }} axisLine={false} tickLine={false} />
                <Tooltip
                  cursor={{ fill: '#F8FAFC' }}
                  contentStyle={{
                    borderRadius: 8,
                    border: '1px solid #E2E8F0',
                    fontSize: 12,
                  }}
                />
                <Bar dataKey="score" radius={[6, 6, 0, 0]} maxBarSize={52}>
                  {barData.map((entry) => (
                    <Cell key={entry.name} fill={entry.fill} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </section>

        <section className="lg:col-span-5 bg-white border border-slate-200 rounded-xl p-6">
          <div className="flex items-baseline justify-between gap-2 mb-4">
            <h2 className="font-display text-base font-bold text-[#111827]">Check Status Distribution</h2>
            <span className="font-mono text-xs text-slate-500 tabular-nums">{report.technicalChecks.length} total</span>
          </div>
          <div className="h-48 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={pieData}
                  dataKey="value"
                  nameKey="name"
                  innerRadius={52}
                  outerRadius={78}
                  paddingAngle={2}
                >
                  {pieData.map((entry) => (
                    <Cell key={entry.name} fill={entry.color} />
                  ))}
                </Pie>
                <Tooltip
                  contentStyle={{
                    borderRadius: 8,
                    border: '1px solid #E2E8F0',
                    fontSize: 12,
                  }}
                />
              </PieChart>
            </ResponsiveContainer>
          </div>
          <div className="mt-3 grid grid-cols-2 gap-x-4 gap-y-2 text-xs">
            <div className="flex items-center justify-between">
              <span className="text-[#15803D] font-medium">Passed</span>
              <span className="font-mono tabular-nums font-semibold text-[#111827]">{passedCount}</span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-[#B45309] font-medium">Warnings</span>
              <span className="font-mono tabular-nums font-semibold text-[#111827]">{warningCount}</span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-[#B91C1C] font-medium">Critical</span>
              <span className="font-mono tabular-nums font-semibold text-[#111827]">{failedCount}</span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-slate-500 font-medium">Not Tested</span>
              <span className="font-mono tabular-nums font-semibold text-[#111827]">{notTestedCount}</span>
            </div>
          </div>
        </section>
      </div>

      {/* Priority Recommendations Preview */}
      <section className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="px-6 py-5 border-b border-slate-200 flex items-center justify-between gap-4">
          <h2 className="font-display text-base font-bold text-[#111827]">Top Priority Recommendations</h2>
          <button
            type="button"
            onClick={() => onNavigateTab('reports')}
            className="inline-flex items-center gap-1.5 text-sm font-medium text-[#6D5DFB] hover:text-[#5B4CE6] cursor-pointer whitespace-nowrap"
          >
            View full action plan
            <ArrowRight className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>
        {topActions.length > 0 ? (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-[#F8FAFC] border-b border-slate-200 text-xs text-slate-500">
                <tr>
                  <th className="py-3 px-6 font-medium">Priority</th>
                  <th className="py-3 px-4 font-medium">Area</th>
                  <th className="py-3 px-4 font-medium">Problem Identified</th>
                  <th className="py-3 px-6 font-medium">Recommended Fix</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {topActions.map((item) => (
                  <tr key={item.id} className="hover:bg-slate-50/70">
                    <td className="py-3.5 px-6 align-top">
                      <PriorityText priority={item.priority} />
                    </td>
                    <td className="py-3.5 px-4 align-top text-slate-600 whitespace-nowrap">{item.area}</td>
                    <td className="py-3.5 px-4 align-top font-medium text-[#111827] max-w-xs">{item.problem}</td>
                    <td className="py-3.5 px-6 align-top text-slate-600 max-w-sm">{item.howToFix}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <p className="p-6 text-sm text-slate-600">No priority issues were flagged during this crawl.</p>
        )}
      </section>

      {/* Transparent Scoring & Limitations */}
      <section className="bg-white border border-slate-200 rounded-xl p-6">
        <h2 className="font-display text-base font-bold text-[#111827]">Scoring Methodology & Data Limits</h2>
        <div className="mt-4 divide-y divide-slate-100">
          {report.scores.breakdown.map((b) => (
            <div key={b.key} className="py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-sm">
              <div>
                <span className="font-semibold text-[#111827]">{b.label}</span>
                <span className="mx-2 text-slate-300" aria-hidden="true">·</span>
                <span className="text-slate-600 text-xs">{b.note}</span>
              </div>
              <div className="font-mono text-xs text-slate-700 tabular-nums shrink-0">
                {b.weightPercent === 0 ? 'Excluded' : `${b.score}/100 (${b.weightPercent}% weight)`}
              </div>
            </div>
          ))}
        </div>
        <div className="mt-5 pt-4 border-t border-slate-100 space-y-1.5">
          {report.crawlLimitations.map((lim, idx) => (
            <p key={idx} className="text-xs text-slate-500">
              {lim}
            </p>
          ))}
        </div>
      </section>
    </div>
  );
}
