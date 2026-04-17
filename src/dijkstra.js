/**
 * Run Dijkstra's algorithm and return a full step trace.
 * @param {Object} graph  - { nodes, edges }
 * @param {string} source - source node id
 * @param {string} dest   - destination node id
 * @param {Set<string>} [blockedNodes] - node ids to treat as impassable
 * @returns {{ steps: Step[], path: string[]|null, cost: number|null }}
 */
export function runDijkstra(graph, source, dest, blockedNodes = new Set()) {
  const nodeIds = new Set(graph.nodes.map(n => n.id));

  if (!nodeIds.has(source)) throw new RangeError(`Unknown node id: ${source}`);
  if (!nodeIds.has(dest))   throw new RangeError(`Unknown node id: ${dest}`);

  // Build adjacency map, skipping edges that touch blocked nodes
  const adj = new Map();
  for (const node of graph.nodes) adj.set(node.id, []);
  for (const edge of graph.edges) {
    if (blockedNodes.has(edge.from) || blockedNodes.has(edge.to)) continue;
    adj.get(edge.from).push({ to: edge.to, edgeId: edge.id, weight: edge.weight });
  }

  const INF = Infinity;
  const dist = new Map();
  const prev = new Map();   // predecessor node id
  const prevEdge = new Map(); // predecessor edge id
  const finalized = new Set();
  const steps = [];

  for (const id of nodeIds) dist.set(id, INF);
  dist.set(source, 0);

  // Min-priority queue as a sorted array of { id, d }
  const pq = [{ id: source, d: 0 }];

  while (pq.length > 0) {
    // Pop minimum
    pq.sort((a, b) => a.d - b.d);
    const { id: u, d: du } = pq.shift();

    // Skip stale entries or blocked nodes
    if (finalized.has(u)) continue;
    if (du > dist.get(u)) continue;
    if (blockedNodes.has(u)) continue;

    steps.push({ type: 'visit', nodeId: u });
    finalized.add(u);

    // Relax neighbors
    for (const { to: v, edgeId, weight } of adj.get(u)) {
      if (finalized.has(v)) continue;
      const newDist = dist.get(u) + weight;
      if (newDist < dist.get(v)) {
        dist.set(v, newDist);
        prev.set(v, u);
        prevEdge.set(v, edgeId);
        steps.push({ type: 'relax', edgeId, nodeId: v, dist: newDist });
        pq.push({ id: v, d: newDist });
      }
    }

    steps.push({ type: 'finalize', nodeId: u });
  }

  steps.push({ type: 'done' });

  // Reconstruct path
  if (dist.get(dest) === INF) {
    return { steps, path: null, cost: null };
  }

  const path = [];
  let cur = dest;
  while (cur !== undefined) {
    path.unshift(cur);
    cur = prev.get(cur);
  }

  return { steps, path, cost: dist.get(dest) };
}
