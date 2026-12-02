import dns from 'dns';
import https from 'https';
import net from 'net';

export class SsrfBlockedError extends Error {
  readonly code: string;
  constructor(message: string, code = 'SSRF_BLOCKED') {
    super(message);
    this.name = 'SsrfBlockedError';
    this.code = code;
  }
}

const BLOCKED_HOST_SUFFIXES = ['.local', '.internal', '.localhost', '.arpa', '.localdomain'];
const ALLOWED_PORTS = new Set(['', '443', '8443']);
const FORBIDDEN_HEADER_NAMES = new Set([
  'host',
  'cookie',
  'authorization',
  'proxy-authorization',
  'connection',
  'transfer-encoding',
  'content-length',
]);

function ipv4ToInt(ip: string): number {
  const parts = ip.split('.').map((p) => Number(p));
  if (parts.length !== 4 || parts.some((n) => !Number.isInteger(n) || n < 0 || n > 255)) {
    throw new SsrfBlockedError('Invalid IPv4 address');
  }
  return ((parts[0] << 24) | (parts[1] << 16) | (parts[2] << 8) | parts[3]) >>> 0;
}

function isBlockedIpv4Int(n: number): boolean {
  const inCidr = (base: string, maskBits: number) => {
    const baseInt = ipv4ToInt(base);
    const mask = maskBits === 0 ? 0 : (~0 << (32 - maskBits)) >>> 0;
    return (n & mask) === (baseInt & mask);
  };
  return (
    inCidr('0.0.0.0', 8) ||
    inCidr('10.0.0.0', 8) ||
    inCidr('100.64.0.0', 10) ||
    inCidr('127.0.0.0', 8) ||
    inCidr('169.254.0.0', 16) ||
    inCidr('172.16.0.0', 12) ||
    inCidr('192.0.0.0', 24) ||
    inCidr('192.0.2.0', 24) ||
    inCidr('192.168.0.0', 16) ||
    inCidr('198.18.0.0', 15) ||
    inCidr('198.51.100.0', 24) ||
    inCidr('203.0.113.0', 24) ||
    inCidr('224.0.0.0', 4) ||
    inCidr('240.0.0.0', 4)
  );
}

function expandIpv6Hextets(ip: string): number[] | null {
  const zoneIdx = ip.indexOf('%');
  const clean = zoneIdx >= 0 ? ip.slice(0, zoneIdx) : ip;
  const halves = clean.split('::');
  if (halves.length > 2) return null;

  const parseSide = (side: string): number[] | null => {
    if (!side) return [];
    const tokens = side.split(':');
    const out: number[] = [];
    for (let i = 0; i < tokens.length; i++) {
      const tok = tokens[i];
      if (tok.includes('.')) {
        if (i !== tokens.length - 1 || net.isIPv4(tok) === false) return null;
        const v4 = ipv4ToInt(tok);
        out.push((v4 >>> 16) & 0xffff, v4 & 0xffff);
      } else {
        if (!/^[0-9a-fA-F]{1,4}$/.test(tok)) return null;
        out.push(parseInt(tok, 16));
      }
    }
    return out;
  };

  const left = parseSide(halves[0]);
  if (!left) return null;
  if (halves.length === 1) {
    return left.length === 8 ? left : null;
  }
  const right = parseSide(halves[1]);
  if (!right) return null;
  const missing = 8 - (left.length + right.length);
  if (missing < 1) return null;
  return [...left, ...new Array(missing).fill(0), ...right];
}

