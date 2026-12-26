import { submissionButton, type Step } from '../adapters/slip';
import type { BetView } from './status-overlay';

const order: Step[] = ['review', 'place', 'confirm'];
// Sites re-render the footer after a stake, and some ask their server before showing Confirm.
const firstWait = 2_000;
const nextWait = 8_000;

// Start watching before prefill, including while the bookmaker loads.
export function submissionSession() {
  const controller = new AbortController();
  const { signal } = controller;
  const stop = () => controller.abort();
  window.addEventListener('pagehide', stop, { signal });
  document.addEventListener('visibilitychange', stop, { signal });
  // Not "submit": the browser marks it trusted even when our own press causes it, and a
  // person cannot submit a form without one of these first.
  for (const type of ['pointerdown', 'keydown', 'click', 'input']) {
    document.addEventListener(type, event => { if (event.isTrusted) stop(); }, { capture: true, signal });
  }
  window.setTimeout(stop, 30_000);

  /** Presses Review, Place and Confirm at most once each, and returns the last one pressed. */
  return async (adapter: string, view: BetView, expires: number): Promise<Step | undefined> => {
    // Betmakers and some Whitelabel sites rewrite their URL while loading, so compare from here.
    const url = location.href;
    const active = () => !signal.aborted && !document.hidden && location.href === url;
    let last: Step | undefined;
    // Let the reactive footer reflect the new stake.
    await new Promise(resolve => setTimeout(resolve, 200));
    let deadline = Date.now() + firstWait;
    while (active() && last !== 'confirm' && Date.now() < deadline) {
      // Re-read the whole slip before every press. A step already taken is never repeated,
      // so a rejected bet that returns to its Place or Confirm button is left alone.
      const next = submissionButton(adapter, view);
      const ahead = next && (last == null || order.indexOf(next.step) > order.indexOf(last));
      // Review is not binding. Place can spend money at once, so both later steps need the grant.
      if (ahead && (next.step === 'review' || Date.now() < expires)) {
        last = next.step;
        deadline = Date.now() + nextWait;
        next.button.click();
      }
      await new Promise(resolve => setTimeout(resolve, 100));
    }
    stop();
    return last;
  };
}
