// renderer.js — SVG rendering module for the graph traversal visualizer

const NODE_RADIUS = 22;
const EDGE_SHORTEN = 28; // radius + arrowhead clearance

const NODE_COLORS = {
  unvisited: '#94a3b8',
  active:    '#f59e0b',
  visited:   '#6366f1',
  path:      '#22c55e',
  source:    '#3b82f6',
  dest:      '#ec4899',
  blocked:   '#ef4444',
};

const EDGE_COLORS = {
  default:  '#94a3b8',
  relaxing: '#fb923c',
  path:     '#22c55e',
  blocked:  '#ef4444',
};

// Module-level state
let _svgEl = null;
let _graph = null;
const _nodeCircles = new Map(); // nodeId -> <circle>
const _nodeXMarks  = new Map(); // nodeId -> <text> X overlay
const _edgeLines   = new Map(); // edgeId -> <line>

/**
 * Create an SVG element in the given namespace.
 */
function svgEl(tag) {
  return document.createElementNS('http://www.w3.org/2000/svg', tag);
}

/**
 * Compute the shortened endpoints of an edge line so it stops at the
 * node circumference rather than the center.
 */
function shortenedLine(x1, y1, x2, y2, shorten) {
  const dx = x2 - x1;
  const dy = y2 - y1;
  const len = Math.sqrt(dx * dx + dy * dy);
  if (len === 0) return { x1, y1, x2, y2 };
  const ux = dx / len;
  const uy = dy / len;
  return {
    x1: x1 + ux * NODE_RADIUS,
    y1: y1 + uy * NODE_RADIUS,
    x2: x2 - ux * shorten,
    y2: y2 - uy * shorten,
  };
}

/**
 * Initialize the renderer: draw all nodes and edges into the SVG.
 * @param {SVGElement} svgElement
 * @param {{ nodes: Array, edges: Array }} graph
 */
export function initRenderer(svgElement, graph) {
  if (!svgElement) throw new Error('SVG element not found');

  _svgEl = svgElement;
  _graph = graph;
  _nodeCircles.clear();
  _nodeXMarks.clear();
  _edgeLines.clear();

  const edgesLayer = svgElement.querySelector('#edges-layer');
  const nodesLayer = svgElement.querySelector('#nodes-layer');

  // Clear existing content
  while (edgesLayer.firstChild) edgesLayer.removeChild(edgesLayer.firstChild);
  while (nodesLayer.firstChild) nodesLayer.removeChild(nodesLayer.firstChild);

  // Build node position lookup
  const nodePos = new Map();
  for (const node of graph.nodes) {
    nodePos.set(node.id, { x: node.x, y: node.y });
  }

  // Draw edges
  for (const edge of graph.edges) {
    const from = nodePos.get(edge.from);
    const to   = nodePos.get(edge.to);
    if (!from || !to) continue;

    const coords = shortenedLine(from.x, from.y, to.x, to.y, EDGE_SHORTEN);

    // Edge line
    const line = svgEl('line');
    line.setAttribute('data-edge-id', edge.id);
    line.setAttribute('x1', coords.x1);
    line.setAttribute('y1', coords.y1);
    line.setAttribute('x2', coords.x2);
    line.setAttribute('y2', coords.y2);
    line.setAttribute('stroke', EDGE_COLORS.default);
    line.setAttribute('stroke-width', '2');
    line.setAttribute('marker-end', 'url(#arrow-default)');
    edgesLayer.appendChild(line);
    _edgeLines.set(edge.id, line);

    // Weight label at midpoint
    const mx = (from.x + to.x) / 2;
    const my = (from.y + to.y) / 2;
    const weightLabel = svgEl('text');
    weightLabel.setAttribute('x', mx);
    weightLabel.setAttribute('y', my - 4);
    weightLabel.setAttribute('text-anchor', 'middle');
    weightLabel.setAttribute('font-size', '11');
    weightLabel.setAttribute('fill', '#64748b');
    weightLabel.textContent = edge.weight;
    edgesLayer.appendChild(weightLabel);
  }

  // Draw nodes
  for (const node of graph.nodes) {
    // Circle
    const circle = svgEl('circle');
    circle.setAttribute('data-node-id', node.id);
    circle.setAttribute('cx', node.x);
    circle.setAttribute('cy', node.y);
    circle.setAttribute('r', NODE_RADIUS);
    circle.setAttribute('fill', NODE_COLORS.unvisited);
    circle.setAttribute('stroke', '#1e293b');
    circle.setAttribute('stroke-width', '1.5');
    nodesLayer.appendChild(circle);
    _nodeCircles.set(node.id, circle);

    // Label
    const label = svgEl('text');
    label.setAttribute('x', node.x);
    label.setAttribute('y', node.y + 5);
    label.setAttribute('text-anchor', 'middle');
    label.setAttribute('font-size', '13');
    label.setAttribute('font-weight', 'bold');
    label.setAttribute('fill', '#fff');
    label.setAttribute('pointer-events', 'none');
    label.textContent = node.label;
    nodesLayer.appendChild(label);

    // X mark for blocked state (hidden by default)
    const xMark = svgEl('text');
    xMark.setAttribute('x', node.x);
    xMark.setAttribute('y', node.y + 6);
    xMark.setAttribute('text-anchor', 'middle');
    xMark.setAttribute('font-size', '18');
    xMark.setAttribute('font-weight', 'bold');
    xMark.setAttribute('fill', '#fff');
    xMark.setAttribute('pointer-events', 'none');
    xMark.setAttribute('display', 'none');
    xMark.textContent = '✕';
    nodesLayer.appendChild(xMark);
    _nodeXMarks.set(node.id, xMark);
  }
}

/**
 * Set the visual state of a node.
 * @param {string} nodeId
 * @param {'unvisited'|'active'|'visited'|'path'|'source'|'dest'} state
 */
export function setNodeState(nodeId, state) {
  const circle = _nodeCircles.get(nodeId);
  if (!circle) return;
  const color = NODE_COLORS[state] ?? NODE_COLORS.unvisited;
  circle.setAttribute('fill', color);
  // Show X mark only for blocked state
  const xMark = _nodeXMarks.get(nodeId);
  if (xMark) xMark.setAttribute('display', state === 'blocked' ? 'inline' : 'none');
}

/**
 * Set the visual state of an edge.
 * @param {string} edgeId
 * @param {'default'|'relaxing'|'path'} state
 */
export function setEdgeState(edgeId, state) {
  const line = _edgeLines.get(edgeId);
  if (!line) return;
  const color = EDGE_COLORS[state] ?? EDGE_COLORS.default;
  line.setAttribute('stroke', color);
  line.setAttribute('stroke-dasharray', state === 'blocked' ? '5,4' : 'none');
  const marker = state === 'relaxing' ? 'url(#arrow-relaxing)'
               : state === 'path'     ? 'url(#arrow-path)'
               :                        'url(#arrow-default)';
  line.setAttribute('marker-end', marker);
}

/**
 * Reset all nodes to 'unvisited' and all edges to 'default'.
 */
export function resetAll() {
  for (const [nodeId] of _nodeCircles) {
    setNodeState(nodeId, 'unvisited');
  }
  for (const [edgeId] of _edgeLines) {
    setEdgeState(edgeId, 'default');
  }
}

/**
 * Highlight source and destination nodes.
 * @param {string} sourceId
 * @param {string} destId
 */
export function highlightSourceDest(sourceId, destId) {
  setNodeState(sourceId, 'source');
  setNodeState(destId, 'dest');
}
