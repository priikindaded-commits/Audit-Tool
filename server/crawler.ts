import * as cheerio from 'cheerio';
import type {
  CompetitorSnapshot,
  CrawledPageData,
  HeadingItem,
  ImageAuditSample,
  LinkCheckResult,
  SubPageSnapshot,
} from '../src/types/audit.js';
import { normalizeInputUrl, safeFetch } from './security.js';

function cleanText(raw: string | undefined | null): string {
  if (!raw) return '';
  return raw.replace(/\s+/g, ' ').trim();
}

function extractSchemaTypes($: cheerio.CheerioAPI): string[] {
  const types = new Set<string>();
  $('script[type="application/ld+json"]').each((_, el) => {
    const content = $(el).text();
    if (!content) return;
    try {
      const parsed = JSON.parse(content);
      const visit = (node: unknown) => {
        if (!node || typeof node !== 'object') return;
        if (Array.isArray(node)) {
          node.forEach(visit);
          return;
        }
        const obj = node as Record<string, unknown>;
        if (typeof obj['@type'] === 'string') {
          types.add(obj['@type']);
        } else if (Array.isArray(obj['@type'])) {
          obj['@type'].forEach((t) => {
            if (typeof t === 'string') types.add(t);
          });
        }
        if (Array.isArray(obj['@graph'])) {
          obj['@graph'].forEach(visit);
        }
      };
      visit(parsed);
    } catch {
      // Malformed JSON-LD block ignored
    }
  });
  return Array.from(types).slice(0, 15);
}

function checkHeadingHierarchy(headings: HeadingItem[]): boolean {
  if (headings.length === 0) return false;
  let prev = 0;
  for (const h of headings) {
    if (prev > 0 && h.level > prev + 1) {
      return false;
    }
    prev = h.level;
  }
  return true;
}

function extractSocialLinks($: cheerio.CheerioAPI): string[] {
  const known = ['linkedin.com', 'twitter.com', 'x.com', 'facebook.com', 'instagram.com', 'youtube.com', 'github.com', 'tiktok.com'];
  const found = new Set<string>();
  $('a[href]').each((_, el) => {
    const href = ($(el).attr('href') || '').toLowerCase();
    for (const domain of known) {
      if (href.includes(domain)) {
        found.add(domain);
      }
    }
  });
  return Array.from(found);
}

function isCleanSlug(pathname: string): boolean {
  if (!pathname || pathname === '/') return true;
  if (pathname.length > 100) return false;
  if (/[A-Z]/.test(pathname)) return false;
  if (/_/.test(pathname)) return false;
  if (/\?/.test(pathname)) return false;
  return /^[a-z0-9\-/\.]+$/.test(pathname);
}

export interface CrawlOutput {
  page: CrawledPageData;
  subPages: SubPageSnapshot[];
  warnings: string[];
  limitations: string[];
}

