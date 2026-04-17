import { GRAPH } from './graph-data.js';
import { runDijkstra } from './dijkstra.js';
import * as renderer from './renderer.js';
import { createAnimator } from './animator.js';
import * as ui from './ui.js';

let animator = null;

function enableControls() {
  document.getElementById('btn-run').disabled = false;
  document.getElementById('btn-play').disabled = false;
  document.getElementById('btn-pause').disabled = false;
  document.getElementById('btn-step').disabled = false;
  document.getElementById('btn-reset').disabled = false;
}

function disableControls() {
  document.getElementById('btn-run').disabled = false;
  document.getElementById('btn-play').disabled = true;
  document.getElementById('btn-pause').disabled = true;
  document.getElementById('btn-step').disabled = true;
  document.getElementById('btn-reset').disabled = true;
}

function onRun() {
  const source = ui.getSource();
  const dest = ui.getDest();
  const faultyNodes = ui.getFaultyNodes();

  if (source === dest) {
    ui.showError('Source and destination must be different');
    return;
  }
  if (faultyNodes.has(source) || faultyNodes.has(dest)) {
    ui.showError('Source and destination cannot be faulty nodes');
    return;
  }

  ui.clearError();

  // Stop any in-progress animation before starting a new one
  if (animator) animator.pause();
  renderer.resetAll();

  // Mark blocked nodes and their edges visually
  for (const nodeId of faultyNodes) {
    renderer.setNodeState(nodeId, 'blocked');
  }
  for (const edge of GRAPH.edges) {
    if (faultyNodes.has(edge.from) || faultyNodes.has(edge.to)) {
      renderer.setEdgeState(edge.id, 'blocked');
    }
  }

  const { steps, path, cost } = runDijkstra(GRAPH, source, dest, faultyNodes);

  // Compute path edge ids
  const pathEdgeIds = [];
  if (path && path.length > 1) {
    for (let i = 0; i < path.length - 1; i++) {
      const from = path[i];
      const to = path[i + 1];
      const edge = GRAPH.edges.find(e => e.from === from && e.to === to);
      if (edge) pathEdgeIds.push(edge.id);
    }
  }

  animator = createAnimator(steps, pathEdgeIds, renderer, () => {
    ui.setResult(path, cost);
    // Re-apply blocked visuals after animation (path highlight may have overwritten)
    for (const nodeId of faultyNodes) renderer.setNodeState(nodeId, 'blocked');
    enableControls();
  });

  renderer.highlightSourceDest(source, dest);
  enableControls();
  animator.play();
}

function onPlay() {
  animator?.play();
}

function onPause() {
  animator?.pause();
}

function onStep() {
  animator?.stepForward();
}

function onReset() {
  animator?.reset();
  renderer.highlightSourceDest(ui.getSource(), ui.getDest());
  ui.clearError();
  enableControls();
}

function onSpeedChange(delay) {
  animator?.setDelay(delay);
}

document.addEventListener('DOMContentLoaded', () => {
  const svgEl = document.getElementById('graph-svg');
  renderer.initRenderer(svgEl, GRAPH);
  ui.initUI({ graph: GRAPH, onRun, onPlay, onPause, onStep, onReset, onSpeedChange });
  disableControls();
});