export function isBlockedIpAddress(rawIp: string): boolean {
  if (!rawIp || typeof rawIp !== 'string') return true;
  const ip = rawIp.trim();
  if (net.isIPv4(ip)) {
    return isBlockedIpv4Int(ipv4ToInt(ip));
  }
  if (!net.isIPv6(ip)) {
    return true;
  }
  const h = expandIpv6Hextets(ip);
  if (!h) return true;

  const isZero = h.every((x) => x === 0);
  const isLoopback = h.slice(0, 7).every((x) => x === 0) && h[7] === 1;
  if (isZero || isLoopback) return true;

  // IPv4-mapped IPv6 (::ffff:0:0/96) or IPv4-compatible (::/96)
  const isV4Mapped = h.slice(0, 5).every((x) => x === 0) && h[5] === 0xffff;
  const isV4Compat = h.slice(0, 6).every((x) => x === 0);
  if (isV4Mapped || isV4Compat) {
    const v4Int = ((h[6] << 16) | h[7]) >>> 0;
    return isBlockedIpv4Int(v4Int);
  }

  // fc00::/7 (Unique Local Addresses)
  if ((h[0] & 0xfe00) === 0xfc00) return true;
  // fe80::/10 (Link-local)
  if ((h[0] & 0xffc0) === 0xfe80) return true;
  // ff00::/8 (Multicast)
  if ((h[0] & 0xff00) === 0xff00) return true;
  // 2001:db8::/32 (Documentation)
  if (h[0] === 0x2001 && h[1] === 0x0db8) return true;

  return false;
}

export function validateWebhookDestinationUrl(rawUrl: string): URL {
  if (!rawUrl || typeof rawUrl !== 'string' || /[\r\n\0]/.test(rawUrl)) {
    throw new SsrfBlockedError('Malformed webhook destination URL', 'INVALID_URL');
  }

  let parsed: URL;
  try {
    parsed = new URL(rawUrl.trim());
  } catch {
    throw new SsrfBlockedError('Malformed webhook destination URL', 'INVALID_URL');
  }

  if (parsed.protocol !== 'https:') {
    throw new SsrfBlockedError('Only HTTPS webhook destinations are permitted', 'HTTPS_REQUIRED');
  }
  if (parsed.username || parsed.password) {
    throw new SsrfBlockedError('Embedded credentials in webhook URL are prohibited', 'CREDENTIALS_PROHIBITED');
  }
  if (parsed.hash) {
    throw new SsrfBlockedError('URL fragments are not permitted in webhook destinations', 'INVALID_URL');
  }
  if (!ALLOWED_PORTS.has(parsed.port)) {
    throw new SsrfBlockedError(`Port ${parsed.port} is not permitted for outbound webhooks`, 'PORT_BLOCKED');
  }

  const host = parsed.hostname.replace(/^\[|\]$/g, '').toLowerCase();
  if (!host || host === 'localhost' || BLOCKED_HOST_SUFFIXES.some((s) => host.endsWith(s))) {
    throw new SsrfBlockedError('Local or internal hostnames are prohibited', 'HOST_BLOCKED');
  }

  if (net.isIP(host)) {
    if (isBlockedIpAddress(host)) {
      throw new SsrfBlockedError('Prohibited IP address range in webhook destination', 'IP_BLOCKED');
    }
  } else if (!host.includes('.')) {
    throw new SsrfBlockedError('Single-label internal hostnames are prohibited', 'HOST_BLOCKED');
  }

  return parsed;
}

export type DnsLookupAllFn = (
  hostname: string,
  options: { all: true }
) => Promise<Array<{ address: string; family: number }>>;

const defaultDnsLookupAll: DnsLookupAllFn = (hostname, options) =>
  dns.promises.lookup(hostname, options);

export async function resolveAndValidateHostname(
  hostname: string,
  dnsLookup: DnsLookupAllFn = defaultDnsLookupAll
): Promise<{ address: string; family: number }> {
  const cleanHost = hostname.replace(/^\[|\]$/g, '');
  if (net.isIP(cleanHost)) {
    if (isBlockedIpAddress(cleanHost)) {
      throw new SsrfBlockedError('Resolved IP address is in a prohibited range', 'IP_BLOCKED');
    }
    return { address: cleanHost, family: net.isIPv6(cleanHost) ? 6 : 4 };
  }

  let records: Array<{ address: string; family: number }>;
  try {
    records = await dnsLookup(cleanHost, { all: true });
  } catch {
    throw new SsrfBlockedError('DNS resolution failed for webhook destination', 'DNS_FAILED');
  }

  if (!Array.isArray(records) || records.length === 0) {
    throw new SsrfBlockedError('DNS resolution returned no addresses', 'DNS_EMPTY');
  }

  for (const rec of records) {
    if (!rec?.address || isBlockedIpAddress(rec.address)) {
      throw new SsrfBlockedError('DNS resolution returned a prohibited IP address', 'IP_BLOCKED');
    }
  }

  return records[0];
}

