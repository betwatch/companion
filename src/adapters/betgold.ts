import type { BetRequest } from '../utils/bet-request';
import { readPrice, readRunnerName, type BetslipResult } from '../utils/betslip-result';
import { setInputValue, waitForCondition, waitForSelector } from '../utils/dom';

// BetGold's own Next.js front end (checked live Dec 2026), no longer the shared
// Betmakers one. The race card is server-rendered; the slip only exists once the
// app hydrates. Wide layouts always show the slip. Narrow layouts open it full
// screen when the first price is added and drop it from the DOM when closed; clicking
// an already selected price there removes that bet instead.
const nameSelector = '[data-testid="runner-name"]';
const legSelector = '[data-testid="leg-card"]';
const hydratedSelector = '[data-testid="betslip-container"], [data-testid="hamburger-menu"]';

// Wide headers are "Fixed Win"/"Fixed Place" beside the tote columns; narrow ones are
// "WIN"/"PLC" under a Fixed/Tote dropdown, so the slip's product label is checked too.
const columnHeaders = { WIN: ['fixed win', 'win'], PLACE: ['fixed place', 'place', 'plc'] } as const;
const productLabels = { WIN: 'Fixed Win', PLACE: 'Fixed Place' } as const;

// "leg-card" only wraps a bet's race header; its parent also holds the runner, product and stake.
function legs(): HTMLElement[] {
  return Array.from(document.querySelectorAll<HTMLElement>(legSelector), (header) => header.parentElement!);
}

function selected(button: Element): boolean {
  return button.className.includes('oddsActiveBg');
}

function removeLeg(leg: Element): void {
  leg.querySelector<HTMLButtonElement>('button[aria-label="Remove bet"]')?.click();
}

async function clearExistingBets(): Promise<void> {
  if (legs().length === 0) return;
  const clear = Array.from(document.querySelectorAll<HTMLButtonElement>('[data-testid="submit-section"] button'))
    .find((button) => button.textContent?.trim() === 'Clear');
  if (clear == null) throw new Error('Could not clear existing betslip');
  clear.click();
  await waitForCondition(() => legs().length === 0, 'empty BetGold betslip');
}

function priceButton(request: BetRequest): { name: HTMLElement; button: HTMLButtonElement } | undefined {
  const name = Array.from(document.querySelectorAll<HTMLElement>(nameSelector))
    .find((candidate) => candidate.textContent?.trim().startsWith(`${request.selectionNumber}. `));
  const row = name?.closest('tr');
  const headers = Array.from(row?.closest('table')?.querySelectorAll('thead th') ?? [])
    .map((header) => header.textContent?.trim().toLowerCase() ?? '');
  const column = headers.findIndex((header) => (columnHeaders[request.betType] as readonly string[]).includes(header));
  const button = column < 0 ? null : row?.children[column]?.querySelector('button');
  return name != null && button != null && readPrice(button.textContent) != null ? { name, button } : undefined;
}

function legFor(selectionNumber: number): HTMLElement | undefined {
  return legs().find((leg) =>
    leg.querySelector('[data-testid="leg-card-event"] a')?.getAttribute('href') === location.pathname
    && leg.querySelector('p')?.textContent?.trim().startsWith(`${selectionNumber}. `));
}

// Narrow layouts make the stake inputmode="none" and type into it from an on-screen
// keypad that opens on focus. Press digit keys only; the keypad's CTA is Place Bet.
// Keys pressed in the same tick are applied to stale state, so wait for each to land.
async function typeOnKeypad(input: HTMLInputElement, stake: string): Promise<void> {
  const pad = await waitForSelector('[data-custom-keyboard] [aria-label="Numeric keypad"]');
  const sleep = () => new Promise((resolve) => window.setTimeout(resolve, 20));
  const press = async (label: string) => {
    const button = pad.querySelector<HTMLButtonElement>(`button[aria-label="${label}"]`);
    if (button == null) throw new Error('Could not find stake keypad');
    const before = input.value;
    button.click();
    const deadline = performance.now() + 1_000;
    while (input.value === before && performance.now() < deadline) await sleep();
  };
  for (let left = input.value.length; left > 0 && input.value !== ''; left--) await press('Backspace');
  for (const char of stake) await press(char === '.' ? 'Decimal point' : char);
}

