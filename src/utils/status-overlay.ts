import logoUrl from '../assets/betwatch-logo.png?inline';
import type { BetContext } from './bet-context';
import type { BetRequest } from './bet-request';
import type { BetslipResult } from './betslip-result';

export type OverlayState = 'working' | 'ready' | 'error' | 'unsupported';

export type BetView = Readonly<{
  request: BetRequest;
  context: BetContext;
  hostname: string;
  found?: BetslipResult;
}>;

type StatusDetails = Readonly<Record<string, string | number | boolean | undefined>>;

const overlayId = 'betwatch-companion-next-status';
const isDevelopment = import.meta.env.DEV;

// Nucleo micro glyphs (20px grid), copied verbatim like the web app's wrappers.
const icons: Readonly<Record<OverlayState | 'close' | 'trendUp' | 'trendDown' | 'ticket' | 'coins' | 'flag', string>> = {
  working: '<svg viewBox="0 0 20 20" aria-hidden="true"><line x1="10" y1="3" x2="10" y2="5.5" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="2"/><line x1="14.95" y1="5.05" x2="13.182" y2="6.818" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="2" opacity=".88"/><line x1="17" y1="10" x2="14.5" y2="10" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="2" opacity=".75"/><line x1="14.95" y1="14.95" x2="13.182" y2="13.182" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="2" opacity=".63"/><line x1="10" y1="17" x2="10" y2="14.5" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="2" opacity=".5"/><line x1="5.05" y1="14.95" x2="6.818" y2="13.182" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="2" opacity=".38"/><line x1="3" y1="10" x2="5.5" y2="10" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="2" opacity=".25"/><line x1="5.05" y1="5.05" x2="6.818" y2="6.818" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="2" opacity=".13"/></svg>',
  ready: '<svg viewBox="0 0 20 20" aria-hidden="true"><polyline points="4 11 8 15 16 5" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="2"/></svg>',
  error: '<svg viewBox="0 0 20 20" aria-hidden="true"><path d="m9,8c0-.552.447-1,1-1s1,.448,1,1v4.5c0,.552-.447,1-1,1s-1-.448-1-1v-4.5Z" fill="currentColor"/><circle cx="10" cy="15.75" r="1.25" fill="currentColor"/><path d="m13.725,16h1.471c1.54,0,2.502-1.667,1.732-3l-5.196-9c-.77-1.333-2.694-1.333-3.464,0L3.072,13c-.77,1.333.192,3,1.732,3h1.471" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="2"/></svg>',
  unsupported: '<svg viewBox="0 0 20 20" aria-hidden="true"><path d="m10,2C5.589,2,2,5.589,2,10s3.589,8,8,8,8-3.589,8-8S14.411,2,10,2Zm1,12c0,.552-.447,1-1,1s-1-.448-1-1v-4.5c0-.552.447-1,1-1s1,.448,1,1v4.5Zm-1-6.5c-.689,0-1.25-.561-1.25-1.25s.561-1.25,1.25-1.25,1.25.561,1.25,1.25-.561,1.25-1.25,1.25Z" fill="currentColor"/></svg>',
  close: '<svg viewBox="0 0 20 20" aria-hidden="true"><line x1="5" y1="5" x2="15" y2="15" stroke="currentColor" stroke-linecap="round" stroke-width="2"/><line x1="5" y1="15" x2="15" y2="5" stroke="currentColor" stroke-linecap="round" stroke-width="2"/></svg>',
  trendUp: '<svg viewBox="0 0 20 20" aria-hidden="true"><path d="m17,6l-7.293,7.293c-.391.391-1.024.391-1.414,0l-2.586-2.586c-.391-.391-1.024-.391-1.414,0l-2.293,2.293" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="2"/><polyline points="17 13 17 6 10 6" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="2"/></svg>',
  trendDown: '<svg viewBox="0 0 20 20" aria-hidden="true"><path d="m17,14l-7.293-7.293c-.391-.391-1.024-.391-1.414,0l-2.586,2.586c-.391.391-1.024.391-1.414,0l-2.293-2.293" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="2"/><polyline points="17 7 17 14 10 14" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="2"/></svg>',
  ticket: '<svg viewBox="0 0 20 20" aria-hidden="true"><path d="m10,16h4c1.6569,0,3-1.3431,3-3v-1c-1.1046,0-2-.8954-2-2,0-1.1046.8954-2,2-2v-1c0-1.6569-1.3431-3-3-3h-4s-4,0-4,0c-1.6569,0-3,1.3431-3,3v1c1.1046,0,2,.8954,2,2s-.8954,2-2,2v1c0,1.6569,1.3431,3,3,3,0,0,4,0,4,0Z" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="2"/><circle cx="9" cy="7" r="1" fill="currentColor"/><circle cx="9" cy="10" r="1" fill="currentColor"/><circle cx="9" cy="13" r="1" fill="currentColor"/></svg>',
  coins: '<svg viewBox="0 0 20 20" aria-hidden="true"><path d="m3,12.5v2c0,1.3807,2.4624,2.5,5.5,2.5s5.5-1.1193,5.5-2.5v-1.75" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="2"/><ellipse cx="11.5" cy="5.5" rx="5.5" ry="2.5" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="2"/><path d="m4.5062,10.7845c-.9314.4478-1.5062,1.0505-1.5062,1.7155,0,1.3807,2.4625,2.5,5.5,2.5,2.8154,0,5.1329-.9622,5.4574-2.2021" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="2"/><path d="m6,5.5v2c0,1.3807,2.4624,2.5,5.5,2.5s5.5-1.1193,5.5-2.5v-2" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="2"/></svg>',
  flag: '<svg viewBox="0 0 20 20" aria-hidden="true"><path d="m5,12V4l9.119,2.8059c1.176.3618,1.176,2.0265,0,2.3883l-9.119,2.8058Z" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="2"/><line x1="5" y1="3" x2="5" y2="17" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="2"/></svg>',
};

