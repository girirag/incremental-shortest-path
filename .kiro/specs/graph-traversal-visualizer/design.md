# Design Document: Graph Traversal Visualizer

## Overview

A pure browser-based single-page application (SPA) that visualizes Dijkstra's shortest path algorithm on a directed weighted graph. The app renders a fixed graph of 15+ nodes and 25+ directed weighted edges on an SVG canvas, animates the algorithm step-by-step, and displays the resulting shortest path and cost in a result panel.

The implementation uses vanilla HTML/CSS/JavaScript with SVG for rendering — no build toolchain required. This keeps the solution portable, dependency-free, and immediately runnable in any modern browser.

Key design decisions:
- SVG over Canvas API: SVG elements are individually addressable DOM nodes, making per-node/edge color transitions trivial without manual redraw loops.
- Fixed layout over force-directed: A pre-computed fixed node layout guarantees stable, overlap-free positioning across all viewport sizes and eliminates the need for a physics simulation library.
- Vanilla JS over a framework: The interaction surface is small (a handful of controls + SVG mutations). A framework would add complexity without benefit.

---

## Architecture

```
┌─────────────────────────────────────────────────────────┐
│                        index.html                        │
│  ┌──────────────┐   ┌──────────────┐   ┌─────────────┐  │
│  │  Control     │   │  SVG Canvas  │   │  Result     │  │
│  │  Panel       │   │  (graph.js)  │   │  Panel      │  │
│  │  (ui.js)     │   │              │   │  (ui.js)    │  │
│  └──────┬───────┘   └──────┬───────┘   └──────┬──────┘  │
│         │                  │                  │          │
│         └──────────────────▼──────────────────┘          │
│                     app.js (orchestrator)                 │
│                            │                             │
│                     dijkstra.js                          │
│                     (pure algorithm)                     │
└─────────────────────────────────────────────────────────┘
```

### Module Responsibilities

- `graph-data.js` — Static graph definition (nodes, edges, fixed positions)
- `dijkstra.js` — Pure algorithm: takes graph + source, returns step trace + shortest path
- `renderer.js` — SVG rendering: draws nodes/edges, applies color states
- `animator.js` — Playback engine: consumes step trace, drives renderer on a timer
- `ui.js` — DOM wiring: selectors, buttons, speed slider, result panel
- `app.js` — Orchestrator: initializes modules, wires events

---

## Components and Interfaces

### graph-data.js

```js
// Node definition
{ id: string, label: string, x: number, y: number }

// Edge definition
{ id: string, from: string, to: string, weight: number }

// Exported graph
export const GRAPH = { nodes: Node[], edges: Edge[] }
```

### dijkstra.js

```js
/**
 * Run Dijkstra's algorithm and return a full step trace.
 * @param {Object} graph  - { nodes, edges }
 * @param {string} source - source node id
 * @param {string} dest   - destination node id
 * @returns {DijkstraResult}
 */
export function runDijkstra(graph, source, dest): DijkstraResult

// DijkstraResult
{
  steps: Step[],          // ordered list of algorithm steps
  path: string[] | null,  // ordered node ids of shortest path, null if unreachable
  cost: number | null     // total path cost, null if unreachable
}

// Step — one unit of animation
{
  type: 'visit'   | 'relax'  | 'finalize' | 'done',
  nodeId?: string,   // active/finalized node
  edgeId?: string,   // relaxed edge
  dist?: number      // current known distance to nodeId
}
```

### renderer.js

```js
export function initRenderer(svgEl, graph)
export function setNodeState(nodeId, state)  // 'unvisited'|'active'|'visited'|'path'
export function setEdgeState(edgeId, state)  // 'default'|'relaxing'|'path'
export function resetAll()
export function highlightSourceDest(sourceId, destId)
```

### animator.js

```js
export function createAnimator(steps, renderer, onDone)
export function play()
export function pause()
export function stepForward()
export function reset()
export function setDelay(ms)  // 100–2000
```

### ui.js

```js
export function initUI({ graph, onRun, onPlay, onPause, onStep, onReset, onSpeedChange })
export function setResult(path, cost)   // updates result panel
export function showError(message)      // inline validation
export function clearError()
export function getSource(): string
export function getDest(): string
export function getCurrentSpeed(): number
```

---

## Data Models

### Node State Machine

```
unvisited ──► active ──► visited
                              │
                              ▼
                            path  (post-algorithm highlight)
```

