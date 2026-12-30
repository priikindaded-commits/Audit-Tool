import { useState } from 'react';
import {
  BarChart3,
  Bot,
  CheckSquare,
  FileDown,
  FileText,
  Home,
  KeyRound,
  Menu,
  RefreshCw,
  SearchCheck,
  Users,
  X,
} from 'lucide-react';
import type { AuditReport, CompetitorSnapshot } from '../types/audit';
import { OverviewTab } from './tabs/OverviewTab';
import { ContentAuditTab, KeywordsTab, SeoAuditTab, TechnicalSeoTab } from './tabs/AuditTabs';
import { AiSearchTab, CompetitorsTab, ReportsTab } from './tabs/StrategyTabs';
import { exportFullAuditPdf } from '../utils/exports';
import { safeExternalHref } from '../utils/url';

interface DashboardProps {
  report: AuditReport;
  onGoHome: () => void;
  onRerunAudit: (url: string, competitors: string[]) => void;
  onUpdateCompetitors: (competitors: CompetitorSnapshot[]) => void;
}

const TABS = [
  { id: 'overview', label: 'Overview', icon: BarChart3 },
  { id: 'seo', label: 'SEO Audit', icon: SearchCheck },
  { id: 'keywords', label: 'Keyword Research', icon: KeyRound },
  { id: 'content', label: 'Content Audit', icon: FileText },
  { id: 'technical', label: 'Technical SEO', icon: CheckSquare },
  { id: 'ai-search', label: 'AI Search Optimization', icon: Bot },
  { id: 'competitors', label: 'Competitor Analysis', icon: Users },
  { id: 'reports', label: 'Reports', icon: FileDown },
] as const;

