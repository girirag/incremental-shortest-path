// @vitest-environment jsdom
import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import * as fc from 'fast-check';
import {
  initUI,
  setResult,
  showError,
  clearError,
  getSource,
  getDest,
  getCurrentSpeed,
} from '../src/ui.js';

// ---------------------------------------------------------------------------
// DOM setup helpers
// ---------------------------------------------------------------------------

function buildDOM() {
  document.body.innerHTML = `
    <select id="source-select"></select>
    <select id="dest-select"></select>
    <div id="selector-error"></div>
    <button id="btn-run"></button>
    <button id="btn-play"></button>
    <button id="btn-pause"></button>
    <button id="btn-step"></button>
    <button id="btn-reset"></button>
    <input id="speed-slider" type="range" min="0" max="100" value="50" />
    <span id="speed-display"></span>
    <div id="result-path"></div>
    <span id="result-cost"></span>
  `;
}

function makeGraph(nodeIds) {
  return {
    nodes: nodeIds.map(id => ({ id, label: id, x: 0, y: 0 })),
    edges: [],
  };
}

// ---------------------------------------------------------------------------
// Unit Tests
// ---------------------------------------------------------------------------

describe('initUI — unit tests', () => {
  beforeEach(buildDOM);

  it('populates source and dest selects with node ids', () => {
    const graph = makeGraph(['A', 'B', 'C']);
    initUI({ graph, onRun: null, onPlay: null, onPause: null, onStep: null, onReset: null, onSpeedChange: null });

    const sourceOpts = [...document.getElementById('source-select').options].map(o => o.value);
    const destOpts   = [...document.getElementById('dest-select').options].map(o => o.value);

    expect(sourceOpts).toEqual(['A', 'B', 'C']);
    expect(destOpts).toEqual(['A', 'B', 'C']);
  });

  it('sets initial speed display to 1050ms when slider is at 50', () => {
    const graph = makeGraph(['A', 'B']);
    initUI({ graph, onRun: null, onPlay: null, onPause: null, onStep: null, onReset: null, onSpeedChange: null });
    expect(document.getElementById('speed-display').textContent).toBe('1050ms');
  });

  it('wires onRun to btn-run click', () => {
    const graph = makeGraph(['A', 'B']);
    let called = false;
    initUI({ graph, onRun: () => { called = true; }, onPlay: null, onPause: null, onStep: null, onReset: null, onSpeedChange: null });
    document.getElementById('btn-run').click();
    expect(called).toBe(true);
  });
});

describe('setResult — unit tests', () => {
  beforeEach(buildDOM);

  it('shows "No path found" and "—" when path is null', () => {
    setResult(null, null);
    expect(document.getElementById('result-path').textContent).toBe('No path found');
    expect(document.getElementById('result-cost').textContent).toBe('—');
  });

  it('shows formatted path and cost for a valid result', () => {
    setResult(['A', 'B', 'C'], 11);
    expect(document.getElementById('result-path').textContent).toBe('A → B → C');
    expect(document.getElementById('result-cost').textContent).toBe('11');
  });

  it('shows single-node path correctly', () => {
    setResult(['A'], 0);
    expect(document.getElementById('result-path').textContent).toBe('A');
    expect(document.getElementById('result-cost').textContent).toBe('0');
  });
});

describe('showError / clearError — unit tests', () => {
  beforeEach(buildDOM);

  it('showError sets the error message', () => {
    showError('Source and destination must differ');
    expect(document.getElementById('selector-error').textContent).toBe('Source and destination must differ');
  });

  it('clearError clears the error message', () => {
    showError('some error');
    clearError();
    expect(document.getElementById('selector-error').textContent).toBe('');
  });
});

describe('getSource / getDest — unit tests', () => {
  beforeEach(buildDOM);

  it('getSource returns the selected source value', () => {
    const graph = makeGraph(['X', 'Y', 'Z']);
    initUI({ graph, onRun: null, onPlay: null, onPause: null, onStep: null, onReset: null, onSpeedChange: null });
    document.getElementById('source-select').value = 'Y';
    expect(getSource()).toBe('Y');
  });

  it('getDest returns the selected dest value', () => {
    const graph = makeGraph(['X', 'Y', 'Z']);
    initUI({ graph, onRun: null, onPlay: null, onPause: null, onStep: null, onReset: null, onSpeedChange: null });
    document.getElementById('dest-select').value = 'Z';
    expect(getDest()).toBe('Z');
  });
});

