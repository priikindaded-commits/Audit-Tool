import { GoogleGenAI } from '@google/genai';
import type {
  ActionPlanItem,
  AiSearchAuditResult,
  CompetitorSnapshot,
  ContentAuditResult,
  CrawledPageData,
  KeywordOpportunity,
  TechnicalCheckItem,
} from '../src/types/audit.js';

const MODEL_NAME = 'gemini-helium';

function getClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new Error('GEMINI_API_KEY is not configured in the server environment.');
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
  });
}

export interface GeminiAuditBundle {
  executiveSummary: string;
  seoSummary: string;
  contentScoreEstimate: number;
  aiSearchScoreEstimate: number;
  keywords: KeywordOpportunity[];
  contentAudit: ContentAuditResult;
  aiSearch: AiSearchAuditResult;
  competitorInsights: Array<{
    hostname: string;
    positioningSummary: string;
    keywordThemes: string[];
    contentGaps: string[];
  }>;
  competitorOpportunitySummary: string;
  actionPlan: ActionPlanItem[];
  modelUsed: string;
}

const RESPONSE_SCHEMA = {
  type: 'object',
  properties: {
    executiveSummary: { type: 'string' },
    seoSummary: { type: 'string' },
    contentScoreEstimate: { type: 'integer' },
    aiSearchScoreEstimate: { type: 'integer' },
    keywords: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          keyword: { type: 'string' },
          category: {
            type: 'string',
            enum: ['Short-tail', 'Long-tail', 'Informational', 'Commercial', 'Transactional', 'Navigational'],
          },
          group: {
            type: 'string',
            enum: ['Primary', 'Secondary', 'Question', 'Low-competition'],
          },
          intent: { type: 'string' },
          estimatedMonthlyVolume: { type: 'string' },
          keywordDifficulty: { type: 'string' },
          relevanceScore: { type: 'integer' },
          suggestedTargetPage: { type: 'string' },
          priority: { type: 'string', enum: ['High', 'Medium', 'Low'] },
          dataSource: { type: 'string' },
        },
        required: [
          'keyword',
          'category',
          'group',
          'intent',
          'estimatedMonthlyVolume',
          'keywordDifficulty',
          'relevanceScore',
          'suggestedTargetPage',
          'priority',
          'dataSource',
        ],
      },
    },
    contentAudit: {
      type: 'object',
      properties: {
        qualitySummary: { type: 'string' },
        readabilityAssessment: { type: 'string' },
        searchIntentAssessment: { type: 'string' },
        keywordUsageAssessment: { type: 'string' },
        structureAssessment: { type: 'string' },
        freshnessAssessment: { type: 'string' },
        strengths: { type: 'array', items: { type: 'string' } },
        gaps: { type: 'array', items: { type: 'string' } },
        improvements: { type: 'array', items: { type: 'string' } },
        blogTopicIdeas: {
          type: 'array',
          items: {
            type: 'object',
            properties: {
              title: { type: 'string' },
              angle: { type: 'string' },
              targetKeyword: { type: 'string' },
              intent: { type: 'string' },
              priority: { type: 'string', enum: ['High', 'Medium', 'Low'] },
            },
            required: ['title', 'angle', 'targetKeyword', 'intent', 'priority'],
          },
        },
        titleSuggestions: { type: 'array', items: { type: 'string' } },
        metaDescriptionSuggestions: { type: 'array', items: { type: 'string' } },
        missingTopics: { type: 'array', items: { type: 'string' } },
        contentClusters: {
          type: 'array',
          items: {
            type: 'object',
            properties: {
              pillarTopic: { type: 'string' },
              supportingTopics: { type: 'array', items: { type: 'string' } },
            },
            required: ['pillarTopic', 'supportingTopics'],
          },
        },
        internalLinkSuggestions: {
          type: 'array',
          items: {
            type: 'object',
            properties: {
              anchorText: { type: 'string' },
              targetConcept: { type: 'string' },
              reason: { type: 'string' },
            },
            required: ['anchorText', 'targetConcept', 'reason'],
          },
        },
        ctaRecommendations: { type: 'array', items: { type: 'string' } },
      },
      required: [
        'qualitySummary',
        'readabilityAssessment',
        'searchIntentAssessment',
        'keywordUsageAssessment',
        'structureAssessment',
        'freshnessAssessment',
        'strengths',
        'gaps',
        'improvements',
        'blogTopicIdeas',
        'titleSuggestions',
        'metaDescriptionSuggestions',
        'missingTopics',
        'contentClusters',
        'internalLinkSuggestions',
        'ctaRecommendations',
      ],
    },
    aiSearch: {
      type: 'object',
      properties: {
        readinessSummary: { type: 'string' },
        limitationsNote: { type: 'string' },
        signals: {
          type: 'array',
          items: {
            type: 'object',
            properties: {
              criterion: { type: 'string' },
              status: { type: 'string', enum: ['Passed', 'Warning', 'Failed', 'Not Tested'] },
              evidenceType: { type: 'string', enum: ['Verified', 'Inferred', 'Unavailable'] },
              note: { type: 'string' },
            },
            required: ['criterion', 'status', 'evidenceType', 'note'],
          },
        },
        conversationalQueries: { type: 'array', items: { type: 'string' } },
        faqSuggestions: {
          type: 'array',
          items: {
            type: 'object',
            properties: {
              question: { type: 'string' },
              answerDraft: { type: 'string' },
            },
            required: ['question', 'answerDraft'],
          },
        },
        entitySuggestions: { type: 'array', items: { type: 'string' } },
        schemaRecommendations: {
          type: 'array',
          items: {
            type: 'object',
            properties: {
              schemaType: { type: 'string' },
              purpose: { type: 'string' },
              jsonLdSnippet: { type: 'string' },
            },
            required: ['schemaType', 'purpose', 'jsonLdSnippet'],
          },
        },
        contentImprovements: { type: 'array', items: { type: 'string' } },
      },
      required: [
        'readinessSummary',
        'limitationsNote',
        'signals',
        'conversationalQueries',
        'faqSuggestions',
        'entitySuggestions',
        'schemaRecommendations',
        'contentImprovements',
      ],
    },
    competitorInsights: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          hostname: { type: 'string' },
          positioningSummary: { type: 'string' },
          keywordThemes: { type: 'array', items: { type: 'string' } },
          contentGaps: { type: 'array', items: { type: 'string' } },
        },
        required: ['hostname', 'positioningSummary', 'keywordThemes', 'contentGaps'],
      },
    },
    competitorOpportunitySummary: { type: 'string' },
    actionPlan: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          priority: { type: 'string', enum: ['High', 'Medium', 'Low'] },
          area: { type: 'string' },
          problem: { type: 'string' },
          whyItMatters: { type: 'string' },
          howToFix: { type: 'string' },
          expectedBenefit: { type: 'string' },
          difficulty: { type: 'string', enum: ['Easy', 'Moderate', 'Complex'] },
        },
        required: [
          'priority',
          'area',
          'problem',
          'whyItMatters',
          'howToFix',
          'expectedBenefit',
          'difficulty',
        ],
      },
    },
  },
  required: [
    'executiveSummary',
    'seoSummary',
    'contentScoreEstimate',
    'aiSearchScoreEstimate',
    'keywords',
    'contentAudit',
    'aiSearch',
    'competitorInsights',
    'competitorOpportunitySummary',
    'actionPlan',
  ],
};

