export type AiProviderStatus = 'SUCCESS' | 'UNAVAILABLE' | 'FAILED' | 'RATE_LIMITED';

export interface AiCompletionRequest {
  tenantId: string;
  systemPrompt: string;
  userPrompt: string;
  maxTokens?: number;
}

export interface AiCompletionResult {
  ok: boolean;
  status: AiProviderStatus;
  provider: string;
  model: string;
  content?: any;
  tokensUsed: number;
  durationMs: number;
  errorCategory?: string;
  errorMessage?: string;
}

export type AiProviderExecutor = (req: AiCompletionRequest) => Promise<{
  rawText: string;
  tokensUsed?: number;
  provider?: string;
  model?: string;
}>;

let testProviderOverride: AiProviderExecutor | null = null;
const tenantRequestWindows = new Map<string, { count: number; windowStart: number }>();

export function setTestAiProviderOverride(executor: AiProviderExecutor | null) {
  testProviderOverride = executor;
}

export function resetAiRateLimiter() {
  tenantRequestWindows.clear();
}

export function sanitizeAiString(val: any): string {
  if (val === null || val === undefined) return '';
  return String(val)
    .replace(/<script[\s\S]*?>[\s\S]*?<\/script>/gi, '')
    .replace(/<\/?[a-z][^>]*>/gi, '')
    .replace(/javascript:/gi, '')
    .replace(/on\w+\s*=/gi, '')
    .trim();
}

export function sanitizeAiPayload(obj: any): any {
  if (typeof obj === 'string') return sanitizeAiString(obj);
  if (Array.isArray(obj)) return obj.map(sanitizeAiPayload);
  if (obj && typeof obj === 'object') {
    const out: Record<string, any> = {};
    for (const [k, v] of Object.entries(obj)) {
      out[k] = sanitizeAiPayload(v);
    }
    return out;
  }
  return obj;
}

function checkTenantRateLimit(tenantId: string): boolean {
  const limit = Math.max(1, Number(process.env.AI_RATE_LIMIT_PER_MIN || 30));
  const now = Date.now();
  const entry = tenantRequestWindows.get(tenantId);
  if (!entry || now - entry.windowStart >= 60_000) {
    tenantRequestWindows.set(tenantId, { count: 1, windowStart: now });
    return true;
  }
  if (entry.count >= limit) {
    return false;
  }
  entry.count += 1;
  return true;
}

export function getAiConfig() {
  const nvidiaKey = process.env.NVIDIA_API_KEY || '';
  const explicitKey = process.env.AI_API_KEY || process.env.OPENAI_API_KEY || '';
  const useNvidia = !explicitKey && Boolean(nvidiaKey);
  const apiKey = explicitKey || nvidiaKey;
  const provider = process.env.AI_PROVIDER || (useNvidia ? 'nvidia-nim' : apiKey ? 'openai-compatible' : 'none');
  const model = process.env.AI_MODEL || process.env.NVIDIA_MODEL || (useNvidia ? 'meta/llama-3.1-70b-instruct' : 'gpt-4o-mini');
  const baseUrl = (
    process.env.AI_BASE_URL ||
    (useNvidia ? 'https://integrate.api.nvidia.com/v1' : 'https://api.openai.com/v1')
  ).replace(/\/+$/, '');
  const timeoutMs = Math.max(500, Number(process.env.AI_TIMEOUT_MS || 15000));
  const maxRetries = Math.min(3, Math.max(0, Number(process.env.AI_MAX_RETRIES || 2)));
  const maxTokens = Math.min(4000, Math.max(100, Number(process.env.AI_MAX_TOKENS || 1200)));
  return { apiKey, provider, model, baseUrl, timeoutMs, maxRetries, maxTokens };
}

export async function completeChatText(
  systemPrompt: string,
  userPrompt: string,
  maxTokens = 700
): Promise<{ ok: boolean; text?: string; tokensUsed?: number; provider?: string; model?: string }> {
  const cfg = getAiConfig();
  if (!cfg.apiKey) return { ok: false };
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), cfg.timeoutMs);
  try {
    const res = await fetch(`${cfg.baseUrl}/chat/completions`, {
      method: 'POST',
      signal: controller.signal,
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${cfg.apiKey}`,
      },
      body: JSON.stringify({
        model: cfg.model,
        temperature: 0.3,
        max_tokens: Math.min(cfg.maxTokens, maxTokens),
        messages: [
          { role: 'system', content: systemPrompt },
          { role: 'user', content: userPrompt },
        ],
      }),
    });
    if (!res.ok) return { ok: false };
    const json: any = await res.json();
    const text = json?.choices?.[0]?.message?.content?.trim() || '';
    if (!text) return { ok: false };
    return {
      ok: true,
      text,
      tokensUsed: Number(json?.usage?.total_tokens || 0),
      provider: cfg.provider,
      model: cfg.model,
    };
  } catch {
    return { ok: false };
  } finally {
    clearTimeout(timer);
  }
}

async function callOpenAiCompatible(req: AiCompletionRequest, cfg: ReturnType<typeof getAiConfig>) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), cfg.timeoutMs);
  try {
    const res = await fetch(`${cfg.baseUrl}/chat/completions`, {
      method: 'POST',
      signal: controller.signal,
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${cfg.apiKey}`,
      },
      body: JSON.stringify({
        model: cfg.model,
        temperature: 0.2,
        max_tokens: Math.min(cfg.maxTokens, req.maxTokens || cfg.maxTokens),
        response_format: { type: 'json_object' },
        messages: [
          { role: 'system', content: req.systemPrompt },
          { role: 'user', content: req.userPrompt },
        ],
      }),
    });
    if (!res.ok) {
      const err: any = new Error(`AI provider HTTP ${res.status}`);
      err.httpStatus = res.status;
      throw err;
    }
    const json: any = await res.json();
    const rawText = json?.choices?.[0]?.message?.content || '';
    const tokensUsed = Number(json?.usage?.total_tokens || 0);
    return { rawText, tokensUsed, provider: cfg.provider, model: cfg.model };
  } finally {
    clearTimeout(timer);
  }
}

