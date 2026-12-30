import type {
  AuditScores,
  CategoryScoreBreakdown,
  CrawledPageData,
  SeoFinding,
  SubPageSnapshot,
  TechnicalCheckItem,
} from '../src/types/audit.js';

export function buildTechnicalChecks(
  page: CrawledPageData,
  subPages: SubPageSnapshot[],
): TechnicalCheckItem[] {
  const checks: TechnicalCheckItem[] = [];

  checks.push({
    id: 'https',
    category: 'Security & Indexing',
    title: 'HTTPS implementation',
    status: page.httpsEnabled ? 'Passed' : 'Failed',
    priority: 'High',
    evidenceType: 'Verified',
    observedValue: page.httpsEnabled ? 'Served over HTTPS' : 'Served over unencrypted HTTP',
    explanation: page.httpsEnabled
      ? 'The final URL loaded securely over HTTPS.'
      : 'The website did not load over HTTPS, exposing visitors to insecure transport and weakening search trust signals.',
    importance: 'HTTPS is a confirmed Google ranking signal and protects user privacy.',
    recommendation: page.httpsEnabled
      ? 'Keep SSL/TLS certificates renewing automatically and verify mixed content is absent.'
      : 'Install a valid TLS certificate and force permanent 301 redirects from HTTP to HTTPS.',
  });

  checks.push({
    id: 'http-redirect',
    category: 'Security & Indexing',
    title: 'HTTP to HTTPS redirect',
    status:
      page.httpRedirectsToHttps === null
        ? 'Not Tested'
        : page.httpRedirectsToHttps
          ? 'Passed'
          : 'Failed',
    priority: 'High',
    evidenceType: page.httpRedirectsToHttps === null ? 'Unavailable' : 'Verified',
    observedValue:
      page.httpRedirectsToHttps === null
        ? 'HTTP probe blocked or unreachable'
        : page.httpRedirectsToHttps
          ? 'Redirects to HTTPS'
          : 'Does not redirect to HTTPS',
    explanation:
      page.httpRedirectsToHttps === null
        ? 'Could not confirm whether plain HTTP requests redirect to HTTPS.'
        : page.httpRedirectsToHttps
          ? 'Plain HTTP requests cleanly resolve to the HTTPS version.'
          : 'Plain HTTP did not redirect to HTTPS, risking duplicate versions of the site.',
    importance: 'Prevents duplicate indexation and protects visitors who omit https://.',
    recommendation: 'Configure a server-level 301 redirect from http:// to https:// plus an HSTS header.',
  });

  checks.push({
    id: 'http-status',
    category: 'Security & Indexing',
    title: 'Page HTTP response status',
    status: page.httpStatus >= 200 && page.httpStatus < 300 ? 'Passed' : page.httpStatus < 400 ? 'Warning' : 'Failed',
    priority: 'High',
    evidenceType: 'Verified',
    observedValue: `HTTP ${page.httpStatus}`,
    explanation: `The homepage returned HTTP status ${page.httpStatus}.`,
    importance: 'Search engines only index pages that reliably return HTTP 200 OK.',
    recommendation:
      page.httpStatus >= 200 && page.httpStatus < 300
        ? 'No change needed.'
        : 'Investigate server configuration or WAF rules causing non-200 responses.',
  });

  checks.push({
    id: 'redirect-chain',
    category: 'Crawlability',
    title: 'Redirect chain length',
    status: page.redirectChain.length <= 1 ? 'Passed' : page.redirectChain.length <= 2 ? 'Warning' : 'Failed',
    priority: 'Medium',
    evidenceType: 'Verified',
    observedValue: `${page.redirectChain.length} redirect hop(s)`,
    explanation:
      page.redirectChain.length === 0
        ? 'The requested URL resolved directly without redirects.'
        : `Followed ${page.redirectChain.length} redirect(s) before reaching ${page.finalUrl}.`,
    importance: 'Long redirect chains slow crawling and add unnecessary latency for users.',
    recommendation:
      page.redirectChain.length <= 1
        ? 'Redirect behavior is clean.'
        : 'Collapse multi-hop redirects so every source URL points directly to the canonical destination.',
  });

  checks.push({
    id: 'meta-robots',
    category: 'Security & Indexing',
    title: 'Meta robots indexability',
    status:
      page.metaRobots.includes('noindex') || page.xRobotsTag.includes('noindex')
        ? 'Failed'
        : 'Passed',
    priority: 'High',
    evidenceType: 'Verified',
    observedValue: `meta: ${page.metaRobots} · header: ${page.xRobotsTag}`,
    explanation:
      page.metaRobots.includes('noindex') || page.xRobotsTag.includes('noindex')
        ? 'A noindex directive was detected in the HTML meta tag or X-Robots-Tag HTTP header.'
        : 'No blocking noindex directive was found on the audited page.',
    importance: 'A stray noindex directive completely removes the page from search results.',
    recommendation:
      page.metaRobots.includes('noindex') || page.xRobotsTag.includes('noindex')
        ? 'Remove the noindex directive if this page should appear in search engines.'
        : 'Keep index, follow enabled on all primary marketing pages.',
  });

  checks.push({
    id: 'robots-txt',
    category: 'Crawlability',
    title: 'robots.txt availability',
    status: !page.robotsTxtFound ? 'Warning' : page.robotsTxtBlocksRoot ? 'Failed' : 'Passed',
    priority: page.robotsTxtBlocksRoot ? 'High' : 'Medium',
    evidenceType: 'Verified',
    observedValue: !page.robotsTxtFound
      ? 'Not found (404 or unreachable)'
      : page.robotsTxtBlocksRoot
        ? 'Found, but Disallow: / blocks crawling'
        : 'Accessible and allows crawling',
    explanation: !page.robotsTxtFound
      ? 'No accessible robots.txt file was found at the site root.'
      : page.robotsTxtBlocksRoot
        ? 'robots.txt contains a wildcard rule blocking the entire site root.'
        : 'robots.txt is present and permits general crawling.',
    importance: 'Guides search engines and AI crawlers to important sections and away from utility endpoints.',
    recommendation: !page.robotsTxtFound
      ? 'Create a /robots.txt file at the root domain that allows crawling and declares your Sitemap URL.'
      : page.robotsTxtBlocksRoot
        ? 'Update Disallow rules so public marketing pages can be crawled.'
        : 'Periodically verify AI crawler rules (e.g., OAI-SearchBot, PerplexityBot) align with your visibility goals.',
  });

  checks.push({
    id: 'sitemap',
    category: 'Crawlability',
    title: 'sitemap.xml availability',
    status: page.sitemapFound ? 'Passed' : 'Warning',
    priority: 'Medium',
    evidenceType: 'Verified',
    observedValue: page.sitemapFound ? `Found at ${page.sitemapUrl}` : 'Not found at default location',
    explanation: page.sitemapFound
      ? 'A valid XML sitemap was discovered and returned HTTP 200.'
      : 'No valid XML sitemap was found at /sitemap.xml or declared in robots.txt.',
    importance: 'Helps search engines discover new and updated pages quickly.',
    recommendation: page.sitemapFound
      ? 'Ensure the sitemap only lists canonical 200 OK URLs and is submitted in Google Search Console.'
      : 'Generate an automated XML sitemap and reference it in robots.txt.',
  });

  checks.push({
    id: 'canonical',
    category: 'On-Page Tags',
    title: 'Canonical tag',
    status: !page.canonical ? 'Warning' : page.canonicalMatchesFinal ? 'Passed' : 'Warning',
    priority: 'Medium',
    evidenceType: 'Verified',
    observedValue: page.canonical || 'Missing',
    explanation: !page.canonical
      ? 'No rel="canonical" link tag was detected.'
      : page.canonicalMatchesFinal
        ? 'Self-referencing canonical URL matches the final loaded URL.'
        : `Canonical URL points to a different address (${page.canonical}).`,
    importance: 'Prevents duplicate URL issues caused by tracking parameters, trailing slashes, or protocol variants.',
    recommendation: !page.canonical
      ? 'Add a self-referencing <link rel="canonical" href="..."> tag to every indexable page.'
      : page.canonicalMatchesFinal
        ? 'Canonical configuration looks accurate.'
        : 'Verify this page is intentionally consolidated to the target canonical URL.',
  });

  checks.push({
    id: 'title-tag',
    category: 'On-Page Tags',
    title: 'Title tag presence & length',
    status:
      !page.title
        ? 'Failed'
        : page.titleLength >= 30 && page.titleLength <= 65
          ? 'Passed'
          : 'Warning',
    priority: 'High',
    evidenceType: 'Verified',
    observedValue: page.title ? `${page.titleLength} characters` : 'Missing',
    explanation: !page.title
      ? 'No <title> element was found on the page.'
      : page.titleLength < 30
        ? `Title is relatively short (${page.titleLength} chars). Aim for roughly 30–65 characters.`
        : page.titleLength > 65
          ? `Title is long (${page.titleLength} chars) and may be truncated in search results.`
          : `Title length (${page.titleLength} chars) fits well inside typical search snippet limits.`,
    importance: 'The title tag is one of the strongest on-page ranking and click-through-rate signals.',
    recommendation: 'Write a clear, unique title containing the primary topic near the beginning (50–60 characters).',
  });

  checks.push({
    id: 'meta-description',
    category: 'On-Page Tags',
    title: 'Meta description quality',
    status:
      !page.metaDescription
        ? 'Failed'
        : page.metaDescriptionLength >= 70 && page.metaDescriptionLength <= 165
          ? 'Passed'
          : 'Warning',
    priority: 'Medium',
    evidenceType: 'Verified',
    observedValue: page.metaDescription ? `${page.metaDescriptionLength} characters` : 'Missing',
    explanation: !page.metaDescription
      ? 'No meta description tag was found.'
      : page.metaDescriptionLength < 70
        ? `Meta description is brief (${page.metaDescriptionLength} chars) and misses room for value props.`
        : page.metaDescriptionLength > 165
          ? `Meta description exceeds typical display length (${page.metaDescriptionLength} chars).`
          : `Meta description length (${page.metaDescriptionLength} chars) is well balanced.`,
    importance: 'Compelling descriptions improve organic click-through rates and provide clean page summaries.',
    recommendation: 'Draft a concise 120–155 character summary with a clear value proposition and call to action.',
  });

  checks.push({
    id: 'h1-tag',
    category: 'On-Page Tags',
    title: 'Primary H1 heading',
    status: page.h1Count === 1 ? 'Passed' : page.h1Count === 0 ? 'Failed' : 'Warning',
    priority: 'High',
    evidenceType: 'Verified',
    observedValue: `${page.h1Count} H1 element(s)`,
    explanation:
      page.h1Count === 1
        ? 'The page uses exactly one primary H1 heading.'
        : page.h1Count === 0
          ? 'No H1 heading was detected in the HTML response.'
          : `Found ${page.h1Count} H1 headings on the page.`,
    importance: 'Establishes the primary topic hierarchy for readers, screen readers, and crawlers.',
    recommendation: 'Use one descriptive H1 per page that clearly summarizes the main value proposition.',
  });

  checks.push({
    id: 'heading-hierarchy',
    category: 'On-Page Tags',
    title: 'Heading structure (H1–H6)',
    status: page.headings.length === 0 ? 'Failed' : page.headingHierarchyValid ? 'Passed' : 'Warning',
    priority: 'Medium',
    evidenceType: 'Verified',
    observedValue: `${page.h1Count} H1 · ${page.h2Count} H2 · ${page.h3Count} H3`,
    explanation: page.headingHierarchyValid
      ? 'Headings follow a sequential order without skipped levels.'
      : 'Detected skipped heading levels (for example jumping from H1 directly to H3 or H4).',
    importance: 'Logical nesting helps both search engines and AI systems parse section relationships.',
    recommendation: 'Ensure sections descend sequentially (H1 → H2 → H3) rather than picking heading tags for font size.',
  });

  checks.push({
    id: 'viewport',
    category: 'Performance & Mobile',
    title: 'Mobile viewport configuration',
    status: page.hasMobileViewport ? 'Passed' : 'Failed',
    priority: 'High',
    evidenceType: 'Verified',
    observedValue: page.viewport || 'Missing viewport meta tag',
    explanation: page.hasMobileViewport
      ? 'The page declares width=device-width for responsive mobile rendering.'
      : 'No responsive viewport meta tag was found.',
    importance: 'Google uses mobile-first indexing; missing viewport tags hurt mobile usability severely.',
    recommendation: 'Add <meta name="viewport" content="width=device-width, initial-scale=1.0"> inside <head>.',
  });

  checks.push({
    id: 'response-time',
    category: 'Performance & Mobile',
    title: 'Server response time (TTFB proxy)',
    status: page.responseTimeMs < 900 ? 'Passed' : page.responseTimeMs < 2000 ? 'Warning' : 'Failed',
    priority: 'Medium',
    evidenceType: 'Verified',
    observedValue: `${page.responseTimeMs} ms`,
    explanation: `Measured ${page.responseTimeMs} ms from audit server to receive the full HTML document.`,
    importance: 'Fast server responses improve crawling efficiency and perceived page speed.',
    recommendation:
      page.responseTimeMs < 900
        ? 'Server response time is healthy from this vantage point.'
        : 'Enable edge caching/CDN, optimize database queries, and enable Brotli/Gzip compression.',
  });

  checks.push({
    id: 'html-size',
    category: 'Performance & Mobile',
    title: 'HTML payload size',
    status: page.contentLengthBytes < 250000 ? 'Passed' : page.contentLengthBytes < 700000 ? 'Warning' : 'Failed',
    priority: 'Low',
    evidenceType: 'Verified',
    observedValue: `${Math.round(page.contentLengthBytes / 1024)} KB`,
    explanation: `Raw HTML size is approximately ${Math.round(page.contentLengthBytes / 1024)} KB.`,
    importance: 'Oversized HTML slows parsing on low-powered mobile devices.',
    recommendation: 'Trim inline scripts/SVGs and keep raw HTML documents compact and well-cached.',
  });

  checks.push({
    id: 'image-alt',
    category: 'On-Page Tags',
    title: 'Image alt attributes',
    status:
      page.imagesTotal === 0
        ? 'Not Tested'
        : page.imagesMissingAlt === 0
          ? 'Passed'
          : page.imagesMissingAlt / page.imagesTotal > 0.4
            ? 'Failed'
            : 'Warning',
    priority: 'Medium',
    evidenceType: page.imagesTotal === 0 ? 'Unavailable' : 'Verified',
    observedValue:
      page.imagesTotal === 0
        ? 'No <img> elements found'
        : `${page.imagesTotal - page.imagesMissingAlt}/${page.imagesTotal} images have alt text`,
    explanation:
      page.imagesTotal === 0
        ? 'No standard HTML <img> tags were detected on the page.'
        : `${page.imagesMissingAlt} of ${page.imagesTotal} images lack descriptive alt text.`,
    importance: 'Alt attributes improve accessibility, image search indexing, and semantic context.',
    recommendation: 'Add concise, descriptive alt text to every informative image; use alt="" only for decorative elements.',
  });

  checks.push({
    id: 'broken-links',
    category: 'Crawlability',
    title: 'Broken internal links (sampled)',
    status:
      page.brokenLinksChecked.length === 0
        ? 'Not Tested'
        : page.brokenLinksFound === 0
          ? 'Passed'
          : 'Failed',
    priority: 'High',
    evidenceType: page.brokenLinksChecked.length === 0 ? 'Unavailable' : 'Verified',
    observedValue:
      page.brokenLinksChecked.length === 0
        ? 'No internal links sampled'
        : `${page.brokenLinksFound} broken of ${page.brokenLinksChecked.length} tested`,
    explanation:
      page.brokenLinksChecked.length === 0
        ? 'Could not sample same-domain internal links from this page.'
        : `Tested ${page.brokenLinksChecked.length} internal links; found ${page.brokenLinksFound} returning errors or unreachable.`,
    importance: 'Broken links waste crawl budget and create poor visitor experiences.',
    recommendation:
      page.brokenLinksFound === 0
        ? 'All sampled internal links resolved properly. Run a full-site crawl periodically for deeper pages.'
        : 'Fix or redirect the broken URLs listed in the crawl evidence table.',
  });

  checks.push({
    id: 'schema',
    category: 'Structured Data',
    title: 'Structured data (JSON-LD schema)',
    status: page.hasSchema ? 'Passed' : 'Warning',
    priority: 'Medium',
    evidenceType: 'Verified',
    observedValue: page.hasSchema ? page.schemaTypes.join(', ') : 'No JSON-LD schema detected',
    explanation: page.hasSchema
      ? `Detected schema.org JSON-LD markup: ${page.schemaTypes.join(', ')}.`
      : 'No JSON-LD structured data blocks were found in the HTML.',
    importance: 'Structured data clarifies brand entities for both traditional rich results and AI answer engines.',
    recommendation: page.hasSchema
      ? 'Validate markup with the Rich Results Test and consider expanding with FAQPage or BreadcrumbList where relevant.'
      : 'Add relevant JSON-LD schema (Organization, WebSite, Product/Service, FAQPage, or Article).',
  });

  checks.push({
    id: 'open-graph',
    category: 'On-Page Tags',
    title: 'Open Graph & Twitter Card tags',
    status:
      page.openGraph.title && page.openGraph.description
        ? page.openGraph.image
          ? 'Passed'
          : 'Warning'
        : 'Warning',
    priority: 'Low',
    evidenceType: 'Verified',
    observedValue:
      [page.openGraph.title ? 'og:title' : null, page.openGraph.description ? 'og:description' : null, page.openGraph.image ? 'og:image' : null, page.twitterCard ? 'twitter:card' : null]
        .filter(Boolean)
        .join(', ') || 'None detected',
    explanation: 'Controls how your page appears when shared on LinkedIn, X, Slack, and messaging platforms.',
    importance: 'Strong social previews increase referral click-through rates and brand consistency.',
    recommendation: 'Include og:title, og:description, og:image (1200×630), and twitter:card="summary_large_image".',
  });

  checks.push({
    id: 'url-structure',
    category: 'On-Page Tags',
    title: 'URL structure cleanliness',
    status: page.urlHasCleanSlug ? 'Passed' : 'Warning',
    priority: 'Low',
    evidenceType: 'Verified',
    observedValue: page.urlHasCleanSlug ? 'Clean lowercase slug' : 'Contains uppercase, underscores, or query params',
    explanation: `Evaluated path depth (${page.urlPathDepth}) and character hygiene of ${page.finalUrl}.`,
    importance: 'Readable, hyphenated lowercase URLs are easier for both users and crawlers to parse.',
    recommendation: 'Use short, hyphen-separated lowercase words without unnecessary query parameters.',
  });

  checks.push({
    id: 'duplicate-titles',
    category: 'Multi-Page Consistency',
    title: 'Duplicate title tags (sampled pages)',
    status:
      subPages.length < 2
        ? 'Not Tested'
        : page.duplicateTitlesCount === 0
          ? 'Passed'
          : 'Warning',
    priority: 'Medium',
    evidenceType: subPages.length < 2 ? 'Unavailable' : 'Verified',
    observedValue:
      subPages.length < 2
        ? 'Only 1 page crawled'
        : `${page.duplicateTitlesCount} duplicate group(s) across ${subPages.length} pages`,
    explanation:
      subPages.length < 2
        ? 'Multiple internal HTML pages were not available to compare titles.'
        : `Compared titles across ${subPages.length} crawled pages.`,
    importance: 'Duplicate titles blur topical focus and cause pages to compete against each other.',
    recommendation: 'Give every unique page its own descriptive, topic-specific title tag.',
  });

  checks.push({
    id: 'duplicate-descriptions',
    category: 'Multi-Page Consistency',
    title: 'Duplicate meta descriptions (sampled pages)',
    status:
      subPages.length < 2
        ? 'Not Tested'
        : page.duplicateMetaDescriptionsCount === 0
          ? 'Passed'
          : 'Warning',
    priority: 'Low',
    evidenceType: subPages.length < 2 ? 'Unavailable' : 'Verified',
    observedValue:
      subPages.length < 2
        ? 'Only 1 page crawled'
        : `${page.duplicateMetaDescriptionsCount} duplicate group(s) across ${subPages.length} pages`,
    explanation:
      subPages.length < 2
        ? 'Multiple internal HTML pages were not available to compare meta descriptions.'
        : `Compared meta descriptions across ${subPages.length} crawled pages.`,
    importance: 'Unique descriptions prevent boilerplate snippets from repeating across search results.',
    recommendation: 'Write tailored meta descriptions for every key landing page and article.',
  });

  checks.push({
    id: 'core-web-vitals',
    category: 'Performance & Mobile',
    title: 'Core Web Vitals (LCP, INP, CLS)',
    status: 'Not Tested',
    priority: 'Medium',
    evidenceType: 'Unavailable',
    observedValue: 'Requires CrUX / PageSpeed Insights API',
    explanation: 'Real-user Core Web Vitals metrics cannot be measured from a single server-side HTML fetch.',
    importance: 'Measures real visitor loading, interactivity, and visual stability.',
    recommendation: 'Test the URL directly in Google PageSpeed Insights or Search Console to capture field data.',
  });

  checks.push({
    id: 'html-lang',
    category: 'On-Page Tags',
    title: 'HTML language declaration',
    status: page.language ? 'Passed' : 'Warning',
    priority: 'Low',
    evidenceType: 'Verified',
    observedValue: page.language || 'Missing lang attribute',
    explanation: page.language
      ? `The <html> element declares lang="${page.language}".`
      : 'No lang attribute was found on the <html> element.',
    importance: 'Helps screen readers, browsers, and international search engines identify page language.',
    recommendation: 'Add an explicit BCP-47 lang attribute such as <html lang="en">.',
  });

  return checks;
}

