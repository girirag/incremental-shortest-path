# Requirements Document

## Introduction

A browser-based frontend application that visualizes Dijkstra's shortest path algorithm on a directed weighted graph. The visualizer renders a complex graph with 15+ nodes, animates the algorithm step-by-step, and highlights the resulting shortest path. It replaces the existing Python/matplotlib implementation with an interactive, visually rich web experience.

## Glossary

- **Visualizer**: The frontend web application responsible for rendering and animating the graph
- **Graph**: A directed weighted graph consisting of nodes and edges
- **Node**: A vertex in the graph, identified by a label
- **Edge**: A directed connection between two nodes with an associated numeric weight
- **Weight**: A positive numeric cost assigned to an edge
- **Shortest Path**: The path between a source and destination node with the minimum total weight, as computed by Dijkstra's algorithm
- **Source Node**: The starting node for the shortest path computation
- **Destination Node**: The target node for the shortest path computation
- **Visited Node**: A node that has been finalized by Dijkstra's algorithm during traversal
- **Active Node**: The node currently being processed in the algorithm step
- **Path Edge**: An edge that is part of the computed shortest path
- **Animation**: The step-by-step visual playback of the algorithm's execution
- **Canvas**: The SVG or HTML5 canvas element used to render the graph

---

## Requirements

### Requirement 1: Graph Rendering

**User Story:** As a user, I want to see a visually rich directed weighted graph rendered in the browser, so that I can understand the structure of the network before running the algorithm.

#### Acceptance Criteria

1. THE Visualizer SHALL render a directed weighted graph containing at least 15 nodes and at least 20 edges on the Canvas
2. THE Visualizer SHALL display each Node as a labeled circle with a distinct color
3. THE Visualizer SHALL display each Edge as a directed arrow between two Nodes
4. THE Visualizer SHALL display each Edge's Weight as a numeric label positioned near the midpoint of the Edge
5. THE Visualizer SHALL use a force-directed or fixed layout that prevents Node and Edge label overlap
6. WHEN the Canvas is rendered, THE Visualizer SHALL fit the entire Graph within the visible viewport without requiring scrolling

---

### Requirement 2: Source and Destination Selection

**User Story:** As a user, I want to select a source and destination node, so that I can compute the shortest path between any two nodes in the graph.

#### Acceptance Criteria

1. THE Visualizer SHALL provide a control panel with a Source Node selector and a Destination Node selector
2. WHEN a user selects a Source Node, THE Visualizer SHALL highlight that Node visually to distinguish it from other nodes
3. WHEN a user selects a Destination Node, THE Visualizer SHALL highlight that Node visually to distinguish it from other nodes
4. IF the user selects the same node for both Source Node and Destination Node, THEN THE Visualizer SHALL display an inline validation message indicating the selection is invalid
5. THE Visualizer SHALL populate both selectors with all Node labels present in the Graph

---

### Requirement 3: Dijkstra's Algorithm Execution

**User Story:** As a user, I want the visualizer to run Dijkstra's shortest path algorithm, so that I can see the correct shortest path computed from source to destination.

#### Acceptance Criteria

1. WHEN the user initiates the algorithm, THE Visualizer SHALL execute Dijkstra's algorithm from the Source Node to the Destination Node
2. THE Visualizer SHALL compute the shortest path using edge weights, consistent with the standard Dijkstra's algorithm definition
3. WHEN the algorithm completes, THE Visualizer SHALL display the total cost of the Shortest Path
4. IF no path exists between the Source Node and Destination Node, THEN THE Visualizer SHALL display a message indicating no path was found
5. THE Visualizer SHALL produce the same Shortest Path result as the reference Python implementation for equivalent graph inputs

---

### Requirement 4: Step-by-Step Animation

**User Story:** As a user, I want to watch the algorithm execute step by step with visual feedback, so that I can understand how Dijkstra's algorithm explores the graph.

#### Acceptance Criteria

1. WHEN the animation is playing, THE Visualizer SHALL highlight the Active Node in a distinct color at each algorithm step
2. WHEN a Node is finalized by the algorithm, THE Visualizer SHALL change that Node's color to indicate it is a Visited Node
3. WHEN the algorithm relaxes an Edge, THE Visualizer SHALL briefly highlight that Edge to indicate it is being evaluated
4. WHEN the algorithm completes, THE Visualizer SHALL highlight all Path Edges in a distinct color to show the Shortest Path
5. THE Visualizer SHALL animate transitions between steps with a configurable delay between 100ms and 2000ms
6. THE Visualizer SHALL provide Play, Pause, Step Forward, and Reset controls for the Animation
7. WHEN Reset is triggered, THE Visualizer SHALL restore all Nodes and Edges to their initial unvisited visual state

---

### Requirement 5: Animation Speed Control

**User Story:** As a user, I want to control the speed of the animation, so that I can watch it slowly to learn or quickly to review.

#### Acceptance Criteria

1. THE Visualizer SHALL provide a speed control that adjusts the Animation step delay between 100ms and 2000ms
2. WHEN the user adjusts the speed control, THE Visualizer SHALL apply the new delay starting from the next animation step
3. THE Visualizer SHALL display the current speed setting to the user

---

### Requirement 6: Shortest Path Result Display

**User Story:** As a user, I want to see the shortest path and its total cost displayed clearly, so that I can read the result without having to trace the highlighted edges manually.

#### Acceptance Criteria

1. WHEN the algorithm completes, THE Visualizer SHALL display the ordered sequence of Node labels forming the Shortest Path
2. WHEN the algorithm completes, THE Visualizer SHALL display the total Weight of the Shortest Path as a numeric value
3. THE Visualizer SHALL display the path result in a dedicated result panel separate from the Canvas
4. IF no Shortest Path exists, THEN THE Visualizer SHALL display "No path found" in the result panel

---

### Requirement 7: Graph Complexity and Visual Quality

**User Story:** As a user, I want the graph to look visually complex and rich, so that the visualization demonstrates the algorithm's power on a non-trivial network.

#### Acceptance Criteria

1. THE Visualizer SHALL render a default Graph with at least 15 nodes and at least 25 directed edges
2. THE Visualizer SHALL assign edge weights that vary across a range of at least 1 to 20 to create meaningful path trade-offs
3. THE Visualizer SHALL use color, size, and spacing to make the Graph visually distinguishable and aesthetically clear
4. THE Visualizer SHALL render the Graph using smooth curves or straight arrows with arrowheads that clearly indicate edge direction

---

### Requirement 8: Responsive Layout

**User Story:** As a user, I want the application to be usable on different screen sizes, so that I can view it on a laptop or desktop without layout issues.

#### Acceptance Criteria

1. THE Visualizer SHALL render correctly on viewport widths between 1024px and 1920px without horizontal overflow
2. WHEN the viewport is resized, THE Visualizer SHALL reflow the control panel and Canvas to remain usable
