import type { BetRequest } from '../utils/bet-request';
import { readPrice, readRunnerName, type BetslipResult } from '../utils/betslip-result';
import { holdFocus, setInputValue, waitForCondition, waitForSelector } from '../utils/dom';

// Surge platform (surge, betdeluxe, betnation, noisy, pulsebet; checked live Oct 2026).
// Price buttons carry the runner number and product in their test id, e.g.
// "RaceCard-WinPlace-Panel-Runner-0-Runner-Card-Buttons-Desktop-7-FIXED-WinBtn".
const slipButton = '[data-testid="AppBar-BetSlipBtn"]';
const clearSelector = '[data-testid="BetSlipFooterActions-PrimaryButton-Clear All"]';
const removeSelector = '[data-testid^="BetActiveCard"][data-testid$="-Footer-Actions-Remove"]';

function click(element: Element): void {
  (element instanceof HTMLElement ? element : null)?.click();
}

// Desktop and mobile button sets are both in the DOM; only one is shown.
function shown(element: Element): boolean {
  return element.checkVisibility();
}

function betCount(): number {
  const count = document.querySelector(slipButton)?.textContent?.match(/(\d+)\s*$/)?.[1];
  return count == null ? Number.NaN : Number(count);
}

async function clearExistingBets(): Promise<void> {
  if (!(betCount() > 0)) return;
  // Narrow layouts only render the slip while it is open.
  if (document.querySelector(clearSelector) == null) click(document.querySelector(slipButton)!);
  click(await waitForSelector(clearSelector));
  await waitForCondition(() => betCount() === 0, 'empty Surge betslip');
}

async function setStake(card: Element, stake: number): Promise<void> {
  // Narrow layouts make this input read-only behind an on-screen keypad, but it still
  // takes a value from input events, so the keypad (and its submit key) is never needed.
  const input = card.querySelector('input[id$="-Stake"], [data-testid$="-Stake"] input');
  if (!(input instanceof HTMLInputElement)) throw new Error('Could not find stake input');
  if (stake === 0) await holdFocus(input);
  else setInputValue(input, String(stake));
}

export async function surgeAdapter(request: BetRequest): Promise<BetslipResult> {
  await waitForSelector(slipButton);

  const side = request.betType === 'WIN' ? 'WinBtn' : 'PlaceBtn';
  await waitForSelector('[data-testid*="-Runner-Card-Buttons-"]');
  const price = Array.from(document.querySelectorAll(
    `button[data-testid*="-Runner-Card-Buttons-"][data-testid$="-${request.selectionNumber}-FIXED-${side}"]`,
  )).find(shown);
  if (price == null || price.matches(':disabled') || !readPrice(price.textContent)) {
    throw new Error(`Could not find runner ${request.selectionNumber} ${request.betType} outcome`);
  }
  await clearExistingBets();
  let row = price.parentElement;
  while (row != null && row.querySelector('[data-testid$="-Runner-Runner-Label-RunnerName"]') == null) row = row.parentElement;
  click(price);

  // The slip was cleared, so this is the only card ("BetActiveCardSingle0").
  const card = await waitForSelector('[data-testid^="BetActiveCardSingle"]:not([data-testid*="-"])');
  // The slip names the product; never leave a tote or each-way bet on it.
  const market = request.betType === 'WIN' ? 'WIN' : 'PLC';
  const fixed = card.querySelector('[data-testid$="-BetTypeSelect-DividendType-DropdownButton"]')?.textContent?.trim() === 'Fixed';
  const selected = card.querySelector(`[data-testid$="-BetTypeSelect-MarketType-${market}"]`)?.getAttribute('aria-selected') === 'true';
  if (!fixed || !selected) {
    const remove = card.querySelector(removeSelector);
    if (remove != null) click(remove);
    throw new Error(`Could not find the fixed ${request.betType === 'WIN' ? 'Win' : 'Place'} price`);
  }
  await setStake(card, request.stake);
  return {
    runnerName: readRunnerName(row?.querySelector('[data-testid$="-Runner-Runner-Label-RunnerName"]')?.textContent),
    price: readPrice(price.textContent),
  };
}