// Greyhound rugs, copied from the web app's selection-g-* utilities (apps/web/src/app.css).
const rugStyles: Readonly<Record<string, string>> = {
  '1': 'background: linear-gradient(to bottom right, rgb(239, 68, 68), rgb(220, 38, 38))',
  '2': 'background: linear-gradient( 180deg, oklch(0.19 0.012 255) 20%, oklch(0.978 0.004 248) 20% 38%, oklch(0.19 0.012 255) 38% 62%, oklch(0.978 0.004 248) 62% 80%, oklch(0.19 0.012 255) 80% )',
  '3': 'background: linear-gradient(to bottom right, rgb(243, 244, 246), rgb(229, 231, 235))',
  '4': 'background: linear-gradient(to bottom right, rgb(59, 130, 246), rgb(37, 99, 235))',
  '5': 'background: linear-gradient(to bottom right, rgb(250, 204, 21), rgb(234, 179, 8))',
  '6': 'background: linear-gradient(to bottom right, rgb(21, 128, 61), rgb(22, 101, 52))',
  '7': 'background: linear-gradient(to bottom right, rgb(17, 24, 39), oklch(0.19 0.012 255))',
  '8': 'background-color: rgb(192, 38, 211)',
  '9': 'background: linear-gradient( 135deg, oklch(0.978 0.004 248) 20%, #31ba0b 20% 40%, oklch(0.978 0.004 248) 40% 60%, #31ba0b 60% 80%, oklch(0.978 0.004 248) 80% )',
  '10': 'background: linear-gradient( 270deg, #002395 33.333%, oklch(0.978 0.004 248) 33.333% 66.666%, #ed2939 66.666% )',
  'eu-1': 'background: linear-gradient(to bottom right, rgb(220, 38, 38), rgb(185, 28, 28))',
  'eu-2': 'background: linear-gradient(to bottom right, rgb(59, 130, 246), rgb(37, 99, 235))',
  'eu-3': 'background: linear-gradient(to bottom right, oklch(0.978 0.004 248), rgb(249, 250, 251))',
  'eu-4': 'background: linear-gradient(to bottom right, oklch(0.19 0.012 255), rgb(17, 24, 39))',
  'eu-5': 'background: linear-gradient(to bottom right, rgb(249, 115, 22), rgb(234, 88, 12))',
  'eu-6': 'background: linear-gradient( 180deg, oklch(0.19 0.012 255) 20%, oklch(0.978 0.004 248) 20% 38%, oklch(0.19 0.012 255) 38% 62%, oklch(0.978 0.004 248) 62% 80%, oklch(0.19 0.012 255) 80% )',
  'eu-7': 'background: linear-gradient(to bottom right, rgb(21, 128, 61), rgb(22, 101, 52))',
  'eu-8': 'background: linear-gradient( 135deg, oklch(0.19 0.012 255) 20%, #ffd700 20% 40%, oklch(0.19 0.012 255) 40% 60%, #ffd700 60% 80%, oklch(0.19 0.012 255) 80% )',
};

