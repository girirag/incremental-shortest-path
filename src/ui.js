/**
 * Compute delay in ms from slider value.
 * delay = 2000 - (sliderValue / 100) * 1900
 * @param {number} value - slider value 0–100
 * @returns {number} delay in ms
 */
function computeDelay(value) {
  return 2000 - (value / 100) * 1900;
}

/**
 * Initialize the UI: populate selectors, wire event handlers.
 * @param {{ graph, onRun, onPlay, onPause, onStep, onReset, onSpeedChange }} options
 */
export function initUI({ graph, onRun, onPlay, onPause, onStep, onReset, onSpeedChange }) {
  const sourceSelect  = document.getElementById('source-select');
  const destSelect    = document.getElementById('dest-select');
  const faultySelect  = document.getElementById('faulty-select');
  const speedSlider   = document.getElementById('speed-slider');
  const speedDisplay  = document.getElementById('speed-display');

  // Populate source, dest, and faulty selects with node ids
  const nodeIds = graph.nodes.map(n => n.id);
  for (const id of nodeIds) {
    const optA = document.createElement('option');
    optA.value = id; optA.textContent = id;
    sourceSelect.appendChild(optA);

    const optB = document.createElement('option');
    optB.value = id; optB.textContent = id;
    destSelect.appendChild(optB);

    const optC = document.createElement('option');
    optC.value = id; optC.textContent = id;
    faultySelect.appendChild(optC);
  }

  // Set initial speed display
  const initialDelay = computeDelay(Number(speedSlider.value));
  speedDisplay.textContent = `${initialDelay}ms`;

  // Wire buttons
  const btnRun   = document.getElementById('btn-run');
  const btnPlay  = document.getElementById('btn-play');
  const btnPause = document.getElementById('btn-pause');
  const btnStep  = document.getElementById('btn-step');
  const btnReset = document.getElementById('btn-reset');

  if (btnRun   && onRun)   btnRun.addEventListener('click', onRun);
  if (btnPlay  && onPlay)  btnPlay.addEventListener('click', onPlay);
  if (btnPause && onPause) btnPause.addEventListener('click', onPause);
  if (btnStep  && onStep)  btnStep.addEventListener('click', onStep);
  if (btnReset && onReset) btnReset.addEventListener('click', onReset);

  // Wire speed slider
  speedSlider.addEventListener('input', () => {
    const delay = computeDelay(Number(speedSlider.value));
    speedDisplay.textContent = `${delay}ms`;
    if (onSpeedChange) onSpeedChange(delay);
  });
}

/**
 * Update the result panel.
 * @param {string[]|null} path - ordered node ids, or null
 * @param {number|null} cost - total cost, or null
 */
export function setResult(path, cost) {
  const resultPath = document.getElementById('result-path');
  const resultCost = document.getElementById('result-cost');
  if (path === null) {
    resultPath.textContent = 'No path found';
    resultCost.textContent = '—';
  } else {
    resultPath.textContent = path.join(' → ');
    resultCost.textContent = String(cost);
  }
}

/**
 * Show an inline validation error.
 * @param {string} message
 */
export function showError(message) {
  document.getElementById('selector-error').textContent = message;
}

/**
 * Clear the inline validation error.
 */
export function clearError() {
  document.getElementById('selector-error').textContent = '';
}

/**
 * Get the currently selected source node id.
 * @returns {string}
 */
export function getSource() {
  return document.getElementById('source-select').value;
}

/**
 * Get the currently selected destination node id.
 * @returns {string}
 */
export function getDest() {
  return document.getElementById('dest-select').value;
}

/**
 * Get the set of selected faulty (blocked) node ids.
 * @returns {Set<string>}
 */
export function getFaultyNodes() {
  const select = document.getElementById('faulty-select');
  return new Set([...select.selectedOptions].map(o => o.value));
}

/**
 * Get the current animation delay in ms from the speed slider.
 * @returns {number}
 */
export function getCurrentSpeed() {
  return computeDelay(Number(document.getElementById('speed-slider').value));
}
