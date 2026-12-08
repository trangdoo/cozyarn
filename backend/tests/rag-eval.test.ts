import { computeMrrAtK, computeRecallAtK } from '../src/modules/ai-agent/evaluation/metrics';
import { chunkText, reciprocalRankFusion } from '../src/modules/ai-agent/rag/retrieval';

describe('RAG Hybrid RRF, Chunking & Evaluation Metrics (P10)', () => {
  it('fuses lexical and dense ranked lists via RRF and promotes consensus docs', () => {
    const lexical = [
      { id: 'docA', doc: { id: 'docA', sourceType: 'product' as const, title: 'A', snippet: '', url: '/a' } },
      { id: 'docB', doc: { id: 'docB', sourceType: 'product' as const, title: 'B', snippet: '', url: '/b' } },
    ];
    const dense = [
      { id: 'docB', doc: { id: 'docB', sourceType: 'product' as const, title: 'B', snippet: '', url: '/b' } },
      { id: 'docC', doc: { id: 'docC', sourceType: 'product' as const, title: 'C', snippet: '', url: '/c' } },
    ];

    const fused = reciprocalRankFusion([lexical, dense], 60);
    expect(fused[0].id).toBe('docB');
    expect(fused.map((d) => d.id)).toEqual(['docB', 'docA', 'docC']);
  });

  it('splits long text into overlapping chunks cleanly', () => {
    const longText = 'A'.repeat(2500);
    const chunks = chunkText(longText, 1000, 100);
    expect(chunks.length).toBeGreaterThanOrEqual(3);
    expect(chunks[0].length).toBe(1000);
  });

  it('computes Recall@5 and MRR@5 accurately', () => {
    expect(computeRecallAtK(['d1', 'd2', 'd3', 'd4', 'd5'], ['d2', 'd5'], 5)).toBe(1);
    expect(computeRecallAtK(['d1', 'd2', 'd3', 'd4', 'd5'], ['d2', 'd9'], 5)).toBe(0.5);
    expect(computeMrrAtK(['d1', 'd2', 'd3'], ['d2'], 5)).toBe(0.5);
    expect(computeMrrAtK(['d1', 'd2', 'd3'], ['d9'], 5)).toBe(0);
  });
});
