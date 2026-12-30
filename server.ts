import 'dotenv/config';
import express from 'express';
import path from 'node:path';
import fs from 'node:fs';
import crypto from 'node:crypto';
import { z } from 'zod';
import { createServer as createViteServer } from 'vite';
import { crawlCompetitor, crawlWebsite } from './server/crawler.js';
import { buildSeoFindings, buildTechnicalChecks, calculateScores } from './server/scoring.js';
import { runGeminiAuditAnalysis } from './server/gemini.js';
import { normalizeInputUrl } from './server/security.js';
import type { AuditReport, CompetitorSnapshot } from './src/types/audit.js';

const PORT = Number(process.env.PORT) || 3000;
const app = express();

app.disable('x-powered-by');
app.use(express.json({ limit: '100kb' }));

// Security headers for API and app responses
app.use((_, res, next) => {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  next();
});

const auditRequestSchema = z.object({
  url: z.string().min(3, 'Please enter a website URL.').max(500),
  competitors: z
    .array(z.string().max(500))
    .max(3, 'You can compare up to 3 competitor websites.')
    .optional()
    .default([]),
});

const competitorRequestSchema = z.object({
  urls: z.array(z.string().min(3).max(500)).min(1).max(3),
});

function buildEmptyContentAudit(reason: string): AuditReport['contentAudit'] {
  return {
    qualityScore: 0,
    qualitySummary: reason,
    readabilityAssessment: 'Unavailable — AI content analysis did not complete.',
    searchIntentAssessment: 'Unavailable — AI content analysis did not complete.',
    keywordUsageAssessment: 'Unavailable — AI content analysis did not complete.',
    structureAssessment: 'See Technical SEO tab for verified DOM heading and word-count checks.',
    freshnessAssessment: 'Unavailable — AI content analysis did not complete.',
    strengths: [],
    gaps: [],
    improvements: [],
    blogTopicIdeas: [],
    titleSuggestions: [],
    metaDescriptionSuggestions: [],
    missingTopics: [],
    contentClusters: [],
    internalLinkSuggestions: [],
    ctaRecommendations: [],
  };
}

function buildEmptyAiSearchAudit(reason: string): AuditReport['aiSearch'] {
  return {
    readinessScore: 0,
    readinessSummary: reason,
    limitationsNote:
      'No tool can guarantee citations or rankings in Google AI Overviews, ChatGPT, Perplexity, or Gemini. Recommendations improve clarity, structure, and machine readability.',
    signals: [],
    conversationalQueries: [],
    faqSuggestions: [],
    entitySuggestions: [],
    schemaRecommendations: [],
    contentImprovements: [],
  };
}

app.get('/api/health', (_req, res) => {
  res.json({
    ok: true,
    geminiConfigured: Boolean(process.env.GEMINI_API_KEY),
  });
});

app.post('/api/competitors', async (req, res) => {
  const parsed = competitorRequestSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid competitor URLs.' });
    return;
  }

  const cleanUrls: string[] = [];
  for (const raw of parsed.data.urls) {
    const trimmed = raw.trim();
    if (!trimmed) continue;
    try {
      cleanUrls.push(normalizeInputUrl(trimmed).toString());
    } catch (err) {
      res.status(400).json({
        error: err instanceof Error ? err.message : `Invalid competitor URL: ${trimmed}`,
      });
      return;
    }
  }

  if (cleanUrls.length === 0) {
    res.status(400).json({ error: 'Please provide at least one valid competitor URL.' });
    return;
  }

  const snapshots = await Promise.all(cleanUrls.map((u) => crawlCompetitor(u)));
  res.json({ competitors: snapshots });
});

