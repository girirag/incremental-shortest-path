# Implementation Plan: Graph Traversal Visualizer

## Overview

Implement a vanilla HTML/CSS/JS single-page application that renders a directed weighted graph on an SVG canvas and animates Dijkstra's shortest path algorithm step-by-step. Modules are built incrementally: data → algorithm → renderer → animator → UI → wiring.

## Tasks

- [x] 1. Set up project structure and graph data module
  - Create `index.html` with SVG canvas, control panel, and result panel placeholders
  - Create `src/graph-data.js` exporting `GRAPH` with 16 nodes (A–P) at fixed (x, y) positions and 28 directed weighted edges (weights 1–20)
  - Create `vitest.config.js` and install `vitest` + `fast-check` dev dependencies
  - _Requirements: 1.1, 7.1, 7.2_

  - [ ]* 1.1 Write property tests for graph structural invariants
    - **Property 1: Graph Structural Invariant**
    - **Validates: Requirements 7.1, 7.2**

- [x] 2. Implement Dijkstra's algorithm module
  - [x] 2.1 Implement `runDijkstra(graph, source, dest)` in `src/dijkstra.js`
    - Build adjacency map from edge list
    - Run standard Dijkstra with a min-priority queue (array-based)
    - Emit `Step` objects (`visit`, `relax`, `finalize`, `done`) into a flat trace array
    - Reconstruct path via predecessor map; return `{ steps, path, cost }`
    - Throw `RangeError` for unknown node ids
    - _Requirements: 3.1, 3.2, 3.4, 3.5_

  - [ ]* 2.2 Write property test for Dijkstra correctness
    - **Property 7: Dijkstra Correctness**
    - **Validates: Requirements 3.2, 3.4, 3.5**

  - [ ]* 2.3 Write property test for cost equals path weight sum
    - **Property 8: Cost Display Equals Path Weight Sum**
    - **Validates: Requirements 3.3, 6.2**

  - [ ]* 2.4 Write unit tests for Dijkstra algorithm
    - Known source/dest pairs on default graph verified against hand-computed answers
    - Disconnected graph returns `{ path: null, cost: null }`
    - Unknown node id throws `RangeError`
    - _Requirements: 3.2, 3.4, 3.5_

- [x] 3. Checkpoint — Ensure all algorithm tests pass
  - Ensure all tests pass, ask the user if questions arise.

- [x] 4. Implement SVG renderer module
  - [x] 4.1 Implement `src/renderer.js` with `initRenderer`, `setNodeState`, `setEdgeState`, `resetAll`, `highlightSourceDest`
    - `initRenderer(svgEl, graph)`: draw one `<circle>` + `<text>` per node and one `<path>` + weight `<text>` per edge with `marker-end` arrowhead; throw if svgEl is null
    - `setNodeState(nodeId, state)`: apply color from scheme (`unvisited`, `active`, `visited`, `path`, `source`, `dest`)
    - `setEdgeState(edgeId, state)`: apply color (`default`, `relaxing`, `path`)
    - `resetAll()`: set all nodes to `unvisited`, all edges to `default`
    - _Requirements: 1.2, 1.3, 1.4, 1.5, 1.6, 7.3, 7.4_

  - [ ]* 4.2 Write property test for SVG rendering completeness
    - **Property 2: SVG Rendering Completeness**
    - **Validates: Requirements 1.2, 1.3, 1.4, 7.4**

  - [ ]* 4.3 Write property test for node non-overlap
    - **Property 3: Node Non-Overlap in Fixed Layout**
    - **Validates: Requirements 1.5**

  - [ ]* 4.4 Write property test for nodes within viewBox bounds
    - **Property 4: All Nodes Within ViewBox Bounds**
    - **Validates: Requirements 1.6**

  - [ ]* 4.5 Write property test for reset idempotence
    - **Property 10: Reset Idempotence**
    - **Validates: Requirements 4.7**

  - [ ]* 4.6 Write property test for source/destination highlight state
    - **Property 12: Source/Destination Highlight State**
    - **Validates: Requirements 2.2, 2.3**

