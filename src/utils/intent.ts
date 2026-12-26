import { adapterForHostname } from '../adapters/registry';
import { parseBetRequest } from './bet-request';
import { isLinkedHostname } from './hosts';

export function trustedOrigin(origin: string) {
  return origin === 'https://beta.betwatch.com' || (import.meta.env.DEV && origin === 'https://www.betwatch.localhost');
}

export function validDestination(value: string) {
  const url = URL.parse(value);
  if (!url || url.protocol !== 'https:' || url.port || url.username || url.password) return false;
  const adapter = adapterForHostname(url.hostname);
  return adapter?.hostnames.some(host => isLinkedHostname(url.hostname, host))
    && !!parseBetRequest(url.search);
}

// Only the background worker can issue an intent. Worker restarts discard it. Adapters
// may take 20 seconds, and some sites then check the bet before showing Confirm.
const lifetime = 30_000;

export class PendingSingles {
  private tabs = new Map<number, { url: string; expires: number }>();

  issue(tab: number, url: string) {
    this.tabs.set(tab, { url, expires: Date.now() + lifetime });
    setTimeout(() => this.tabs.delete(tab), lifetime);
  }

  claim(tab: number, url: string) {
    const pending = this.tabs.get(tab);
    this.tabs.delete(tab);
    // Punt123 and PlayWest redirect www to the bare domain, and Betfair sends its short link
    // to the page of the same market. Everything else must match.
    const bare = (value: string) => value.replace(/^https:\/\/www\./, 'https://')
      .replace(/^(https:\/\/betfair\.com\.au\/)(?:dl|exchange\/plus\/[a-z-]+\/market)\//, '$1');
    return pending && bare(pending.url) === bare(url) && pending.expires > Date.now() ? pending.expires : 0;
  }
}
