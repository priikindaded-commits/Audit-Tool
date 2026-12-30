import { useState, type FormEvent } from 'react';
import {
  ArrowRight,
  ChevronDown,
  ChevronUp,
  FileDown,
  Globe,
  Menu,
  X,
} from 'lucide-react';
import type { AuditReport } from '../types/audit';
import { validateWebsiteUrl } from '../utils/url';

interface LandingPageProps {
  onStartAudit: (url: string, competitors: string[]) => void;
  onOpenDashboard: () => void;
  hasActiveReport: boolean;
  recentAudits: AuditReport[];
  onSelectReport: (report: AuditReport) => void;
  initialError?: string | null;
}

const HERO_IMAGE_PATH = '/src/assets/images/hero_analytics_studio_1798609255294.jpg';

export function LandingPage({
  onStartAudit,
  onOpenDashboard,
  hasActiveReport,
  recentAudits,
  onSelectReport,
  initialError,
}: LandingPageProps) {
  const [urlInput, setUrlInput] = useState('');
  const [ctaUrlInput, setCtaUrlInput] = useState('');
  const [showCompetitors, setShowCompetitors] = useState(false);
  const [competitors, setCompetitors] = useState<string[]>(['', '', '']);
  const [formError, setFormError] = useState<string | null>(initialError || null);
  const [ctaError, setCtaError] = useState<string | null>(null);
  const [heroImgFailed, setHeroImgFailed] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const handleHeroSubmit = (e: FormEvent) => {
    e.preventDefault();
    const res = validateWebsiteUrl(urlInput);
    if (!res.valid) {
      setFormError(res.error || 'Please enter a valid HTTP or HTTPS URL.');
      return;
    }

    const cleanCompetitors: string[] = [];
    if (showCompetitors) {
      for (let i = 0; i < competitors.length; i++) {
        const raw = competitors[i].trim();
        if (!raw) continue;
        const cRes = validateWebsiteUrl(raw);
        if (!cRes.valid) {
          setFormError(`Competitor ${i + 1}: ${cRes.error}`);
          return;
        }
        cleanCompetitors.push(cRes.normalized);
      }
    }

    setFormError(null);
    onStartAudit(res.normalized, cleanCompetitors);
  };

  const handleCtaSubmit = (e: FormEvent) => {
    e.preventDefault();
    const res = validateWebsiteUrl(ctaUrlInput);
    if (!res.valid) {
      setCtaError(res.error || 'Please enter a valid website URL.');
      return;
    }
    setCtaError(null);
    onStartAudit(res.normalized, []);
  };

  const focusHeroInput = () => {
    const el = document.getElementById('hero-url-input');
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'center' });
      setTimeout(() => el.focus(), 250);
    }
  };

  return (
    <div id="home" className="min-h-screen bg-[#F8FAFC] text-[#111827] flex flex-col">
      {/* Top Bar Contract: 3 clean zones separated by gap-8 */}
      <header className="sticky top-0 z-40 bg-white/95 backdrop-blur border-b border-slate-200">
        <div className="max-w-7xl mx-auto px-6 h-16 flex items-center justify-between gap-8">
          <a
            href="#home"
            className="font-display text-lg font-bold tracking-tight text-[#111827] whitespace-nowrap shrink-0"
          >
            MarketMind AI
          </a>

          <nav className="hidden md:flex items-center gap-6 text-sm font-medium text-slate-600" aria-label="Primary navigation">
            <a href="#home" className="hover:text-[#111827] transition-colors whitespace-nowrap shrink-0">
              Home
            </a>
            <a href="#features" className="hover:text-[#111827] transition-colors whitespace-nowrap shrink-0">
              Features
            </a>
            <a href="#how-it-works" className="hover:text-[#111827] transition-colors whitespace-nowrap shrink-0">
              How It Works
            </a>
            <a href="#about" className="hover:text-[#111827] transition-colors whitespace-nowrap shrink-0">
              About
            </a>
            <button
              type="button"
              onClick={onOpenDashboard}
              className="hover:text-[#111827] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              Dashboard
            </button>
          </nav>

          <div className="flex items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={hasActiveReport ? onOpenDashboard : focusHeroInput}
              className="hidden sm:inline-flex items-center justify-center px-4 py-2 text-sm font-semibold text-white bg-[#111827] rounded-lg hover:bg-[#1F2937] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              {hasActiveReport ? 'Open Dashboard' : 'Analyze Website'}
            </button>
            <button
              type="button"
              onClick={() => setMobileMenuOpen((o) => !o)}
              className="md:hidden inline-flex items-center justify-center w-10 h-10 rounded-lg border border-slate-200 text-slate-700 hover:bg-slate-50"
              aria-label="Toggle navigation menu"
            >
              {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          </div>
        </div>

        {mobileMenuOpen && (
          <div className="md:hidden border-t border-slate-200 bg-white px-6 py-4 space-y-3 text-sm font-medium text-slate-700">
            <a href="#home" onClick={() => setMobileMenuOpen(false)} className="block py-1.5">
              Home
            </a>
            <a href="#features" onClick={() => setMobileMenuOpen(false)} className="block py-1.5">
              Features
            </a>
            <a href="#how-it-works" onClick={() => setMobileMenuOpen(false)} className="block py-1.5">
              How It Works
            </a>
            <a href="#about" onClick={() => setMobileMenuOpen(false)} className="block py-1.5">
              About
            </a>
            <button
              type="button"
              onClick={() => {
                setMobileMenuOpen(false);
                onOpenDashboard();
              }}
              className="block py-1.5 text-left w-full"
            >
              Dashboard
            </button>
            <button
              type="button"
              onClick={() => {
                setMobileMenuOpen(false);
                if (hasActiveReport) onOpenDashboard();
                else focusHeroInput();
              }}
              className="mt-2 w-full px-4 py-2.5 text-sm font-semibold text-white bg-[#111827] rounded-lg"
            >
              {hasActiveReport ? 'Open Dashboard' : 'Analyze Website'}
            </button>
          </div>
        )}
      </header>

      <main className="flex-1">
        {/* Hero Split */}
        <section className="max-w-7xl mx-auto px-6 pt-12 pb-16 lg:pt-16 lg:pb-24">
          <div className="grid lg:grid-cols-12 gap-10 lg:gap-12 items-stretch">
            <div className="lg:col-span-6 flex flex-col justify-center">
              <p className="text-sm font-medium text-[#6D5DFB]">
                Smarter Insights. Better Rankings. Stronger Digital Presence.
              </p>
              <h1
                className="mt-4 font-display font-bold tracking-tight text-[#111827] leading-[1.08]"
                style={{ fontSize: 'clamp(2.25rem, 4vw, 3.5rem)', textWrap: 'balance' }}
              >
                Understand Your Website. Improve Your Rankings.
              </h1>
              <p className="mt-5 text-base leading-relaxed text-slate-600 max-w-xl">
                MarketMind AI crawls your live website HTML, verifies technical SEO fundamentals,
                surfaces keyword and content opportunities, evaluates AI search readiness (GEO & AEO),
                and generates a downloadable client-ready PDF audit report.
              </p>

              <form onSubmit={handleHeroSubmit} className="mt-8 space-y-3" noValidate>
                <div className="flex flex-col sm:flex-row gap-3">
                  <label htmlFor="hero-url-input" className="sr-only">
                    Website URL
                  </label>
                  <div className="relative flex-1">
                    <Globe
                      className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
                      aria-hidden="true"
                    />
                    <input
                      id="hero-url-input"
                      type="text"
                      inputMode="url"
                      value={urlInput}
                      onChange={(e) => {
                        setUrlInput(e.target.value);
                        if (formError) setFormError(null);
                      }}
                      placeholder="https://example.com"
                      className="w-full h-12 pl-10 pr-4 bg-white border border-slate-300 rounded-lg text-sm text-[#111827] placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-[#6D5DFB] focus:border-[#6D5DFB]"
                    />
                  </div>
                  <button
                    type="submit"
                    className="h-12 px-6 inline-flex items-center justify-center gap-2 bg-[#6D5DFB] hover:bg-[#5B4CE6] text-white text-sm font-semibold rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    Analyze My Website
                    <ArrowRight className="w-4 h-4" aria-hidden="true" />
                  </button>
                </div>

                {formError && (
                  <p role="alert" className="text-sm font-medium text-[#DC2626]">
                    {formError}
                  </p>
                )}

                <div className="flex flex-wrap items-center justify-between gap-4 pt-1">
                  <button
                    type="button"
                    onClick={() => setShowCompetitors((v) => !v)}
                    className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 hover:text-[#111827] transition-colors cursor-pointer"
                  >
                    {showCompetitors ? (
                      <ChevronUp className="w-4 h-4" aria-hidden="true" />
                    ) : (
                      <ChevronDown className="w-4 h-4" aria-hidden="true" />
                    )}
                    Compare up to 3 competitor URLs (optional)
                  </button>
                  <a
                    href="#features"
                    className="text-sm font-medium text-[#3B82F6] hover:text-[#2563EB] transition-colors whitespace-nowrap"
                  >
                    Explore Features
                  </a>
                </div>

                {showCompetitors && (
                  <div className="pt-3 grid sm:grid-cols-3 gap-2.5">
                    {competitors.map((val, idx) => (
                      <div key={idx}>
                        <label htmlFor={`competitor-${idx}`} className="sr-only">
                          Competitor {idx + 1} URL
                        </label>
                        <input
                          id={`competitor-${idx}`}
                          type="text"
                          inputMode="url"
                          value={val}
                          onChange={(e) => {
                            const next = [...competitors];
                            next[idx] = e.target.value;
                            setCompetitors(next);
                          }}
                          placeholder={`Competitor ${idx + 1} URL`}
                          className="w-full h-10 px-3 bg-white border border-slate-300 rounded-lg text-xs text-[#111827] placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-[#3B82F6]"
                        />
                      </div>
                    ))}
                  </div>
                )}
              </form>

              <p className="mt-5 text-xs text-slate-500">
                Supports HTTP and HTTPS · Real HTML crawl · Transparent scoring rules · Instant PDF & CSV exports
              </p>

              {recentAudits.length > 0 && (
                <div className="mt-6 pt-5 border-t border-slate-200">
                  <p className="text-xs font-medium text-slate-500 mb-2">Recent session audits</p>
                  <div className="flex flex-wrap gap-x-5 gap-y-2">
                    {recentAudits.slice(0, 3).map((rep) => (
                      <button
                        key={rep.id}
                        type="button"
                        onClick={() => onSelectReport(rep)}
                        className="text-sm text-[#111827] hover:text-[#6D5DFB] font-medium underline underline-offset-4 decoration-slate-300 hover:decoration-[#6D5DFB] cursor-pointer"
                      >
                        {rep.crawledPage.hostname} · {rep.scores.overall}/100
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>

            <div className="lg:col-span-6">
              <div className="relative h-full min-h-[300px] lg:min-h-[460px] rounded-xl overflow-hidden border border-slate-200 bg-slate-900">
                {!heroImgFailed ? (
                  <img
                    src={HERO_IMAGE_PATH}
                    alt="Executive digital strategy workspace displaying clean marketing analytics charts on a laptop"
                    referrerPolicy="no-referrer"
                    onError={() => setHeroImgFailed(true)}
                    className="w-full h-full object-cover object-center"
                  />
                ) : (
                  <div className="w-full h-full bg-gradient-to-br from-[#111827] via-[#1E293B] to-[#312E81] flex flex-col items-center justify-center p-10 text-center text-white">
                    <p className="font-display text-2xl font-bold tracking-tight">MarketMind AI</p>
                    <p className="mt-2 text-sm text-slate-300 max-w-xs">
                      Real website diagnostics, technical SEO checks, and AI search recommendations.
                    </p>
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* Grounding Strip beneath Hero */}
          <div className="mt-12 pt-8 border-t border-slate-200 grid grid-cols-2 md:grid-cols-4 gap-6">
            <div>
              <p className="font-mono text-2xl font-semibold text-[#111827] tabular-nums">20+</p>
              <p className="mt-1 text-sm text-slate-600">Verified technical & on-page checks per crawl</p>
            </div>
            <div>
              <p className="font-mono text-2xl font-semibold text-[#111827] tabular-nums">8</p>
              <p className="mt-1 text-sm text-slate-600">Dedicated dashboard modules from SEO to GEO</p>
            </div>
            <div>
              <p className="font-mono text-2xl font-semibold text-[#111827] tabular-nums">Up to 3</p>
              <p className="mt-1 text-sm text-slate-600">Competitor sites compared side by side</p>
            </div>
            <div>
              <p className="font-mono text-2xl font-semibold text-[#111827] tabular-nums">PDF & CSV</p>
              <p className="mt-1 text-sm text-slate-600">Client-ready full reports and spreadsheet exports</p>
            </div>
          </div>
        </section>

        {/* Features — Asymmetric Bento Grid */}
        <section id="features" className="bg-white border-y border-slate-200 py-20">
          <div className="max-w-7xl mx-auto px-6">
            <div className="max-w-2xl">
              <p className="text-sm font-medium text-[#6D5DFB]">Platform Capabilities</p>
              <h2 className="mt-2 font-display text-3xl font-bold tracking-tight text-[#111827]">
                Evidence-based audits across search and AI discovery
              </h2>
              <p className="mt-3 text-base text-slate-600 leading-relaxed">
                Every score links directly to observed HTML signals, crawl responses, or clearly labeled AI estimates.
              </p>
            </div>

            <div className="mt-12 grid md:grid-cols-12 gap-5">
              <div className="md:col-span-7 bg-[#F8FAFC] border border-slate-200 rounded-xl p-7">
                <p className="text-xs font-medium text-slate-500">01 · Core Diagnostics</p>
                <h3 className="mt-2 font-display text-xl font-bold text-[#111827]">
                  Real Website Crawl & Technical SEO Audit
                </h3>
                <p className="mt-2.5 text-sm leading-relaxed text-slate-600 max-w-xl">
                  Fetches live response headers, title tags, meta descriptions, H1–H6 hierarchy, canonical URLs,
                  robots.txt, sitemap.xml, JSON-LD schema, image alt coverage, mobile viewport, and sampled internal link health.
                </p>
                <div className="mt-6 pt-5 border-t border-slate-200 flex flex-wrap gap-x-6 gap-y-2 text-xs font-medium text-slate-600">
                  <span>HTTPS & redirects</span>
                  <span>Multi-page duplicate check</span>
                  <span>Indexability directives</span>
                  <span>Broken link sampling</span>
                </div>
              </div>

              <div className="md:col-span-5 bg-[#111827] text-white rounded-xl p-7">
                <p className="text-xs font-medium text-indigo-300">02 · Generative Search</p>
                <h3 className="mt-2 font-display text-xl font-bold">
                  AI Search Optimization (GEO & AEO)
                </h3>
                <p className="mt-2.5 text-sm leading-relaxed text-slate-300">
                  Evaluates readiness for Google AI Overviews, ChatGPT search, Perplexity, and Gemini using direct-answer clarity,
                  question headings, author trust cues, entity definitions, and copyable JSON-LD schema snippets.
                </p>
                <p className="mt-6 pt-5 border-t border-white/15 text-xs text-slate-300">
                  Includes 10 conversational search queries and draft FAQ answers.
                </p>
              </div>

              <div className="md:col-span-4 bg-[#F8FAFC] border border-slate-200 rounded-xl p-6">
                <p className="text-xs font-medium text-slate-500">03 · Discovery</p>
                <h3 className="mt-2 font-display text-lg font-bold text-[#111827]">
                  Keyword Opportunities
                </h3>
                <p className="mt-2 text-sm text-slate-600 leading-relaxed">
                  Short-tail, long-tail, informational, commercial, transactional, and question keywords with honest source labeling.
                </p>
              </div>

              <div className="md:col-span-4 bg-[#F8FAFC] border border-slate-200 rounded-xl p-6">
                <p className="text-xs font-medium text-slate-500">04 · Editorial</p>
                <h3 className="mt-2 font-display text-lg font-bold text-[#111827]">
                  Content Audit & Clusters
                </h3>
                <p className="mt-2 text-sm text-slate-600 leading-relaxed">
                  Delivers 10+ tailored blog topic ideas, rewritten title/meta suggestions, missing topics, and internal linking concepts.
                </p>
              </div>

              <div className="md:col-span-4 bg-[#F8FAFC] border border-slate-200 rounded-xl p-6">
                <p className="text-xs font-medium text-slate-500">05 · Benchmarking</p>
                <h3 className="mt-2 font-display text-lg font-bold text-[#111827]">
                  Competitor Comparison
                </h3>
                <p className="mt-2 text-sm text-slate-600 leading-relaxed">
                  Compares up to three competitor URLs across crawled titles, heading depth, word count, schema, and positioning gaps.
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* How It Works */}
        <section id="how-it-works" className="max-w-7xl mx-auto px-6 py-20">
          <div className="max-w-2xl">
            <p className="text-sm font-medium text-[#6D5DFB]">Workflow</p>
            <h2 className="mt-2 font-display text-3xl font-bold tracking-tight text-[#111827]">
              From URL to prioritized audit report in four steps
            </h2>
          </div>

          <div className="mt-12 grid sm:grid-cols-2 lg:grid-cols-4 gap-8">
            {[
              {
                num: '01.',
                title: 'Enter your website URL',
                body: 'Provide an HTTP or HTTPS address plus up to three optional competitor sites for side-by-side comparison.',
              },
              {
                num: '02.',
                title: 'Live backend crawl',
                body: 'The server fetches your page HTML, checks robots.txt and sitemap.xml, samples internal links, and checks duplicate tags.',
              },
              {
                num: '03.',
                title: 'AI synthesis & scoring',
                body: 'Gemini analyzes retrieved text for content, keywords, and GEO readiness while deterministic rules score verified checks.',
              },
              {
                num: '04.',
                title: 'Review & export reports',
                body: 'Explore all eight dashboard modules, follow the prioritized action plan, and download PDF or CSV deliverables.',
              },
            ].map((step) => (
              <div key={step.num} className="border-t border-slate-300 pt-5">
                <p className="font-mono text-sm font-semibold text-[#6D5DFB] tabular-nums">{step.num}</p>
                <h3 className="mt-3 font-display text-lg font-bold text-[#111827]">{step.title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-slate-600">{step.body}</p>
              </div>
            ))}
          </div>
        </section>

        {/* Benefits & Data Transparency */}
        <section id="about" className="bg-white border-y border-slate-200 py-20">
          <div className="max-w-7xl mx-auto px-6 grid lg:grid-cols-12 gap-12 items-start">
            <div className="lg:col-span-5">
              <p className="text-sm font-medium text-[#6D5DFB]">Built for Accuracy</p>
              <h2 className="mt-2 font-display text-3xl font-bold tracking-tight text-[#111827]">
                Honest diagnostics instead of black-box guesses
              </h2>
              <p className="mt-4 text-base leading-relaxed text-slate-600">
                Most automated audit tools invent search volumes, backlink scores, or fabricated traffic charts.
                MarketMind AI separates every single finding by evidence type so marketing teams and clients can trust the roadmap.
              </p>
            </div>
            <div className="lg:col-span-7 divide-y divide-slate-200 border-y border-slate-200">
              <div className="py-5 grid sm:grid-cols-12 gap-3">
                <div className="sm:col-span-3 font-display font-bold text-sm text-[#15803D]">Verified</div>
                <div className="sm:col-span-9 text-sm text-slate-600 leading-relaxed">
                  Direct HTTP status codes, redirects, response latency, HTML tags, H1–H6 structure, alt text counts,
                  robots.txt, sitemap.xml, JSON-LD schema, and sampled internal link checks.
                </div>
              </div>
              <div className="py-5 grid sm:grid-cols-12 gap-3">
                <div className="sm:col-span-3 font-display font-bold text-sm text-[#6D5DFB]">Inferred</div>
                <div className="sm:col-span-9 text-sm text-slate-600 leading-relaxed">
                  AI-generated keyword themes, content cluster ideas, blog outlines, title rewrites, conversational query targets,
                  and estimated qualitative volume tiers grounded in your crawled content.
                </div>
              </div>
              <div className="py-5 grid sm:grid-cols-12 gap-3">
                <div className="sm:col-span-3 font-display font-bold text-sm text-slate-600">Unavailable</div>
                <div className="sm:col-span-9 text-sm text-slate-600 leading-relaxed">
                  Metrics that require external paid APIs—such as CrUX Core Web Vitals field data, live backlink counts,
                  or domain authority—are marked Not Tested and excluded from score penalties.
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Final CTA */}
        <section className="max-w-7xl mx-auto px-6 py-20">
          <div className="bg-[#111827] text-white rounded-2xl p-8 md:p-14 flex flex-col lg:flex-row lg:items-center justify-between gap-8">
            <div className="max-w-xl">
              <h2 className="font-display text-3xl font-bold tracking-tight">
                Ready to audit your website?
              </h2>
              <p className="mt-3 text-base text-slate-300 leading-relaxed">
                Generate a complete SEO, content, technical, and AI search visibility report ready to share with your team or clients.
              </p>
            </div>
            <form onSubmit={handleCtaSubmit} className="w-full max-w-md space-y-2.5" noValidate>
              <div className="flex flex-col sm:flex-row gap-2.5">
                <label htmlFor="cta-url-input" className="sr-only">
                  Website URL
                </label>
                <input
                  id="cta-url-input"
                  type="text"
                  inputMode="url"
                  value={ctaUrlInput}
                  onChange={(e) => {
                    setCtaUrlInput(e.target.value);
                    if (ctaError) setCtaError(null);
                  }}
                  placeholder="https://yourdomain.com"
                  className="flex-1 h-11 px-4 rounded-lg bg-white/10 border border-white/20 text-sm text-white placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-[#6D5DFB]"
                />
                <button
                  type="submit"
                  className="h-11 px-5 inline-flex items-center justify-center gap-2 bg-[#6D5DFB] hover:bg-[#5B4CE6] text-white text-sm font-semibold rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <FileDown className="w-4 h-4" aria-hidden="true" />
                  Run Audit
                </button>
              </div>
              {ctaError && (
                <p role="alert" className="text-xs font-medium text-red-300">
                  {ctaError}
                </p>
              )}
            </form>
          </div>
        </section>
      </main>

      <footer className="border-t border-slate-200 bg-white">
        <div className="max-w-7xl mx-auto px-6 py-8 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 text-sm text-slate-500">
          <div>
            <span className="font-display font-bold text-[#111827]">MarketMind AI</span>
            <span className="mx-2" aria-hidden="true">·</span>
            <span>Smarter Insights. Better Rankings. Stronger Digital Presence.</span>
          </div>
          <div className="flex items-center gap-6">
            <a href="#features" className="hover:text-[#111827] transition-colors">Features</a>
            <a href="#how-it-works" className="hover:text-[#111827] transition-colors">How It Works</a>
            <button type="button" onClick={onOpenDashboard} className="hover:text-[#111827] transition-colors cursor-pointer">
              Dashboard
            </button>
          </div>
        </div>
      </footer>
    </div>
  );
}
