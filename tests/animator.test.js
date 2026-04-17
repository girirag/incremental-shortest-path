// @vitest-environment jsdom
import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import * as fc from 'fast-check';
import { createAnimator } from '../src/animator.js';

// ---------------------------------------------------------------------------
// Mock renderer factory
// ---------------------------------------------------------------------------

function makeMockRenderer() {
  return {
    setNodeState: vi.fn(),
    setEdgeState: vi.fn(),
    resetAll: vi.fn(),
  };
}

// ---------------------------------------------------------------------------
// Unit Tests
// ---------------------------------------------------------------------------

describe('animator — unit tests', () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it('play() advances steps on timer ticks', () => {
    const steps = [
      { type: 'visit', nodeId: 'A' },
      { type: 'finalize', nodeId: 'A' },
      { type: 'done' },
    ];
    const renderer = makeMockRenderer();
    const onDone = vi.fn();
    const animator = createAnimator(steps, [], renderer, onDone);

    animator.play();
    vi.advanceTimersByTime(500);
    expect(renderer.setNodeState).toHaveBeenCalledWith('A', 'active');

    vi.advanceTimersByTime(500);
    expect(renderer.setNodeState).toHaveBeenCalledWith('A', 'visited');

    vi.advanceTimersByTime(500);
    expect(onDone).toHaveBeenCalledTimes(1);
  });

  it('play() when already playing is a no-op (timer count does not increase)', () => {
    const steps = [{ type: 'visit', nodeId: 'A' }, { type: 'done' }];
    const renderer = makeMockRenderer();
    const animator = createAnimator(steps, [], renderer, vi.fn());

    animator.play();
    const timersBefore = vi.getTimerCount();
    animator.play(); // second call — should be no-op
    expect(vi.getTimerCount()).toBe(timersBefore);
  });

  it('pause() when not playing is a no-op', () => {
    const steps = [{ type: 'visit', nodeId: 'A' }];
    const renderer = makeMockRenderer();
    const animator = createAnimator(steps, [], renderer, vi.fn());

    // Should not throw
    expect(() => animator.pause()).not.toThrow();
  });

  it('pause() stops playback mid-trace', () => {
    const steps = [
      { type: 'visit', nodeId: 'A' },
      { type: 'visit', nodeId: 'B' },
      { type: 'done' },
    ];
    const renderer = makeMockRenderer();
    const onDone = vi.fn();
    const animator = createAnimator(steps, [], renderer, onDone);

    animator.play();
    vi.advanceTimersByTime(500); // processes step 0
    animator.pause();
    vi.advanceTimersByTime(2000); // no more steps should fire

    expect(renderer.setNodeState).toHaveBeenCalledTimes(1);
    expect(onDone).not.toHaveBeenCalled();
  });

  it('stepForward() advances one step immediately', () => {
    const steps = [
      { type: 'visit', nodeId: 'A' },
      { type: 'finalize', nodeId: 'A' },
    ];
    const renderer = makeMockRenderer();
    const animator = createAnimator(steps, [], renderer, vi.fn());

    animator.stepForward();
    expect(renderer.setNodeState).toHaveBeenCalledWith('A', 'active');
    expect(renderer.setNodeState).toHaveBeenCalledTimes(1);
  });

  it('stepForward() at end of trace is a no-op', () => {
    const steps = [{ type: 'done' }];
    const renderer = makeMockRenderer();
    const onDone = vi.fn();
    const animator = createAnimator(steps, [], renderer, onDone);

    animator.stepForward(); // processes 'done'
    onDone.mockClear();

    animator.stepForward(); // should be no-op
    expect(onDone).not.toHaveBeenCalled();
    expect(renderer.setNodeState).not.toHaveBeenCalled();
  });

  it('reset() during playback stops the timer and calls renderer.resetAll()', () => {
    const steps = [
      { type: 'visit', nodeId: 'A' },
      { type: 'visit', nodeId: 'B' },
      { type: 'done' },
    ];
    const renderer = makeMockRenderer();
    const onDone = vi.fn();
    const animator = createAnimator(steps, [], renderer, onDone);

    animator.play();
    vi.advanceTimersByTime(500); // step 0 fires
    animator.reset();
    vi.advanceTimersByTime(2000); // no more steps should fire

    expect(renderer.resetAll).toHaveBeenCalledTimes(1);
    expect(onDone).not.toHaveBeenCalled();
  });

  it('reset() resets step index so play() starts from beginning', () => {
    const steps = [
      { type: 'visit', nodeId: 'A' },
      { type: 'done' },
    ];
    const renderer = makeMockRenderer();
    const onDone = vi.fn();
    const animator = createAnimator(steps, [], renderer, onDone);

    animator.stepForward(); // advance to step 1
    animator.reset();
    animator.stepForward(); // should process step 0 again
    expect(renderer.setNodeState).toHaveBeenLastCalledWith('A', 'active');
  });

  it('setDelay with non-finite input defaults to 500ms', () => {
    const steps = [{ type: 'visit', nodeId: 'A' }, { type: 'done' }];
    const renderer = makeMockRenderer();
    const animator = createAnimator(steps, [], renderer, vi.fn());

    animator.setDelay(Infinity);
    animator.play();
    // At 499ms nothing should have fired yet (delay is 500)
    vi.advanceTimersByTime(499);
    expect(renderer.setNodeState).not.toHaveBeenCalled();
    vi.advanceTimersByTime(1);
    expect(renderer.setNodeState).toHaveBeenCalledTimes(1);
  });

  it('setDelay with value below 100 clamps to 100', () => {
    const steps = [{ type: 'visit', nodeId: 'A' }, { type: 'done' }];
    const renderer = makeMockRenderer();
    const animator = createAnimator(steps, [], renderer, vi.fn());

    animator.setDelay(10);
    animator.play();
    vi.advanceTimersByTime(99);
    expect(renderer.setNodeState).not.toHaveBeenCalled();
    vi.advanceTimersByTime(1);
    expect(renderer.setNodeState).toHaveBeenCalledTimes(1);
  });

  it('setDelay with value above 2000 clamps to 2000', () => {
    const steps = [{ type: 'visit', nodeId: 'A' }, { type: 'done' }];
    const renderer = makeMockRenderer();
    const animator = createAnimator(steps, [], renderer, vi.fn());

    animator.setDelay(9999);
    animator.play();
    vi.advanceTimersByTime(1999);
    expect(renderer.setNodeState).not.toHaveBeenCalled();
    vi.advanceTimersByTime(1);
    expect(renderer.setNodeState).toHaveBeenCalledTimes(1);
  });

  it('done step highlights path edges and calls onDone', () => {
    const steps = [{ type: 'done' }];
    const renderer = makeMockRenderer();
    const onDone = vi.fn();
    const animator = createAnimator(steps, ['A-B', 'B-C'], renderer, onDone);

    animator.stepForward();
    expect(renderer.setEdgeState).toHaveBeenCalledWith('A-B', 'path');
    expect(renderer.setEdgeState).toHaveBeenCalledWith('B-C', 'path');
    expect(onDone).toHaveBeenCalledTimes(1);
  });

  it('done step with null pathEdgeIds does not throw', () => {
    const steps = [{ type: 'done' }];
    const renderer = makeMockRenderer();
    const onDone = vi.fn();
    const animator = createAnimator(steps, null, renderer, onDone);

    expect(() => animator.stepForward()).not.toThrow();
    expect(onDone).toHaveBeenCalledTimes(1);
  });
});

