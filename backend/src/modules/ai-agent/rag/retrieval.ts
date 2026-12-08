import { RowDataPacket } from 'mysql2/promise';
import { getPool } from '../../../database/pool';

export interface RankedDoc {
  id: string;
  sourceType: 'product' | 'policy' | 'faq' | 'blog';
  title: string;
  snippet: string;
  url: string;
  score: number;
}

export function chunkText(text: string, maxChars = 1200, overlap = 150): string[] {
  const clean = text.trim();
  if (!clean) return [];
  if (clean.length <= maxChars) return [clean];

  const chunks: string[] = [];
  let start = 0;
  while (start < clean.length) {
    const end = Math.min(clean.length, start + maxChars);
    chunks.push(clean.slice(start, end));
    if (end >= clean.length) break;
    start = Math.max(0, end - overlap);
  }
  return chunks;
}

/**
 * Reciprocal Rank Fusion (Plan C Section 7.4):
 * RRF score(d) = sum_i 1 / (k + rank_i(d))
 */
export function reciprocalRankFusion(
  rankedLists: Array<Array<{ id: string; doc: Omit<RankedDoc, 'score'> }>>,
  k = 60,
): RankedDoc[] {
  const scores = new Map<string, { doc: Omit<RankedDoc, 'score'>; score: number }>();

  for (const list of rankedLists) {
    list.forEach((item, idx) => {
      const rank = idx + 1;
      const contrib = 1 / (k + rank);
      const prev = scores.get(item.id);
      if (prev) {
        prev.score += contrib;
      } else {
        scores.set(item.id, { doc: item.doc, score: contrib });
      }
    });
  }

  return [...scores.values()]
    .sort((a, b) => b.score - a.score)
    .map((entry) => ({ ...entry.doc, score: Number(entry.score.toFixed(6)) }));
}

export async function embedTextAzure(text: string): Promise<number[] | null> {
  const endpoint = (process.env.AZURE_OPENAI_ENDPOINT || '').replace(/\/+$/, '');
  const apiKey = process.env.AZURE_OPENAI_API_KEY || '';
  const deployment = process.env.AZURE_OPENAI_EMBEDDING_DEPLOYMENT || 'text-embedding-3-small';
  const apiVersion = process.env.AZURE_OPENAI_API_VERSION || '2024-10-21';

  if (!endpoint || !apiKey) return null;

  const res = await fetch(
    `${endpoint}/openai/deployments/${encodeURIComponent(deployment)}/embeddings?api-version=${encodeURIComponent(apiVersion)}`,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'api-key': apiKey },
      body: JSON.stringify({ input: text }),
    },
  );
  if (!res.ok) return null;
  const json = (await res.json()) as { data?: Array<{ embedding: number[] }> };
  return json.data?.[0]?.embedding ?? null;
}

export async function searchQdrantDense(
  vector: number[],
  topK = 5,
): Promise<Array<{ id: string; doc: Omit<RankedDoc, 'score'> }>> {
  const qdrantUrl = (process.env.QDRANT_URL || '').replace(/\/+$/, '');
  if (!qdrantUrl) return [];

  try {
    const res = await fetch(`${qdrantUrl}/collections/cozyarn_public/points/search`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        ...(process.env.QDRANT_API_KEY ? { 'api-key': process.env.QDRANT_API_KEY } : {}),
      },
      body: JSON.stringify({ vector, limit: topK, with_payload: true }),
    });
    if (!res.ok) return [];
    const json = (await res.json()) as {
      result?: Array<{
        id: string | number;
        payload?: {
          entityId?: string;
          sourceType?: RankedDoc['sourceType'];
          title?: string;
          snippet?: string;
          url?: string;
        };
      }>;
    };
    return (json.result ?? []).map((pt) => {
      const p = pt.payload || {};
      const id = p.entityId || String(pt.id);
      return {
        id,
        doc: {
          id,
          sourceType: p.sourceType || 'product',
          title: p.title || '',
          snippet: p.snippet || '',
          url: p.url || '/shop',
        },
      };
    });
  } catch {
    return [];
  }
}

export async function hybridRetrievePublic(query: string, topK = 5): Promise<RankedDoc[]> {
  const like = `%${query.trim()}%`;
  const safeTopK = Math.max(1, Math.min(20, Math.trunc(Number(topK) || 5)));
  const [prodRows] = await getPool().execute<RowDataPacket[]>(
    `SELECT p.id, p.name, p.slug, p.short_desc, c.slug AS category_slug
     FROM products p
     LEFT JOIN categories c ON c.id = p.category_id
     WHERE p.status = 'active' AND (p.name LIKE ? OR p.short_desc LIKE ? OR p.description LIKE ?)
     LIMIT ${safeTopK}`,
    [like, like, like],
  );

  const lexicalList = prodRows.map((r) => {
    const id = `product:${r.id}`;
    return {
      id,
      doc: {
        id,
        sourceType: 'product' as const,
        title: String(r.name),
        snippet: String(r.short_desc || ''),
        url: `/shop/${r.category_slug || 'len-soi'}/${r.slug}`,
      },
    };
  });

  const vector = await embedTextAzure(query);
  const denseList = vector ? await searchQdrantDense(vector, topK) : [];

  if (denseList.length === 0) {
    return lexicalList.map((item, idx) => ({ ...item.doc, score: 1 / (60 + idx + 1) }));
  }

  return reciprocalRankFusion([lexicalList, denseList], 60).slice(0, topK);
}