export function sanitizeOutboundHeaders(headers: Record<string, string>): Record<string, string> {
  const sanitized: Record<string, string> = {};
  for (const [k, v] of Object.entries(headers || {})) {
    if (/[\r\n\0]/.test(k) || /[\r\n\0]/.test(String(v))) {
      throw new SsrfBlockedError('Invalid control characters in webhook header', 'HEADER_INJECTION');
    }
    if (FORBIDDEN_HEADER_NAMES.has(k.toLowerCase())) {
      throw new SsrfBlockedError(`Header "${k}" cannot be overridden`, 'FORBIDDEN_HEADER');
    }
    sanitized[k] = String(v);
  }
  return sanitized;
}

export interface SecureWebhookRequestParams {
  url: string;
  rawBody: Buffer | string;
  headers: Record<string, string>;
  timeoutMs?: number;
  maxResponseBytes?: number;
  dnsLookup?: DnsLookupAllFn;
  requestImpl?: typeof https.request;
}

export interface SecureWebhookResponse {
  statusCode: number;
  durationMs: number;
  resolvedAddress: string;
}

export async function sendSecureWebhookRequest(params: SecureWebhookRequestParams): Promise<SecureWebhookResponse> {
  const parsedUrl = validateWebhookDestinationUrl(params.url);
  const timeoutMs = params.timeoutMs ?? 5000;
  const maxResponseBytes = params.maxResponseBytes ?? 16384;
  const bodyBuf = Buffer.isBuffer(params.rawBody) ? params.rawBody : Buffer.from(params.rawBody, 'utf8');
  const safeHeaders = sanitizeOutboundHeaders(params.headers);
  const dnsLookup = params.dnsLookup ?? defaultDnsLookupAll;
  const requestImpl = params.requestImpl ?? https.request;

  // Pre-validate before socket creation, AND pin/revalidate at socket lookup time to prevent DNS rebinding TOCTOU.
  let pinned = await resolveAndValidateHostname(parsedUrl.hostname, dnsLookup);

  const agent = new https.Agent({
    keepAlive: false,
    lookup: ((hostname: string, _opts: any, cb: any) => {
      resolveAndValidateHostname(hostname, dnsLookup)
        .then((res) => {
          pinned = res;
          cb(null, res.address, res.family);
        })
        .catch((err) => cb(err));
    }) as any,
  });

  const startedAt = performance.now();

  return new Promise<SecureWebhookResponse>((resolve, reject) => {
    const req = requestImpl(
      {
        protocol: 'https:',
        hostname: parsedUrl.hostname,
        port: parsedUrl.port ? Number(parsedUrl.port) : 443,
        path: `${parsedUrl.pathname}${parsedUrl.search}`,
        method: 'POST',
        agent,
        servername: parsedUrl.hostname,
        minVersion: 'TLSv1.2',
        headers: {
          ...safeHeaders,
          'Content-Type': 'application/json; charset=utf-8',
          'Content-Length': String(bodyBuf.length),
          'User-Agent': 'ARSP-CRM-Webhook/1.0',
        },
      },
      (res) => {
        const status = res.statusCode || 0;
        if (status >= 300 && status < 400) {
          req.destroy();
          res.resume();
          return reject(new SsrfBlockedError(`HTTP redirect (${status}) is not allowed`, 'REDIRECT_NOT_ALLOWED'));
        }

        let receivedBytes = 0;
        res.on('data', (chunk: Buffer) => {
          receivedBytes += chunk.length;
          if (receivedBytes > maxResponseBytes) {
            req.destroy();
            res.destroy();
            reject(new SsrfBlockedError('Webhook response exceeded maximum allowed size', 'RESPONSE_TOO_LARGE'));
          }
        });

        res.on('end', () => {
          resolve({
            statusCode: status,
            durationMs: Math.round(performance.now() - startedAt),
            resolvedAddress: pinned.address,
          });
        });

        res.on('error', (err) => reject(err));
      }
    );

    req.setTimeout(timeoutMs, () => {
      req.destroy(new SsrfBlockedError(`Webhook request timed out after ${timeoutMs}ms`, 'REQUEST_TIMEOUT'));
    });

    req.on('error', (err) => reject(err));
    req.write(bodyBuf);
    req.end();
  });
}