export async function crawlWebsite(
  rawUrl: string,
  onProgress?: (stage: string, detail: string, progress: number) => void,
): Promise<CrawlOutput> {
  const normalized = normalizeInputUrl(rawUrl);
  const warnings: string[] = [];
  const limitations: string[] = [
    'Core Web Vitals field data (LCP, INP, CLS) requires Google CrUX / PageSpeed Insights API and is marked Not Tested.',
    'Off-page backlink count, referring domains, and domain authority require a third-party link index API and are not fabricated.',
    'JavaScript-rendered single-page apps may hide dynamically injected text from standard HTTP HTML fetching.',
  ];

  onProgress?.('fetch', `Fetching ${normalized.toString()}`, 15);
  const mainRes = await safeFetch(normalized.toString(), { timeoutMs: 14000 });
  const finalParsed = new URL(mainRes.finalUrl);
  const origin = finalParsed.origin;
  const contentType = (mainRes.headers.get('content-type') || '').toLowerCase();

  if (mainRes.status >= 400) {
    warnings.push(`The server responded with HTTP status ${mainRes.status}. Content analysis is limited to the returned response body.`);
  }
  if (contentType && !contentType.includes('text/html') && !contentType.includes('application/xhtml')) {
    warnings.push(`Unexpected Content-Type header: "${contentType}". Expected HTML document.`);
  }

  // Check HTTP -> HTTPS redirect if final URL is HTTPS
  let httpRedirectsToHttps: boolean | null = null;
  if (finalParsed.protocol === 'https:') {
    try {
      const httpProbe = await safeFetch(`http://${finalParsed.hostname}${finalParsed.pathname}`, {
        method: 'HEAD',
        timeoutMs: 6000,
      });
      httpRedirectsToHttps = httpProbe.finalUrl.startsWith('https://');
    } catch {
      httpRedirectsToHttps = null;
    }
  } else {
    httpRedirectsToHttps = false;
  }

  onProgress?.('parse', 'Parsing HTML metadata, headings, links, and schema markup', 30);
  const $ = cheerio.load(mainRes.bodyText || '');

  const title = cleanText($('title').first().text());
  const metaDescription = cleanText(
    $('meta[name="description" i]').first().attr('content') ||
      $('meta[property="og:description" i]').first().attr('content'),
  );
  const canonicalRaw = cleanText($('link[rel="canonical" i]').first().attr('href'));
  let canonical = canonicalRaw;
  if (canonicalRaw) {
    try {
      canonical = new URL(canonicalRaw, mainRes.finalUrl).toString();
    } catch {
      canonical = canonicalRaw;
    }
  }

  const canonicalClean = canonical.replace(/\/$/, '').toLowerCase();
  const finalClean = mainRes.finalUrl.replace(/\/$/, '').toLowerCase();
  const canonicalMatchesFinal = Boolean(canonical && canonicalClean === finalClean);

  const metaRobots = cleanText($('meta[name="robots" i]').first().attr('content')).toLowerCase();
  const xRobotsTag = cleanText(mainRes.headers.get('x-robots-tag')).toLowerCase();
  const hasNoIndex = metaRobots.includes('noindex') || xRobotsTag.includes('noindex');

  const viewport = cleanText($('meta[name="viewport" i]').first().attr('content'));
  const hasMobileViewport = viewport.toLowerCase().includes('width=device-width');
  const language = cleanText($('html').attr('lang'));
  const charset =
    cleanText($('meta[charset]').attr('charset')) ||
    (contentType.match(/charset=([^\s;]+)/i)?.[1] ?? '');

  // Headings
  const headings: HeadingItem[] = [];
  $('h1, h2, h3, h4, h5, h6').each((_, el) => {
    const tag = el.tagName?.toLowerCase() || '';
    const level = parseInt(tag.replace('h', ''), 10);
    const text = cleanText($(el).text());
    if (text && level >= 1 && level <= 6) {
      headings.push({ level, text: text.slice(0, 140) });
    }
  });
  const h1Count = headings.filter((h) => h.level === 1).length;
  const h2Count = headings.filter((h) => h.level === 2).length;
  const h3Count = headings.filter((h) => h.level === 3).length;
  const questionHeadingCount = headings.filter((h) =>
    /\?$/.test(h.text) || /^(what|how|why|when|where|who|which|can|does|is|are|should|do)\b/i.test(h.text),
  ).length;
  const headingHierarchyValid = checkHeadingHierarchy(headings);

  // Images
  const imagesSample: ImageAuditSample[] = [];
  let imagesTotal = 0;
  let imagesMissingAlt = 0;
  $('img').each((_, el) => {
    imagesTotal++;
    const rawSrc = cleanText($(el).attr('src') || $(el).attr('data-src'));
    const altAttr = $(el).attr('alt');
    const altText = altAttr === undefined ? '' : cleanText(altAttr);
    const hasAlt = altAttr !== undefined && altText.length > 0;
    if (!hasAlt) imagesMissingAlt++;
    if (imagesSample.length < 10 && rawSrc) {
      imagesSample.push({ src: rawSrc.slice(0, 180), alt: altText.slice(0, 100), hasAlt });
    }
  });

  // Links
  const internalLinkMap = new Map<string, string>();
  let internalLinksCount = 0;
  let externalLinksCount = 0;
  $('a[href]').each((_, el) => {
    const rawHref = cleanText($(el).attr('href'));
    if (!rawHref || rawHref.startsWith('#') || /^(mailto:|tel:|javascript:)/i.test(rawHref)) return;
    try {
      const resolved = new URL(rawHref, mainRes.finalUrl);
      if (resolved.protocol !== 'http:' && resolved.protocol !== 'https:') return;
      resolved.hash = '';
      if (resolved.hostname.toLowerCase() === finalParsed.hostname.toLowerCase()) {
        internalLinksCount++;
        const cleanUrl = resolved.toString();
        if (cleanUrl !== mainRes.finalUrl && !internalLinkMap.has(cleanUrl)) {
          internalLinkMap.set(cleanUrl, cleanText($(el).text()).slice(0, 60) || resolved.pathname);
        }
      } else {
        externalLinksCount++;
      }
    } catch {
      // Skip invalid URLs
    }
  });

  // Schema & social cards
  const schemaTypes = extractSchemaTypes($);
  const hasSchema = schemaTypes.length > 0;
  const openGraph = {
    title: cleanText($('meta[property="og:title" i]').attr('content')),
    description: cleanText($('meta[property="og:description" i]').attr('content')),
    image: cleanText($('meta[property="og:image" i]').attr('content')),
    type: cleanText($('meta[property="og:type" i]').attr('content')),
  };
  const twitterCard = cleanText($('meta[name="twitter:card" i]').attr('content'));

  // Author, dates, FAQ signals
  const authorSignals: string[] = [];
  const metaAuthor = cleanText($('meta[name="author" i]').attr('content'));
  if (metaAuthor) authorSignals.push(`meta author: ${metaAuthor}`);
  if ($('[rel="author"], .author, [itemprop="author"]').length > 0) {
    authorSignals.push('Author markup/byline detected');
  }

  const dateSignals: string[] = [];
  const pubMeta =
    cleanText($('meta[property="article:published_time" i]').attr('content')) ||
    cleanText($('meta[property="article:modified_time" i]').attr('content')) ||
    cleanText($('time[datetime]').first().attr('datetime'));
  if (pubMeta) dateSignals.push(pubMeta.slice(0, 40));

  const hasFaqStructure =
    schemaTypes.some((t) => t.toLowerCase().includes('faq')) ||
    $('[itemtype*="FAQPage" i]').length > 0 ||
    questionHeadingCount >= 2;

  const socialLinksFound = extractSocialLinks($);

  // Clean main content text for word count & Gemini analysis
  const $content = cheerio.load(mainRes.bodyText || '');
  $content('script, style, noscript, svg, iframe, template').remove();
  const paragraphCount = $content('p').filter((_, el) => cleanText($content(el).text()).length > 25).length;
  const fullBodyText = cleanText($content('body').text());
  const words = fullBodyText ? fullBodyText.split(/\s+/).filter(Boolean) : [];
  const wordCount = words.length;
  const readingMinutes = Math.max(1, Math.round(wordCount / 220));
  const textExcerpt = fullBodyText.slice(0, 4800);

  if (wordCount < 60) {
    warnings.push(
      'Very little readable text was found in the raw HTML response. If this website relies heavily on client-side JavaScript rendering, on-page content metrics may undercount rendered text.',
    );
  }

  // Robots.txt & sitemap.xml
  onProgress?.('crawlability', 'Checking robots.txt and sitemap.xml availability', 45);
  const robotsTxtUrl = `${origin}/robots.txt`;
  let robotsTxtFound = false;
  let robotsTxtBlocksRoot = false;
  let robotsTxtReferencesSitemap = false;
  let sitemapCandidateUrl = `${origin}/sitemap.xml`;

  try {
    const robotsRes = await safeFetch(robotsTxtUrl, { timeoutMs: 7000, maxBytes: 120 * 1024, accept: 'text/plain,*/*' });
    if (robotsRes.status >= 200 && robotsRes.status < 300 && robotsRes.bodyText.length > 0) {
      robotsTxtFound = true;
      const lines = robotsRes.bodyText.split(/\r?\n/);
      let inWildcardAgent = false;
      for (const line of lines) {
        const stripped = line.split('#')[0].trim();
        if (!stripped) continue;
        const lower = stripped.toLowerCase();
        if (lower.startsWith('user-agent:')) {
          const val = stripped.slice(11).trim();
          inWildcardAgent = val === '*';
        } else if (inWildcardAgent && /^disallow:\s*\/\s*$/i.test(stripped)) {
          robotsTxtBlocksRoot = true;
        } else if (lower.startsWith('sitemap:')) {
          robotsTxtReferencesSitemap = true;
          const smUrl = stripped.slice(8).trim();
          if (/^https?:\/\//i.test(smUrl)) {
            sitemapCandidateUrl = smUrl;
          }
        }
      }
    }
  } catch {
    robotsTxtFound = false;
  }

  let sitemapFound = false;
  let sitemapUrl = sitemapCandidateUrl;
  try {
    const smRes = await safeFetch(sitemapCandidateUrl, { timeoutMs: 7000, maxBytes: 250 * 1024, accept: 'application/xml,text/xml,*/*' });
    const smType = (smRes.headers.get('content-type') || '').toLowerCase();
    const smLooksXml =
      smType.includes('xml') ||
      smRes.bodyText.includes('<urlset') ||
      smRes.bodyText.includes('<sitemapindex');
    if (smRes.status >= 200 && smRes.status < 300 && smLooksXml) {
      sitemapFound = true;
      sitemapUrl = smRes.finalUrl;
    }
  } catch {
    sitemapFound = false;
  }

  // Test up to 8 sampled internal links for broken status
  onProgress?.('links', 'Testing sampled internal links for errors', 60);
  const sampledLinks = Array.from(internalLinkMap.entries()).slice(0, 8);
  const brokenLinksChecked: LinkCheckResult[] = await Promise.all(
    sampledLinks.map(async ([url, anchorText]) => {
      try {
        let res = await safeFetch(url, { method: 'HEAD', timeoutMs: 6000 });
        if (res.status === 405 || res.status === 403) {
          res = await safeFetch(url, { method: 'GET', timeoutMs: 6000, maxBytes: 64 * 1024 });
        }
        return {
          url,
          anchorText,
          status: res.status,
          ok: res.status >= 200 && res.status < 400,
        };
      } catch (err) {
        return {
          url,
          anchorText,
          status: null,
          ok: false,
          error: err instanceof Error ? err.message : 'Request failed',
        };
      }
    }),
  );
  const brokenLinksFound = brokenLinksChecked.filter((l) => !l.ok).length;

  // Crawl up to 3 internal HTML pages to check duplicate titles & meta descriptions
  const subPages: SubPageSnapshot[] = [
    {
      url: mainRes.finalUrl,
      status: mainRes.status,
      title,
      metaDescription,
      h1Count,
    },
  ];
  const candidateSubPages = Array.from(internalLinkMap.keys())
    .filter((u) => !/\.(pdf|jpg|jpeg|png|gif|svg|webp|zip|css|js|xml|json)$/i.test(u))
    .slice(0, 3);

  await Promise.all(
    candidateSubPages.map(async (subUrl) => {
      try {
        const res = await safeFetch(subUrl, { timeoutMs: 7000, maxBytes: 512 * 1024 });
        const ct = (res.headers.get('content-type') || '').toLowerCase();
        if (!ct.includes('html')) return;
        const $$ = cheerio.load(res.bodyText || '');
        subPages.push({
          url: res.finalUrl,
          status: res.status,
          title: cleanText($$('title').first().text()),
          metaDescription: cleanText($$('meta[name="description" i]').first().attr('content')),
          h1Count: $$('h1').length,
        });
      } catch {
        // Ignore unreachable secondary page
      }
    }),
  );

  // Detect duplicate titles & meta descriptions across crawled pages
  const titleCounts = new Map<string, number>();
  const descCounts = new Map<string, number>();
  for (const sp of subPages) {
    if (sp.title) {
      const k = sp.title.toLowerCase();
      titleCounts.set(k, (titleCounts.get(k) || 0) + 1);
    }
    if (sp.metaDescription) {
      const k = sp.metaDescription.toLowerCase();
      descCounts.set(k, (descCounts.get(k) || 0) + 1);
    }
  }
  const duplicateTitlesCount = Array.from(titleCounts.values()).filter((c) => c > 1).length;
  const duplicateMetaDescriptionsCount = Array.from(descCounts.values()).filter((c) => c > 1).length;

  const urlPathSegments = finalParsed.pathname.split('/').filter(Boolean);

  return {
    page: {
      requestedUrl: rawUrl,
      finalUrl: mainRes.finalUrl,
      hostname: finalParsed.hostname,
      httpStatus: mainRes.status,
      redirectChain: mainRes.redirectChain,
      responseTimeMs: mainRes.elapsedMs,
      httpsEnabled: finalParsed.protocol === 'https:',
      httpRedirectsToHttps,
      contentType: mainRes.headers.get('content-type') || 'unknown',
      contentLengthBytes: mainRes.byteLength,
      title,
      titleLength: title.length,
      metaDescription,
      metaDescriptionLength: metaDescription.length,
      canonical,
      canonicalMatchesFinal,
      metaRobots: metaRobots || 'Not specified',
      xRobotsTag: xRobotsTag || 'Not specified',
      isIndexable: mainRes.status >= 200 && mainRes.status < 300 && !hasNoIndex && !robotsTxtBlocksRoot,
      viewport,
      hasMobileViewport,
      language,
      charset,
      h1Count,
      h2Count,
      h3Count,
      headings: headings.slice(0, 30),
      headingHierarchyValid,
      wordCount,
      readingMinutes,
      paragraphCount,
      imagesTotal,
      imagesMissingAlt,
      imagesSample,
      internalLinksCount,
      externalLinksCount,
      brokenLinksChecked,
      brokenLinksFound,
      hasSchema,
      schemaTypes,
      openGraph,
      twitterCard,
      sitemapFound,
      sitemapUrl,
      robotsTxtFound,
      robotsTxtUrl,
      robotsTxtBlocksRoot,
      robotsTxtReferencesSitemap,
      authorSignals,
      dateSignals,
      hasFaqStructure,
      questionHeadingCount,
      socialLinksFound,
      urlPathDepth: urlPathSegments.length,
      urlHasCleanSlug: isCleanSlug(finalParsed.pathname),
      duplicateTitlesCount,
      duplicateMetaDescriptionsCount,
      textExcerpt,
    },
    subPages,
    warnings,
    limitations,
  };
}