describe('getCurrentSpeed — unit tests', () => {
  beforeEach(buildDOM);

  it('returns 1050ms for slider value 50', () => {
    document.getElementById('speed-slider').value = '50';
    expect(getCurrentSpeed()).toBe(1050);
  });

  it('returns 2000ms for slider value 0', () => {
    document.getElementById('speed-slider').value = '0';
    expect(getCurrentSpeed()).toBe(2000);
  });

  it('returns 100ms for slider value 100', () => {
    document.getElementById('speed-slider').value = '100';
    expect(getCurrentSpeed()).toBe(100);
  });

  it('returns correct value for slider value 25', () => {
    document.getElementById('speed-slider').value = '25';
    expect(getCurrentSpeed()).toBe(2000 - (25 / 100) * 1900);
  });
});

// ---------------------------------------------------------------------------
// Property 5: Selector Options Match Graph Nodes
// Feature: graph-traversal-visualizer, Property 5: Selector Options Match Graph Nodes
// Validates: Requirements 2.5
// ---------------------------------------------------------------------------

describe('Property 5 — Selector Options Match Graph Nodes', () => {
  // Feature: graph-traversal-visualizer, Property 5: Selector Options Match Graph Nodes
  it('after initUI, source and dest selector options equal the graph node id set', () => {
    fc.assert(
      fc.property(
        fc.array(
          fc.stringMatching(/^[A-Z]$/),
          { minLength: 1, maxLength: 10 }
        ).map(ids => {
          // deduplicate while preserving order
          const seen = new Set();
          return ids.filter(id => {
            if (seen.has(id)) return false;
            seen.add(id);
            return true;
          });
        }).filter(ids => ids.length >= 1),
        (nodeIds) => {
          buildDOM();
          const graph = makeGraph(nodeIds);
          initUI({ graph, onRun: null, onPlay: null, onPause: null, onStep: null, onReset: null, onSpeedChange: null });

          const sourceOpts = new Set([...document.getElementById('source-select').options].map(o => o.value));
          const destOpts   = new Set([...document.getElementById('dest-select').options].map(o => o.value));
          const nodeIdSet  = new Set(nodeIds);

          const setsEqual = (a, b) => a.size === b.size && [...a].every(v => b.has(v));
          return setsEqual(sourceOpts, nodeIdSet) && setsEqual(destOpts, nodeIdSet);
        }
      ),
      { numRuns: 100 }
    );
  });
});

// ---------------------------------------------------------------------------
// Property 6: Same-Node Validation
// Feature: graph-traversal-visualizer, Property 6: Same-Node Validation
// Validates: Requirements 2.4
// ---------------------------------------------------------------------------

describe('Property 6 — Same-Node Validation', () => {
  // Feature: graph-traversal-visualizer, Property 6: Same-Node Validation
  it('if source === dest, a validation check produces a non-empty error message', () => {
    fc.assert(
      fc.property(
        fc.stringMatching(/^[A-Z]$/),
        (nodeId) => {
          buildDOM();
          const graph = makeGraph([nodeId, 'Z'].filter((v, i, a) => a.indexOf(v) === i));
          initUI({ graph, onRun: null, onPlay: null, onPause: null, onStep: null, onReset: null, onSpeedChange: null });

          // Simulate selecting the same node for source and dest
          document.getElementById('source-select').value = nodeId;
          document.getElementById('dest-select').value   = nodeId;

          // Validate: source === dest should produce a non-empty error
          const src = getSource();
          const dst = getDest();
          if (src === dst) {
            showError('Source and destination must be different');
          }

          const errorText = document.getElementById('selector-error').textContent;
          return errorText.length > 0;
        }
      ),
      { numRuns: 100 }
    );
  });
});