const stateLabels: Readonly<Record<OverlayState, string>> = {
  working: 'Preparing',
  ready: 'Ready',
  error: 'Check',
  unsupported: 'Manual',
};

// Tokens mirror apps/web/src/app.css; geometry mirrors the odds grid (32px
// rows, 4px cell radius, tabular figures) so the card reads as one grid row.
const styles = `
  :host {
    --card: oklch(1 0 0);
    --foreground: oklch(0.21 0.006 286);
    --muted: oklch(0.967 0.001 286);
    --muted-foreground: oklch(0.552 0.016 286);
    --border: oklch(0.905 0.004 286);
    --ring: oklch(0.37 0.013 286);
    --destructive: oklch(0.585 0.19 27);
    --price-best: oklch(0.915 0.048 232);
    --price-best-foreground: oklch(0.3 0.078 245);
    --price-up: oklch(0.936 0.024 154);
    --price-down: oklch(0.943 0.025 25);
    --stale-ink: oklch(0.5 0.1 74);
    --ease-out: cubic-bezier(0.23, 1, 0.32, 1);
    all: initial;
    position: fixed;
    z-index: 2147483647;
    left: 12px;
    bottom: 12px;
    display: block;
    width: min(336px, calc(100vw - 24px));
    color: var(--foreground);
    font: 400 12px/1.2 'Geist', 'SF Pro Text', -apple-system, BlinkMacSystemFont, system-ui, 'Segoe UI', sans-serif;
    -webkit-font-smoothing: antialiased;
  }
  @media (prefers-color-scheme: dark) {
    :host {
      --card: oklch(0.21 0.006 286);
      --foreground: oklch(0.985 0 0);
      --muted: oklch(0.274 0.006 286);
      --muted-foreground: oklch(0.705 0.015 286);
      --border: oklch(0.31 0.006 286);
      --ring: oklch(0.705 0.015 286);
      --destructive: oklch(0.7 0.16 27);
      --price-best: oklch(0.325 0.062 245);
      --price-best-foreground: oklch(0.895 0.055 232);
      --price-up: oklch(0.295 0.047 154);
      --price-down: oklch(0.305 0.044 24);
      --stale-ink: oklch(0.82 0.1 74);
    }
  }
  :host { transition: opacity 150ms ease; }
  :host([data-passthrough="true"]) { opacity: 0.12; pointer-events: none; transition-duration: 80ms; }
  :host([data-passthrough="true"]) .close { pointer-events: auto; }
  *, *::before, *::after { box-sizing: border-box; }
  .card { color: var(--foreground); font: 400 12px/1.2 'Geist', 'SF Pro Text', -apple-system, BlinkMacSystemFont, system-ui, 'Segoe UI', sans-serif; text-align: left; overflow: hidden; border: 1px solid var(--border); border-radius: 6px; background: var(--card); box-shadow: 0 4px 6px -1px oklch(0 0 0 / 0.1), 0 2px 4px -2px oklch(0 0 0 / 0.1); }
  .row { height: 42px; display: grid; grid-template-columns: 32px minmax(0, 1fr) auto 20px; align-items: center; gap: 0 8px; padding: 5px 5px 5px 5px; }
  .number { display: grid; place-items: center; height: 32px; border-radius: 4px; background: var(--muted); font-weight: 650; font-size: 13px; font-variant-numeric: tabular-nums; }
  .silk { display: grid; place-items: center; height: 32px; border-radius: 4px; background: var(--muted); }
  .silk img { width: 26px; height: 26px; object-fit: contain; opacity: 0; filter: drop-shadow(0 0 0.5px rgb(0 0 0 / 0.45)); transition: opacity 150ms ease; }
  .silk img.loaded { opacity: 1; }
  .cloth { width: 22px; height: 22px; border-radius: 5px; box-shadow: inset 0 0 0 1px rgb(0 0 0 / 0.14); }
  @media (prefers-color-scheme: dark) { .cloth { box-shadow: inset 0 0 0 1px rgb(255 255 255 / 0.16); } }
  .no { margin-right: 5px; color: var(--muted-foreground); font-weight: 500; font-variant-numeric: tabular-nums; }
  @media (prefers-color-scheme: dark) { .silk img { filter: drop-shadow(0 0 0.5px rgb(255 255 255 / 0.4)); } }
  .runner { display: grid; gap: 3px; min-width: 0; }
  .name { overflow: hidden; font-weight: 600; font-size: 13px; line-height: 15px; letter-spacing: -0.01em; text-overflow: ellipsis; white-space: nowrap; }
  .meta { overflow: hidden; color: var(--muted-foreground); font-size: 11px; font-weight: 500; line-height: 13px; text-overflow: ellipsis; white-space: nowrap; }
  .meta { display: flex; align-items: center; gap: 7px; }
  .meta b { color: var(--foreground); font-weight: 600; font-variant-numeric: tabular-nums; }
  .mi { display: inline-flex; flex: none; align-items: center; gap: 3px; }
  .mi.race { flex: 1 1 auto; min-width: 0; }
  .mi.race span { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
  .mi svg { flex: none; width: 12px; height: 12px; color: var(--muted-foreground); }
  .price { display: grid; place-items: center; align-content: center; min-width: 40px; height: 32px; padding: 0 6px; border-radius: 4px; background: var(--price-best); color: var(--price-best-foreground); font-weight: 650; font-size: 14px; line-height: 1; font-variant-numeric: tabular-nums; }
  .price[data-direction="up"] { background: var(--price-up); color: var(--foreground); }
  .price[data-direction="down"] { background: var(--price-down); color: var(--foreground); }
  .price.empty { background: var(--muted); color: var(--muted-foreground); font-size: 11px; font-weight: 500; }
  .was { margin-top: 2px; color: var(--muted-foreground); font-size: 9.5px; font-weight: 500; text-decoration: line-through; }
  .close { all: unset; align-self: start; display: grid; place-items: center; width: 20px; height: 20px; border-radius: 4px; color: var(--muted-foreground); cursor: pointer; }
  .close { transition: transform 160ms var(--ease-out), background-color 150ms ease, color 150ms ease; }
  .close:active { transform: scale(0.97); }
  @media (hover: hover) and (pointer: fine) { .close:hover { background: var(--muted); color: var(--foreground); } }
  .close:focus-visible { outline: 3px solid color-mix(in oklab, var(--ring) 45%, transparent); }
  .close svg { width: 12px; height: 12px; }
  .footer { display: flex; align-items: center; gap: 6px; height: 24px; padding: 0 8px; border-top: 1px solid var(--border); background: var(--muted); }
  .logo { flex: none; width: 12px; height: 12px; object-fit: contain; }
  .state { display: inline-flex; flex: none; align-items: center; gap: 3px; color: var(--muted-foreground); font: 400 10px/1 'Geist Mono', SFMono-Regular, ui-monospace, Menlo, monospace; text-transform: uppercase; letter-spacing: 0.01em; }
  .state svg { width: 11px; height: 11px; }
  :host([data-state="ready"]) .state { color: var(--foreground); }
  :host([data-state="error"]) .state { color: var(--destructive); }
  :host([data-state="unsupported"]) .state { color: var(--stale-ink); }
  :host([data-state="working"]) .state svg { animation: spin 640ms steps(8) infinite; }
  /* Ready: the check draws itself once the slip is confirmed. */
  :host([data-state="ready"]) .state polyline { stroke-dasharray: 18; animation: draw 280ms var(--ease-out) 90ms both; }
  /* A state change blurs the new content in, staggered 30ms, instead of a hard swap. */
  .swap .price { animation: swap-in 200ms var(--ease-out) both; }
  .swap .state { animation: swap-in 200ms var(--ease-out) 30ms both; }
  .swap .message { animation: swap-in 200ms var(--ease-out) 60ms both; }
  /* A moved price settles 2px in its direction (DESIGN.md: direction survives as motion). */
  .swap .price[data-direction="up"] .fig { animation: settle-up 240ms var(--ease-out) both; }
  .swap .price[data-direction="down"] .fig { animation: settle-down 240ms var(--ease-out) both; }
  .fig { display: block; }
  .message { min-width: 0; flex: 1; margin: 0; overflow: hidden; color: var(--muted-foreground); font-size: 11px; font-weight: 500; line-height: 14px; text-overflow: ellipsis; white-space: nowrap; }
  .message.moved { display: flex; align-items: center; gap: 4px; color: var(--foreground); }
  .message.moved svg { flex: none; width: 12px; height: 12px; }
  .message.moved[data-direction="up"] svg { color: oklch(0.52 0.13 154); }
  .message.moved[data-direction="down"] svg { color: var(--destructive); }
  :host([data-state="error"]) .message, :host([data-state="unsupported"]) .message { color: var(--foreground); }
  .diagnostics { border-top: 1px solid var(--border); padding: 5px 8px; }
  .diagnostics summary { color: var(--muted-foreground); cursor: pointer; font: 400 10px/1 'Geist Mono', ui-monospace, monospace; text-transform: uppercase; }
  .details { display: grid; grid-template-columns: auto minmax(0, 1fr); gap: 2px 8px; margin: 6px 0 0; color: var(--muted-foreground); font: 10px/1.35 'Geist Mono', ui-monospace, Menlo, monospace; }
  .details dt, .details dd { margin: 0; overflow-wrap: anywhere; }
  .details dt { color: var(--foreground); }
  @keyframes spin { to { transform: rotate(360deg); } }
  @keyframes draw { from { stroke-dashoffset: 18; } to { stroke-dashoffset: 0; } }
  @keyframes swap-in { from { opacity: 0; filter: blur(2px); } }
  @keyframes fade-in { from { opacity: 0; } }
  @keyframes settle-up { from { transform: translateY(2px); } }
  @keyframes settle-down { from { transform: translateY(-2px); } }
  @keyframes pulse { 50% { opacity: 0.35; } }
  /* Fewer and gentler, not none: keep fades, drop movement and blur. */
  @media (prefers-reduced-motion: reduce) {
    :host([data-state="working"]) .state svg { animation: pulse 1.2s ease infinite; }
    :host([data-state="ready"]) .state polyline { animation: none; }
    .swap .price, .swap .state, .swap .message { animation-name: fade-in; }
    .swap .price .fig { animation: none; }
    .close:active { transform: none; }
  }
  /* Mobile betslips put their keypad and CTAs at the bottom; dock above them. */
  @media (max-width: 640px) { :host { left: 8px; top: 8px; bottom: auto; width: calc(100vw - 16px); } }
`;