Reset returns all nodes to `unvisited`.

### Edge State Machine

```
default ──► relaxing ──► default
                │
                ▼
              path  (post-algorithm highlight)
```

### Color Scheme

| State      | Color         |
|------------|---------------|
| unvisited  | `#94a3b8`     |
| active     | `#f59e0b`     |
| visited    | `#6366f1`     |
| path       | `#22c55e`     |
| source     | `#3b82f6`     |
| dest       | `#ec4899`     |
| relaxing   | `#fb923c`     |
| path edge  | `#22c55e`     |

### Default Graph

The default graph has 16 nodes (A–P) arranged in a fixed grid-like layout with 28 directed weighted edges. Weights range from 1 to 20. The layout is pre-computed to avoid label overlap at all supported viewport widths.

### Animation Step Trace

`runDijkstra` produces a flat array of `Step` objects before any animation begins. The animator consumes this array sequentially, advancing one step per tick. This separation means the algorithm is pure and testable independently of the DOM.

### Speed Control

The speed slider maps linearly from position 0 (2000ms) to position 100 (100ms):

```
delay(ms) = 2000 - (sliderValue / 100) * 1900
```

---


## Correctness Properties

*A property is a characteristic or behavior that should hold true across all valid executions of a system — essentially, a formal statement about what the system should do. Properties serve as the bridge between human-readable specifications and machine-verifiable correctness guarantees.*

### Property 1: Graph Structural Invariant

*For any* valid graph definition used by the visualizer, the node count must be at least 15, the directed edge count must be at least 25, the minimum edge weight must be ≤ 1, and the maximum edge weight must be ≥ 20.

**Validates: Requirements 7.1, 7.2**

---

### Property 2: SVG Rendering Completeness

*For any* graph, after `initRenderer` is called, the SVG element must contain exactly one circle element per node (with a matching text label) and exactly one path/line element per edge (with a `marker-end` arrowhead attribute and a weight label).

**Validates: Requirements 1.2, 1.3, 1.4, 7.4**

---

### Property 3: Node Non-Overlap in Fixed Layout

*For any* pair of distinct nodes in the default graph, their bounding circles (center ± radius) must not intersect — i.e., the Euclidean distance between their centers must be greater than twice the node radius.

**Validates: Requirements 1.5**

---

### Property 4: All Nodes Within ViewBox Bounds

*For any* node in the graph, its position (x, y) plus its radius must fall within the SVG viewBox dimensions, ensuring no node is clipped or outside the visible canvas.

**Validates: Requirements 1.6**

---

### Property 5: Selector Options Match Graph Nodes

*For any* graph, after `initUI` is called, the set of option values in the source selector and the set of option values in the destination selector must each be exactly equal to the set of node ids in the graph.

**Validates: Requirements 2.5**

---

### Property 6: Same-Node Validation

*For any* node id present in the graph, if that id is selected as both source and destination, the validation function must return a non-empty error message.

**Validates: Requirements 2.4**

---

### Property 7: Dijkstra Correctness

*For any* directed weighted graph and any source/destination pair where a path exists, `runDijkstra` must return a path whose total edge-weight sum equals the true shortest path cost (verifiable against a reference BFS/Bellman-Ford on the same graph). For any source/destination pair where no path exists, `runDijkstra` must return `{ path: null, cost: null }`.

**Validates: Requirements 3.2, 3.4, 3.5**

---

### Property 8: Cost Display Equals Path Weight Sum

*For any* completed algorithm run where a path exists, the cost value in `DijkstraResult` must equal the sum of the weights of the edges along the returned path sequence.

**Validates: Requirements 3.3, 6.2**

---

### Property 9: Step Trace Renderer State Mapping

*For any* step in the algorithm trace produced by `runDijkstra`:
- A step of type `'visit'` must cause `setNodeState(step.nodeId, 'active')` to be called
- A step of type `'finalize'` must cause `setNodeState(step.nodeId, 'visited')` to be called
- A step of type `'relax'` must cause `setEdgeState(step.edgeId, 'relaxing')` to be called
- A step of type `'done'` must cause all path edges to receive `setEdgeState(edgeId, 'path')`

**Validates: Requirements 4.1, 4.2, 4.3, 4.4**

---

### Property 10: Reset Idempotence