export async function crawlCompetitor(rawUrl: string): Promise<CompetitorSnapshot> {
  const normalized = normalizeInputUrl(rawUrl);
  const base: CompetitorSnapshot = {
    url: normalized.toString(),
    hostname: normalized.hostname,
    reachable: false,
    title: '',
    metaDescription: '',
    h1Count: 0,
    h2Count: 0,
    wordCount: 0,
    internalLinksCount: 0,
    externalLinksCount: 0,
    imagesTotal: 0,
    imagesMissingAlt: 0,
    hasSchema: false,
    schemaTypes: [],
    httpsEnabled: normalized.protocol === 'https:',
    hasMobileViewport: false,
    sitemapFound: false,
    robotsTxtFound: false,
    headings: [],
    positioningSummary: '',
    keywordThemes: [],
    contentGaps: [],
  };

  try {
    const res = await safeFetch(normalized.toString(), { timeoutMs: 10000, maxBytes: 1.5 * 1024 * 1024 });
    const parsed = new URL(res.finalUrl);
    const $ = cheerio.load(res.bodyText || '');

    const headings: string[] = [];
    $('h1, h2').each((_, el) => {
      const t = cleanText($(el).text());
      if (t && headings.length < 10) headings.push(t.slice(0, 120));
    });

    let imagesTotal = 0;
    let imagesMissingAlt = 0;
    $('img').each((_, el) => {
      imagesTotal++;
      const alt = $(el).attr('alt');
      if (alt === undefined || cleanText(alt).length === 0) imagesMissingAlt++;
    });

    let internalLinksCount = 0;
    let externalLinksCount = 0;
    $('a[href]').each((_, el) => {
      const href = cleanText($(el).attr('href'));
      if (!href || href.startsWith('#') || /^(mailto:|tel:|javascript:)/i.test(href)) return;
      try {
        const u = new URL(href, res.finalUrl);
        if (u.protocol !== 'http:' && u.protocol !== 'https:') return;
        if (u.hostname.toLowerCase() === parsed.hostname.toLowerCase()) internalLinksCount++;
        else externalLinksCount++;
      } catch {
        // ignore
      }
    });

    const schemaTypes = extractSchemaTypes($);
    const $body = cheerio.load(res.bodyText || '');
    $body('script, style, noscript, svg').remove();
    const wordCount = cleanText($body('body').text()).split(/\s+/).filter(Boolean).length;

    const [robotsOk, sitemapOk] = await Promise.all([
      safeFetch(`${parsed.origin}/robots.txt`, { method: 'HEAD', timeoutMs: 4500 })
        .then((r) => r.status >= 200 && r.status < 300)
        .catch(() => false),
      safeFetch(`${parsed.origin}/sitemap.xml`, { method: 'HEAD', timeoutMs: 4500 })
        .then((r) => r.status >= 200 && r.status < 300)
        .catch(() => false),
    ]);

    return {
      ...base,
      url: res.finalUrl,
      hostname: parsed.hostname,
      reachable: res.status >= 200 && res.status < 400,
      error: res.status >= 400 ? `HTTP ${res.status}` : undefined,
      title: cleanText($('title').first().text()),
      metaDescription: cleanText($('meta[name="description" i]').first().attr('content')),
      h1Count: $('h1').length,
      h2Count: $('h2').length,
      wordCount,
      internalLinksCount,
      externalLinksCount,
      imagesTotal,
      imagesMissingAlt,
      hasSchema: schemaTypes.length > 0,
      schemaTypes,
      httpsEnabled: parsed.protocol === 'https:',
      hasMobileViewport: cleanText($('meta[name="viewport" i]').attr('content')).toLowerCase().includes('width=device-width'),
      sitemapFound: sitemapOk,
      robotsTxtFound: robotsOk,
      headings,
    };
  } catch (err) {
    return {
      ...base,
      reachable: false,
      error: err instanceof Error ? err.message : 'Unable to reach competitor URL.',
    };
  }
}
