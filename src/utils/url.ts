export interface UrlValidationResult {
  valid: boolean;
  normalized: string;
  error?: string;
}

export function validateWebsiteUrl(raw: string): UrlValidationResult {
  const trimmed = raw.trim();
  if (!trimmed) {
    return { valid: false, normalized: '', error: 'Please enter a website URL.' };
  }

  const withScheme = /^https?:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`;
  let parsed: URL;
  try {
    parsed = new URL(withScheme);
  } catch {
    return {
      valid: false,
      normalized: '',
      error: 'Enter a valid HTTP or HTTPS website address (for example, example.com).',
    };
  }

  if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
    return {
      valid: false,
      normalized: '',
      error: 'Only HTTP and HTTPS addresses are supported.',
    };
  }

  const host = parsed.hostname.toLowerCase();
  if (!host || !host.includes('.') || host === 'localhost' || host.endsWith('.local')) {
    return {
      valid: false,
      normalized: '',
      error: 'Please enter a publicly accessible domain name (for example, https://example.com).',
    };
  }

  return {
    valid: true,
    normalized: parsed.toString(),
  };
}

export function safeExternalHref(raw: string): string {
  try {
    const u = new URL(raw);
    if (u.protocol === 'http:' || u.protocol === 'https:') {
      return u.toString();
    }
  } catch {
    // ignore
  }
  return '#';
}
