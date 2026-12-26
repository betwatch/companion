import type { BetRequest } from '../utils/bet-request';
import { readPrice, readRunnerName, type BetslipResult } from '../utils/betslip-result';
import { setInputValue, waitForCondition, waitForSelector } from '../utils/dom';

// Ladbrokes and Neds share this markup (checked live Dec 2026, wide and narrow).
const runnerSelector = 'span[data-testid="runner-number"]';
const priceSelector = 'button[data-testid="price-button-racing"]';
const removeSelector = '[data-testid="remove-bet-button"]';

function click(element: Element): void {
  (element instanceof HTMLElement ? element : null)?.click();
}

// Narrow layouts keep the tote buttons in the DOM but hidden.
function shown(element: Element): boolean {
  return element.checkVisibility();
}

function betCount(): number {
  return document.querySelectorAll(removeSelector).length;
}

// The header button reads "1 Betslip". It appears once the saved slip has loaded.
function headerCount(): number | undefined {
  const count = Array.from(document.querySelectorAll('button'), (button) => button.textContent?.trim().match(/^(\d+)\s*Betslip$/)?.[1])
    .find((value) => value != null);
  return count == null ? undefined : Number(count);
}

async function clearExistingBets(): Promise<void> {
  // The race card can render before the saved bets do; an early look finds an empty slip.
  await waitForCondition(() => headerCount() === 0 || (headerCount() != null && betCount() > 0), 'load Entain betslip');
  if (betCount() === 0) return;

  // Clear works even while the narrow betslip overlay is closed.
  const clear = document.querySelector('[data-testid="betslip-clear-bets"]');
  if (clear != null) click(clear);
  else {
    while (betCount() > 0) {
      const remaining = betCount();
      click(document.querySelector(removeSelector)!);
      await waitForCondition(() => betCount() < remaining, 'remove Entain bet');
    }
  }
  await waitForCondition(() => betCount() === 0, 'empty Entain betslip');
}

async function setEntainStake(input: HTMLInputElement, stake: number): Promise<void> {
  if (stake === 0) {
    input.focus();
    return;
  }

  if (document.querySelector('.quickbet-content') == null) {
    setInputValue(input, String(stake));
    return;
  }

  const clear = await waitForSelector('button[data-testid="qb-values-clear"]');
  click(clear);
  for (const digit of String(stake)) {
    const key = await waitForSelector(`button[data-testid="qb-keypad-${digit}"]`);
    click(key);
  }
  if (input.value !== String(stake)) throw new Error('Could not set quickbet stake');
}

export async function entainAdapter(request: BetRequest): Promise<BetslipResult> {
  await waitForSelector(runnerSelector);

  const number = Array.from(document.querySelectorAll(runnerSelector))
    .find((candidate) => candidate.textContent?.trim() === `${request.selectionNumber}.`);
  let row = number?.parentElement ?? null;
  while (row != null && row.querySelector(priceSelector) == null) row = row.parentElement;
  // Columns are Fixed Win, Fixed Place, then tote; narrow layouts show only the two
  // prices for the product picked in the page's own dropdown.
  const prices = Array.from(row?.querySelectorAll(priceSelector) ?? []).filter(shown);
  const price = prices[request.betType === 'WIN' ? 0 : 1];
  if (row == null || row.querySelectorAll(runnerSelector).length !== 1 || price == null || price.matches(':disabled')) {
    throw new Error(`Could not find runner ${request.selectionNumber} ${request.betType} outcome`);
  }
  await clearExistingBets();
  click(price);

  const stake = await waitForSelector('input[data-testid="stake-input"], div[data-testid="quickbet-stake-input"] input');
  if (!(stake instanceof HTMLInputElement)) throw new Error('Could not find stake input');
  // The first stake box could belong to another bet.
  if (betCount() > 1) throw new Error('Other bets are on the slip');
  // The slip names the product it added; never leave a tote bet on it.
  const expected = request.betType === 'WIN' ? 'fixed win' : 'fixed place';
  const added = document.querySelector('[data-testid="bet-type-dropdown-trigger"]')?.textContent?.trim().toLowerCase();
  if (added != null && !added.startsWith(expected)) {
    const remove = document.querySelector(removeSelector);
    if (remove != null) click(remove);
    throw new Error(`Could not find the Fixed ${request.betType === 'WIN' ? 'Win' : 'Place'} price`);
  }
  await setEntainStake(stake, request.stake);
  return {
    runnerName: readRunnerName(row.querySelector('[data-testid="runner-name"]')?.textContent),
    price: readPrice(price.textContent),
  };
}