app.post('/api/audit', async (req, res) => {
  const wantsStream =
    req.query.stream === '1' || (req.headers.accept || '').includes('text/event-stream');

  const sendEvent = (event: string, data: unknown) => {
    if (!wantsStream || res.writableEnded) return;
    res.write(`event: ${event}\ndata: ${JSON.stringify(data)}\n\n`);
  };

  const parsed = auditRequestSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid request payload.' });
    return;
  }

  let normalizedUrl: URL;
  try {
    normalizedUrl = normalizeInputUrl(parsed.data.url);
  } catch (err) {
    res.status(400).json({ error: err instanceof Error ? err.message : 'Invalid website URL.' });
    return;
  }

  const competitorUrls: string[] = [];
  for (const rawComp of parsed.data.competitors) {
    const trimmed = rawComp.trim();
    if (!trimmed) continue;
    try {
      const compUrl = normalizeInputUrl(trimmed);
      competitorUrls.push(compUrl.toString());
    } catch (err) {
      res.status(400).json({
        error: `Competitor URL error: ${err instanceof Error ? err.message : trimmed}`,
      });
      return;
    }
  }

  if (wantsStream) {
    res.setHeader('Content-Type', 'text/event-stream; charset=utf-8');
    res.setHeader('Cache-Control', 'no-cache, no-transform');
    res.setHeader('Connection', 'keep-alive');
    res.flushHeaders();
  }

  try {
    sendEvent('progress', {
      stage: 'validate',
      detail: `Validated ${normalizedUrl.hostname}`,
      progress: 8,
    });

    const crawlResult = await crawlWebsite(normalizedUrl.toString(), (stage, detail, progress) => {
      sendEvent('progress', { stage, detail, progress });
    });

    let competitors: CompetitorSnapshot[] = [];
    if (competitorUrls.length > 0) {
      sendEvent('progress', {
        stage: 'competitors',
        detail: `Fetching ${competitorUrls.length} competitor website(s)`,
        progress: 68,
      });
      competitors = await Promise.all(competitorUrls.map((u) => crawlCompetitor(u)));
    }

    sendEvent('progress', {
      stage: 'checks',
      detail: 'Evaluating technical SEO rules and evidence flags',
      progress: 76,
    });

    const technicalChecks = buildTechnicalChecks(crawlResult.page, crawlResult.subPages);
    const seoFindings = buildSeoFindings(crawlResult.page);

    sendEvent('progress', {
      stage: 'ai',
      detail: 'Analyzing content, keywords, GEO/AEO signals, and action plan with Gemini AI',
      progress: 86,
    });

    let aiAnalysisError: string | undefined;
    let executiveSummary =
      `Verified technical crawl completed for ${crawlResult.page.finalUrl}. AI narrative analysis was unavailable, so deterministic crawl checks and scoring are shown below.`;
    let seoSummary =
      'On-page and technical SEO findings reflect direct HTTP and HTML inspection from this audit session.';
    let contentScoreEstimate: number | null = null;
    let aiSearchScoreEstimate: number | null = null;
    let keywords = [] as AuditReport['keywords'];
    let contentAudit = buildEmptyContentAudit(
      'AI content evaluation could not be completed during this audit run.',
    );
    let aiSearch = buildEmptyAiSearchAudit(
      'AI search optimization evaluation could not be completed during this audit run.',
    );
    let competitorOpportunitySummary =
      competitors.length === 0
        ? 'No competitor URLs were entered for this audit.'
        : 'Competitor HTML snapshots were fetched; AI positioning synthesis was unavailable.';
    let actionPlan = [] as AuditReport['actionPlan'];
    let aiModelUsed = 'unavailable';

    try {
      const gemini = await runGeminiAuditAnalysis(crawlResult.page, technicalChecks, competitors);
      executiveSummary = gemini.executiveSummary;
      seoSummary = gemini.seoSummary;
      contentScoreEstimate = gemini.contentScoreEstimate;
      aiSearchScoreEstimate = gemini.aiSearchScoreEstimate;
      keywords = gemini.keywords;
      contentAudit = gemini.contentAudit;
      aiSearch = gemini.aiSearch;
      competitorOpportunitySummary = gemini.competitorOpportunitySummary;
      actionPlan = gemini.actionPlan;
      aiModelUsed = gemini.modelUsed;

      // Merge AI positioning insights onto fetched competitor snapshots without inventing metrics
      const insightByHost = new Map(
        gemini.competitorInsights.map((i) => [i.hostname.toLowerCase(), i]),
      );
      competitors = competitors.map((comp) => {
        const match = insightByHost.get(comp.hostname.toLowerCase());
        if (!match) return comp;
        return {
          ...comp,
          positioningSummary: match.positioningSummary,
          keywordThemes: match.keywordThemes,
          contentGaps: match.contentGaps,
        };
      });
    } catch (err) {
      aiAnalysisError =
        err instanceof Error
          ? err.message
          : 'Gemini AI analysis failed unexpectedly. Verified technical checks are still displayed.';
      // Derive honest rule-based fallback action items strictly from failed/warned verified checks
      actionPlan = technicalChecks
        .filter((c) => c.status === 'Failed' || c.status === 'Warning')
        .slice(0, 10)
        .map((c) => ({
          id: `fallback-${c.id}`,
          priority: c.priority,
          area: c.category,
          problem: `${c.title}: ${c.observedValue}`,
          whyItMatters: c.importance,
          howToFix: c.recommendation,
          expectedBenefit: 'Resolves a verified crawl or on-page SEO finding.',
          difficulty: c.priority === 'High' ? 'Moderate' : 'Easy',
        }));
    }

    sendEvent('progress', {
      stage: 'score',
      detail: 'Calculating transparent category scores',
      progress: 96,
    });

    const scores = calculateScores(
      technicalChecks,
      crawlResult.page,
      contentScoreEstimate,
      aiSearchScoreEstimate,
    );

    const report: AuditReport = {
      id: crypto.randomUUID(),
      websiteUrl: parsed.data.url.trim(),
      normalizedUrl: crawlResult.page.finalUrl,
      auditedAt: new Date().toISOString(),
      crawlSucceeded: true,
      crawlWarnings: crawlResult.warnings,
      crawlLimitations: crawlResult.limitations,
      crawledPage: crawlResult.page,
      subPagesCrawled: crawlResult.subPages,
      scores,
      technicalChecks,
      seoAudit: {
        summary: seoSummary,
        ...seoFindings,
      },
      keywords,
      contentAudit: {
        ...contentAudit,
        qualityScore: scores.content,
      },
      aiSearch: {
        ...aiSearch,
        readinessScore: scores.aiSearch,
      },
      competitors,
      competitorOpportunitySummary,
      actionPlan,
      executiveSummary,
      aiModelUsed,
      aiAnalysisError,
    };

    if (wantsStream) {
      sendEvent('result', report);
      res.end();
    } else {
      res.json(report);
    }
  } catch (err) {
    const message =
      err instanceof Error
        ? err.message
        : 'Could not reach or analyze the requested website.';
    if (wantsStream) {
      sendEvent('error', { error: message });
      res.end();
    } else {
      res.status(502).json({ error: message });
    }
  }
});

async function startServer() {
  const isProd = process.env.NODE_ENV === 'production';

  if (!isProd) {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    if (fs.existsSync(distDir)) {
      app.use(express.static(distDir));
      app.get('*', (req, res) => {
        if (req.path.startsWith('/api/')) {
          res.status(404).json({ error: 'API route not found.' });
          return;
        }
        res.sendFile(path.join(distDir, 'index.html'));
      });
    }
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`MarketMind AI server running on http://localhost:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
