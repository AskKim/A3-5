#!/usr/bin/env node
//
// PART 1 — FOR HUMANS: Answers one question in one place: is the full sweep finished?
// PART 2 — FOR AI / DEVELOPERS:
//
// prompts/preflight/uni/scripts/sweep-status.mjs — the one definition of "the sweep is finished"
//
// Three places need this answer: the release guard in preflight-log.mjs, the `--require-sweep`
// self-check in preflight-state.mjs, and the test that covers both. It lives here, small and pure,
// so the answer comes from one place instead of copies that quietly disagree.

/** A step belongs to the sweep unless it opted into the release track. */
export const trackOf = (step) => step.track ?? 'preflight';

/** Step ids already `completed` for this state's branch and version. */
export function completedStepIds(state) {
  return new Set(
    (state?.history ?? [])
      .filter(
        (entry) =>
          entry &&
          entry.status === 'completed' &&
          entry.branch === state.active_branch &&
          entry.version === state.target_version
      )
      .map((entry) => entry.step_id)
  );
}

/**
 * Completeness of one phase's sweep steps. Every sweep step counts: nothing retires in the launcher.
 */
export function phaseStatus(state, steps, phase) {
  const phaseSteps = (steps ?? []).filter(
    (step) => trackOf(step) === 'preflight' && step.phase === phase
  );
  const done = completedStepIds(state);
  const missing = phaseSteps.filter((step) => !done.has(step.id)).map((step) => step.id);
  return {
    phase,
    total: phaseSteps.length,
    completed: phaseSteps.length - missing.length,
    missing,
    complete: phaseSteps.length > 0 && missing.length === 0,
  };
}

/**
 * The sweep-track steps one runner can actually reach, in phase order, plus what it still owes.
 *
 * The read half of a launcher run: `--plan` prints this before a step is opened, and it must agree
 * with `sweepStatus` on two points — the release track is not a sweep step, and completeness is
 * keyed on branch + version rather than HEAD. A runner with no bracket on a step (ai-studio in
 * Phase B, antigravity in Phase A) never sees it.
 */
export function planSteps(state, steps, platform) {
  const ordered = ['A', 'B'].flatMap((phase) =>
    (steps ?? []).filter(
      (step) =>
        trackOf(step) === 'preflight' &&
        step.phase === phase &&
        (step.runners ?? []).includes(platform)
    )
  );
  const done = completedStepIds(state);
  return { ordered, remaining: ordered.filter((step) => !done.has(step.id)) };
}

/** The first runnable step of a phase, or null when the phase has nothing left. */
export function nextMissingStepId(state, steps, phase) {
  const done = completedStepIds(state);
  const step = (steps ?? []).find(
    (candidate) =>
      trackOf(candidate) === 'preflight' &&
      candidate.phase === phase &&
      !done.has(candidate.id)
  );
  return step ? step.id : null;
}

/**
 * Sweep completeness for the branch and version recorded in `state`.
 *
 * Keyed on branch + version, deliberately not HEAD: the sweep commits its own doc changes, so a
 * HEAD-pinned rule would fail the moment it finished. That trade is what lets a sweep finished at an
 * older commit satisfy the release precondition, and it is stated in the launcher's Release Track
 * section.
 *
 * `missing` is the ordered list of sweep step ids with no `completed` entry for this branch and
 * version. A failed entry is not `completed`, so it counts as missing here too.
 */
export function sweepStatus(state, steps) {
  const sweep = (steps ?? []).filter((step) => trackOf(step) === 'preflight');
  const done = completedStepIds(state);
  const missing = sweep.filter((step) => !done.has(step.id)).map((step) => step.id);
  return { total: sweep.length, completed: sweep.length - missing.length, missing };
}