type Child = Node | string | null | undefined | false;

function h(tag: string, attributes: Record<string, string> = {}, ...children: Child[]): HTMLElement {
  const element = document.createElement(tag);
  for (const [name, value] of Object.entries(attributes)) element.setAttribute(name, value);
  for (const child of children) if (child) element.append(child);
  return element;
}

function icon(name: keyof typeof icons): HTMLElement {
  const wrapper = h('span');
  wrapper.style.display = 'contents';
  wrapper.innerHTML = icons[name]; // constant markup, never page or URL data
  return wrapper;
}

export function formatPrice(price: number): string {
  return Number.isInteger(price) ? String(price) : String(Number(price.toFixed(2)));
}

function formatStake(stake: number): string {
  return `$${stake.toLocaleString('en-AU', { minimumFractionDigits: Number.isInteger(stake) ? 0 : 2 })}`;
}

function bookmakerHost(hostname: string): string {
  return hostname.replace(/^www\./, '');
}

type Movement = Readonly<{ direction: 'up' | 'down'; from: number; text: string }>;

// Movement is spelled out in words as well as tinted (The State Must Survive Rule).
function movement(view: BetView | undefined): Movement | null {
  const betwatch = view?.context.price;
  const page = view?.found?.price;
  if (betwatch == null || page == null || betwatch === page) return null;
  const direction = page > betwatch ? 'up' : 'down';
  return { direction, from: betwatch, text: `${direction === 'up' ? 'Drifted' : 'Shortened'} from ${formatPrice(betwatch)} on Betwatch` };
}

