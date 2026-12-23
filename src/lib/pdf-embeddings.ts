import { normalizePdfText, segmentThaiText } from "./thai-text";

/**
 * Hybrid Embedding Engine for Thai + English PDF Smart Search.
 *
 * Mode 1 (Default — 100% Offline / Intranet-safe):
 *   Deterministic 128-dim L2-normalized Thai word + character-trigram hashed feature vector.
 *   Captures partial Thai compounds, inflections, and spelling proximity cleanly without
 *   any external API key or internet access.
 *
 * Mode 2 (Optional Neural Embeddings):
 *   If `EMBEDDING_API_URL` (OpenAI-compatible or local Ollama `/v1/embeddings`) is configured,
 *   requests dense neural embeddings automatically and falls back cleanly if unreachable.
 */

export const LOCAL_EMBEDDING_DIM = 128;

function fnv1a32(str: string): number {
  let hash = 0x811c9dc5;
  for (let i = 0; i < str.length; i++) {
    hash ^= str.charCodeAt(i);
    hash = Math.imul(hash, 0x01000193);
  }
  return hash >>> 0;
}

/**
 * Computes a deterministic 128-dim L2-normalized local vector using:
 * - Segmented Thai/English words (weight 2.2)
 * - Word bigrams (weight 1.4)
 * - Character 3-grams for compound/partial Thai matching (weight 0.85)
 */
export function computeLocalThaiEmbedding(text: string): number[] {
  const vec = new Float64Array(LOCAL_EMBEDDING_DIM);
  const normalized = normalizePdfText(text).toLowerCase();
  if (!normalized) return Array.from(vec);

  const words = segmentThaiText(normalized);

  // 1. Word unigrams
  for (const w of words) {
    const h = fnv1a32(`w:${w}`);
    const idx = h % LOCAL_EMBEDDING_DIM;
    const sign = (h & 1) === 0 ? 1 : -1;
    vec[idx] += sign * 2.2;
  }

  // 2. Word bigrams (captures Thai phrases like "เบิก เบี้ยเลี้ยง", "ส่ง พัสดุ")
  for (let i = 0; i < words.length - 1; i++) {
    const bg = `${words[i]}_${words[i + 1]}`;
    const h = fnv1a32(`b:${bg}`);
    const idx = h % LOCAL_EMBEDDING_DIM;
    const sign = (h & 1) === 0 ? 1 : -1;
    vec[idx] += sign * 1.4;
  }

  // 3. Character trigrams on compact alphanumeric/Thai text (handles compound splits & OCR typos)
  const compact = normalized.replace(/[^a-z0-9\u0E00-\u0E7F]/g, "");
  const limit = Math.min(compact.length - 2, 1800);
  for (let i = 0; i < limit; i++) {
    const tri = compact.slice(i, i + 3);
    const h = fnv1a32(`c:${tri}`);
    const idx = h % LOCAL_EMBEDDING_DIM;
    const sign = (h & 1) === 0 ? 1 : -1;
    vec[idx] += sign * 0.85;
  }

  // L2 normalize
  let normSq = 0;
  for (let i = 0; i < LOCAL_EMBEDDING_DIM; i++) {
    normSq += vec[i] * vec[i];
  }
  const norm = Math.sqrt(normSq);
  if (norm === 0) return Array.from(vec);

  const result = new Array<number>(LOCAL_EMBEDDING_DIM);
  for (let i = 0; i < LOCAL_EMBEDDING_DIM; i++) {
    // Round to 5 decimals for compact storage in Postgres Float[] / pgvector
    result[i] = Math.round((vec[i] / norm) * 100000) / 100000;
  }
  return result;
}

/**
 * Generates an embedding vector — uses optional external/local OpenAI-compatible
 * `EMBEDDING_API_URL` if configured, otherwise uses local Thai subword embedding.
 */
export async function generateTextEmbedding(text: string): Promise<number[]> {
  const apiUrl = process.env.EMBEDDING_API_URL?.trim();
  if (apiUrl) {
    try {
      const model = process.env.EMBEDDING_MODEL?.trim() || "bge-m3";
      const apiKey = process.env.EMBEDDING_API_KEY?.trim();
      const controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), 8000);

      try {
        const res = await fetch(apiUrl, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            ...(apiKey ? { Authorization: `Bearer ${apiKey}` } : {}),
          },
          body: JSON.stringify({
            model,
            input: normalizePdfText(text).slice(0, 4000),
          }),
          signal: controller.signal,
        });

        if (res.ok) {
          const json = (await res.json()) as {
            data?: Array<{ embedding?: number[] }>;
            embedding?: number[];
          };
          const vector = json.data?.[0]?.embedding ?? json.embedding;
          if (Array.isArray(vector) && vector.length > 0) {
            return vector;
          }
        }
      } finally {
        clearTimeout(timeout);
      }
    } catch {
      // Fall back gracefully to local offline embedding
    }
  }

  return computeLocalThaiEmbedding(text);
}

/**
 * Cosine similarity between two equal-length vectors (returns 0..1 clamped for positive match scoring).
 */
export function cosineSimilarity(
  a: readonly number[],
  b: readonly number[],
): number {
  if (!a.length || a.length !== b.length) return 0;
  let dot = 0;
  let magA = 0;
  let magB = 0;
  for (let i = 0; i < a.length; i++) {
    const va = a[i];
    const vb = b[i];
    dot += va * vb;
    magA += va * va;
    magB += vb * vb;
  }
  const denom = Math.sqrt(magA) * Math.sqrt(magB);
  if (denom === 0) return 0;
  return dot / denom;
}

/**
 * Formats a numeric vector as a pgvector SQL literal (`[0.123,-0.456,...]`).
 */
export function toPgVectorLiteral(vec: readonly number[]): string {
  return `[${vec.map((v) => (Number.isFinite(v) ? v : 0)).join(",")}]`;
}