// ---------------------------------------------------------------------------
// Property 9: Step Trace Renderer State Mapping
// Feature: graph-traversal-visualizer, Property 9: Step Trace Renderer State Mapping
// Validates: Requirements 4.1, 4.2, 4.3, 4.4
// ---------------------------------------------------------------------------

describe('Property 9 — Step Trace Renderer State Mapping', () => {
  // Feature: graph-traversal-visualizer, Property 9: Step Trace Renderer State Mapping
  it('each step type causes the correct renderer method call', () => {
    const nodeIdArb = fc.string({ minLength: 1, maxLength: 4 });
    const edgeIdArb = fc.string({ minLength: 1, maxLength: 6 });

    const stepArb = fc.oneof(
      nodeIdArb.map(nodeId => ({ type: 'visit', nodeId })),
      nodeIdArb.map(nodeId => ({ type: 'finalize', nodeId })),
      edgeIdArb.map(edgeId => ({ type: 'relax', edgeId })),
      fc.constant({ type: 'done' })
    );

    fc.assert(
      fc.property(
        fc.array(stepArb, { minLength: 1, maxLength: 20 }),
        fc.array(edgeIdArb, { minLength: 0, maxLength: 5 }),
        (steps, pathEdgeIds) => {
          const renderer = makeMockRenderer();
          const onDone = vi.fn();
          const animator = createAnimator(steps, pathEdgeIds, renderer, onDone);

          // Process all steps via stepForward
          for (let i = 0; i < steps.length; i++) {
            animator.stepForward();
          }

          // Verify each step produced the correct renderer call
          let nodeStateCallIdx = 0;
          let edgeStateCallIdx = 0;
          const nodeStateCalls = renderer.setNodeState.mock.calls;
          const edgeStateCalls = renderer.setEdgeState.mock.calls;

          for (const step of steps) {
            if (step.type === 'visit') {
              const call = nodeStateCalls[nodeStateCallIdx++];
              if (!call || call[0] !== step.nodeId || call[1] !== 'active') return false;
            } else if (step.type === 'finalize') {
              const call = nodeStateCalls[nodeStateCallIdx++];
              if (!call || call[0] !== step.nodeId || call[1] !== 'visited') return false;
            } else if (step.type === 'relax') {
              // relax calls setEdgeState with 'relaxing' — but done steps also call setEdgeState
              // We check in order: relax steps come before done in the call sequence
              const call = edgeStateCalls[edgeStateCallIdx++];
              if (!call || call[0] !== step.edgeId || call[1] !== 'relaxing') return false;
            } else if (step.type === 'done') {
              // All path edges should have been set to 'path'
              for (const edgeId of pathEdgeIds) {
                const call = edgeStateCalls[edgeStateCallIdx++];
                if (!call || call[0] !== edgeId || call[1] !== 'path') return false;
              }
            }
          }
          return true;
        }
      ),
      { numRuns: 100 }
    );
  });
});

