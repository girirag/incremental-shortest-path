// @vitest-environment jsdom
import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import * as fc from 'fast-check';
import { GRAPH } from '../src/graph-data.js';
import {
  initRenderer,
  setNodeState,
  setEdgeState,
  resetAll,
  highlightSourceDest,
} from '../src/renderer.js';

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

const SVG_NS = 'http://www.w3.org/2000/svg';
const NODE_RADIUS = 22;
const VIEWBOX_W = 820;
const VIEWBOX_H = 620;

function makeSvg() {
  const svg = document.createElementNS(SVG_NS, 'svg');
  svg.setAttribute('viewBox', `0 0 ${VIEWBOX_W} ${VIEWBOX_H}`);
  const edgesLayer = document.createElementNS(SVG_NS, 'g');
  edgesLayer.setAttribute('id', 'edges-layer');
  const nodesLayer = document.createElementNS(SVG_NS, 'g');
  nodesLayer.setAttribute('id', 'nodes-layer');
  svg.appendChild(edgesLayer);
  svg.appendChild(nodesLayer);
  document.body.appendChild(svg);
  return svg;
}

function cleanupSvg(svg) {
  if (svg && svg.parentNode) svg.parentNode.removeChild(svg);
}

// ---------------------------------------------------------------------------
// Unit Tests
// ---------------------------------------------------------------------------

describe('initRenderer — unit tests', () => {
  it('throws if svgEl is null', () => {
    expect(() => initRenderer(null, GRAPH)).toThrow('SVG element not found');
  });

  it('draws one circle per node', () => {
    const svg = makeSvg();
    try {
      initRenderer(svg, GRAPH);
      const circles = svg.querySelectorAll('circle[data-node-id]');
      expect(circles.length).toBe(GRAPH.nodes.length);
    } finally {
      cleanupSvg(svg);
    }
  });

  it('draws one line per edge', () => {
    const svg = makeSvg();
    try {
      initRenderer(svg, GRAPH);
      const lines = svg.querySelectorAll('line[data-edge-id]');
      expect(lines.length).toBe(GRAPH.edges.length);
    } finally {
      cleanupSvg(svg);
    }
  });

  it('each line has marker-end attribute', () => {
    const svg = makeSvg();
    try {
      initRenderer(svg, GRAPH);
      const lines = svg.querySelectorAll('line[data-edge-id]');
      for (const line of lines) {
        expect(line.getAttribute('marker-end')).toBeTruthy();
      }
    } finally {
      cleanupSvg(svg);
    }
  });
});

describe('setNodeState — unit tests', () => {
  let svg;
  beforeEach(() => {
    svg = makeSvg();
    initRenderer(svg, GRAPH);
  });

  it('sets node fill to source color', () => {
    setNodeState('A', 'source');
    const circle = svg.querySelector('circle[data-node-id="A"]');
    expect(circle.getAttribute('fill')).toBe('#3b82f6');
  });

  it('sets node fill to dest color', () => {
    setNodeState('B', 'dest');
    const circle = svg.querySelector('circle[data-node-id="B"]');
    expect(circle.getAttribute('fill')).toBe('#ec4899');
  });

  it('sets node fill to active color', () => {
    setNodeState('C', 'active');
    const circle = svg.querySelector('circle[data-node-id="C"]');
    expect(circle.getAttribute('fill')).toBe('#f59e0b');
  });

  afterEach(() => cleanupSvg(svg));
});

describe('resetAll — unit tests', () => {
  let svg;
  beforeEach(() => {
    svg = makeSvg();
    initRenderer(svg, GRAPH);
  });

  it('resets all nodes to unvisited after state changes', () => {
    setNodeState('A', 'active');
    setNodeState('B', 'visited');
    resetAll();
    const circles = svg.querySelectorAll('circle[data-node-id]');
    for (const c of circles) {
      expect(c.getAttribute('fill')).toBe('#94a3b8');
    }
  });

  it('resets all edges to default after state changes', () => {
    setEdgeState('A-B', 'relaxing');
    setEdgeState('B-C', 'path');
    resetAll();
    const lines = svg.querySelectorAll('line[data-edge-id]');
    for (const l of lines) {
      expect(l.getAttribute('stroke')).toBe('#94a3b8');
      expect(l.getAttribute('marker-end')).toBe('url(#arrow-default)');
    }
  });

  afterEach(() => cleanupSvg(svg));
});

