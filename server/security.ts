import dns from 'node:dns/promises';
import net from 'node:net';

const ALLOWED_PORTS = new Set(['', '80', '443']);
const MAX_REDIRECTS = 5;
const DEFAULT_TIMEOUT_MS = 12000;
const MAX_BODY_BYTES = 3 * 1024 * 1024; // 3 MB

function isPrivateIpv4(ip: string): boolean {
  const parts = ip.split('.').map(Number);
  if (parts.length !== 4 || parts.some((n) => Number.isNaN(n) || n < 0 || n > 255)) {
    return true;
  }
  const [a, b] = parts;
  if (a === 0) return true; // 0.0.0.0/8
  if (a === 10) return true; // 10.0.0.0/8
  if (a === 100 && b >= 64 && b <= 127) return true; // 100.64.0.0/10 CGNAT
  if (a === 127) return true; // 127.0.0.0/8 loopback
  if (a === 169 && b === 254) return true; // 169.254.0.0/16 link-local / cloud metadata
  if (a === 172 && b >= 16 && b <= 31) return true; // 172.16.0.0/12
  if (a === 192 && b === 168) return true; // 192.168.0.0/16
  if (a === 192 && b === 0 && parts[2] === 2) return true; // TEST-NET-1
  if (a === 198 && (b === 18 || b === 19)) return true; // benchmark
  if (a === 198 && b === 51 && parts[2] === 100) return true; // TEST-NET-2
  if (a === 203 && b === 0 && parts[2] === 113) return true; // TEST-NET-3
  if (a >= 224) return true; // multicast & reserved
  return false;
}

function isPrivateIpv6(ip: string): boolean {
  const normalized = ip.toLowerCase().split('%')[0];
  if (normalized === '::' || normalized === '::1') return true;
  // IPv4-mapped IPv6 (e.g., ::ffff:127.0.0.1)
  if (normalized.startsWith('::ffff:')) {
    const mapped = normalized.slice(7);
    if (net.isIPv4(mapped)) {
      return isPrivateIpv4(mapped);
    }
    return true;
  }
  // fc00::/7 Unique Local Address
  if (normalized.startsWith('fc') || normalized.startsWith('fd')) return true;
  // fe80::/10 Link-Local
  if (/^fe[89ab]/.test(normalized)) return true;
  // ff00::/8 Multicast
  if (normalized.startsWith('ff')) return true;
  return false;
}

export function isBlockedIp(ip: string): boolean {
  const version = net.isIP(ip);
  if (version === 4) return isPrivateIpv4(ip);
  if (version === 6) return isPrivateIpv6(ip);
  return true;
}