// BetGold verifies a new bet with its server and then re-renders the slip with an
// empty stake (about 150ms live), so keep re-entering it until it has held for a second.
async function holdStake(input: HTMLInputElement, stake: number): Promise<void> {
  const sleep = () => new Promise((resolve) => window.setTimeout(resolve, 100));
  const deadline = performance.now() + 5_000;
  let heldSince = Number.NaN;
  while (performance.now() < deadline) {
    if (input.value !== '' && Number(input.value.replace(/[^\d.]/g, '')) === stake) {
      if (Number.isNaN(heldSince)) heldSince = performance.now();
      else if (performance.now() - heldSince >= 1_000) return;
    } else {
      heldSince = Number.NaN;
      if (input.getAttribute('inputmode') !== 'none') setInputValue(input, String(stake));
      else await typeOnKeypad(input, String(stake));
    }
    await sleep();
  }
  throw new Error('Could not set the stake');
}

export async function betgoldAdapter(request: BetRequest): Promise<BetslipResult> {
  await waitForSelector(nameSelector);
  await waitForSelector(hydratedSelector);
  await clearExistingBets();

  const missing = `Could not find runner ${request.selectionNumber} ${request.betType} outcome`;
  if (priceButton(request) == null) throw new Error(missing);
  // Only on narrow layouts, where a closed slip leaves bets selected but unrendered, and
  // adding to them does not open it. The page swaps its buttons while loading, which can
  // lose a click, so look them up again each time.
  const hidden = () => Array.from(document.querySelectorAll<HTMLButtonElement>('button')).filter(selected);
  for (let attempt = 0; attempt < 10 && hidden().length > 0; attempt++) {
    const remaining = hidden().length;
    hidden()[0]!.click();
    const deadline = performance.now() + 1_000;
    while (hidden().length >= remaining && performance.now() < deadline) await new Promise((resolve) => window.setTimeout(resolve, 50));
  }
  if (hidden().length > 0) throw new Error('Could not clear existing betslip');
  const found = priceButton(request);
  if (found == null) throw new Error(missing);
  const { name, button } = found;
  button.click();

  // A narrow slip holding another race's bets stays closed, and the page has no control to open it.
  await Promise.race([
    waitForCondition(() => legFor(request.selectionNumber) != null, 'BetGold betslip bet'),
    new Promise((resolve) => window.setTimeout(resolve, 4_000)),
  ]);
  if (legFor(request.selectionNumber) == null) {
    if (selected(button)) button.click();
    throw new Error('Clear your BetGold slip, then try again');
  }
  while (legs().length > 1) {
    const remaining = legs().length;
    removeLeg(legs().find((leg) => leg !== legFor(request.selectionNumber))!);
    await waitForCondition(() => legs().length < remaining, 'remove other BetGold bet');
  }

  const leg = legFor(request.selectionNumber)!;
  const product = productLabels[request.betType];
  if (!Array.from(leg.querySelectorAll('div')).some((label) => label.textContent?.trim() === product)) {
    removeLeg(leg);
    throw new Error(`Could not find the fixed ${request.betType === 'WIN' ? 'Win' : 'Place'} price`);
  }

  const stake = leg.querySelector<HTMLInputElement>('input[inputmode="decimal"], input[inputmode="none"]');
  if (stake == null) throw new Error('Could not find stake input');
  stake.focus();
  // An unfocused window (such as a background tab) moves focus without the focus event
  // that opens BetGold's narrow keypad.
  if (!document.hasFocus()) stake.dispatchEvent(new FocusEvent('focusin', { bubbles: true }));
  if (request.stake > 0) await holdStake(stake, request.stake);
  return { runnerName: readRunnerName(name.textContent), price: readPrice(button.textContent) };
}