function priceCell(view: BetView, moved: Movement | null): HTMLElement {
  const price = view.found?.price;
  // Until the page confirms a price, Betwatch's is shown as unconfirmed, not best.
  if (price == null) {
    const betwatch = view.context.price;
    return betwatch == null
      ? h('span', { class: 'price empty' }, '–')
      : h('span', { class: 'price empty', title: 'Price on Betwatch; not confirmed on this page' }, formatPrice(betwatch));
  }
  if (moved == null) return h('span', { class: 'price', title: 'Price' }, h('span', { class: 'fig' }, formatPrice(price)));
  return h(
    'span',
    { class: 'price', 'data-direction': moved.direction, title: `Price here; ${formatPrice(moved.from)} on Betwatch` },
    h('span', { class: 'fig' }, formatPrice(price)),
    h('span', { class: 'was' }, formatPrice(moved.from)),
  );
}

function runnerRow(view: BetView, moved: Movement | null, close: HTMLElement): HTMLElement {
  const { request, context } = view;
  const name = view.found?.runnerName ?? context.runnerName ?? `Runner ${request.selectionNumber}`;
  const stake = request.stake === 0 ? h('span', { title: 'No stake set' }, '–') : h('b', {}, formatStake(request.stake));
  const race = context.eventName ?? bookmakerHost(view.hostname);
  const numberBox = (): HTMLElement =>
    h('span', { class: 'number', 'aria-label': `Number ${request.selectionNumber}` }, String(request.selectionNumber));
  // Silks and rugs show the number beside the name, as the grid does.
  const rugStyle = context.rug && rugStyles[`${context.rug === 'eu' ? 'eu-' : ''}${request.selectionNumber}`];
  const prefix = rugStyle || context.silkUrl != null
    ? h('span', { class: 'no', 'aria-label': `Number ${request.selectionNumber}` }, String(request.selectionNumber))
    : null;
  let lead = numberBox();
  if (rugStyle) {
    const cloth = h('span', { class: 'cloth' });
    cloth.style.cssText = rugStyle; // constant CSS from rugStyles, keyed by validated input
    lead = h('span', { class: 'silk', 'aria-hidden': 'true' }, cloth);
  } else if (context.silkUrl != null) {
    const image = h('img', { src: context.silkUrl, alt: '', decoding: 'async', referrerpolicy: 'no-referrer' }) as HTMLImageElement;
    lead = h('span', { class: 'silk', 'aria-hidden': 'true' }, image);
    image.addEventListener('load', () => image.classList.add('loaded'), { once: true });
    // Bookmaker CSP or a missing silk: fall back to the plain number box.
    image.addEventListener('error', () => {
      lead.replaceWith(numberBox());
      prefix?.remove();
    }, { once: true });
  }
  return h(
    'div',
    { class: 'row' },
    lead,
    h(
      'div',
      { class: 'runner' },
      h('span', { class: 'name', title: name }, prefix, name),
      h(
        'span',
        { class: 'meta', title: `${race} · ${bookmakerHost(view.hostname)}` },
        h('span', { class: 'mi' }, icon('ticket'), h('b', {}, request.betType === 'WIN' ? 'Win' : 'Place')),
        h('span', { class: 'mi' }, icon('coins'), stake),
        h('span', { class: 'mi race' }, icon('flag'), h('span', {}, race)),
      ),
    ),
    priceCell(view, moved),
    close,
  );
}

