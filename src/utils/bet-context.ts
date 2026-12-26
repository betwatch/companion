// Display-only facts Betwatch knew when the user clicked. They never choose an
// outcome: adapters act on BetRequest alone, so a missing or malformed field
// only means the overlay shows less.
export type BetContext = Readonly<{
  runnerName?: string;
  eventName?: string;
  price?: number;
  /** Betwatch's generated silk SVG for this runner. */
  silkUrl?: string;
  /** Greyhound rug colour set: Australian or British/Irish. */
  rug?: 'au' | 'eu';
}>;

export const contextKeys = ['bwcName', 'bwcEvent', 'bwcPrice', 'bwcSilk', 'bwcRug'] as const;

const maxTextLength = 80;
const priceAmount = /^[1-9]\d{0,3}(?:\.\d{1,2})?$/;

function text(params: URLSearchParams, key: string): string | undefined {
  const values = params.getAll(key);
  if (values.length !== 1) return undefined;
  // Strip control characters and collapse whitespace; the overlay sets
  // textContent, so this is about legibility, not escaping.
  const value = values[0]!.replace(/[\u0000-\u001f\u007f]/g, '').replace(/\s+/g, ' ').trim();
  return value.length > 0 && value.length <= maxTextLength ? value : undefined;
}

function price(params: URLSearchParams): number | undefined {
  const values = params.getAll('bwcPrice');
  if (values.length !== 1 || !priceAmount.test(values[0]!)) return undefined;
  const value = Number(values[0]);
  return value > 1 ? value : undefined;
}

// The link may only point the card at Betwatch's own silk renderer, so a
// crafted link cannot make bookmaker pages load arbitrary images.
const silkPath = /^(?:\/api)?\/racing\/selections\/[0-9a-f]{24}\/silk$/;
function silk(params: URLSearchParams): string | undefined {
  const values = params.getAll('bwcSilk');
  if (values.length !== 1) return undefined;
  try {
    const url = new URL(values[0]!);
    const host = url.hostname;
    const betwatch = host === 'betwatch.com' || host.endsWith('.betwatch.com') || host.endsWith('.betwatch.localhost');
    return url.protocol === 'https:' && betwatch && !url.username && !url.password && !url.search && !url.hash && silkPath.test(url.pathname)
      ? url.href
      : undefined;
  } catch {
    return undefined;
  }
}

function rug(params: URLSearchParams): 'au' | 'eu' | undefined {
  const values = params.getAll('bwcRug');
  return values.length === 1 && (values[0] === 'au' || values[0] === 'eu') ? values[0] : undefined;
}

export function parseBetContext(search: string): BetContext {
  const params = new URLSearchParams(search);
  const context: { runnerName?: string; eventName?: string; price?: number; silkUrl?: string; rug?: 'au' | 'eu' } = {};
  const runnerName = text(params, 'bwcName');
  const eventName = text(params, 'bwcEvent');
  const betwatchPrice = price(params);
  if (runnerName != null) context.runnerName = runnerName;
  if (eventName != null) context.eventName = eventName;
  if (betwatchPrice != null) context.price = betwatchPrice;
  const runnerRug = rug(params);
  const silkUrl = silk(params);
  // A greyhound wears a rug, not silks.
  if (runnerRug != null) context.rug = runnerRug;
  else if (silkUrl != null) context.silkUrl = silkUrl;
  return context;
}