export async function executeStructuredAiCompletion(req: AiCompletionRequest): Promise<AiCompletionResult> {
  const start = Date.now();
  const cfg = getAiConfig();

  if (!checkTenantRateLimit(req.tenantId)) {
    return {
      ok: false,
      status: 'RATE_LIMITED',
      provider: cfg.provider,
      model: cfg.model,
      tokensUsed: 0,
      durationMs: Date.now() - start,
      errorCategory: 'RATE_LIMITED',
      errorMessage: 'AI request rate limit exceeded for this organization. Please retry shortly.',
    };
  }

  if (!testProviderOverride && !cfg.apiKey) {
    return {
      ok: false,
      status: 'UNAVAILABLE',
      provider: 'none',
      model: 'none',
      tokensUsed: 0,
      durationMs: Date.now() - start,
      errorCategory: 'CREDENTIALS_NOT_CONFIGURED',
      errorMessage: 'External AI provider credentials are not configured on the server.',
    };
  }

  let lastErr: any = null;
  for (let attempt = 0; attempt <= cfg.maxRetries; attempt++) {
    try {
      const execPromise = testProviderOverride
        ? testProviderOverride(req)
        : callOpenAiCompatible(req, cfg);

      let timeoutId: ReturnType<typeof setTimeout> | undefined;
      const timeoutPromise = new Promise<never>((_, reject) => {
        timeoutId = setTimeout(() => {
          const e: any = new Error('AI provider request timed out');
          e.code = 'AI_TIMEOUT';
          reject(e);
        }, cfg.timeoutMs);
      });

      const out = await Promise.race([execPromise, timeoutPromise]).finally(() => {
        if (timeoutId) clearTimeout(timeoutId);
      });
      let parsed: any;
      try {
        parsed = JSON.parse(out.rawText);
      } catch {
        return {
          ok: false,
          status: 'FAILED',
          provider: out.provider || cfg.provider,
          model: out.model || cfg.model,
          tokensUsed: Number(out.tokensUsed || 0),
          durationMs: Date.now() - start,
          errorCategory: 'INVALID_AI_OUTPUT',
          errorMessage: 'AI provider returned malformed non-JSON output.',
        };
      }

      if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
        return {
          ok: false,
          status: 'FAILED',
          provider: out.provider || cfg.provider,
          model: out.model || cfg.model,
          tokensUsed: Number(out.tokensUsed || 0),
          durationMs: Date.now() - start,
          errorCategory: 'INVALID_AI_SCHEMA',
          errorMessage: 'AI provider output did not match expected object schema.',
        };
      }

      return {
        ok: true,
        status: 'SUCCESS',
        provider: out.provider || cfg.provider,
        model: out.model || cfg.model,
        content: sanitizeAiPayload(parsed),
        tokensUsed: Number(out.tokensUsed || 0),
        durationMs: Date.now() - start,
      };
    } catch (err: any) {
      lastErr = err;
      const retryable = err?.httpStatus === 429 || (err?.httpStatus >= 500 && err?.httpStatus < 600) || err?.code === 'ECONNRESET';
      if (retryable && attempt < cfg.maxRetries) {
        await new Promise((r) => setTimeout(r, 50 * (attempt + 1)));
        continue;
      }
      break;
    }
  }

  const isTimeout = lastErr?.code === 'AI_TIMEOUT' || lastErr?.name === 'AbortError';
  const isRate = lastErr?.httpStatus === 429;
  return {
    ok: false,
    status: isRate ? 'RATE_LIMITED' : 'FAILED',
    provider: cfg.provider,
    model: cfg.model,
    tokensUsed: 0,
    durationMs: Date.now() - start,
    errorCategory: isTimeout ? 'PROVIDER_TIMEOUT' : isRate ? 'PROVIDER_RATE_LIMIT' : 'PROVIDER_OUTAGE',
    errorMessage: lastErr?.message || 'AI provider failed.',
  };
}
