import { useState, type FormEvent } from 'react';
import { Download, FileText, Loader2, Plus } from 'lucide-react';
import type { AuditReport, CompetitorSnapshot, PriorityLevel } from '../../types/audit';
import { CopyButton, EvidenceText, StatusText } from '../DashboardStatusText';
import { ScoreRing } from '../ScoreRing';
import { exportFullAuditPdf, exportKeywordsCsv, exportTechnicalChecksCsv } from '../../utils/exports';
import { validateWebsiteUrl } from '../../utils/url';

/* ==================== AI SEARCH / GEO TAB ==================== */
export function AiSearchTab({ report }: { report: AuditReport }) {
  const ai = report.aiSearch;

  return (
    <div className="space-y-6">
      <div className="bg-white border border-slate-200 rounded-xl p-6 flex flex-col md:flex-row md:items-center justify-between gap-6">
        <div className="flex items-center gap-5">
          <ScoreRing score={ai.readinessScore} size={86} strokeWidth={7} label="GEO" />
          <div>
            <h2 className="font-display text-lg font-bold text-[#111827]">
              AI Search Optimization (GEO & AEO)
            </h2>
            <p className="mt-1 text-sm text-slate-600 max-w-2xl">{ai.readinessSummary}</p>
            <p className="mt-2 text-xs text-slate-500">
              Covers Google AI Overviews · ChatGPT search · Perplexity · Gemini
            </p>
          </div>
        </div>
      </div>

      <p className="text-xs text-slate-600 bg-white border border-slate-200 rounded-lg px-4 py-3">
        {ai.limitationsNote ||
          'No tool can guarantee citations or rankings in AI-generated answers. These recommendations improve entity clarity, direct answers, and structured machine readability.'}
      </p>

      {/* AI Search Signals */}
      {ai.signals.length > 0 && (
        <section className="bg-white border border-slate-200 rounded-xl overflow-hidden">
          <div className="px-6 py-4 border-b border-slate-200">
            <h3 className="font-display text-base font-bold text-[#111827]">Evaluated AI Visibility Signals</h3>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-[#F8FAFC] border-b border-slate-200 text-xs text-slate-500">
                <tr>
                  <th className="py-3 px-6 font-medium">Criterion</th>
                  <th className="py-3 px-4 font-medium">Status</th>
                  <th className="py-3 px-4 font-medium">Evidence</th>
                  <th className="py-3 px-6 font-medium">Observation</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {ai.signals.map((sig, idx) => (
                  <tr key={idx}>
                    <td className="py-3.5 px-6 font-medium text-[#111827] whitespace-nowrap">{sig.criterion}</td>
                    <td className="py-3.5 px-4"><StatusText status={sig.status} /></td>
                    <td className="py-3.5 px-4"><EvidenceText evidence={sig.evidenceType} /></td>
                    <td className="py-3.5 px-6 text-slate-600 text-xs">{sig.note}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}

      {/* 10 Conversational Search Queries */}
      <div className="grid lg:grid-cols-2 gap-6">
        <section className="bg-white border border-slate-200 rounded-xl p-6">
          <div className="flex items-baseline justify-between gap-2 mb-4">
            <h3 className="font-display text-base font-bold text-[#111827]">Target Conversational Queries</h3>
            <span className="font-mono text-xs text-slate-500 tabular-nums">{ai.conversationalQueries.length} queries</span>
          </div>
          {ai.conversationalQueries.length > 0 ? (
            <ol className="divide-y divide-slate-100">
              {ai.conversationalQueries.map((q, idx) => (
                <li key={idx} className="py-2.5 flex items-start justify-between gap-3 text-sm">
                  <div className="flex gap-3">
                    <span className="font-mono text-xs text-[#6D5DFB] font-semibold mt-0.5 tabular-nums w-5 shrink-0">
                      {String(idx + 1).padStart(2, '0')}
                    </span>
                    <span className="text-slate-700">{q}</span>
                  </div>
                  <CopyButton text={q} label="Copy" />
                </li>
              ))}
            </ol>
          ) : (
            <p className="text-sm text-slate-500">Conversational query suggestions were unavailable for this run.</p>
          )}
        </section>

        {/* Entity & Content Improvements */}
        <div className="space-y-6">
          <section className="bg-white border border-slate-200 rounded-xl p-6">
            <h3 className="font-display text-base font-bold text-[#111827]">Entity Optimization Suggestions</h3>
            {ai.entitySuggestions.length > 0 ? (
              <ul className="mt-3 space-y-2 text-sm text-slate-700">
                {ai.entitySuggestions.map((e, i) => <li key={i}>• {e}</li>)}
              </ul>
            ) : (
              <p className="mt-2 text-sm text-slate-500">No entity suggestions generated.</p>
            )}
          </section>

          <section className="bg-white border border-slate-200 rounded-xl p-6">
            <h3 className="font-display text-base font-bold text-[#111827]">AI Readability & Citation Improvements</h3>
            {ai.contentImprovements.length > 0 ? (
              <ul className="mt-3 space-y-2 text-sm text-slate-700">
                {ai.contentImprovements.map((e, i) => <li key={i}>• {e}</li>)}
              </ul>
            ) : (
              <p className="mt-2 text-sm text-slate-500">No content improvements generated.</p>
            )}
          </section>
        </div>
      </div>

      {/* FAQ Suggestions */}
      {ai.faqSuggestions.length > 0 && (
        <section className="bg-white border border-slate-200 rounded-xl p-6">
          <h3 className="font-display text-base font-bold text-[#111827]">Suggested FAQ Content Blocks</h3>
          <div className="mt-4 divide-y divide-slate-100">
            {ai.faqSuggestions.map((faq, idx) => (
              <div key={idx} className="py-4 first:pt-0 last:pb-0">
                <div className="flex items-start justify-between gap-4">
                  <p className="text-sm font-semibold text-[#111827]">{faq.question}</p>
                  <CopyButton text={`Q: ${faq.question}\nA: ${faq.answerDraft}`} />
                </div>
                <p className="mt-1.5 text-sm text-slate-600 leading-relaxed">{faq.answerDraft}</p>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Schema Recommendations */}
      {ai.schemaRecommendations.length > 0 && (
        <section className="space-y-4">
          <h3 className="font-display text-base font-bold text-[#111827]">Recommended JSON-LD Schema Markup</h3>
          <div className="grid lg:grid-cols-2 gap-6">
            {ai.schemaRecommendations.map((schema, idx) => (
              <div key={idx} className="bg-white border border-slate-200 rounded-xl overflow-hidden">
                <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between gap-3">
                  <div>
                    <p className="font-display text-sm font-bold text-[#111827]">{schema.schemaType}</p>
                    <p className="text-xs text-slate-500 mt-0.5">{schema.purpose}</p>
                  </div>
                  <CopyButton text={schema.jsonLdSnippet} label="Copy JSON-LD" />
                </div>
                <pre className="p-4 bg-[#111827] text-slate-100 text-xs font-mono overflow-x-auto leading-relaxed">
                  {schema.jsonLdSnippet}
                </pre>
              </div>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}

/* ==================== COMPETITOR ANALYSIS TAB ==================== */
interface CompetitorsTabProps {
  report: AuditReport;
  onUpdateCompetitors: (competitors: CompetitorSnapshot[]) => void;
  onRerunWithCompetitors: (urls: string[]) => void;
}

export function CompetitorsTab({
  report,
  onUpdateCompetitors,
  onRerunWithCompetitors,
}: CompetitorsTabProps) {
  const [inputs, setInputs] = useState<string[]>(() => {
    const existing = report.competitors.map((c) => c.url);
    return [existing[0] || '', existing[1] || '', existing[2] || ''];
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleFetch = async (e: FormEvent) => {
    e.preventDefault();
    const validUrls: string[] = [];
    for (let i = 0; i < inputs.length; i++) {
      const raw = inputs[i].trim();
      if (!raw) continue;
      const v = validateWebsiteUrl(raw);
      if (!v.valid) {
        setError(`Competitor ${i + 1}: ${v.error}`);
        return;
      }
      validUrls.push(v.normalized);
    }

    if (validUrls.length === 0) {
      setError('Enter at least one competitor website URL to compare.');
      return;
    }

    setError(null);
    setLoading(true);
    try {
      const res = await fetch('/api/competitors', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ urls: validUrls }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Failed to fetch competitor pages.');
      }
      onUpdateCompetitors(data.competitors);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to compare competitors right now.');
    } finally {
      setLoading(false);
    }
  };

  const p = report.crawledPage;
  const activeCompUrls = inputs.map((i) => i.trim()).filter(Boolean);

  return (
    <div className="space-y-6">
      <section className="bg-white border border-slate-200 rounded-xl p-6">
        <h2 className="font-display text-lg font-bold text-[#111827]">Competitor Analysis (Up to 3 Sites)</h2>
        <p className="mt-1 text-xs text-slate-600 max-w-3xl">
          Compares only directly fetched HTML and technical SEO signals (titles, headings, word count, schema, sitemap, HTTPS, alt text). Competitor traffic, rankings, backlinks, and domain authority are never fabricated.
        </p>

        <form onSubmit={handleFetch} className="mt-5 space-y-3" noValidate>
          <div className="grid md:grid-cols-3 gap-3">
            {inputs.map((val, idx) => (
              <div key={idx}>
                <label htmlFor={`tab-comp-${idx}`} className="sr-only">
                  Competitor {idx + 1} URL
                </label>
                <input
                  id={`tab-comp-${idx}`}
                  type="text"
                  inputMode="url"
                  value={val}
                  onChange={(e) => {
                    const next = [...inputs];
                    next[idx] = e.target.value;
                    setInputs(next);
                    if (error) setError(null);
                  }}
                  placeholder={`https://competitor-${idx + 1}.com`}
                  className="w-full h-10 px-3 bg-white border border-slate-300 rounded-lg text-sm text-[#111827] placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-[#6D5DFB]"
                />
              </div>
            ))}
          </div>

          {error && <p role="alert" className="text-xs font-medium text-[#DC2626]">{error}</p>}

          <div className="flex flex-wrap items-center gap-3 pt-1">
            <button
              type="submit"
              disabled={loading}
              className="inline-flex items-center gap-2 px-4 py-2 text-sm font-semibold bg-[#111827] hover:bg-[#1F2937] disabled:bg-slate-400 text-white rounded-lg transition-colors cursor-pointer"
            >
              {loading ? <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" /> : <Plus className="w-4 h-4" aria-hidden="true" />}
              Fetch & Compare Signals
            </button>
            {activeCompUrls.length > 0 && (
              <button
                type="button"
                onClick={() => onRerunWithCompetitors(activeCompUrls)}
                className="text-sm font-medium text-[#6D5DFB] hover:text-[#5B4CE6] cursor-pointer"
              >
                Rerun full audit with AI gap analysis
              </button>
            )}
          </div>
        </form>
      </section>

      {report.competitors.length > 0 ? (
        <>
          <section className="bg-white border border-slate-200 rounded-xl overflow-hidden">
            <div className="px-6 py-4 border-b border-slate-200">
              <h3 className="font-display text-base font-bold text-[#111827]">Side-by-Side Crawled Signal Comparison</h3>
              {report.competitorOpportunitySummary && (
                <p className="mt-1 text-xs text-slate-600">{report.competitorOpportunitySummary}</p>
              )}
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="bg-[#F8FAFC] border-b border-slate-200 text-xs text-slate-500">
                  <tr>
                    <th className="py-3 px-6 font-medium">Website</th>
                    <th className="py-3 px-4 font-medium">Page Title</th>
                    <th className="py-3 px-4 font-medium text-right">Words</th>
                    <th className="py-3 px-4 font-medium text-right">H1 / H2</th>
                    <th className="py-3 px-4 font-medium">Schema</th>
                    <th className="py-3 px-4 font-medium">HTTPS / Viewport</th>
                    <th className="py-3 px-4 font-medium">Sitemap / Robots</th>
                    <th className="py-3 px-6 font-medium text-right">Missing Alt</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  <tr className="bg-indigo-50/40">
                    <td className="py-3.5 px-6 font-semibold text-[#111827] whitespace-nowrap">
                      {p.hostname} <span className="text-xs font-normal text-[#6D5DFB]">(You)</span>
                    </td>
                    <td className="py-3.5 px-4 text-xs text-slate-700 max-w-[220px] truncate" title={p.title}>{p.title || 'Missing'}</td>
                    <td className="py-3.5 px-4 text-right font-mono text-xs tabular-nums">{p.wordCount.toLocaleString()}</td>
                    <td className="py-3.5 px-4 text-right font-mono text-xs tabular-nums">{p.h1Count} / {p.h2Count}</td>
                    <td className="py-3.5 px-4 text-xs">{p.hasSchema ? p.schemaTypes.join(', ') : 'None'}</td>
                    <td className="py-3.5 px-4 text-xs">{p.httpsEnabled ? 'Yes' : 'No'} · {p.hasMobileViewport ? 'Yes' : 'No'}</td>
                    <td className="py-3.5 px-4 text-xs">{p.sitemapFound ? 'Yes' : 'No'} · {p.robotsTxtFound ? 'Yes' : 'No'}</td>
                    <td className="py-3.5 px-6 text-right font-mono text-xs tabular-nums">{p.imagesMissingAlt}</td>
                  </tr>
                  {report.competitors.map((comp) => (
                    <tr key={comp.url}>
                      <td className="py-3.5 px-6 font-medium text-[#111827] whitespace-nowrap">{comp.hostname}</td>
                      {comp.reachable ? (
                        <>
                          <td className="py-3.5 px-4 text-xs text-slate-700 max-w-[220px] truncate" title={comp.title}>{comp.title || 'Missing'}</td>
                          <td className="py-3.5 px-4 text-right font-mono text-xs tabular-nums">{comp.wordCount.toLocaleString()}</td>
                          <td className="py-3.5 px-4 text-right font-mono text-xs tabular-nums">{comp.h1Count} / {comp.h2Count}</td>
                          <td className="py-3.5 px-4 text-xs">{comp.hasSchema ? comp.schemaTypes.join(', ') : 'None'}</td>
                          <td className="py-3.5 px-4 text-xs">{comp.httpsEnabled ? 'Yes' : 'No'} · {comp.hasMobileViewport ? 'Yes' : 'No'}</td>
                          <td className="py-3.5 px-4 text-xs">{comp.sitemapFound ? 'Yes' : 'No'} · {comp.robotsTxtFound ? 'Yes' : 'No'}</td>
                          <td className="py-3.5 px-6 text-right font-mono text-xs tabular-nums">{comp.imagesMissingAlt}</td>
                        </>
                      ) : (
                        <td colSpan={7} className="py-3.5 px-4 text-xs text-[#B91C1C]">
                          Unreachable: {comp.error || 'Could not fetch website HTML'}
                        </td>
                      )}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>

          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-5">
            {report.competitors.filter((c) => c.reachable).map((comp) => (
              <section key={comp.url} className="bg-white border border-slate-200 rounded-xl p-5 space-y-3">
                <h4 className="font-display text-sm font-bold text-[#111827]">{comp.hostname}</h4>
                {comp.positioningSummary ? (
                  <p className="text-xs text-slate-700 leading-relaxed">{comp.positioningSummary}</p>
                ) : (
                  <p className="text-xs text-slate-500">
                    Click &ldquo;Rerun full audit with AI gap analysis&rdquo; above for AI positioning and gap synthesis.
                  </p>
                )}
                {comp.keywordThemes.length > 0 && (
                  <div>
                    <p className="text-[11px] font-semibold text-slate-500">Keyword themes</p>
                    <p className="text-xs text-slate-700 mt-1">{comp.keywordThemes.join(' · ')}</p>
                  </div>
                )}
                {comp.contentGaps.length > 0 && (
                  <div>
                    <p className="text-[11px] font-semibold text-slate-500">Opportunities / gaps</p>
                    <ul className="mt-1 space-y-1 text-xs text-slate-700">
                      {comp.contentGaps.map((g, idx) => <li key={idx}>• {g}</li>)}
                    </ul>
                  </div>
                )}
                {comp.headings.length > 0 && (
                  <div className="pt-2 border-t border-slate-100">
                    <p className="text-[11px] font-semibold text-slate-500">Sampled headings</p>
                    <ul className="mt-1 space-y-1 text-xs text-slate-600">
                      {comp.headings.slice(0, 4).map((h, idx) => <li key={idx} className="truncate">— {h}</li>)}
                    </ul>
                  </div>
                )}
              </section>
            ))}
          </div>
        </>
      ) : (
        <div className="bg-white border border-slate-200 rounded-xl p-10 text-center">
          <p className="text-sm font-medium text-[#111827]">No competitors added yet</p>
          <p className="mt-1 text-xs text-slate-500 max-w-md mx-auto">
            Enter up to three competitor domains above to benchmark on-page SEO tags, heading depth, structured data, and crawlability files.
          </p>
        </div>
      )}
    </div>
  );
}

/* ==================== REPORTS & ACTION PLAN TAB ==================== */
export function ReportsTab({ report }: { report: AuditReport }) {
  const [pdfNotice, setPdfNotice] = useState<string | null>(null);

  const handleDownloadPdf = () => {
    exportFullAuditPdf(report);
    setPdfNotice('PDF audit report downloaded successfully.');
    setTimeout(() => setPdfNotice(null), 3500);
  };

  const priorities: Array<{ level: PriorityLevel; heading: string; desc: string; color: string }> = [
    {
      level: 'High',
      heading: 'High Priority',
      desc: 'Critical issues affecting crawling, indexing, security, or core on-page SEO elements.',
      color: 'text-[#B91C1C]',
    },
    {
      level: 'Medium',
      heading: 'Medium Priority',
      desc: 'Content improvements, internal linking, structured data, and optimization opportunities.',
      color: 'text-[#B45309]',
    },
    {
      level: 'Low',
      heading: 'Low Priority',
      desc: 'Long-term growth initiatives, social metadata polish, and editorial expansion.',
      color: 'text-slate-700',
    },
  ];

  return (
    <div className="space-y-6">
      {/* Export Actions */}
      <section className="bg-white border border-slate-200 rounded-xl p-6">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6">
          <div>
            <h2 className="font-display text-lg font-bold text-[#111827]">Downloadable Reports & Exports</h2>
            <p className="mt-1 text-sm text-slate-600 max-w-2xl">
              Generate a multi-page client-ready PDF audit report complete with cover page, score charts, technical checklist, keyword opportunities, GEO recommendations, competitor table, and priority action plan.
            </p>
          </div>
          <div className="flex flex-wrap gap-3 shrink-0">
            <button
              type="button"
              onClick={handleDownloadPdf}
              className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold bg-[#6D5DFB] hover:bg-[#5B4CE6] text-white rounded-lg transition-colors whitespace-nowrap cursor-pointer"
            >
              <FileText className="w-4 h-4" aria-hidden="true" />
              Download Full Audit Report
            </button>
            <button
              type="button"
              onClick={() => exportKeywordsCsv(report)}
              disabled={report.keywords.length === 0}
              className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-medium border border-slate-300 bg-white hover:bg-slate-50 disabled:opacity-50 text-[#111827] rounded-lg transition-colors whitespace-nowrap cursor-pointer"
            >
              <Download className="w-4 h-4" aria-hidden="true" />
              Keywords CSV
            </button>
            <button
              type="button"
              onClick={() => exportTechnicalChecksCsv(report)}
              className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-medium border border-slate-300 bg-white hover:bg-slate-50 text-[#111827] rounded-lg transition-colors whitespace-nowrap cursor-pointer"
            >
              <Download className="w-4 h-4" aria-hidden="true" />
              Technical CSV
            </button>
          </div>
        </div>
        {pdfNotice && <p className="mt-3 text-xs font-medium text-[#15803D]">{pdfNotice}</p>}
      </section>

      {/* Priority Action Plan */}
      <div className="space-y-6">
        {priorities.map((group) => {
          const items = report.actionPlan.filter((a) => a.priority === group.level);
          return (
            <section key={group.level} className="bg-white border border-slate-200 rounded-xl overflow-hidden">
              <div className="px-6 py-4 border-b border-slate-200">
                <div className="flex items-baseline justify-between gap-3">
                  <h3 className={`font-display text-base font-bold ${group.color}`}>{group.heading}</h3>
                  <span className="font-mono text-xs text-slate-500 tabular-nums">{items.length} item(s)</span>
                </div>
                <p className="text-xs text-slate-500 mt-0.5">{group.desc}</p>
              </div>
              {items.length > 0 ? (
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-sm">
                    <thead className="bg-[#F8FAFC] border-b border-slate-200 text-xs text-slate-500">
                      <tr>
                        <th className="py-3 px-6 font-medium">Problem & Area</th>
                        <th className="py-3 px-4 font-medium">Why It Matters</th>
                        <th className="py-3 px-4 font-medium">How to Fix It</th>
                        <th className="py-3 px-4 font-medium">Expected Benefit</th>
                        <th className="py-3 px-6 font-medium">Difficulty</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {items.map((item) => (
                        <tr key={item.id} className="hover:bg-slate-50/70">
                          <td className="py-4 px-6 align-top max-w-xs">
                            <p className="font-semibold text-[#111827]">{item.problem}</p>
                            <p className="text-xs text-slate-500 mt-1">{item.area}</p>
                          </td>
                          <td className="py-4 px-4 align-top text-xs text-slate-600 max-w-xs">{item.whyItMatters}</td>
                          <td className="py-4 px-4 align-top text-xs text-slate-700 max-w-xs">{item.howToFix}</td>
                          <td className="py-4 px-4 align-top text-xs text-slate-600 max-w-[200px]">{item.expectedBenefit}</td>
                          <td className="py-4 px-6 align-top text-xs font-medium text-[#111827] whitespace-nowrap">{item.difficulty}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              ) : (
                <p className="px-6 py-5 text-xs text-slate-500">No {group.level.toLowerCase()} priority items identified.</p>
              )}
            </section>
          );
        })}
      </div>
    </div>
  );
}