// ---------------------------------------------------------------------------
// Property 11: Speed Delay Clamping
// Feature: graph-traversal-visualizer, Property 11: Speed Delay Clamping
// Validates: Requirements 4.5, 5.1
// ---------------------------------------------------------------------------

describe('Property 11 — Speed Delay Clamping', () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  // Feature: graph-traversal-visualizer, Property 11: Speed Delay Clamping
  it('setDelay clamps any finite numeric input to [100, 2000]', () => {
    fc.assert(
      fc.property(
        fc.float({ noNaN: true, noDefaultInfinity: true, min: -1e6, max: 1e6 }),
        (ms) => {
          const steps = [{ type: 'visit', nodeId: 'X' }, { type: 'done' }];
          const renderer = makeMockRenderer();
          const animator = createAnimator(steps, [], renderer, vi.fn());

          animator.setDelay(ms);
          animator.play();

          const expectedDelay = Math.min(2000, Math.max(100, ms));

          // Just before the expected delay: step should NOT have fired
          vi.advanceTimersByTime(expectedDelay - 1);
          const firedEarly = renderer.setNodeState.mock.calls.length > 0;

          // At the expected delay: step SHOULD have fired
          vi.advanceTimersByTime(1);
          const firedOnTime = renderer.setNodeState.mock.calls.length > 0;

          // Reset for next iteration
          vi.clearAllTimers();
          renderer.setNodeState.mockClear();

          return !firedEarly && firedOnTime;
        }
      ),
      { numRuns: 100 }
    );
  });
});