- [x] 5. Implement animator module
  - [x] 5.1 Implement `src/animator.js` with `createAnimator(steps, renderer, onDone)` returning `{ play, pause, stepForward, reset, setDelay }`
    - `play()`: advance one step per `delay` ms using `setTimeout`; no-op if already playing
    - `pause()`: clear pending timer; no-op if not playing
    - `stepForward()`: advance one step immediately; no-op at end of trace
    - `reset()`: stop timer, reset step index, call `renderer.resetAll()`
    - `setDelay(ms)`: clamp to [100, 2000]; default to 500 for non-finite input
    - Call `onDone()` after the final step
    - _Requirements: 4.1, 4.2, 4.3, 4.4, 4.5, 4.6, 4.7_

  - [ ]* 5.2 Write property test for step trace renderer state mapping
    - **Property 9: Step Trace Renderer State Mapping**
    - **Validates: Requirements 4.1, 4.2, 4.3, 4.4**

  - [ ]* 5.3 Write property test for speed delay clamping
    - **Property 11: Speed Delay Clamping**
    - **Validates: Requirements 4.5, 5.1**

  - [ ]* 5.4 Write unit tests for animator edge cases
    - `play()` when already playing is a no-op
    - `pause()` when not playing is a no-op
    - `stepForward()` at end of trace is a no-op
    - `reset()` during playback stops the timer
    - `setDelay` with non-finite input defaults to 500ms
    - _Requirements: 4.5, 4.6, 4.7_

- [x] 6. Checkpoint — Ensure all renderer and animator tests pass
  - Ensure all tests pass, ask the user if questions arise.

- [x] 7. Implement UI module
  - [x] 7.1 Implement `src/ui.js` with `initUI`, `setResult`, `showError`, `clearError`, `getSource`, `getDest`, `getCurrentSpeed`
    - `initUI({ graph, onRun, onPlay, onPause, onStep, onReset, onSpeedChange })`: populate source/dest selectors with all node ids; wire Play/Pause/Step/Reset buttons and speed slider; display current speed value
    - `setResult(path, cost)`: render ordered node label sequence and numeric cost, or "No path found" / "—" when null
    - `showError(message)` / `clearError()`: inline validation below selectors
    - Speed slider maps position 0→2000ms, 100→100ms via `delay = 2000 - (v/100)*1900`
    - _Requirements: 2.1, 2.4, 2.5, 3.3, 5.1, 5.2, 5.3, 6.1, 6.2, 6.3, 6.4_

  - [ ]* 7.2 Write property test for selector options matching graph nodes
    - **Property 5: Selector Options Match Graph Nodes**
    - **Validates: Requirements 2.5**

  - [ ]* 7.3 Write property test for same-node validation
    - **Property 6: Same-Node Validation**
    - **Validates: Requirements 2.4**

  - [ ]* 7.4 Write unit tests for UI module
    - Result panel shows "No path found" when path is null
    - Selector validation error is non-empty when source === dest
    - Speed display updates when slider changes
    - _Requirements: 2.4, 5.3, 6.4_

- [x] 8. Implement app.js orchestrator and finalize index.html
  - [x] 8.1 Implement `src/app.js`
    - On `DOMContentLoaded`: call `initRenderer(svgEl, GRAPH)`, then `initUI({ graph: GRAPH, onRun, onPlay, onPause, onStep, onReset, onSpeedChange })`
    - `onRun`: validate source ≠ dest; call `runDijkstra`; create animator; call `setResult` on `onDone`
    - `onPlay/onPause/onStep/onReset`: delegate to animator
    - `onSpeedChange`: call `animator.setDelay`
    - `onReset`: also call `renderer.resetAll()` and `ui.clearError()`
    - _Requirements: 2.4, 3.1, 3.3, 3.4, 4.6, 4.7_

  - [x] 8.2 Finalize `index.html` layout and `styles.css`
    - Two-column layout: control panel (left) + SVG canvas (right) + result panel (below or sidebar)
    - Responsive CSS ensuring no horizontal overflow at 1024px–1920px
    - Apply color scheme variables for node/edge states
    - _Requirements: 8.1, 8.2, 7.3_

  - [ ]* 8.3 Write property test for responsive layout no-overflow
    - **Property 13: Responsive Layout No-Overflow**
    - **Validates: Requirements 8.1, 8.2**

- [x] 9. Final checkpoint — Ensure all tests pass
  - Ensure all tests pass, ask the user if questions arise.

## Notes

- Tasks marked with `*` are optional and can be skipped for a faster MVP
- Each task references specific requirements for traceability
- Property tests use `fast-check` with ≥100 iterations; each must include the comment tag `// Feature: graph-traversal-visualizer, Property N: <text>`
- Unit tests use `vitest`; run with `npx vitest --run`
- The algorithm module (`dijkstra.js`) is pure and has no DOM dependency — test it in isolation first
