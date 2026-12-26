import { installMarker } from '../utils/marker';
import { trustedOrigin, validDestination } from '../utils/intent';

export default defineContentScript({
  matches: ['https://*.betwatch.com/*', 'https://*.betwatch.localhost/*'],
  runAt: 'document_start',
  allFrames: false,
  world: 'ISOLATED',
  main() {
    if (trustedOrigin(location.origin)) {
      let click: MouseEvent | undefined;
      window.addEventListener('click', event => {
        click = event.isTrusted && event.button === 0 && event.detail <= 1
          && event.target instanceof Element && event.target.closest('button[data-bwc-single]:enabled')
          ? event : undefined;
      }, true);
      document.addEventListener('betwatch:open-single', event => {
        if (!click?.eventPhase || document.hidden || !event.cancelable || !browser.runtime.id) return;
        click = undefined;
        const { url, userId } = (event as CustomEvent).detail ?? {};
        if (!validDestination(url) || !userId || localStorage.getItem(`betwatch:companion:auto-confirm:${userId}`) !== '1') return;
        event.preventDefault();
        void browser.runtime.sendMessage({ action: 'open-single', url });
      });
    }
    if (document.documentElement != null) {
      installMarker();
      return;
    }

    document.addEventListener('DOMContentLoaded', () => installMarker(), { once: true });
  },
});
