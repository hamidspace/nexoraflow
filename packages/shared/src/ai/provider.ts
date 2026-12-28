/**
 * AI provider abstraction.
 *
 * Any OpenAI-compatible endpoint can serve chat and embeddings, so tenants are
 * never locked to one vendor and the platform can route by cost, latency or
 * data-residency policy. When no key is configured the deterministic
 * `ScriptedProvider` is used, keeping the product fully demoable offline.
 */

export type ChatRole = "system" | "user" | "assistant" | "tool";

export type ChatMessage = {
  role: ChatRole;
  content: string;
  name?: string;
};

export type ChatRequest = {
  model: string;
  messages: ChatMessage[];
  temperature?: number;
  maxTokens?: number;
  responseFormat?: "text" | "json";
  /** Abort long generations so a slow provider cannot hold a worker hostage. */
  timeoutMs?: number;
};

export type ChatResponse = {
  content: string;
  model: string;
  usage: { promptTokens: number; completionTokens: number; totalTokens: number };
  latencyMs: number;
  provider: string;
};

export type EmbeddingRequest = { model: string; input: string[] };
export type EmbeddingResponse = { vectors: number[][]; model: string; provider: string };

export interface AiProvider {
  readonly name: string;
  readonly supportsEmbeddings: boolean;
  chat(request: ChatRequest): Promise<ChatResponse>;
  embed(request: EmbeddingRequest): Promise<EmbeddingResponse>;
}

export class ProviderError extends Error {
  constructor(
    message: string,
    readonly provider: string,
    readonly retryable = false,
    readonly status?: number,
  ) {
    super(message);
    this.name = "ProviderError";
  }
}

/** OpenAI / OpenRouter / Groq / vLLM / Ollama: one wire protocol. */
export class OpenAiCompatibleProvider implements AiProvider {
  readonly supportsEmbeddings = true;

  constructor(
    readonly name: string,
    private readonly config: {
      baseUrl: string;
      apiKey: string;
      defaultModel?: string;
      fetchImpl?: typeof fetch;
    },
  ) {}

  private get fetchImpl(): typeof fetch {
    return this.config.fetchImpl ?? fetch;
  }