*For any* animation state (mid-run, completed, or not started), calling `reset()` must result in all nodes having state `'unvisited'` and all edges having state `'default'`, and calling `reset()` again must produce the same result.

**Validates: Requirements 4.7**

---

### Property 11: Speed Delay Clamping

*For any* numeric input to `setDelay(ms)`, the effective delay used by the animator must be clamped to the range [100, 2000] — values below 100 become 100, values above 2000 become 2000, and values within range are used as-is.

**Validates: Requirements 4.5, 5.1**

---

### Property 12: Source/Destination Highlight State

*For any* node id selected as source, `setNodeState(id, 'source')` must be called; for any node id selected as destination, `setNodeState(id, 'dest')` must be called. These states must be visually distinct from `'unvisited'`.

**Validates: Requirements 2.2, 2.3**

---

### Property 13: Responsive Layout No-Overflow

*For any* viewport width in [1024, 1920], the root layout element must not produce horizontal overflow (i.e., `scrollWidth <= clientWidth`).

**Validates: Requirements 8.1, 8.2**

---

## Error Handling

### Validation Errors (user-facing)

| Condition | Behavior |
|-----------|----------|
| Source == Destination | Inline error message below selectors; algorithm does not run |
| Algorithm not yet run | Result panel shows placeholder text |
| No path exists | Result panel shows "No path found"; cost shows "—" |

### Runtime Errors (defensive)

- If `runDijkstra` is called with an unknown node id, it throws `RangeError: Unknown node id`.
- If `setDelay` receives a non-finite number, it defaults to 500ms.
- If the SVG element is not found during `initRenderer`, it throws `Error: SVG element not found`.

### Animation Edge Cases

- Calling `play()` when already playing is a no-op.
- Calling `pause()` when not playing is a no-op.
- Calling `stepForward()` when the trace is exhausted is a no-op.
- Calling `reset()` during playback stops the timer before resetting state.

---

## Testing Strategy

### Dual Testing Approach

Both unit tests and property-based tests are required. They are complementary:
- Unit tests cover specific examples, integration points, and error conditions.
- Property tests verify universal correctness across randomized inputs.

### Property-Based Testing Library

**Target language**: JavaScript  
**Library**: [fast-check](https://github.com/dubzzz/fast-check) (MIT, no build required with ESM import)  
**Minimum iterations per property**: 100 (fast-check default is 100 runs)

Each property test must include a comment tag in the format:
```
// Feature: graph-traversal-visualizer, Property N: <property_text>
```

### Property Tests (one test per property)

| Property | Test Description |
|----------|-----------------|
| P1 | Generate random subsets of the default graph; assert node/edge/weight invariants |
| P2 | For any graph object, call initRenderer and assert SVG structure |
| P3 | For all node pairs in default graph, assert distance > 2 * radius |
| P4 | For all nodes, assert x ± r and y ± r within viewBox |
| P5 | For any graph, assert selector options === node id set |
| P6 | For any node id, assert validate(id, id) returns error string |
| P7 | For random graphs with known shortest paths, assert runDijkstra result matches |
| P8 | For any completed run, assert cost === sum of path edge weights |
| P9 | For any step trace, assert animator calls correct renderer methods |
| P10 | For any animation state, assert reset() produces all-unvisited/all-default |
| P11 | For any numeric input, assert clamp(delay) ∈ [100, 2000] |
| P12 | For any node id, assert source/dest selection applies correct state |
| P13 | For viewport widths in [1024, 1920], assert no horizontal overflow |

### Unit Tests

- Dijkstra on the default graph with known source/dest pairs (verify against hand-computed answers)
- Dijkstra on a disconnected graph (verify null path/cost)
- `runDijkstra` with unknown node id throws `RangeError`
- `setDelay` with non-finite input defaults to 500ms
- `reset()` called during playback stops the timer
- Result panel shows "No path found" when path is null
- Selector validation error message is non-empty when source === dest
- `stepForward()` at end of trace is a no-op

### Test File Structure

```
tests/
  dijkstra.test.js       # unit + property tests for algorithm
  renderer.test.js       # unit + property tests for SVG rendering
  animator.test.js       # unit + property tests for playback engine
  ui.test.js             # unit tests for DOM wiring and validation
  graph-data.test.js     # property tests for graph structural invariants
```

### Test Runner

**Vitest** (zero-config, ESM-native, compatible with fast-check). Run with:
```
npx vitest --run
```
