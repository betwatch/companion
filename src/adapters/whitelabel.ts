import type { BetRequest } from '../utils/bet-request';
import { readPrice, readRunnerName, type BetslipResult } from '../utils/betslip-result';
import { setInputValue, waitForCondition, waitForSelector } from '../utils/dom';

// Whitelabel platform (bearbet, betbuzz, ripperbet; checked live Oct 2026).
const selectionSelector = '[data-testid^="betslip-selection-"]';
const clearSelector = '[data-testid="clear-all-bets"]';

function click(element: Element): void {
  (element instanceof HTMLElement ? element : null)?.click();
}

// The header's "1 Bet Slip" button has no hook; it is the focusable element with that text.
function slipButton(): Element | undefined {
  return Array.from(document.querySelectorAll('[tabindex]'))
    .find((element) => /^\d+\s*Bet Slip$/.test(element.textContent?.trim() ?? ''));
}

function betCount(): number {
  const count = slipButton()?.textContent?.trim().match(/^\d+/)?.[0];
  return count == null ? document.querySelectorAll(selectionSelector).length : Number(count);
}

// Wide layouts show the slip in a side panel that renders shortly after the page;
// narrow ones render it only while open. On wide layouts the header button navigates
// away to /bets/betslip, so give the panel a moment and only press it as a fallback.
async function showSlip(selector: string): Promise<Element> {
  if (document.querySelector(selector) == null) {
    await Promise.race([
      waitForSelector(selector).catch(() => undefined),
      new Promise((resolve) => window.setTimeout(resolve, 1_500)),
    ]);
  }
  if (document.querySelector(selector) == null) {
    const button = slipButton();
    if (button == null) throw new Error('Could not open betslip');
    click(button);
  }
  return waitForSelector(selector);
}

async function clearExistingBets(): Promise<void> {
  if (betCount() === 0) return;
  click(await showSlip(clearSelector));
  await waitForCondition(() => betCount() === 0 && document.querySelector(selectionSelector) == null, 'empty betslip');
}

const pause = () => new Promise((resolve) => window.setTimeout(resolve, 150));

function keypadKey(key: string): Element | null {
  const element = document.querySelector(`[data-testid="keypad-button-${key}"]`);
  return element?.checkVisibility() ? element : null;
}

// The narrow full-page slip shows the stake as a <div> that toggles an on-screen
// keypad. Open it and press digit keys only; never the check (submit-adjacent) key.
async function enterKeypadStake(stake: Element, amount: number): Promise<void> {
  if (keypadKey('1') == null) click(stake);
  await waitForCondition(() => keypadKey('1') != null, 'stake keypad');
  if (amount === 0) return;
  for (let i = 0; i < 10 && Number(stake.textContent?.trim() || 0) !== 0; i++) {
    const backspace = keypadKey('backspace');
    if (backspace == null) break;
    click(backspace);
    await pause();
  }
  for (const key of String(amount)) {
    const button = keypadKey(key);
    if (button == null) throw new Error('Could not enter stake');
    click(button);
    await pause();
  }
  await waitForCondition(() => Number(stake.textContent?.trim()) === amount, 'stake entry');
}

export async function whitelabelAdapter(request: BetRequest): Promise<BetslipResult> {
  await waitForSelector('[data-testid^="runner-card-"]');

  // Prices sit beside the runner card, so climb to the row, but never past a node
  // holding another runner (a scratched runner has no prices of its own).
  const card = document.querySelector(`[data-testid="runner-card-${request.selectionNumber}"]`);
  const priceSelector = `button[data-testid="${request.betType === 'WIN' ? 'win-price' : 'place-price'}"]`;
  let row = card;
  while (row != null && row.querySelector(priceSelector) == null) {
    const parent: Element | null = row.parentElement;
    row = parent != null && parent.querySelectorAll('[data-testid^="runner-card-"]').length === 1 ? parent : null;
  }
  const price = row?.querySelector(priceSelector);
  if (card == null || price == null || price.matches(':disabled') || !readPrice(price.textContent)) {
    throw new Error(`Could not find runner ${request.selectionNumber} ${request.betType} outcome`);
  }
  await clearExistingBets();
  click(price);

  await waitForCondition(() => betCount() > 0, 'add bet');
  await showSlip(selectionSelector);
  // The slip names the product; never leave a tote bet on it.
  const expected = request.betType === 'WIN' ? 'fixed win' : 'fixed place';
  const market = document.querySelector('[data-testid="betslip-market-option-selector"]')?.textContent?.trim().toLowerCase() ?? '';
  if (!market.startsWith(expected)) {
    const remove = document.querySelector('[data-testid="remove-selection"]');
    if (remove != null) click(remove);
    throw new Error(`Could not find the fixed ${request.betType === 'WIN' ? 'Win' : 'Place'} price`);
  }
  const stake = await waitForSelector('[data-testid="stake-input"]');
  const input = stake instanceof HTMLInputElement ? stake : stake.querySelector('input');
  if (input != null) {
    if (request.stake === 0) input.focus();
    else setInputValue(input, String(request.stake));
  } else {
    await enterKeypadStake(stake, request.stake);
  }

  const name = Array.from(card.querySelectorAll('div'))
    .find((element) => element.childElementCount === 0 && /^\d+\.\s/.test(element.textContent?.trim() ?? ''));
  return { runnerName: readRunnerName(name?.textContent), price: readPrice(price.textContent) };
}
