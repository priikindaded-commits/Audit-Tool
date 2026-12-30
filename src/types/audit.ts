export type CheckStatus = 'Passed' | 'Warning' | 'Failed' | 'Not Tested';
export type EvidenceType = 'Verified' | 'Inferred' | 'Unavailable';
export type PriorityLevel = 'High' | 'Medium' | 'Low';

export interface HeadingItem {
  level: number;
  text: string;
}

export interface ImageAuditSample {
  src: string;
  alt: string;
  hasAlt: boolean;
}

export interface LinkCheckResult {
  url: string;
  anchorText: string;
  status: number | null;
  ok: boolean;
  error?: string;
}

export interface SubPageSnapshot {
  url: string;
  status: number;
  title: string;
  metaDescription: string;
  h1Count: number;
}

export interface CrawledPageData {
  requestedUrl: string;
  finalUrl: string;
  hostname: string;
  httpStatus: number;
  redirectChain: string[];
  responseTimeMs: number;
  httpsEnabled: boolean;
  httpRedirectsToHttps: boolean | null;
  contentType: string;
  contentLengthBytes: number;
  title: string;
  titleLength: number;
  metaDescription: string;
  metaDescriptionLength: number;
  canonical: string;
  canonicalMatchesFinal: boolean;
  metaRobots: string;
  xRobotsTag: string;
  isIndexable: boolean;
  viewport: string;
  hasMobileViewport: boolean;
  language: string;
  charset: string;
  h1Count: number;
  h2Count: number;
  h3Count: number;
  headings: HeadingItem[];
  headingHierarchyValid: boolean;
  wordCount: number;
  readingMinutes: number;
  paragraphCount: number;
  imagesTotal: number;
  imagesMissingAlt: number;
  imagesSample: ImageAuditSample[];
  internalLinksCount: number;
  externalLinksCount: number;
  brokenLinksChecked: LinkCheckResult[];
  brokenLinksFound: number;
  hasSchema: boolean;
  schemaTypes: string[];
  openGraph: {
    title: string;
    description: string;
    image: string;
    type: string;
  };
  twitterCard: string;
  sitemapFound: boolean;
  sitemapUrl: string;
  robotsTxtFound: boolean;
  robotsTxtUrl: string;
  robotsTxtBlocksRoot: boolean;
  robotsTxtReferencesSitemap: boolean;
  authorSignals: string[];
  dateSignals: string[];
  hasFaqStructure: boolean;
  questionHeadingCount: number;
  socialLinksFound: string[];
  urlPathDepth: number;
  urlHasCleanSlug: boolean;
  duplicateTitlesCount: number;
  duplicateMetaDescriptionsCount: number;
  textExcerpt: string;
}

export interface TechnicalCheckItem {
  id: string;
  category:
    | 'Security & Indexing'
    | 'Crawlability'
    | 'On-Page Tags'
    | 'Performance & Mobile'
    | 'Structured Data'
    | 'Multi-Page Consistency';
  title: string;
  status: CheckStatus;
  priority: PriorityLevel;
  evidenceType: EvidenceType;
  observedValue: string;
  explanation: string;
  importance: string;
  recommendation: string;
}

export interface CategoryScoreBreakdown {
  key: 'onPage' | 'technical' | 'content' | 'aiSearch' | 'offPage';
  label: string;
  score: number;
  weightPercent: number;
  earnedPoints: number;
  maxPoints: number;
  testedChecks: number;
  totalChecks: number;
  note: string;
}

export interface SeoFinding {
  id: string;
  section: 'On-Page SEO' | 'Off-Page SEO' | 'SEO Performance';
  title: string;
  status: CheckStatus;
  priority: PriorityLevel;
  evidenceType: EvidenceType;
  finding: string;
  recommendation: string;
}

export interface KeywordOpportunity {
  keyword: string;
  category:
    | 'Short-tail'
    | 'Long-tail'
    | 'Informational'
    | 'Commercial'
    | 'Transactional'
    | 'Navigational';
  group: 'Primary' | 'Secondary' | 'Question' | 'Low-competition';
  intent: string;
  estimatedMonthlyVolume: string;
  keywordDifficulty: string;
  relevanceScore: number;
  suggestedTargetPage: string;
  priority: PriorityLevel;
  dataSource: string;
}