  async chat(request: ChatRequest): Promise<ChatResponse> {
    const started = Date.now();
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), request.timeoutMs ?? 30_000);

    try {
      const res = await this.fetchImpl(`${this.config.baseUrl}/chat/completions`, {
        method: "POST",
        headers: {
          Authorization: `Bearer ${this.config.apiKey}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          model: request.model || this.config.defaultModel,
          messages: request.messages,
          temperature: request.temperature ?? 0.3,
          max_tokens: request.maxTokens ?? 800,
          ...(request.responseFormat === "json"
            ? { response_format: { type: "json_object" } }
            : {}),
        }),
        signal: controller.signal,
      });

      if (!res.ok) {
        throw new ProviderError(
          `Provider ${this.name} returned ${res.status}`,
          this.name,
          res.status === 429 || res.status >= 500,
          res.status,
        );
      }

      const json = (await res.json()) as {
        model?: string;
        choices?: Array<{ message?: { content?: string } }>;
        usage?: { prompt_tokens?: number; completion_tokens?: number; total_tokens?: number };
      };

      const promptTokens = json.usage?.prompt_tokens ?? 0;
      const completionTokens = json.usage?.completion_tokens ?? 0;

      return {
        content: json.choices?.[0]?.message?.content ?? "",
        model: json.model ?? request.model,
        usage: {
          promptTokens,
          completionTokens,
          totalTokens: json.usage?.total_tokens ?? promptTokens + completionTokens,
        },
        latencyMs: Date.now() - started,
        provider: this.name,
      };
    } catch (error) {
      if (error instanceof ProviderError) throw error;
      throw new ProviderError(
        error instanceof Error ? error.message : "unknown provider failure",
        this.name,
        true,
      );
    } finally {
      clearTimeout(timeout);
    }
  }

  async embed(request: EmbeddingRequest): Promise<EmbeddingResponse> {
    const res = await this.fetchImpl(`${this.config.baseUrl}/embeddings`, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${this.config.apiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ model: request.model, input: request.input }),
    });

    if (!res.ok) {
      throw new ProviderError(`Embedding request failed with ${res.status}`, this.name, true, res.status);
    }

    const json = (await res.json()) as {
      data?: Array<{ embedding: number[] }>;
      model?: string;
    };

    return {
      vectors: (json.data ?? []).map((d) => d.embedding),
      model: json.model ?? request.model,
      provider: this.name,
    };
  }
}

/**
 * Deterministic offline provider. Never claims to be a model: outputs are
 * clearly labelled so a demo can never be mistaken for a real AI answer.
 */
export class ScriptedProvider implements AiProvider {
  readonly name = "scripted-demo";
  readonly supportsEmbeddings = true;

  async chat(request: ChatRequest): Promise<ChatResponse> {
    const lastUser = [...request.messages].reverse().find((m) => m.role === "user");
    const content =
      request.responseFormat === "json"
        ? JSON.stringify({
            demo: true,
            note: "Scripted offline provider - configure a real AI key for live output.",
            echo: lastUser?.content?.slice(0, 240) ?? "",
          })
        : `[demo mode] ${lastUser?.content?.slice(0, 400) ?? ""}`;

    return {
      content,
      model: "scripted-demo",
      usage: { promptTokens: 0, completionTokens: 0, totalTokens: 0 },
      latencyMs: 0,
      provider: this.name,
    };
  }

  async embed(request: EmbeddingRequest): Promise<EmbeddingResponse> {
    // 64-dimension hashed bag of words: enough to exercise the retrieval path
    // without pretending to be a semantic model.
    const vectors = request.input.map((text) => {
      const vec = new Array(64).fill(0);
      for (const token of text.toLowerCase().split(/\W+/).filter(Boolean)) {
        let hash = 0;
        for (let i = 0; i < token.length; i++) hash = (hash * 31 + token.charCodeAt(i)) % 64;
        vec[hash] += 1;
      }
      const norm = Math.sqrt(vec.reduce((sum, v) => sum + v * v, 0)) || 1;
      return vec.map((v) => v / norm);
    });

    return { vectors, model: "hashed-demo", provider: this.name };
  }
}

export type ProviderRegistryOptions = {
  env?: NodeJS.ProcessEnv;
  fetchImpl?: typeof fetch;
};

export function buildProviderRegistry(options: ProviderRegistryOptions = {}): Map<string, AiProvider> {
  const env = options.env ?? process.env;
  const registry = new Map<string, AiProvider>();

  if (env.OPENAI_API_KEY) {
    registry.set(
      "openai",
      new OpenAiCompatibleProvider("openai", {
        baseUrl: env.OPENAI_BASE_URL || "https://api.openai.com/v1",
        apiKey: env.OPENAI_API_KEY,
        fetchImpl: options.fetchImpl,
      }),
    );
  }

  if (env.OPENROUTER_API_KEY) {
    registry.set(
      "openrouter",
      new OpenAiCompatibleProvider("openrouter", {
        baseUrl: "https://openrouter.ai/api/v1",
        apiKey: env.OPENROUTER_API_KEY,
        fetchImpl: options.fetchImpl,
      }),
    );
  }

  if (env.GOOGLE_AI_API_KEY) {
    registry.set(
      "google",
      new OpenAiCompatibleProvider("google", {
        baseUrl: "https://generativelanguage.googleapis.com/v1beta/openai",
        apiKey: env.GOOGLE_AI_API_KEY,
        fetchImpl: options.fetchImpl,
      }),
    );
  }

  if (env.ANTHROPIC_API_KEY) {
    registry.set(
      "anthropic",
      new OpenAiCompatibleProvider("anthropic", {
        baseUrl: env.ANTHROPIC_BASE_URL || "https://api.anthropic.com/v1",
        apiKey: env.ANTHROPIC_API_KEY,
        fetchImpl: options.fetchImpl,
      }),
    );
  }

  registry.set("scripted", new ScriptedProvider());
  return registry;
}

/** Resolve a provider, falling back to the offline implementation. */
export function getProvider(
  preferred: string | undefined,
  registry: Map<string, AiProvider>,
): AiProvider {
  if (preferred && registry.has(preferred)) return registry.get(preferred)!;
  const fallbackOrder = ["openai", "openrouter", "google", "anthropic", "scripted"];
  for (const key of fallbackOrder) {
    const provider = registry.get(key);
    if (provider) return provider;
  }
  return new ScriptedProvider();
}