function diagnostics(view: BetView | undefined, details: StatusDetails): HTMLElement | null {
  if (!isDevelopment) return null;
  const rows: Record<string, unknown> = { url: location.href, ...view?.request, ...view?.context, ...view?.found, ...details };
  const list = h('dl', { class: 'details' });
  for (const [label, value] of Object.entries(rows)) {
    if (value !== undefined) list.append(h('dt', {}, label), h('dd', {}, String(value)));
  }
  return h('details', { class: 'diagnostics' }, h('summary', {}, 'Debug'), list);
}

function dockedTop(): boolean {
  return window.matchMedia('(max-width: 640px)').matches;
}

function reducedMotion(): boolean {
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

// Sonner's toast recipe: rise by its own height, 400ms ease. Reduced motion fades only.
function animateEntrance(overlay: HTMLElement): void {
  const from = reducedMotion() ? { opacity: 0 } : { opacity: 0, transform: `translateY(${dockedTop() ? '-100%' : '100%'})` };
  overlay.animate([from, { opacity: 1, transform: 'none' }], { duration: 400, easing: 'ease' });
}

// Leaves the way it came in, faster, then detaches.
function dismiss(overlay: HTMLElement): void {
  const to = reducedMotion() ? { opacity: 0 } : { opacity: 0, transform: `translateY(${dockedTop() ? '-100%' : '100%'})` };
  overlay.style.pointerEvents = 'none';
  overlay.animate([{ opacity: 1, transform: 'none' }, to], { duration: 200, easing: 'cubic-bezier(0.23, 1, 0.32, 1)', fill: 'forwards' })
    .finished.then(() => overlay.remove(), () => overlay.remove());
}

// The card must never block the bookmaker page: hovering it fades it out and
// lets clicks through, except on the dismiss button.
function enableHoverPassthrough(overlay: HTMLElement): void {
  if (overlay.dataset.hoverPassthrough === 'true') return;
  overlay.dataset.hoverPassthrough = 'true';
  let restoreTimer: number | undefined;
  overlay.addEventListener('pointerover', (event) => {
    if (overlay.dataset.passthrough === 'true') return;
    // Touch fires pointerover too; passthrough there would swallow tap-to-dismiss.
    if (event.pointerType !== 'mouse') return;
    if (event.composedPath().some((node) => node instanceof Element && node.classList.contains('close'))) return;
    overlay.dataset.passthrough = 'true';
    window.clearTimeout(restoreTimer);
    restoreTimer = window.setTimeout(() => delete overlay.dataset.passthrough, 900);
  }, { passive: true });
}

export function showStatus(state: OverlayState, message: string, view?: BetView, details: StatusDetails = {}): void {
  const existing = document.getElementById(overlayId);
  const overlay = existing ?? document.createElement('div');
  const root = overlay.shadowRoot ?? overlay.attachShadow({ mode: 'open' });
  const previous = existing?.dataset.state;
  overlay.id = overlayId;
  overlay.dataset.state = state;

  const close = h('button', { type: 'button', class: 'close', 'aria-label': 'Dismiss Betwatch status' }, icon('close'));
  close.addEventListener('click', () => dismiss(overlay));
  // Touch has no hover passthrough, so a tap anywhere on the card clears it.
  const tapToDismiss = (): void => {
    if (window.matchMedia('(pointer: coarse)').matches) dismiss(overlay);
  };

  // A ready slip whose price moved leads with the move; errors always win.
  const moved = state === 'ready' ? movement(view) : null;
  const live = state === 'error' ? { role: 'alert', 'aria-live': 'assertive' } : { role: 'status', 'aria-live': 'polite' };
  const text = moved?.text ?? message;
  const footerMessage = h(
    'p',
    { class: moved ? 'message moved' : 'message', title: text, ...live, ...(moved ? { 'data-direction': moved.direction } : {}) },
    moved && icon(moved.direction === 'up' ? 'trendUp' : 'trendDown'),
    text,
  );

  const card = h(
    'aside',
    { class: 'card', 'aria-label': 'Betwatch Companion' },
    view && runnerRow(view, moved, close),
    h(
      'div',
      { class: 'footer' },
      h('img', { class: 'logo', src: logoUrl, alt: 'Betwatch' }),
      h('span', { class: 'state' }, icon(state), stateLabels[state]),
      footerMessage,
      !view && close,
    ),
    diagnostics(view, details),
  );

  card.addEventListener('click', tapToDismiss);
  if (previous != null && previous !== state) card.classList.add('swap');
  root.replaceChildren(h('style', {}, styles), card);
  enableHoverPassthrough(overlay);
  if (!overlay.isConnected) {
    document.documentElement.append(overlay);
    animateEntrance(overlay);
  }
}

export function showUnsupportedProvider(view: BetView): void {
  showStatus('unsupported', 'Not supported yet. Add it yourself.', view);
}
