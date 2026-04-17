import { describe, it, expect } from 'vitest';
import * as fc from 'fast-check';
import { GRAPH } from '../src/graph-data.js';
import { runDijkstra } from '../src/dijkstra.js';

// ---------------------------------------------------------------------------
// Unit Tests
// ---------------------------------------------------------------------------

describe('runDijkstra — unit tests', () => {
  it('finds the shortest path A→P on the default graph', () => {
    // A→B(4)→G(2)→H(10)→I(1)→L(4)→M(7)→P(3) = 31
    const { path, cost } = runDijkstra(GRAPH, 'A', 'P');
    expect(cost).toBe(31);
    expect(path[0]).toBe('A');
    expect(path[path.length - 1]).toBe('P');
  });

  it('finds the shortest path A→E on the default graph', () => {
    // A→B(4)→C(7)→D(3)→E(9) = 23
    const { path, cost } = runDijkstra(GRAPH, 'A', 'E');
    expect(cost).toBe(23);
    expect(path[0]).toBe('A');
    expect(path[path.length - 1]).toBe('E');
  });

  it('returns path of length 1 when source === dest', () => {
    const { path, cost } = runDijkstra(GRAPH, 'A', 'A');
    expect(cost).toBe(0);
    expect(path).toEqual(['A']);
  });

  it('returns null path and cost for disconnected graph', () => {
    const disconnected = {
      nodes: [
        { id: 'X', label: 'X', x: 0, y: 0 },
        { id: 'Y', label: 'Y', x: 100, y: 0 },
      ],
      edges: [],
    };
    const { path, cost } = runDijkstra(disconnected, 'X', 'Y');
    expect(path).toBeNull();
    expect(cost).toBeNull();
  });

  it('throws RangeError for unknown source node', () => {
    expect(() => runDijkstra(GRAPH, 'Z', 'A')).toThrow(RangeError);
  });

  it('throws RangeError for unknown dest node', () => {
    expect(() => runDijkstra(GRAPH, 'A', 'Z')).toThrow(RangeError);
  });

  it('step trace ends with a done step', () => {
    const { steps } = runDijkstra(GRAPH, 'A', 'P');
    expect(steps[steps.length - 1]).toEqual({ type: 'done' });
  });

  it('step trace contains visit, relax, and finalize steps', () => {
    const { steps } = runDijkstra(GRAPH, 'A', 'P');
    expect(steps.some(s => s.type === 'visit')).toBe(true);
    expect(steps.some(s => s.type === 'relax')).toBe(true);
    expect(steps.some(s => s.type === 'finalize')).toBe(true);
  });
});

// ---------------------------------------------------------------------------
// Property 7: Dijkstra Correctness
// Feature: graph-traversal-visualizer, Property 7: Dijkstra Correctness
// Validates: Requirements 3.2, 3.4, 3.5
// ---------------------------------------------------------------------------

/**
 * Reference Bellman-Ford to verify shortest path cost independently.
 */
function bellmanFord(graph, source, dest) {
  const dist = new Map();
  for (const n of graph.nodes) dist.set(n.id, Infinity);
  dist.set(source, 0);

  for (let i = 0; i < graph.nodes.length - 1; i++) {
    for (const e of graph.edges) {
      const d = dist.get(e.from) + e.weight;
      if (d < dist.get(e.to)) dist.set(e.to, d);
    }
  }

  const cost = dist.get(dest);
  return cost === Infinity ? null : cost;
}

// Arbitrary for a small random directed weighted graph
const graphArb = fc.record({
  nodes: fc.array(
    fc.record({ id: fc.string({ minLength: 1, maxLength: 3 }), label: fc.constant(''), x: fc.nat(), y: fc.nat() }),
    { minLength: 2, maxLength: 8 }
  ),
}).chain(({ nodes }) => {
  // Deduplicate node ids
  const unique = [];
  const seen = new Set();
  for (const n of nodes) {
    if (!seen.has(n.id)) { seen.add(n.id); unique.push(n); }
  }
  if (unique.length < 2) return fc.constant({ nodes: [{ id: 'u', label: '', x: 0, y: 0 }, { id: 'v', label: '', x: 1, y: 0 }], edges: [] });

  const ids = unique.map(n => n.id);
  return fc.record({
    edges: fc.array(
      fc.record({
        id: fc.nat().map(String),
        from: fc.constantFrom(...ids),
        to:   fc.constantFrom(...ids),
        weight: fc.integer({ min: 1, max: 20 }),
      }),
      { minLength: 0, maxLength: 12 }
    ),
  }).map(({ edges }) => {
    // Deduplicate edge ids
    const edgesSeen = new Set();
    const uniqueEdges = [];
    for (const e of edges) {
      const key = `${e.from}->${e.to}`;
      if (!edgesSeen.has(key)) { edgesSeen.add(key); uniqueEdges.push({ ...e, id: key }); }
    }
    return { nodes: unique, edges: uniqueEdges };
  });
});

describe('Property 7 — Dijkstra Correctness', () => {
  // Feature: graph-traversal-visualizer, Property 7: Dijkstra Correctness
  it('matches Bellman-Ford reference on random graphs', () => {
    fc.assert(
      fc.property(graphArb, (graph) => {
        if (graph.nodes.length < 2) return true;
        const ids = graph.nodes.map(n => n.id);
        const source = ids[0];
        const dest   = ids[ids.length - 1];

        const { path, cost } = runDijkstra(graph, source, dest);
        const refCost = bellmanFord(graph, source, dest);

        if (refCost === null) {
          return path === null && cost === null;
        }
        return cost === refCost;
      }),
      { numRuns: 100 }
    );
  });
});

// ---------------------------------------------------------------------------
// Property 8: Cost Display Equals Path Weight Sum
// Feature: graph-traversal-visualizer, Property 8: Cost Display Equals Path Weight Sum
// Validates: Requirements 3.3, 6.2
// ---------------------------------------------------------------------------

describe('Property 8 — Cost Equals Path Weight Sum', () => {
  // Feature: graph-traversal-visualizer, Property 8: Cost Display Equals Path Weight Sum
  it('cost equals sum of edge weights along the returned path', () => {
    fc.assert(
      fc.property(graphArb, (graph) => {
        if (graph.nodes.length < 2) return true;
        const ids = graph.nodes.map(n => n.id);
        const source = ids[0];
        const dest   = ids[ids.length - 1];

        const { path, cost } = runDijkstra(graph, source, dest);

        if (path === null) return cost === null;

        // Build edge weight lookup by (from, to)
        const edgeMap = new Map();
        for (const e of graph.edges) edgeMap.set(`${e.from}->${e.to}`, e.weight);

        let sum = 0;
        for (let i = 0; i < path.length - 1; i++) {
          const w = edgeMap.get(`${path[i]}->${path[i + 1]}`);
          if (w === undefined) return false; // edge not in graph
          sum += w;
        }

        return cost === sum;
      }),
      { numRuns: 100 }
    );
  });
});