function statusPoints(status: TechnicalCheckItem['status']): number | null {
  if (status === 'Passed') return 1;
  if (status === 'Warning') return 0.55;
  if (status === 'Failed') return 0;
  return null; // Not Tested excluded from denominator so unavailable data never penalizes score
}

function computeSubsetScore(checks: TechnicalCheckItem[], ids?: string[]): {
  score: number;
  earned: number;
  max: number;
  tested: number;
  total: number;
} {
  const pool = ids ? checks.filter((c) => ids.includes(c.id)) : checks;
  let earned = 0;
  let max = 0;
  let tested = 0;
  for (const c of pool) {
    const pts = statusPoints(c.status);
    if (pts === null) continue;
    const weight = c.priority === 'High' ? 3 : c.priority === 'Medium' ? 2 : 1;
    earned += pts * weight;
    max += weight;
    tested++;
  }
  const score = max === 0 ? 0 : Math.round((earned / max) * 100);
  return { score, earned: Math.round(earned * 10) / 10, max, tested, total: pool.length };
}

export function calculateScores(
  checks: TechnicalCheckItem[],
  page: CrawledPageData,
  aiContentScore: number | null,
  aiSearchScoreEstimate: number | null,
): AuditScores {
  const technicalIds = [
    'https',
    'http-redirect',
    'http-status',
    'redirect-chain',
    'meta-robots',
    'robots-txt',
    'sitemap',
    'canonical',
    'viewport',
    'response-time',
    'html-size',
    'broken-links',
    'schema',
  ];
  const onPageIds = [
    'title-tag',
    'meta-description',
    'h1-tag',
    'heading-hierarchy',
    'image-alt',
    'open-graph',
    'url-structure',
    'duplicate-titles',
    'duplicate-descriptions',
    'html-lang',
  ];
  const performanceIds = ['response-time', 'html-size', 'viewport', 'redirect-chain'];

  const techRes = computeSubsetScore(checks, technicalIds);
  const onPageRes = computeSubsetScore(checks, onPageIds);
  const perfRes = computeSubsetScore(checks, performanceIds);

  // Transparent fallback heuristic for Content & AI Search ONLY derived from verifiable DOM signals
  // if Gemini analysis wasn't returned.
  let domContentPts = 0;
  let domContentMax = 0;
  const addContentCheck = (passed: number, max: number) => {
    domContentPts += passed;
    domContentMax += max;
  };
  addContentCheck(page.wordCount >= 400 ? 3 : page.wordCount >= 180 ? 2 : page.wordCount >= 60 ? 1 : 0, 3);
  addContentCheck(page.h1Count === 1 ? 2 : 0, 2);
  addContentCheck(page.h2Count >= 3 ? 2 : page.h2Count >= 1 ? 1 : 0, 2);
  addContentCheck(page.metaDescriptionLength >= 70 ? 2 : page.metaDescriptionLength > 0 ? 1 : 0, 2);
  addContentCheck(page.internalLinksCount >= 5 ? 1 : 0, 1);
  const domContentScore = Math.round((domContentPts / Math.max(domContentMax, 1)) * 100);
  const contentScore = aiContentScore !== null ? Math.round(aiContentScore * 0.65 + domContentScore * 0.35) : domContentScore;

  let domAiPts = 0;
  let domAiMax = 0;
  const addAi = (pts: number, max: number) => {
    domAiPts += pts;
    domAiMax += max;
  };
  addAi(page.hasSchema ? 3 : 0, 3);
  addAi(page.questionHeadingCount >= 2 ? 2 : page.questionHeadingCount === 1 ? 1 : 0, 2);
  addAi(page.authorSignals.length > 0 ? 2 : 0, 2);
  addAi(page.dateSignals.length > 0 ? 1 : 0, 1);
  addAi(page.hasFaqStructure ? 2 : 0, 2);
  addAi(page.headingHierarchyValid && page.h1Count === 1 ? 2 : 1, 2);
  const domAiScore = Math.round((domAiPts / Math.max(domAiMax, 1)) * 100);
  const aiSearchScore =
    aiSearchScoreEstimate !== null
      ? Math.round(aiSearchScoreEstimate * 0.6 + domAiScore * 0.4)
      : domAiScore;

  const seoScore = Math.round(onPageRes.score * 0.55 + techRes.score * 0.45);

  const breakdown: CategoryScoreBreakdown[] = [
    {
      key: 'onPage',
      label: 'On-Page SEO',
      score: onPageRes.score,
      weightPercent: 30,
      earnedPoints: onPageRes.earned,
      maxPoints: onPageRes.max,
      testedChecks: onPageRes.tested,
      totalChecks: onPageRes.total,
      note: 'Calculated from title, meta description, H1–H6 hierarchy, alt text, social tags, URL hygiene, and duplicates.',
    },
    {
      key: 'technical',
      label: 'Technical SEO',
      score: techRes.score,
      weightPercent: 30,
      earnedPoints: techRes.earned,
      maxPoints: techRes.max,
      testedChecks: techRes.tested,
      totalChecks: techRes.total,
      note: 'Calculated from HTTPS, redirects, indexability, robots.txt, sitemap, canonical, viewport, latency, links, and schema.',
    },
    {
      key: 'content',
      label: 'Content Quality',
      score: contentScore,
      weightPercent: 25,
      earnedPoints: contentScore,
      maxPoints: 100,
      testedChecks: 5,
      totalChecks: 5,
      note: aiContentScore !== null
        ? '65% AI editorial evaluation + 35% verified DOM content signals (word count, headings, meta, links).'
        : 'Derived from verified DOM signals (word count, headings, meta, internal links).',
    },
    {
      key: 'aiSearch',
      label: 'AI Search Readiness',
      score: aiSearchScore,
      weightPercent: 15,
      earnedPoints: aiSearchScore,
      maxPoints: 100,
      testedChecks: 6,
      totalChecks: 6,
      note: aiSearchScoreEstimate !== null
        ? '60% GEO/AEO AI analysis + 40% verified signals (schema, Q&A headings, author, date, hierarchy).'
        : 'Derived from verified GEO/AEO signals (schema, Q&A headings, author, date, hierarchy).',
    },
    {
      key: 'offPage',
      label: 'Off-Page SEO',
      score: 0,
      weightPercent: 0,
      earnedPoints: 0,
      maxPoints: 0,
      testedChecks: 0,
      totalChecks: 3,
      note: 'Unavailable without a third-party backlink/authority API. Excluded from overall score weight.',
    },
  ];

  const overall = Math.round(
    onPageRes.score * 0.3 +
      techRes.score * 0.3 +
      contentScore * 0.25 +
      aiSearchScore * 0.15,
  );

  return {
    overall,
    seo: seoScore,
    technical: techRes.score,
    content: contentScore,
    aiSearch: aiSearchScore,
    onPage: onPageRes.score,
    offPage: null,
    performance: perfRes.score,
    breakdown,
  };
}

