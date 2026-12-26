import { parseBetContext } from './bet-context';
import { parseBetRequest, type BetRequest } from './bet-request';
import type { BetslipResult } from './betslip-result';
import { showStatus, showUnsupportedProvider, type BetView } from './status-overlay';

export type BetslipAdapter = (request: BetRequest) => Promise<BetslipResult | void>;

// Grsbet and laserbet check a new browser for several seconds before they load the race.
const timeoutMs = 20_000;

function normalizeName(name: string): string {
  return name.toLowerCase().replace(/[^a-z0-9]/g, '');
}

export function viewFor(search: string, hostname: string): BetView | null {
  const request = parseBetRequest(search);
  return request == null ? null : { request, context: parseBetContext(search), hostname };
}

// A reload, Back/Forward or restored tab loads the same link again. Adapters
// clear the slip before adding, so a second run would wipe bets added since.
function revisit(): boolean {
  const [entry] = performance.getEntriesByType('navigation') ?? [];
  const type = (entry as PerformanceNavigationTiming | undefined)?.type;
  return type === 'reload' || type === 'back_forward';
}

export async function runAdapter(name: string, search: string, adapter: BetslipAdapter): Promise<BetView | undefined> {
  const view = viewFor(search, location.hostname);
  if (view == null || revisit()) return;
  const details = { adapter: name };

  showStatus('working', `Finding number ${view.request.selectionNumber}…`, view, details);
  let timedOut = false;
  const timeout = window.setTimeout(() => {
    timedOut = true;
    showStatus('error', "Race didn't load. Add it yourself.", view, { ...details, timeoutMs });
    console.warn(`[Betwatch Companion][${name}] timed out`);
  }, timeoutMs);

  try {
    const found = (await adapter(view.request)) ?? {};
    if (timedOut) return;
    const result: BetView = { ...view, found };
    const expected = view.context.runnerName;
    // Numbers can differ between a bookmaker and Betwatch after late changes;
    // a different name means the wrong runner may be on the slip.
    if (expected != null && found.runnerName != null && normalizeName(expected) !== normalizeName(found.runnerName)) {
      showStatus('error', `Not ${expected}. Check the slip.`, result, details);
      return;
    }
    showStatus(
      'ready',
      view.request.stake === 0
        ? 'Enter a stake, then place it yourself.'
        : 'Review your slip before placing a bet.',
      result,
      details,
    );
    return result;
  } catch (error) {
    if (timedOut) return;
    const message = error instanceof Error ? error.message : 'Unexpected adapter failure';
    showStatus('error', message, view, details);
    console.warn(`[Betwatch Companion][${name}] ${message}`);
  } finally {
    window.clearTimeout(timeout);
  }
}

export function reportUnsupported(search: string, hostname: string): void {
  const view = viewFor(search, hostname);
  if (view != null && !revisit()) showUnsupportedProvider(view);
}
