import type { BetRequest } from '../utils/bet-request';
import { readPrice, readRunnerName, type BetslipResult } from '../utils/betslip-result';
import { holdFocus, setInputValue, waitForCondition, waitForSelector } from '../utils/dom';

// Picklebet (Gatsby, checked live Dec 2026). The slip has test ids; the race card only has
// CSS module names. Links open the Top 4 tab, whose "Top 3" is a different market from
// "Place", so the bet is always taken from the Win/Place tab.
const tabSelector = 'a[role="tab"][href*="/win-place"]';
const rowSelector = '[class*="Competitor-module--competitor--"]';
const betSelector = '[data-testid^="bet-row-"]';
const stakeSelector = 'input[data-testid^="stake-input-"]';

function click(element: Element | null | undefined): void {
  (element instanceof HTMLElement ? element : null)?.click();
}

function outcome(row: Element | undefined, label: string): Element | undefined {
  return Array.from(row?.querySelectorAll('[class*="Outcome-module--outcome--"]') ?? [])
    .find((element) => element.querySelector('[class*="Outcome-module--label--"]')?.textContent?.trim() === label);
}

export async function picklebetAdapter(request: BetRequest): Promise<BetslipResult> {
  const market = request.betType === 'WIN' ? 'Win' : 'Place';
  const rows = () => Array.from(document.querySelectorAll(rowSelector));
  const tab = await waitForSelector(tabSelector);
  // A click before hydration is lost, so retry until the tab's Place prices show.
  for (let attempt = 0; attempt < 20 && !rows().some((row) => outcome(row, 'Place')); attempt++) {
    click(tab);
    await new Promise((resolve) => window.setTimeout(resolve, 400));
  }

  if (document.querySelector(betSelector) != null) {
    click(document.querySelector('[data-testid="footer-clear"]'));
    await waitForCondition(() => document.querySelector(betSelector) == null, 'empty Picklebet betslip');
  }

  const row = rows().find((element) => element.querySelector('[class*="nameAndNumber"]')?.textContent?.trim().startsWith(`${request.selectionNumber}. `));
  const price = outcome(row, market);
  if (price == null || readPrice(price.querySelector('[title]')?.textContent) == null) {
    throw new Error(`Could not find runner ${request.selectionNumber} ${request.betType} outcome`);
  }
  click(price);

  const bet = await waitForSelector(betSelector);
  if (bet.querySelector('[class*="BetRow-module--market--"]')?.textContent?.trim() !== market) {
    click(document.querySelector('[data-testid="footer-clear"]'));
    throw new Error(`Could not find the fixed ${market} price`);
  }
  const stake = await waitForSelector(stakeSelector);
  if (!(stake instanceof HTMLInputElement)) throw new Error('Could not find stake input');
  if (request.stake === 0) await holdFocus(stake);
  else setInputValue(stake, String(request.stake));

  return {
    runnerName: readRunnerName(bet.querySelector('[class*="BetRow-module--name--"]')?.textContent),
    price: readPrice(document.querySelector('[data-testid^="stake-strip-"][data-testid$="-odds"] [title]')?.textContent),
  };
}