function clampScore(value: number): number {
  if (!Number.isFinite(value)) return 50;
  return Math.max(0, Math.min(100, Math.round(value)));
}

export async function runGeminiAuditAnalysis(
  page: CrawledPageData,
  checks: TechnicalCheckItem[],
  competitors: CompetitorSnapshot[],
): Promise<GeminiAuditBundle> {
  const ai = getClient();

  const failedOrWarnedChecks = checks
    .filter((c) => c.status === 'Failed' || c.status === 'Warning')
    .map((c) => `- [${c.status} | ${c.priority}] ${c.title}: ${c.observedValue}`);

  const competitorSummary = competitors
    .filter((c) => c.reachable)
    .map((c) => ({
      hostname: c.hostname,
      title: c.title,
      metaDescription: c.metaDescription,
      h1Count: c.h1Count,
      h2Count: c.h2Count,
      wordCount: c.wordCount,
      schemaTypes: c.schemaTypes,
      headings: c.headings.slice(0, 8),
    }));

  const payload = {
    url: page.finalUrl,
    hostname: page.hostname,
    httpStatus: page.httpStatus,
    httpsEnabled: page.httpsEnabled,
    title: page.title,
    metaDescription: page.metaDescription,
    canonical: page.canonical,
    language: page.language,
    wordCount: page.wordCount,
    h1Count: page.h1Count,
    h2Count: page.h2Count,
    h3Count: page.h3Count,
    headings: page.headings.slice(0, 20),
    imagesTotal: page.imagesTotal,
    imagesMissingAlt: page.imagesMissingAlt,
    internalLinksCount: page.internalLinksCount,
    externalLinksCount: page.externalLinksCount,
    hasSchema: page.hasSchema,
    schemaTypes: page.schemaTypes,
    authorSignals: page.authorSignals,
    dateSignals: page.dateSignals,
    hasFaqStructure: page.hasFaqStructure,
    questionHeadingCount: page.questionHeadingCount,
    sitemapFound: page.sitemapFound,
    robotsTxtFound: page.robotsTxtFound,
    brokenLinksFound: page.brokenLinksFound,
    textExcerpt: page.textExcerpt.slice(0, 3800),
    issuesDetected: failedOrWarnedChecks,
    competitors: competitorSummary,
  };

  const systemInstruction = `You are a senior digital marketing strategist, technical SEO specialist, and Generative Engine Optimization (GEO/AEO) consultant working inside MarketMind AI.
Analyze ONLY the real crawled website evidence provided by the backend. Follow these strict rules:
1. Ground every observation, recommendation, keyword, and blog topic in the website's actual niche, title, headings, and text excerpt. Never write generic boilerplate that could apply to any site.
2. NEVER fabricate traffic numbers, backlinks, domain authority, or live Google search volume data as verified facts.
3. For keywords: provide 14 to 18 diverse keywords spanning Short-tail, Long-tail, Informational, Commercial, Transactional, and Navigational categories, covering Primary, Secondary, Question, and Low-competition groups. For estimatedMonthlyVolume and keywordDifficulty, use honest qualifiers like "AI est. low-med (no live API)" or "Unavailable (requires keyword API)" and set dataSource to "AI estimate (inferred from page content)". Never present made-up exact numbers as verified data.
4. For contentAudit: provide at least 10 specific blogTopicIdeas tailored to this exact website, 3 SEO titleSuggestions, 3 metaDescriptionSuggestions, 4+ missingTopics, 3 contentClusters, 4+ internalLinkSuggestions, and 4 ctaRecommendations.
5. For aiSearch (Google AI Overviews, ChatGPT search, Perplexity, Gemini): evaluate the real signals (clear direct answers, conversational queries, question headings, entity clarity, topical authority, structured data, author/E-E-A-T trust signals, citation-worthy facts, freshness, FAQ readiness). Provide exactly 10 conversationalQueries, 5 faqSuggestions with helpful grounded answerDrafts, 5+ entitySuggestions, 2 schemaRecommendations with valid compact JSON-LD snippets matching the site, and 5 contentImprovements. Do NOT promise guaranteed AI search rankings or citations.
6. For competitorInsights: ONLY analyze competitors present in the provided competitors array. Compare positioning, keywordThemes, and contentGaps strictly from their fetched title/headings/meta/wordCount. Never invent competitor traffic, backlinks, or authority. If competitors array is empty, return empty array [] and note in competitorOpportunitySummary that no competitor URLs were provided.
7. For actionPlan: generate 9 to 12 concrete prioritized items across High, Medium, and Low priority grounded in the actual detected issues and opportunities.
8. Return valid JSON matching the exact schema.`;

  const prompt = `Audit data retrieved by the backend crawler:\n${JSON.stringify(payload, null, 2)}\n\nGenerate the complete evidence-based MarketMind AI audit JSON now.`;

  let lastError: unknown;
  for (let attempt = 0; attempt < 2; attempt++) {
    try {
      const interaction = await ai.interactions.create({
        model: MODEL_NAME,
        system_instruction: systemInstruction,
        input: prompt,
        store: false,
        generation_config: {
          thinking_level: 'low',
        },
        response_format: {
          type: 'text',
          mime_type: 'application/json',
          schema: RESPONSE_SCHEMA,
        },
      });

      const raw = interaction.output_text?.trim();
      if (!raw) {
        throw new Error('Gemini returned an empty audit response.');
      }
      const parsed = JSON.parse(raw) as Omit<GeminiAuditBundle, 'modelUsed'> & {
        actionPlan: Array<Omit<ActionPlanItem, 'id'>>;
        contentAudit: Omit<ContentAuditResult, 'qualityScore'>;
        aiSearch: Omit<AiSearchAuditResult, 'readinessScore'>;
      };

      const contentScoreEstimate = clampScore(parsed.contentScoreEstimate);
      const aiSearchScoreEstimate = clampScore(parsed.aiSearchScoreEstimate);

      return {
        executiveSummary: parsed.executiveSummary,
        seoSummary: parsed.seoSummary,
        contentScoreEstimate,
        aiSearchScoreEstimate,
        keywords: (parsed.keywords || []).map((k) => ({
          ...k,
          relevanceScore: clampScore(k.relevanceScore),
        })),
        contentAudit: {
          ...parsed.contentAudit,
          qualityScore: contentScoreEstimate,
        },
        aiSearch: {
          ...parsed.aiSearch,
          readinessScore: aiSearchScoreEstimate,
        },
        competitorInsights: parsed.competitorInsights || [],
        competitorOpportunitySummary: parsed.competitorOpportunitySummary || '',
        actionPlan: (parsed.actionPlan || []).map((item, idx) => ({
          ...item,
          id: `action-${idx + 1}`,
        })),
        modelUsed: MODEL_NAME,
      };
    } catch (err) {
      lastError = err;
      if (attempt === 0) {
        await new Promise((resolve) => setTimeout(resolve, 900));
      }
    }
  }

  const message = lastError instanceof Error ? lastError.message : 'Unknown Gemini API failure';
  throw new Error(`AI analysis failed: ${message}`);
}
