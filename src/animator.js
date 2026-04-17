/**
 * animator.js — Playback engine for the graph traversal visualizer.
 *
 * @param {Array}    steps       - Step trace from runDijkstra
 * @param {Array}    pathEdgeIds - Edge ids forming the shortest path (may be empty/null)
 * @param {Object}   renderer    - { setNodeState, setEdgeState, resetAll }
 * @param {Function} onDone      - Called after the final step is processed
 * @returns {{ play, pause, stepForward, reset, setDelay }}
 */
export function createAnimator(steps, pathEdgeIds, renderer, onDone) {
  let currentIndex = 0;
  let delay = 500;
  let timerId = null;
  let playing = false;

  const safePathEdgeIds = pathEdgeIds ?? [];

  function processStep(step) {
    if (step.type === 'visit') {
      renderer.setNodeState(step.nodeId, 'active');
    } else if (step.type === 'finalize') {
      renderer.setNodeState(step.nodeId, 'visited');
    } else if (step.type === 'relax') {
      renderer.setEdgeState(step.edgeId, 'relaxing');
    } else if (step.type === 'done') {
      for (const edgeId of safePathEdgeIds) {
        renderer.setEdgeState(edgeId, 'path');
      }
      onDone();
    }
  }

  function scheduleNext() {
    timerId = setTimeout(() => {
      if (currentIndex >= steps.length) {
        playing = false;
        return;
      }
      processStep(steps[currentIndex]);
      currentIndex++;
      if (currentIndex < steps.length && playing) {
        scheduleNext();
      } else {
        playing = false;
        timerId = null;
      }
    }, delay);
  }

  function play() {
    if (playing) return;
    if (currentIndex >= steps.length) return;
    playing = true;
    scheduleNext();
  }

  function pause() {
    if (!playing) return;
    playing = false;
    if (timerId !== null) {
      clearTimeout(timerId);
      timerId = null;
    }
  }

  function stepForward() {
    if (currentIndex >= steps.length) return;
    processStep(steps[currentIndex]);
    currentIndex++;
  }

  function reset() {
    pause();
    currentIndex = 0;
    renderer.resetAll();
  }

  function setDelay(ms) {
    if (!isFinite(ms)) {
      delay = 500;
      return;
    }
    delay = Math.min(2000, Math.max(100, ms));
  }

  return { play, pause, stepForward, reset, setDelay };
}
