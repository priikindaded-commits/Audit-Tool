import { useEffect, useState } from 'react';
import { LandingPage } from './components/LandingPage';
import { Dashboard } from './components/Dashboard';
import { AuditProgressOverlay } from './components/AuditProgressOverlay';
import type { AuditReport, CompetitorSnapshot } from './types/audit';

const STORAGE_KEY = 'marketmind_session_audits_v1';

type ViewMode = 'landing' | 'loading' | 'dashboard';

interface ProgressState {
  url: string;
  stage: string;
  detail: string;
  progress: number;
}

function loadSavedAudits(): AuditReport[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export default function App() {
  const [recentAudits, setRecentAudits] = useState<AuditReport[]>(() => loadSavedAudits());
  const [activeReport, setActiveReport] = useState<AuditReport | null>(() => {
    const saved = loadSavedAudits();
    return saved.length > 0 ? saved[0] : null;
  });
  const [view, setView] = useState<ViewMode>('landing');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [progress, setProgress] = useState<ProgressState>({
    url: '',
    stage: 'validate',
    detail: 'Preparing website audit...',
    progress: 5,
  });

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(recentAudits.slice(0, 6)));
    } catch {
      // Ignore storage quota errors
    }
  }, [recentAudits]);

  const startAudit = async (url: string, competitors: string[]) => {
    setErrorMsg(null);
    setProgress({
      url,
      stage: 'validate',
      detail: 'Validating website URL and initiating crawl...',
      progress: 6,
    });
    setView('loading');

    try {
      const response = await fetch('/api/audit?stream=1', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Accept: 'text/event-stream',
        },
        body: JSON.stringify({ url, competitors }),
      });

      const contentType = response.headers.get('content-type') || '';

      if (!response.ok && !contentType.includes('text/event-stream')) {
        let message = 'Unable to audit this website.';
        try {
          const data = await response.json();
          if (data?.error) message = data.error;
        } catch {
          // ignore
        }
        throw new Error(message);
      }

      if (!contentType.includes('text/event-stream') || !response.body) {
        const report = (await response.json()) as AuditReport;
        setActiveReport(report);
        setRecentAudits((prev) => [report, ...prev.filter((r) => r.normalizedUrl !== report.normalizedUrl)].slice(0, 6));
        setView('dashboard');
        return;
      }

      const reader = response.body.getReader();
      const decoder = new TextDecoder();
      let buffer = '';
      let finalReport: AuditReport | null = null;
      let streamError: string | null = null;

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        buffer += decoder.decode(value, { stream: true });

        const chunks = buffer.split('\n\n');
        buffer = chunks.pop() || '';

        for (const chunk of chunks) {
          const lines = chunk.split('\n');
          let eventName = 'message';
          let dataLine = '';
          for (const line of lines) {
            if (line.startsWith('event:')) {
              eventName = line.slice(6).trim();
            } else if (line.startsWith('data:')) {
              dataLine += line.slice(5).trim();
            }
          }
          if (!dataLine) continue;
          const payload = JSON.parse(dataLine);

          if (eventName === 'progress') {
            setProgress({
              url,
              stage: payload.stage || 'fetch',
              detail: payload.detail || 'Analyzing website...',
              progress: typeof payload.progress === 'number' ? payload.progress : 50,
            });
          } else if (eventName === 'result') {
            finalReport = payload as AuditReport;
          } else if (eventName === 'error') {
            streamError = payload?.error || 'Audit failed unexpectedly.';
          }
        }
      }

      if (streamError) {
        throw new Error(streamError);
      }
      if (!finalReport) {
        throw new Error('The audit stream closed before returning a report. Please try again.');
      }

      setProgress({
        url,
        stage: 'score',
        detail: 'Audit complete',
        progress: 100,
      });
      setActiveReport(finalReport);
      setRecentAudits((prev) => [
        finalReport!,
        ...prev.filter((r) => r.normalizedUrl !== finalReport!.normalizedUrl),
      ].slice(0, 6));
      setView('dashboard');
    } catch (err) {
      const msg =
        err instanceof Error
          ? err.message
          : 'Unable to reach the website or complete the audit.';
      setErrorMsg(msg);
      setView('landing');
    }
  };

  const handleUpdateCompetitors = (competitors: CompetitorSnapshot[]) => {
    if (!activeReport) return;
    const updated: AuditReport = { ...activeReport, competitors };
    setActiveReport(updated);
    setRecentAudits((prev) =>
      prev.map((r) => (r.id === updated.id ? updated : r)),
    );
  };

  const handleOpenDashboard = () => {
    if (activeReport) {
      setView('dashboard');
    } else {
      const el = document.getElementById('hero-url-input');
      if (el) {
        el.scrollIntoView({ behavior: 'smooth', block: 'center' });
        setTimeout(() => el.focus(), 200);
      }
    }
  };

  if (view === 'loading') {
    return (
      <AuditProgressOverlay
        url={progress.url}
        stage={progress.stage}
        detail={progress.detail}
        progress={progress.progress}
      />
    );
  }

  if (view === 'dashboard' && activeReport) {
    return (
      <Dashboard
        report={activeReport}
        onGoHome={() => {
          setErrorMsg(null);
          setView('landing');
        }}
        onRerunAudit={startAudit}
        onUpdateCompetitors={handleUpdateCompetitors}
      />
    );
  }

  return (
    <LandingPage
      onStartAudit={startAudit}
      onOpenDashboard={handleOpenDashboard}
      hasActiveReport={Boolean(activeReport)}
      recentAudits={recentAudits}
      onSelectReport={(report) => {
        setActiveReport(report);
        setView('dashboard');
      }}
      initialError={errorMsg}
    />
  );
}
