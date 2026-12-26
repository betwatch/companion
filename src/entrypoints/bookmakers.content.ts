import { adapterForHostname, hostPatterns } from '../adapters/registry';
import { isLinkedHostname } from '../utils/hosts';
import { reportUnsupported, runAdapter } from '../utils/run-adapter';
import { submissionSession } from '../utils/submission';
import { showStatus } from '../utils/status-overlay';

export default defineContentScript({
  matches: hostPatterns,
  // Every other bookmaker page gets no Companion code at all, so it has nothing to notice.
  includeGlobs: ['*bwcSelection=*'],
  // WXT otherwise posts the extension's ID to the page.
  noScriptStartedPostMessage: true,
  world: 'ISOLATED',
  allFrames: false,
  // Some apps (e.g. bearbet) rewrite the query string while booting, so read the
  // Betwatch parameters before any page script runs, then wait for the DOM.
  runAt: 'document_start',
  async main() {
    const search = location.search;
    if (!new URLSearchParams(search).has('bwcSelection')) return;
    const finish = submissionSession();
    const intent = browser.runtime.sendMessage({ action: 'claim-single' }).catch(() => 0);
    if (document.readyState === 'loading') {
      await new Promise((resolve) => document.addEventListener('DOMContentLoaded', resolve, { once: true }));
    }
    // Firefox slows background tabs so much that several sites never finish loading their race.
    if (import.meta.env.FIREFOX && document.hidden) {
      await new Promise((resolve) => document.addEventListener('visibilitychange', resolve, { once: true }));
    }
    const adapter = adapterForHostname(location.hostname);
    if (!adapter) return reportUnsupported(search, location.hostname);
    const view = await runAdapter(adapter.id, search, adapter.run);
    if (!view || !adapter.hostnames.some(host => isLinkedHostname(location.hostname, host))) return;
    const expires = await intent;
    const pressed = await finish(adapter.id, view, expires);
    if (pressed === 'confirm') {
      showStatus('unsupported', 'Submission attempted. Check for a receipt.', view);
    } else if (pressed === 'place') {
      showStatus('unsupported', 'Place pressed, not confirmed. Check your bets.', view);
    } else if (expires) {
      showStatus('unsupported', 'Auto-confirm stopped. Check the slip yourself.', view);
    }
  },
});