describe('highlightSourceDest — unit tests', () => {
  let svg;
  beforeEach(() => {
    svg = makeSvg();
    initRenderer(svg, GRAPH);
  });

  it('applies source and dest colors', () => {
    highlightSourceDest('A', 'P');
    expect(svg.querySelector('circle[data-node-id="A"]').getAttribute('fill')).toBe('#3b82f6');
    expect(svg.querySelector('circle[data-node-id="P"]').getAttribute('fill')).toBe('#ec4899');
  });

  afterEach(() => cleanupSvg(svg));
});

// ---------------------------------------------------------------------------
// Property 2: SVG Rendering Completeness
// Feature: graph-traversal-visualizer, Property 2: SVG Rendering Completeness
// Validates: Requirements 1.2, 1.3, 1.4, 7.4
// ---------------------------------------------------------------------------

describe('Property 2 — SVG Rendering Completeness', () => {
  // Feature: graph-traversal-visualizer, Property 2: SVG Rendering Completeness
  it('SVG has exactly one circle per node and one line per edge after initRenderer', () => {
    // Use the fixed default graph (the property holds for any valid graph;
    // we verify it with the real graph and a small synthetic one)
    fc.assert(
      fc.property(
        fc.integer({ min: 2, max: 8 }).chain(nodeCount =>
          fc.record({
            nodes: fc.constant(
              Array.from({ length: nodeCount }, (_, i) => ({
                id: String.fromCharCode(65 + i),
                label: String.fromCharCode(65 + i),
                x: 80 + i * 100,
                y: 80,
              }))
            ),
          }).chain(({ nodes }) => {
            const ids = nodes.map(n => n.id);
            return fc.record({
              edges: fc.array(
                fc.nat(ids.length - 1).chain(fi =>
                  fc.nat(ids.length - 1).map(ti => ({
                    id: `${ids[fi]}-${ids[ti]}`,
                    from: ids[fi],
                    to: ids[ti],
                    weight: 1,
                  }))
                ),
                { minLength: 0, maxLength: 6 }
              ),
            }).map(({ edges }) => {
              // deduplicate edges by id
              const seen = new Set();
              const unique = edges.filter(e => {
                if (seen.has(e.id)) return false;
                seen.add(e.id);
                return true;
              });
              return { nodes, edges: unique };
            });
          })
        ),
        (graph) => {
          const svg = makeSvg();
          try {
            initRenderer(svg, graph);
            const circles = svg.querySelectorAll('circle[data-node-id]');
            const lines   = svg.querySelectorAll('line[data-edge-id]');
            return circles.length === graph.nodes.length &&
                   lines.length   === graph.edges.length;
          } finally {
            cleanupSvg(svg);
          }
        }
      ),
      { numRuns: 100 }
    );
  });
});

// ---------------------------------------------------------------------------
// Property 3: Node Non-Overlap in Fixed Layout
// Feature: graph-traversal-visualizer, Property 3: Node Non-Overlap in Fixed Layout
// Validates: Requirements 1.5
// ---------------------------------------------------------------------------

describe('Property 3 — Node Non-Overlap', () => {
  // Feature: graph-traversal-visualizer, Property 3: Node Non-Overlap in Fixed Layout
  it('all node pairs in the default graph have distance > 2 * radius', () => {
    fc.assert(
      fc.property(
        fc.nat(GRAPH.nodes.length - 1),
        fc.nat(GRAPH.nodes.length - 1),
        (i, j) => {
          if (i === j) return true;
          const a = GRAPH.nodes[i];
          const b = GRAPH.nodes[j];
          const dx = a.x - b.x;
          const dy = a.y - b.y;
          const dist = Math.sqrt(dx * dx + dy * dy);
          return dist > 2 * NODE_RADIUS;
        }
      ),
      { numRuns: 200 }
    );
  });
});

// ---------------------------------------------------------------------------
// Property 4: All Nodes Within ViewBox Bounds
// Feature: graph-traversal-visualizer, Property 4: All Nodes Within ViewBox Bounds
// Validates: Requirements 1.6
// ---------------------------------------------------------------------------

describe('Property 4 — Nodes Within ViewBox', () => {
  // Feature: graph-traversal-visualizer, Property 4: All Nodes Within ViewBox Bounds
  it('all nodes x±r and y±r are within the 820x620 viewBox', () => {
    fc.assert(
      fc.property(
        fc.nat(GRAPH.nodes.length - 1),
        (i) => {
          const node = GRAPH.nodes[i];
          return (
            node.x - NODE_RADIUS >= 0 &&
            node.x + NODE_RADIUS <= VIEWBOX_W &&
            node.y - NODE_RADIUS >= 0 &&
            node.y + NODE_RADIUS <= VIEWBOX_H
          );
        }
      ),
      { numRuns: 100 }
    );
  });
});