export function Dashboard({
  report,
  onGoHome,
  onRerunAudit,
  onUpdateCompetitors,
}: DashboardProps) {
  const [activeTab, setActiveTab] = useState<string>('overview');
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const formattedDate = new Date(report.auditedAt).toLocaleString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });

  const activeTabLabel = TABS.find((t) => t.id === activeTab)?.label || 'Overview';

  const handleSelectTab = (tabId: string) => {
    setActiveTab(tabId);
    setSidebarOpen(false);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <div className="min-h-screen bg-[#F8FAFC] text-[#111827] flex">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:flex w-64 shrink-0 flex-col bg-white border-r border-slate-200 sticky top-0 h-screen">
        <div className="h-16 px-6 flex items-center border-b border-slate-200">
          <button
            type="button"
            onClick={onGoHome}
            className="font-display text-lg font-bold tracking-tight text-[#111827] whitespace-nowrap cursor-pointer"
          >
            MarketMind AI
          </button>
        </div>

        <nav className="flex-1 overflow-y-auto p-3 space-y-1" aria-label="Audit dashboard sections">
          {TABS.map((tab) => {
            const Icon = tab.icon;
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => handleSelectTab(tab.id)}
                className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors text-left cursor-pointer ${
                  active
                    ? 'bg-[#111827] text-white'
                    : 'text-slate-600 hover:bg-slate-100 hover:text-[#111827]'
                }`}
              >
                <Icon className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span className="truncate">{tab.label}</span>
              </button>
            );
          })}
        </nav>

        <div className="p-4 border-t border-slate-200 space-y-2">
          <button
            type="button"
            onClick={onGoHome}
            className="w-full flex items-center justify-center gap-2 px-3 py-2 text-xs font-medium text-slate-700 border border-slate-300 rounded-lg hover:bg-slate-50 transition-colors cursor-pointer"
          >
            <Home className="w-3.5 h-3.5" aria-hidden="true" />
            New Website Audit
          </button>
          <p className="text-[11px] text-slate-400 text-center">
            Audited {formattedDate}
          </p>
        </div>
      </aside>

      {/* Mobile Drawer */}
      {sidebarOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-[#111827]/40"
            onClick={() => setSidebarOpen(false)}
            aria-hidden="true"
          />
          <aside className="relative w-72 max-w-[85vw] bg-white h-full flex flex-col border-r border-slate-200">
            <div className="h-16 px-5 flex items-center justify-between border-b border-slate-200">
              <span className="font-display text-lg font-bold text-[#111827]">MarketMind AI</span>
              <button
                type="button"
                onClick={() => setSidebarOpen(false)}
                className="w-9 h-9 inline-flex items-center justify-center rounded-lg border border-slate-200"
                aria-label="Close navigation menu"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <nav className="flex-1 overflow-y-auto p-3 space-y-1">
              {TABS.map((tab) => {
                const Icon = tab.icon;
                const active = activeTab === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => handleSelectTab(tab.id)}
                    className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium text-left ${
                      active ? 'bg-[#111827] text-white' : 'text-slate-700 hover:bg-slate-100'
                    }`}
                  >
                    <Icon className="w-4 h-4 shrink-0" aria-hidden="true" />
                    <span>{tab.label}</span>
                  </button>
                );
              })}
            </nav>
            <div className="p-4 border-t border-slate-200">
              <button
                type="button"
                onClick={() => {
                  setSidebarOpen(false);
                  onGoHome();
                }}
                className="w-full flex items-center justify-center gap-2 px-3 py-2.5 text-sm font-medium text-[#111827] border border-slate-300 rounded-lg"
              >
                <Home className="w-4 h-4" aria-hidden="true" />
                New Website Audit
              </button>
            </div>
          </aside>
        </div>
      )}

      {/* Main Content */}
      <div className="flex-1 min-w-0 flex flex-col">
        <header className="sticky top-0 z-30 bg-white/95 backdrop-blur border-b border-slate-200">
          <div className="px-4 sm:px-8 h-16 flex items-center justify-between gap-4">
            <div className="flex items-center gap-3 min-w-0">
              <button
                type="button"
                onClick={() => setSidebarOpen(true)}
                className="lg:hidden inline-flex items-center justify-center w-9 h-9 rounded-lg border border-slate-200 text-slate-700 shrink-0"
                aria-label="Open dashboard menu"
              >
                <Menu className="w-4 h-4" />
              </button>
              <div className="min-w-0">
                <p className="text-xs text-slate-500 truncate">
                  <a
                    href={safeExternalHref(report.normalizedUrl)}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="hover:underline font-medium text-slate-700"
                  >
                    {report.crawledPage.hostname}
                  </a>
                  <span className="mx-1.5" aria-hidden="true">/</span>
                  <span>{activeTabLabel}</span>
                </p>
                <p className="text-[11px] text-slate-400 truncate hidden sm:block">
                  Last audit: {formattedDate}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2.5 shrink-0">
              <button
                type="button"
                onClick={() =>
                  onRerunAudit(
                    report.websiteUrl,
                    report.competitors.map((c) => c.url),
                  )
                }
                className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-[#111827] bg-white border border-slate-300 rounded-lg hover:bg-slate-50 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <RefreshCw className="w-3.5 h-3.5" aria-hidden="true" />
                <span className="hidden sm:inline">Rerun Audit</span>
              </button>
              <button
                type="button"
                onClick={() => exportFullAuditPdf(report)}
                className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-[#6D5DFB] hover:bg-[#5B4CE6] rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <FileDown className="w-3.5 h-3.5" aria-hidden="true" />
                <span className="hidden md:inline">Download Full Audit Report</span>
                <span className="md:hidden">PDF</span>
              </button>
            </div>
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-8 max-w-7xl w-full mx-auto">
          {activeTab === 'overview' && (
            <OverviewTab report={report} onNavigateTab={handleSelectTab} />
          )}
          {activeTab === 'seo' && <SeoAuditTab report={report} />}
          {activeTab === 'keywords' && <KeywordsTab report={report} />}
          {activeTab === 'content' && <ContentAuditTab report={report} />}
          {activeTab === 'technical' && <TechnicalSeoTab report={report} />}
          {activeTab === 'ai-search' && <AiSearchTab report={report} />}
          {activeTab === 'competitors' && (
            <CompetitorsTab
              report={report}
              onUpdateCompetitors={onUpdateCompetitors}
              onRerunWithCompetitors={(urls) => onRerunAudit(report.websiteUrl, urls)}
            />
          )}
          {activeTab === 'reports' && <ReportsTab report={report} />}
        </main>
      </div>
    </div>
  );
}