export interface BlogTopicIdea {
  title: string;
  angle: string;
  targetKeyword: string;
  intent: string;
  priority: PriorityLevel;
}

export interface ContentCluster {
  pillarTopic: string;
  supportingTopics: string[];
}

export interface InternalLinkSuggestion {
  anchorText: string;
  targetConcept: string;
  reason: string;
}

export interface ContentAuditResult {
  qualityScore: number;
  qualitySummary: string;
  readabilityAssessment: string;
  searchIntentAssessment: string;
  keywordUsageAssessment: string;
  structureAssessment: string;
  freshnessAssessment: string;
  strengths: string[];
  gaps: string[];
  improvements: string[];
  blogTopicIdeas: BlogTopicIdea[];
  titleSuggestions: string[];
  metaDescriptionSuggestions: string[];
  missingTopics: string[];
  contentClusters: ContentCluster[];
  internalLinkSuggestions: InternalLinkSuggestion[];
  ctaRecommendations: string[];
}

export interface AiSearchSignal {
  criterion: string;
  status: CheckStatus;
  evidenceType: EvidenceType;
  note: string;
}

export interface FaqSuggestion {
  question: string;
  answerDraft: string;
}

export interface SchemaRecommendation {
  schemaType: string;
  purpose: string;
  jsonLdSnippet: string;
}

export interface AiSearchAuditResult {
  readinessScore: number;
  readinessSummary: string;
  limitationsNote: string;
  signals: AiSearchSignal[];
  conversationalQueries: string[];
  faqSuggestions: FaqSuggestion[];
  entitySuggestions: string[];
  schemaRecommendations: SchemaRecommendation[];
  contentImprovements: string[];
}

export interface CompetitorSnapshot {
  url: string;
  hostname: string;
  reachable: boolean;
  error?: string;
  title: string;
  metaDescription: string;
  h1Count: number;
  h2Count: number;
  wordCount: number;
  internalLinksCount: number;
  externalLinksCount: number;
  imagesTotal: number;
  imagesMissingAlt: number;
  hasSchema: boolean;
  schemaTypes: string[];
  httpsEnabled: boolean;
  hasMobileViewport: boolean;
  sitemapFound: boolean;
  robotsTxtFound: boolean;
  headings: string[];
  positioningSummary: string;
  keywordThemes: string[];
  contentGaps: string[];
}

export interface ActionPlanItem {
  id: string;
  priority: PriorityLevel;
  area: string;
  problem: string;
  whyItMatters: string;
  howToFix: string;
  expectedBenefit: string;
  difficulty: 'Easy' | 'Moderate' | 'Complex';
}

export interface AuditScores {
  overall: number;
  seo: number;
  technical: number;
  content: number;
  aiSearch: number;
  onPage: number;
  offPage: number | null;
  performance: number;
  breakdown: CategoryScoreBreakdown[];
}

export interface AuditReport {
  id: string;
  websiteUrl: string;
  normalizedUrl: string;
  auditedAt: string;
  crawlSucceeded: boolean;
  crawlWarnings: string[];
  crawlLimitations: string[];
  crawledPage: CrawledPageData;
  subPagesCrawled: SubPageSnapshot[];
  scores: AuditScores;
  technicalChecks: TechnicalCheckItem[];
  seoAudit: {
    summary: string;
    onPage: SeoFinding[];
    offPage: SeoFinding[];
    performance: SeoFinding[];
  };
  keywords: KeywordOpportunity[];
  contentAudit: ContentAuditResult;
  aiSearch: AiSearchAuditResult;
  competitors: CompetitorSnapshot[];
  competitorOpportunitySummary: string;
  actionPlan: ActionPlanItem[];
  executiveSummary: string;
  aiModelUsed: string;
  aiAnalysisError?: string;
}