export function buildSeoFindings(page: CrawledPageData): {
  onPage: SeoFinding[];
  offPage: SeoFinding[];
  performance: SeoFinding[];
} {
  const onPage: SeoFinding[] = [
    {
      id: 'op-title',
      section: 'On-Page SEO',
      title: 'Title tag optimization',
      status: !page.title ? 'Failed' : page.titleLength >= 30 && page.titleLength <= 65 ? 'Passed' : 'Warning',
      priority: 'High',
      evidenceType: 'Verified',
      finding: page.title ? `"${page.title}" (${page.titleLength} chars)` : 'No title tag found.',
      recommendation: 'Lead with your primary value phrase and keep length between 50–60 characters.',
    },
    {
      id: 'op-meta',
      section: 'On-Page SEO',
      title: 'Meta description quality',
      status: !page.metaDescription ? 'Failed' : page.metaDescriptionLength >= 70 && page.metaDescriptionLength <= 165 ? 'Passed' : 'Warning',
      priority: 'Medium',
      evidenceType: 'Verified',
      finding: page.metaDescription
        ? `"${page.metaDescription.slice(0, 120)}${page.metaDescription.length > 120 ? '…' : ''}" (${page.metaDescriptionLength} chars)`
        : 'No meta description found.',
      recommendation: 'Write a distinct summary (120–155 chars) aligned with the searcher intent and add a clear CTA.',
    },
    {
      id: 'op-headings',
      section: 'On-Page SEO',
      title: 'Heading structure',
      status: page.h1Count === 1 && page.headingHierarchyValid ? 'Passed' : page.h1Count === 0 ? 'Failed' : 'Warning',
      priority: 'High',
      evidenceType: 'Verified',
      finding: `${page.h1Count} H1, ${page.h2Count} H2, ${page.h3Count} H3 (${page.headingHierarchyValid ? 'sequential' : 'skipped levels detected'}).`,
      recommendation: 'Use one H1 for the page topic and nest H2/H3 subsections logically.',
    },
    {
      id: 'op-images',
      section: 'On-Page SEO',
      title: 'Image optimization (alt text)',
      status: page.imagesTotal === 0 ? 'Not Tested' : page.imagesMissingAlt === 0 ? 'Passed' : 'Warning',
      priority: 'Medium',
      evidenceType: page.imagesTotal === 0 ? 'Unavailable' : 'Verified',
      finding:
        page.imagesTotal === 0
          ? 'No standard HTML images detected.'
          : `${page.imagesMissingAlt} of ${page.imagesTotal} images missing alt attributes.`,
      recommendation: 'Describe meaningful images clearly in alt attributes and serve compressed modern formats (WebP/AVIF).',
    },
    {
      id: 'op-links',
      section: 'On-Page SEO',
      title: 'Internal linking depth',
      status: page.internalLinksCount >= 5 ? 'Passed' : page.internalLinksCount >= 1 ? 'Warning' : 'Failed',
      priority: 'Medium',
      evidenceType: 'Verified',
      finding: `${page.internalLinksCount} internal links and ${page.externalLinksCount} external links detected.`,
      recommendation: 'Link contextually to core product, pillar, and conversion pages using descriptive anchor text.',
    },
    {
      id: 'op-url',
      section: 'On-Page SEO',
      title: 'URL optimization',
      status: page.urlHasCleanSlug ? 'Passed' : 'Warning',
      priority: 'Low',
      evidenceType: 'Verified',
      finding: `${page.finalUrl} (${page.urlHasCleanSlug ? 'clean structure' : 'contains non-ideal characters or parameters'}).`,
      recommendation: 'Keep URLs concise, lowercase, and hyphen-separated.',
    },
  ];

  const offPage: SeoFinding[] = [
    {
      id: 'off-backlinks',
      section: 'Off-Page SEO',
      title: 'Backlink profile & referring domains',
      status: 'Not Tested',
      priority: 'High',
      evidenceType: 'Unavailable',
      finding: 'Live backlink counts and referring domain lists require an external link-index API (not connected).',
      recommendation: 'Inspect referring domains via Google Search Console Links report or a dedicated backlink platform.',
    },
    {
      id: 'off-authority',
      section: 'Off-Page SEO',
      title: 'Domain authority metric',
      status: 'Not Tested',
      priority: 'Medium',
      evidenceType: 'Unavailable',
      finding: 'Proprietary authority metrics (DA/DR) are intentionally omitted rather than fabricated.',
      recommendation: 'Track organic impressions and brand search volume in Search Console as first-party authority proxies.',
    },
    {
      id: 'off-social',
      section: 'Off-Page SEO',
      title: 'Linked social brand profiles',
      status: page.socialLinksFound.length >= 2 ? 'Passed' : page.socialLinksFound.length === 1 ? 'Warning' : 'Not Tested',
      priority: 'Low',
      evidenceType: 'Verified',
      finding:
        page.socialLinksFound.length > 0
          ? `Found outbound profile links to: ${page.socialLinksFound.join(', ')}.`
          : 'No links to major social platforms were detected in the homepage HTML.',
      recommendation: 'Link verified social profiles from your site footer and reference them inside Organization schema sameAs.',
    },
    {
      id: 'off-external',
      section: 'Off-Page SEO',
      title: 'Outbound citation links',
      status: page.externalLinksCount > 0 ? 'Passed' : 'Warning',
      priority: 'Low',
      evidenceType: 'Verified',
      finding: `${page.externalLinksCount} outbound external link(s) detected.`,
      recommendation: 'Cite authoritative external sources naturally on educational and research content.',
    },
  ];

  const performance: SeoFinding[] = [
    {
      id: 'perf-indexability',
      section: 'SEO Performance',
      title: 'Indexability signal',
      status: page.isIndexable ? 'Passed' : 'Failed',
      priority: 'High',
      evidenceType: 'Verified',
      finding: page.isIndexable
        ? 'Page returns HTTP 200 and has no blocking noindex or root Disallow rules.'
        : 'Page appears blocked from indexing due to HTTP status, noindex directive, or robots.txt rule.',
      recommendation: 'Verify the exact URL inside Google Search Console URL Inspection.',
    },
    {
      id: 'perf-latency',
      section: 'SEO Performance',
      title: 'Server response latency',
      status: page.responseTimeMs < 900 ? 'Passed' : page.responseTimeMs < 2000 ? 'Warning' : 'Failed',
      priority: 'Medium',
      evidenceType: 'Verified',
      finding: `HTML document fetched in ${page.responseTimeMs} ms (${Math.round(page.contentLengthBytes / 1024)} KB).`,
      recommendation: 'Keep initial document response well under 800 ms using CDN caching and compression.',
    },
    {
      id: 'perf-cwv',
      section: 'SEO Performance',
      title: 'Core Web Vitals (field data)',
      status: 'Not Tested',
      priority: 'Medium',
      evidenceType: 'Unavailable',
      finding: 'Real-user LCP, INP, and CLS metrics require CrUX / PageSpeed Insights integration.',
      recommendation: 'Run PageSpeed Insights to confirm mobile Core Web Vitals pass thresholds.',
    },
    {
      id: 'perf-visibility',
      section: 'SEO Performance',
      title: 'Organic search visibility & rankings',
      status: 'Not Tested',
      priority: 'Medium',
      evidenceType: 'Unavailable',
      finding: 'Actual keyword rankings and organic click volume require Search Console or a rank-tracking API.',
      recommendation: 'Connect Google Search Console to monitor real impressions, CTR, and average position.',
    },
  ];

  return { onPage, offPage, performance };
}