export function normalizeInputUrl(raw: string): URL {
  const trimmed = raw.trim();
  if (!trimmed) {
    throw new Error('Please enter a website URL.');
  }
  const withScheme = /^https?:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`;
  let parsed: URL;
  try {
    parsed = new URL(withScheme);
  } catch {
    throw new Error('Please enter a valid HTTP or HTTPS website address.');
  }

  if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
    throw new Error('Only HTTP and HTTPS website addresses are supported.');
  }
  if (parsed.username || parsed.password) {
    throw new Error('URLs containing embedded credentials are not allowed.');
  }
  if (!ALLOWED_PORTS.has(parsed.port)) {
    throw new Error('Only standard HTTP (80) and HTTPS (443) ports are allowed.');
  }
  const host = parsed.hostname.toLowerCase();
  if (
    !host ||
    host === 'localhost' ||
    host.endsWith('.localhost') ||
    host.endsWith('.local') ||
    host.endsWith('.internal') ||
    host.includes('metadata.google')
  ) {
    throw new Error('Local or internal hostnames cannot be audited.');
  }
  // Strip hash fragment
  parsed.hash = '';
  return parsed;
}

export async function assertSafeExternalUrl(url: URL): Promise<void> {
  if (url.protocol !== 'http:' && url.protocol !== 'https:') {
    throw new Error('Blocked unsupported URL protocol.');
  }
  if (url.username || url.password) {
    throw new Error('Blocked URL with embedded credentials.');
  }
  if (!ALLOWED_PORTS.has(url.port)) {
    throw new Error('Blocked non-standard port.');
  }
  const hostname = url.hostname.toLowerCase();
  if (
    hostname === 'localhost' ||
    hostname.endsWith('.localhost') ||
    hostname.endsWith('.local') ||
    hostname.endsWith('.internal') ||
    hostname === 'metadata.google.internal'
  ) {
    throw new Error('Blocked private or internal hostname.');
  }

  // If IP literal, check directly
  if (net.isIP(hostname) !== 0) {
    if (isBlockedIp(hostname)) {
      throw new Error('Blocked private, loopback, or reserved IP address.');
    }
    return;
  }

  let records: Array<{ address: string; family: number }>;
  try {
    records = await dns.lookup(hostname, { all: true, verbatim: true });
  } catch {
    throw new Error(`Could not resolve hostname "${hostname}". Verify the domain exists and is publicly reachable.`);
  }

  if (!records || records.length === 0) {
    throw new Error(`Hostname "${hostname}" did not resolve to any IP address.`);
  }

  for (const record of records) {
    if (isBlockedIp(record.address)) {
      throw new Error(`Blocked destination "${hostname}" because it resolves to a restricted network address.`);
    }
  }
}

export interface SafeFetchResult {
  finalUrl: string;
  redirectChain: string[];
  status: number;
  headers: Headers;
  bodyText: string;
  byteLength: number;
  elapsedMs: number;
}

async function readBodyLimited(response: Response, maxBytes: number): Promise<{ text: string; byteLength: number }> {
  const reader = response.body?.getReader();
  if (!reader) {
    const text = await response.text();
    const byteLength = Buffer.byteLength(text, 'utf8');
    return { text: text.slice(0, maxBytes), byteLength };
  }

  const chunks: Uint8Array[] = [];
  let total = 0;
  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    if (value) {
      total += value.byteLength;
      if (total > maxBytes) {
        const remaining = maxBytes - (total - value.byteLength);
        if (remaining > 0) {
          chunks.push(value.slice(0, remaining));
        }
        await reader.cancel();
        break;
      }
      chunks.push(value);
    }
  }

  const merged = Buffer.concat(chunks.map((c) => Buffer.from(c)));
  return { text: merged.toString('utf8'), byteLength: total };
}

export async function safeFetch(
  initialUrl: string,
  options: {
    method?: 'GET' | 'HEAD';
    timeoutMs?: number;
    maxBytes?: number;
    accept?: string;
  } = {},
): Promise<SafeFetchResult> {
  const timeoutMs = options.timeoutMs ?? DEFAULT_TIMEOUT_MS;
  const maxBytes = options.maxBytes ?? MAX_BODY_BYTES;
  const method = options.method ?? 'GET';
  const start = Date.now();

  let currentUrl = normalizeInputUrl(initialUrl);
  const redirectChain: string[] = [];

  for (let hop = 0; hop <= MAX_REDIRECTS; hop++) {
    await assertSafeExternalUrl(currentUrl);

    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeoutMs);

    try {
      const response = await fetch(currentUrl.toString(), {
        method,
        redirect: 'manual',
        signal: controller.signal,
        headers: {
          'User-Agent': 'MarketMindAI-AuditBot/1.0 (+https://marketmind.local; SEO Diagnostic Tool)',
          Accept: options.accept ?? 'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8',
          'Accept-Language': 'en-US,en;q=0.9',
        },
      });

      if (response.status >= 300 && response.status < 400) {
        const location = response.headers.get('location');
        if (!location) {
          return {
            finalUrl: currentUrl.toString(),
            redirectChain,
            status: response.status,
            headers: response.headers,
            bodyText: '',
            byteLength: 0,
            elapsedMs: Date.now() - start,
          };
        }
        if (hop === MAX_REDIRECTS) {
          throw new Error('Too many redirects (exceeded 5 redirects).');
        }
        redirectChain.push(currentUrl.toString());
        const nextUrl = new URL(location, currentUrl);
        if (nextUrl.protocol !== 'http:' && nextUrl.protocol !== 'https:') {
          throw new Error('Redirect targeted an unsupported protocol.');
        }
        currentUrl = nextUrl;
        continue;
      }

      if (method === 'HEAD') {
        const contentLenHeader = response.headers.get('content-length');
        return {
          finalUrl: currentUrl.toString(),
          redirectChain,
          status: response.status,
          headers: response.headers,
          bodyText: '',
          byteLength: contentLenHeader ? parseInt(contentLenHeader, 10) || 0 : 0,
          elapsedMs: Date.now() - start,
        };
      }

      const { text, byteLength } = await readBodyLimited(response, maxBytes);
      return {
        finalUrl: currentUrl.toString(),
        redirectChain,
        status: response.status,
        headers: response.headers,
        bodyText: text,
        byteLength,
        elapsedMs: Date.now() - start,
      };
    } catch (err) {
      if (err instanceof Error && err.name === 'AbortError') {
        throw new Error(`Request to ${currentUrl.hostname} timed out after ${Math.round(timeoutMs / 1000)}s.`);
      }
      throw err;
    } finally {
      clearTimeout(timer);
    }
  }

  throw new Error('Failed to complete website request.');
}