// ---------------------------------------------------------------------------
// Property 10: Reset Idempotence
// Feature: graph-traversal-visualizer, Property 10: Reset Idempotence
// Validates: Requirements 4.7
// ---------------------------------------------------------------------------

describe('Property 10 — Reset Idempotence', () => {
  // Feature: graph-traversal-visualizer, Property 10: Reset Idempotence
  it('reset produces all-unvisited/all-default and is idempotent', () => {
    const nodeStates = ['unvisited', 'active', 'visited', 'path', 'source', 'dest'];
    const edgeStates = ['default', 'relaxing', 'path'];

    fc.assert(
      fc.property(
        fc.array(
          fc.record({
            nodeId: fc.constantFrom(...GRAPH.nodes.map(n => n.id)),
            state:  fc.constantFrom(...nodeStates),
          }),
          { minLength: 0, maxLength: 10 }
        ),
        fc.array(
          fc.record({
            edgeId: fc.constantFrom(...GRAPH.edges.map(e => e.id)),
            state:  fc.constantFrom(...edgeStates),
          }),
          { minLength: 0, maxLength: 10 }
        ),
        (nodeChanges, edgeChanges) => {
          const svg = makeSvg();
          try {
            initRenderer(svg, GRAPH);

            // Apply random state changes
            for (const { nodeId, state } of nodeChanges) setNodeState(nodeId, state);
            for (const { edgeId, state } of edgeChanges) setEdgeState(edgeId, state);

            // First reset
            resetAll();
            const circles1 = [...svg.querySelectorAll('circle[data-node-id]')];
            const lines1   = [...svg.querySelectorAll('line[data-edge-id]')];
            const allUnvisited1 = circles1.every(c => c.getAttribute('fill') === '#94a3b8');
            const allDefault1   = lines1.every(l =>
              l.getAttribute('stroke') === '#94a3b8' &&
              l.getAttribute('marker-end') === 'url(#arrow-default)'
            );

            // Second reset (idempotent)
            resetAll();
            const circles2 = [...svg.querySelectorAll('circle[data-node-id]')];
            const lines2   = [...svg.querySelectorAll('line[data-edge-id]')];
            const allUnvisited2 = circles2.every(c => c.getAttribute('fill') === '#94a3b8');
            const allDefault2   = lines2.every(l =>
              l.getAttribute('stroke') === '#94a3b8' &&
              l.getAttribute('marker-end') === 'url(#arrow-default)'
            );

            return allUnvisited1 && allDefault1 && allUnvisited2 && allDefault2;
          } finally {
            cleanupSvg(svg);
          }
        }
      ),
      { numRuns: 100 }
    );
  });
});

// ---------------------------------------------------------------------------
// Property 12: Source/Destination Highlight State
// Feature: graph-traversal-visualizer, Property 12: Source/Destination Highlight State
// Validates: Requirements 2.2, 2.3
// ---------------------------------------------------------------------------

describe('Property 12 — Source/Dest Highlight State', () => {
  // Feature: graph-traversal-visualizer, Property 12: Source/Destination Highlight State
  it('source gets source color and dest gets dest color, both distinct from unvisited', () => {
    fc.assert(
      fc.property(
        fc.constantFrom(...GRAPH.nodes.map(n => n.id)),
        fc.constantFrom(...GRAPH.nodes.map(n => n.id)),
        (sourceId, destId) => {
          const svg = makeSvg();
          try {
            initRenderer(svg, GRAPH);
            highlightSourceDest(sourceId, destId);

            const sourceCircle = svg.querySelector(`circle[data-node-id="${sourceId}"]`);
            const destCircle   = svg.querySelector(`circle[data-node-id="${destId}"]`);

            const sourceFill = sourceCircle.getAttribute('fill');
            const destFill   = destCircle.getAttribute('fill');

            const unvisitedColor = '#94a3b8';
            const sourceColor    = '#3b82f6';
            const destColor      = '#ec4899';

            // If source === dest, dest state wins (last call)
            if (sourceId === destId) {
              return destFill === destColor && destFill !== unvisitedColor;
            }

            return (
              sourceFill === sourceColor &&
              destFill   === destColor   &&
              sourceFill !== unvisitedColor &&
              destFill   !== unvisitedColor
            );
          } finally {
            cleanupSvg(svg);
          }
        }
      ),
      { numRuns: 100 }
    );
  });
});
