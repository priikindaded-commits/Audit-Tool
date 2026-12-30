import { useMemo, useState } from 'react';
import { Download, ExternalLink, Search } from 'lucide-react';
import type { AuditReport, CheckStatus, PriorityLevel, SeoFinding } from '../../types/audit';
import { CopyButton, EvidenceText, PriorityText, StatusText } from '../DashboardStatusText';
import { ScoreRing } from '../ScoreRing';
import { exportKeywordsCsv, exportTechnicalChecksCsv } from '../../utils/exports';
import { safeExternalHref } from '../../utils/url';

/* ==================== SEO AUDIT TAB ==================== */
function FindingsSection({ title, subtitle, items }: { title: string; subtitle: string; items: SeoFinding[] }) {
  return (
    <section className="bg-white border border-slate-200 rounded-xl overflow-hidden">
      <div className="px-6 py-5 border-b border-slate-200">
        <h3 className="font-display text-base font-bold text-[#111827]">{title}</h3>
        <p className="mt-1 text-xs text-slate-500">{subtitle}</p>
      </div>
      <div className="overflow-x-auto">
        <table className="w-full text-left text-sm">
          <thead className="bg-[#F8FAFC] border-b border-slate-200 text-xs text-slate-500">
            <tr>
              <th className="py-3 px-6 font-medium">Factor</th>
              <th className="py-3 px-4 font-medium">Status</th>
              <th className="py-3 px-4 font-medium">Evidence</th>
              <th className="py-3 px-4 font-medium">Priority</th>
              <th className="py-3 px-4 font-medium">Observed Finding</th>
              <th className="py-3 px-6 font-medium">Recommendation</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {items.map((item) => (
              <tr key={item.id} className="hover:bg-slate-50/70">
                <td className="py-3.5 px-6 align-top font-medium text-[#111827] whitespace-nowrap">{item.title}</td>
                <td className="py-3.5 px-4 align-top"><StatusText status={item.status} /></td>
                <td className="py-3.5 px-4 align-top"><EvidenceText evidence={item.evidenceType} /></td>
                <td className="py-3.5 px-4 align-top"><PriorityText priority={item.priority} /></td>
                <td className="py-3.5 px-4 align-top text-slate-700 max-w-xs">{item.finding}</td>
                <td className="py-3.5 px-6 align-top text-slate-600 max-w-xs">{item.recommendation}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}

export function SeoAuditTab({ report }: { report: AuditReport }) {
  const all = [...report.seoAudit.onPage, ...report.seoAudit.offPage, ...report.seoAudit.performance];
  const criticalCount = all.filter((i) => i.status === 'Failed').length;
  const warningCount = all.filter((i) => i.status === 'Warning').length;
  const passedCount = all.filter((i) => i.status === 'Passed').length;

  return (
    <div className="space-y-6">
      <div className="bg-white border border-slate-200 rounded-xl p-6 flex flex-col md:flex-row md:items-center justify-between gap-6">
        <div className="flex items-center gap-5">
          <ScoreRing score={report.scores.seo} size={86} strokeWidth={7} label="SEO" />
          <div>
            <h2 className="font-display text-lg font-bold text-[#111827]">SEO Audit Breakdown</h2>
            <p className="mt-1 text-sm text-slate-600 max-w-2xl">{report.seoAudit.summary}</p>
          </div>
        </div>
        <div className="grid grid-cols-3 gap-6 text-center shrink-0 border-t md:border-t-0 md:border-l border-slate-200 pt-4 md:pt-0 md:pl-6">
          <div>
            <p className="font-mono text-xl font-semibold text-[#111827] tabular-nums">{report.scores.onPage}</p>
            <p className="text-xs text-slate-500">On-Page</p>
          </div>
          <div>
            <p className="font-mono text-xl font-semibold text-[#111827] tabular-nums">{report.scores.technical}</p>
            <p className="text-xs text-slate-500">Technical</p>
          </div>
          <div>
            <p className="font-mono text-xl font-semibold text-[#111827] tabular-nums">{report.scores.performance}</p>
            <p className="text-xs text-slate-500">Perf. Proxy</p>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-3 gap-4 text-sm">
        <div className="bg-white border border-slate-200 rounded-xl px-5 py-4 flex items-center justify-between">
          <span className="text-[#B91C1C] font-medium">Critical Issues</span>
          <span className="font-mono text-lg font-semibold tabular-nums text-[#111827]">{criticalCount}</span>
        </div>
        <div className="bg-white border border-slate-200 rounded-xl px-5 py-4 flex items-center justify-between">
          <span className="text-[#B45309] font-medium">Warnings</span>
          <span className="font-mono text-lg font-semibold tabular-nums text-[#111827]">{warningCount}</span>
        </div>
        <div className="bg-white border border-slate-200 rounded-xl px-5 py-4 flex items-center justify-between">
          <span className="text-[#15803D] font-medium">Passed Checks</span>
          <span className="font-mono text-lg font-semibold tabular-nums text-[#111827]">{passedCount}</span>
        </div>
      </div>

      <FindingsSection
        title="A. On-Page SEO"
        subtitle="Title, meta description, headings, image alt coverage, internal linking, and URL structure."
        items={report.seoAudit.onPage}
      />
      <FindingsSection
        title="B. Off-Page SEO"
        subtitle="Third-party backlink and domain authority metrics are marked Unavailable rather than fabricated."
        items={report.seoAudit.offPage}
      />
      <FindingsSection
        title="C. SEO Performance"
        subtitle="Indexability, server response latency, and search visibility availability."
        items={report.seoAudit.performance}
      />
    </div>
  );
}

/* ==================== KEYWORDS TAB ==================== */
export function KeywordsTab({ report }: { report: AuditReport }) {
  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<string>('All');
  const [groupFilter, setGroupFilter] = useState<string>('All');

  const categories = ['All', 'Short-tail', 'Long-tail', 'Informational', 'Commercial', 'Transactional', 'Navigational'];
  const groups = ['All', 'Primary', 'Secondary', 'Question', 'Low-competition'];

  const filtered = useMemo(() => {
    return report.keywords.filter((k) => {
      if (categoryFilter !== 'All' && k.category !== categoryFilter) return false;
      if (groupFilter !== 'All' && k.group !== groupFilter) return false;
      if (search.trim()) {
        const q = search.toLowerCase();
        return (
          k.keyword.toLowerCase().includes(q) ||
          k.intent.toLowerCase().includes(q) ||
          k.suggestedTargetPage.toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [report.keywords, categoryFilter, groupFilter, search]);

  return (
    <div className="space-y-6">
      <div className="bg-white border border-slate-200 rounded-xl p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="font-display text-lg font-bold text-[#111827]">Keyword Research & Opportunities</h2>
          <p className="mt-1 text-xs text-slate-600 max-w-2xl">
            No live keyword-volume API is connected. Monthly search volume and difficulty columns display transparent qualitative AI estimates inferred from your crawled website content.
          </p>
        </div>
        <button
          type="button"
          onClick={() => exportKeywordsCsv(report)}
          disabled={report.keywords.length === 0}
          className="inline-flex items-center justify-center gap-2 px-4 py-2 text-sm font-medium bg-[#111827] hover:bg-[#1F2937] disabled:bg-slate-300 text-white rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          <Download className="w-4 h-4" aria-hidden="true" />
          Export CSV
        </button>
      </div>

      {/* Filters */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="flex flex-wrap gap-1 p-1 bg-slate-200/70 rounded-lg w-fit">
          {groups.map((g) => (
            <button
              key={g}
              type="button"
              onClick={() => setGroupFilter(g)}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                groupFilter === g ? 'bg-white text-[#111827]' : 'text-slate-600 hover:text-[#111827]'
              }`}
            >
              {g}
            </button>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <select
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value)}
            aria-label="Filter by keyword category"
            className="h-9 px-3 bg-white border border-slate-300 rounded-lg text-xs text-[#111827] focus:outline-none focus:ring-2 focus:ring-[#6D5DFB]"
          >
            {categories.map((c) => (
              <option key={c} value={c}>{c === 'All' ? 'All categories' : c}</option>
            ))}
          </select>

          <div className="relative">
            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" aria-hidden="true" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search keywords..."
              className="h-9 pl-8 pr-3 bg-white border border-slate-300 rounded-lg text-xs text-[#111827] placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-[#6D5DFB]"
            />
          </div>
        </div>
      </div>

      <section className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        {filtered.length > 0 ? (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-[#F8FAFC] border-b border-slate-200 text-xs text-slate-500">
                <tr>
                  <th className="py-3 px-6 font-medium">Keyword</th>
                  <th className="py-3 px-4 font-medium">Category / Group</th>
                  <th className="py-3 px-4 font-medium">Search Intent</th>
                  <th className="py-3 px-4 font-medium">Est. Volume</th>
                  <th className="py-3 px-4 font-medium">Difficulty</th>
                  <th className="py-3 px-4 font-medium text-right">Relevance</th>
                  <th className="py-3 px-4 font-medium">Target Page</th>
                  <th className="py-3 px-6 font-medium">Priority</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filtered.map((k, idx) => (
                  <tr key={`${k.keyword}-${idx}`} className="hover:bg-slate-50/70">
                    <td className="py-3.5 px-6 align-top">
                      <p className="font-semibold text-[#111827]">{k.keyword}</p>
                      <p className="text-[11px] text-slate-400 mt-0.5">{k.dataSource}</p>
                    </td>
                    <td className="py-3.5 px-4 align-top text-xs text-slate-600 whitespace-nowrap">
                      {k.category} · {k.group}
                    </td>
                    <td className="py-3.5 px-4 align-top text-xs text-slate-700">{k.intent}</td>
                    <td className="py-3.5 px-4 align-top text-xs text-slate-600">{k.estimatedMonthlyVolume}</td>
                    <td className="py-3.5 px-4 align-top text-xs text-slate-600">{k.keywordDifficulty}</td>
                    <td className="py-3.5 px-4 align-top text-right font-mono text-xs font-semibold text-[#111827] tabular-nums">
                      {k.relevanceScore}%
                    </td>
                    <td className="py-3.5 px-4 align-top text-xs text-slate-600">{k.suggestedTargetPage}</td>
                    <td className="py-3.5 px-6 align-top"><PriorityText priority={k.priority} /></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <p className="p-8 text-sm text-slate-500 text-center">
            {report.keywords.length === 0
              ? 'Keyword suggestions were not generated during this audit run.'
              : 'No keywords match your current search or filters.'}
          </p>
        )}
      </section>
    </div>
  );
}

/* ==================== CONTENT AUDIT TAB ==================== */
export function ContentAuditTab({ report }: { report: AuditReport }) {
  const c = report.contentAudit;
  const p = report.crawledPage;

  return (
    <div className="space-y-6">
      <div className="bg-white border border-slate-200 rounded-xl p-6 flex flex-col md:flex-row md:items-center justify-between gap-6">
        <div className="flex items-center gap-5">
          <ScoreRing score={c.qualityScore} size={86} strokeWidth={7} label="Content" />
          <div>
            <h2 className="font-display text-lg font-bold text-[#111827]">Content Audit & Recommendations</h2>
            <p className="mt-1 text-sm text-slate-600 max-w-2xl">{c.qualitySummary}</p>
          </div>
        </div>
        <div className="grid grid-cols-3 gap-5 text-center shrink-0 border-t md:border-t-0 md:border-l border-slate-200 pt-4 md:pt-0 md:pl-6">
          <div>
            <p className="font-mono text-xl font-semibold text-[#111827] tabular-nums">{p.wordCount.toLocaleString()}</p>
            <p className="text-xs text-slate-500">Words</p>
          </div>
          <div>
            <p className="font-mono text-xl font-semibold text-[#111827] tabular-nums">{p.readingMinutes}m</p>
            <p className="text-xs text-slate-500">Read Time</p>
          </div>
          <div>
            <p className="font-mono text-xl font-semibold text-[#111827] tabular-nums">{p.h2Count}</p>
            <p className="text-xs text-slate-500">H2 Sections</p>
          </div>
        </div>
      </div>

      {/* Qualitative evaluation grid */}
      <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-4">
        {[
          { label: 'Readability', body: c.readabilityAssessment },
          { label: 'Search Intent', body: c.searchIntentAssessment },
          { label: 'Keyword Usage', body: c.keywordUsageAssessment },
          { label: 'Structure & Hierarchy', body: c.structureAssessment },
          { label: 'Freshness & Dates', body: c.freshnessAssessment },
          {
            label: 'Detected Page Signals',
            body: `Paragraphs: ${p.paragraphCount} · H1: ${p.h1Count} · Question headings: ${p.questionHeadingCount} · Date tags: ${p.dateSignals.length ? p.dateSignals.join(', ') : 'None found'}`,
          },
        ].map((item) => (
          <div key={item.label} className="bg-white border border-slate-200 rounded-xl p-5">
            <p className="text-xs font-semibold text-[#6D5DFB]">{item.label}</p>
            <p className="mt-2 text-sm text-slate-700 leading-relaxed">{item.body}</p>
          </div>
        ))}
      </div>

      {/* Title & Meta Suggestions */}
      {(c.titleSuggestions.length > 0 || c.metaDescriptionSuggestions.length > 0) && (
        <div className="grid lg:grid-cols-2 gap-6">
          <section className="bg-white border border-slate-200 rounded-xl p-6">
            <h3 className="font-display text-base font-bold text-[#111827]">SEO Title Tag Suggestions</h3>
            <div className="mt-4 divide-y divide-slate-100">
              {c.titleSuggestions.map((t, i) => (
                <div key={i} className="py-3 flex items-start justify-between gap-4">
                  <div>
                    <p className="text-sm font-medium text-[#111827]">{t}</p>
                    <p className="text-xs text-slate-400 mt-0.5 font-mono tabular-nums">{t.length} chars</p>
                  </div>
                  <CopyButton text={t} />
                </div>
              ))}
            </div>
          </section>

          <section className="bg-white border border-slate-200 rounded-xl p-6">
            <h3 className="font-display text-base font-bold text-[#111827]">Meta Description Suggestions</h3>
            <div className="mt-4 divide-y divide-slate-100">
              {c.metaDescriptionSuggestions.map((m, i) => (
                <div key={i} className="py-3 flex items-start justify-between gap-4">
                  <div>
                    <p className="text-sm text-slate-700">{m}</p>
                    <p className="text-xs text-slate-400 mt-0.5 font-mono tabular-nums">{m.length} chars</p>
                  </div>
                  <CopyButton text={m} />
                </div>
              ))}
            </div>
          </section>
        </div>
      )}

      {/* Strengths, Gaps, Improvements */}
      {(c.strengths.length > 0 || c.gaps.length > 0 || c.improvements.length > 0) && (
        <div className="grid lg:grid-cols-3 gap-6">
          <section className="bg-white border border-slate-200 rounded-xl p-6">
            <h3 className="font-display text-sm font-bold text-[#15803D]">Strengths</h3>
            <ul className="mt-3 space-y-2 text-sm text-slate-700">
              {c.strengths.map((s, i) => <li key={i}>• {s}</li>)}
            </ul>
          </section>
          <section className="bg-white border border-slate-200 rounded-xl p-6">
            <h3 className="font-display text-sm font-bold text-[#B45309]">Content Gaps</h3>
            <ul className="mt-3 space-y-2 text-sm text-slate-700">
              {c.gaps.map((s, i) => <li key={i}>• {s}</li>)}
            </ul>
          </section>
          <section className="bg-white border border-slate-200 rounded-xl p-6">
            <h3 className="font-display text-sm font-bold text-[#111827]">Priority Improvements</h3>
            <ul className="mt-3 space-y-2 text-sm text-slate-700">
              {c.improvements.map((s, i) => <li key={i}>• {s}</li>)}
            </ul>
          </section>
        </div>
      )}

      {/* 10+ Blog Topic Ideas */}
      <section className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="px-6 py-5 border-b border-slate-200 flex items-baseline justify-between gap-2">
          <h3 className="font-display text-base font-bold text-[#111827]">Recommended Blog Topic Ideas</h3>
          <span className="font-mono text-xs text-slate-500 tabular-nums">{c.blogTopicIdeas.length} ideas</span>
        </div>
        {c.blogTopicIdeas.length > 0 ? (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-[#F8FAFC] border-b border-slate-200 text-xs text-slate-500">
                <tr>
                  <th className="py-3 px-6 font-medium">Topic Title & Editorial Angle</th>
                  <th className="py-3 px-4 font-medium">Target Keyword</th>
                  <th className="py-3 px-4 font-medium">Intent</th>
                  <th className="py-3 px-6 font-medium">Priority</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {c.blogTopicIdeas.map((idea, idx) => (
                  <tr key={idx} className="hover:bg-slate-50/70">
                    <td className="py-3.5 px-6 align-top max-w-md">
                      <p className="font-semibold text-[#111827]">{idea.title}</p>
                      <p className="text-xs text-slate-600 mt-1">{idea.angle}</p>
                    </td>
                    <td className="py-3.5 px-4 align-top text-xs text-slate-700">{idea.targetKeyword}</td>
                    <td className="py-3.5 px-4 align-top text-xs text-slate-600">{idea.intent}</td>
                    <td className="py-3.5 px-6 align-top"><PriorityText priority={idea.priority} /></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <p className="p-6 text-sm text-slate-500">No blog topics generated for this audit run.</p>
        )}
      </section>

      {/* Clusters, Internal Links, CTAs */}
      <div className="grid lg:grid-cols-2 gap-6">
        {c.contentClusters.length > 0 && (
          <section className="bg-white border border-slate-200 rounded-xl p-6">
            <h3 className="font-display text-base font-bold text-[#111827]">Content Cluster Ideas</h3>
            <div className="mt-4 space-y-5">
              {c.contentClusters.map((cluster, idx) => (
                <div key={idx} className="border-t border-slate-100 first:border-t-0 pt-4 first:pt-0">
                  <p className="text-sm font-bold text-[#111827]">Pillar: {cluster.pillarTopic}</p>
                  <ul className="mt-2 space-y-1 text-xs text-slate-600">
                    {cluster.supportingTopics.map((st, sIdx) => (
                      <li key={sIdx}>— {st}</li>
                    ))}
                  </ul>
                </div>
              ))}
            </div>
          </section>
        )}

        <div className="space-y-6">
          {c.internalLinkSuggestions.length > 0 && (
            <section className="bg-white border border-slate-200 rounded-xl p-6">
              <h3 className="font-display text-base font-bold text-[#111827]">Suggested Internal Links</h3>
              <div className="mt-4 divide-y divide-slate-100">
                {c.internalLinkSuggestions.map((link, idx) => (
                  <div key={idx} className="py-3 text-sm">
                    <p className="font-medium text-[#111827]">
                      Anchor: &ldquo;{link.anchorText}&rdquo; → {link.targetConcept}
                    </p>
                    <p className="text-xs text-slate-600 mt-0.5">{link.reason}</p>
                  </div>
                ))}
              </div>
            </section>
          )}

          {c.ctaRecommendations.length > 0 && (
            <section className="bg-white border border-slate-200 rounded-xl p-6">
              <h3 className="font-display text-base font-bold text-[#111827]">Recommended Calls to Action</h3>
              <ul className="mt-3 space-y-2 text-sm text-slate-700">
                {c.ctaRecommendations.map((cta, idx) => (
                  <li key={idx}>• {cta}</li>
                ))}
              </ul>
            </section>
          )}
        </div>
      </div>
    </div>
  );
}

/* ==================== TECHNICAL SEO TAB ==================== */
export function TechnicalSeoTab({ report }: { report: AuditReport }) {
  const [statusFilter, setStatusFilter] = useState<'All' | CheckStatus>('All');
  const [priorityFilter, setPriorityFilter] = useState<'All' | PriorityLevel>('All');
  const [search, setSearch] = useState('');

  const statuses: Array<'All' | CheckStatus> = ['All', 'Failed', 'Warning', 'Passed', 'Not Tested'];
  const priorities: Array<'All' | PriorityLevel> = ['All', 'High', 'Medium', 'Low'];

  const filtered = useMemo(() => {
    return report.technicalChecks.filter((c) => {
      if (statusFilter !== 'All' && c.status !== statusFilter) return false;
      if (priorityFilter !== 'All' && c.priority !== priorityFilter) return false;
      if (search.trim()) {
        const q = search.toLowerCase();
        return (
          c.title.toLowerCase().includes(q) ||
          c.category.toLowerCase().includes(q) ||
          c.observedValue.toLowerCase().includes(q) ||
          c.explanation.toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [report.technicalChecks, statusFilter, priorityFilter, search]);

  return (
    <div className="space-y-6">
      <div className="bg-white border border-slate-200 rounded-xl p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-5">
          <ScoreRing score={report.scores.technical} size={78} strokeWidth={7} label="Tech" />
          <div>
            <h2 className="font-display text-lg font-bold text-[#111827]">Technical SEO Checklist</h2>
            <p className="mt-1 text-xs text-slate-600">
              Verified against live HTTP responses, headers, robots.txt, sitemap.xml, HTML markup, and sampled internal links.
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={() => exportTechnicalChecksCsv(report)}
          className="inline-flex items-center justify-center gap-2 px-4 py-2 text-sm font-medium bg-[#111827] hover:bg-[#1F2937] text-white rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          <Download className="w-4 h-4" aria-hidden="true" />
          Export CSV
        </button>
      </div>

      {/* Filters */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="flex flex-wrap gap-1 p-1 bg-slate-200/70 rounded-lg w-fit">
          {statuses.map((st) => (
            <button
              key={st}
              type="button"
              onClick={() => setStatusFilter(st)}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                statusFilter === st ? 'bg-white text-[#111827]' : 'text-slate-600 hover:text-[#111827]'
              }`}
            >
              {st}
            </button>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <select
            value={priorityFilter}
            onChange={(e) => setPriorityFilter(e.target.value as 'All' | PriorityLevel)}
            aria-label="Filter by priority"
            className="h-9 px-3 bg-white border border-slate-300 rounded-lg text-xs text-[#111827]"
          >
            {priorities.map((pr) => (
              <option key={pr} value={pr}>{pr === 'All' ? 'All priorities' : `${pr} priority`}</option>
            ))}
          </select>

          <div className="relative">
            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" aria-hidden="true" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Filter checks..."
              className="h-9 pl-8 pr-3 bg-white border border-slate-300 rounded-lg text-xs text-[#111827] placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-[#6D5DFB]"
            />
          </div>
        </div>
      </div>

      {/* Checklist Table */}
      <section className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-[#F8FAFC] border-b border-slate-200 text-xs text-slate-500">
              <tr>
                <th className="py-3 px-6 font-medium">Check & Category</th>
                <th className="py-3 px-4 font-medium">Status</th>
                <th className="py-3 px-4 font-medium">Priority</th>
                <th className="py-3 px-4 font-medium">Observed Result</th>
                <th className="py-3 px-6 font-medium">Importance & Solution</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filtered.map((item) => (
                <tr key={item.id} className="hover:bg-slate-50/70">
                  <td className="py-4 px-6 align-top min-w-[200px]">
                    <p className="font-semibold text-[#111827]">{item.title}</p>
                    <p className="text-xs text-slate-500 mt-0.5">{item.category} · {item.evidenceType}</p>
                  </td>
                  <td className="py-4 px-4 align-top"><StatusText status={item.status} /></td>
                  <td className="py-4 px-4 align-top"><PriorityText priority={item.priority} /></td>
                  <td className="py-4 px-4 align-top max-w-xs">
                    <p className="font-mono text-xs text-[#111827] break-words">{item.observedValue}</p>
                    <p className="text-xs text-slate-500 mt-1">{item.explanation}</p>
                  </td>
                  <td className="py-4 px-6 align-top max-w-sm">
                    <p className="text-xs text-slate-600"><strong className="text-[#111827]">Why it matters:</strong> {item.importance}</p>
                    <p className="text-xs text-slate-700 mt-1"><strong className="text-[#111827]">Fix:</strong> {item.recommendation}</p>
                  </td>
                </tr>
              ))}
              {filtered.length === 0 && (
                <tr>
                  <td colSpan={5} className="py-8 text-center text-sm text-slate-500">
                    No technical checks match the selected filters.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </section>

      {/* Sampled Internal Links Verification */}
      {report.crawledPage.brokenLinksChecked.length > 0 && (
        <section className="bg-white border border-slate-200 rounded-xl overflow-hidden">
          <div className="px-6 py-4 border-b border-slate-200">
            <h3 className="font-display text-base font-bold text-[#111827]">Sampled Internal Link Check Results</h3>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-[#F8FAFC] border-b border-slate-200 text-slate-500">
                <tr>
                  <th className="py-2.5 px-6 font-medium">Anchor Text</th>
                  <th className="py-2.5 px-4 font-medium">URL</th>
                  <th className="py-2.5 px-4 font-medium text-right">HTTP Status</th>
                  <th className="py-2.5 px-6 font-medium">Result</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {report.crawledPage.brokenLinksChecked.map((lnk, idx) => (
                  <tr key={idx}>
                    <td className="py-3 px-6 text-[#111827] font-medium max-w-[180px] truncate">{lnk.anchorText}</td>
                    <td className="py-3 px-4 max-w-sm truncate">
                      <a
                        href={safeExternalHref(lnk.url)}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 text-[#3B82F6] hover:underline"
                      >
                        {lnk.url}
                        <ExternalLink className="w-3 h-3 shrink-0" aria-hidden="true" />
                      </a>
                    </td>
                    <td className="py-3 px-4 text-right font-mono tabular-nums text-slate-700">
                      {lnk.status ?? 'ERR'}
                    </td>
                    <td className="py-3 px-6">
                      <StatusText status={lnk.ok ? 'Passed' : 'Failed'} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}
    </div>
  );
}
