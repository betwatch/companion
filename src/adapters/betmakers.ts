import type { BetRequest } from '../utils/bet-request';
import { readPrice, readRunnerName, type BetslipResult } from '../utils/betslip-result';
import { setInputValue, waitForCondition, waitForSelector } from '../utils/dom';

// Current Betmakers front end (readybet, okebet, swiftbet, robwaterhouse, picnicbet,
// bossbet; checked live Oct 2026). It has few test hooks, so rows are found from the
// runner name's title ("7. Name (3)") and slip bets from their product <select>.
const nameSelector = '.gs-runner-name-label span[title]';
const betSelector = 'select:has(option[value="win:TBF"])';

function click(element: Element): void {
  (element instanceof HTMLElement ? element : null)?.click();
}

// Narrow layouts swap the slip's stake input for a keypad-driven twin.
function shown(element: Element): boolean {
  return element.checkVisibility();
}

function betCount(): number {
  return document.querySelectorAll(betSelector).length;
}

function buttonWithText(text: string): HTMLButtonElement | undefined {
  return Array.from(document.querySelectorAll('button')).find((button) => button.textContent?.trim() === text);
}

async function clearExistingBets(): Promise<void> {
  if (betCount() === 0) return;
  const clear = buttonWithText('Clear Slip');
  if (clear == null) throw new Error('Could not clear existing betslip');
  click(clear);
  await waitForCondition(() => betCount() === 0, 'empty Betmakers betslip');
}

export async function betmakersAdapter(request: BetRequest): Promise<BetslipResult> {
  await waitForSelector(nameSelector);

  const name = Array.from(document.querySelectorAll<HTMLElement>(nameSelector))
    .find((candidate) => candidate.title.startsWith(`${request.selectionNumber}. `));
  let row = name?.parentElement ?? null;
  while (row != null && row.querySelectorAll('button').length < 2) row = row.parentElement;
  // The row's price buttons are WIN then PLACE for the product in the page's dropdown.
  const prices = Array.from(row?.querySelectorAll('button') ?? [])
    .filter((button) => readPrice(button.textContent) != null && shown(button));
  const price = prices[request.betType === 'WIN' ? 0 : 1];
  if (name == null || row?.querySelectorAll(nameSelector).length !== 1 || price == null || price.disabled) {
    throw new Error(`Could not find runner ${request.selectionNumber} ${request.betType} outcome`);
  }
  await clearExistingBets();
  click(price);

  const product = await waitForSelector(betSelector);
  if (!(product instanceof HTMLSelectElement)) throw new Error('Could not find betslip bet');
  // TBF is fixed odds; never leave a tote or SP bet on the slip.
  if (product.value !== `${request.betType.toLowerCase()}:TBF`) {
    const clear = buttonWithText('Clear Slip');
    if (clear != null) click(clear);
    throw new Error(`Could not find the fixed ${request.betType === 'WIN' ? 'Win' : 'Place'} price`);
  }

  let card = product.parentElement;
  while (card != null && card.querySelector('input[inputmode="decimal"]') == null) card = card.parentElement;
  const inputs = Array.from(card?.querySelectorAll<HTMLInputElement>('input[inputmode="decimal"]') ?? []);
  const editable = inputs.find((input) => !input.readOnly);
  if (editable == null) throw new Error('Could not find stake input');
  if (request.stake === 0) (inputs.find(shown) ?? editable).focus();
  else setInputValue(editable, String(request.stake));
  return { runnerName: readRunnerName(name.title), price: readPrice(price.textContent) };
}
