import { PendingSingles, trustedOrigin, validDestination } from '../utils/intent';

export default defineBackground(() => {
  const pending = new PendingSingles();
  browser.runtime.onMessage.addListener((message, sender, respond) => {
    if (sender.id !== browser.runtime.id || sender.frameId !== 0 || sender.tab?.id == null || !sender.url) return;
    if (message.action === 'claim-single') {
      respond(pending.claim(sender.tab.id, sender.url));
      return;
    }
    if (message.action !== 'open-single' || !sender.tab.active || !trustedOrigin(new URL(sender.url).origin)
      || !validDestination(message.url)) return;
    // Allocate the tab before navigation so even a cached page cannot race issuance.
    void browser.tabs.create({ url: 'about:blank', windowId: sender.tab.windowId }).then(tab => {
      if (tab.id == null) return;
      pending.issue(tab.id, message.url);
      return browser.tabs.update(tab.id, { url: message.url });
    });
    respond(true);
  });
});
