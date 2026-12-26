import type { BetRequest } from '../utils/bet-request';
import { readFraction, readRunnerName, type BetslipResult } from '../utils/betslip-result';
import { holdFocus, setInputValue, waitForCondition, waitForSelector } from '../utils/dom';

// Spreadex fixed odds (Angular, checked live Dec 2026). Win only: the card has no place prices.
const priceSelector = '[data-testid="fo-price-button"]';
const stakeSelector = 'sx-bet-slip-stake-input input';

function click(element: Element | null | undefined): void {
  (element instanceof HTMLElement ? element : null)?.click();
}

export async function spreadexAdapter(request: BetRequest): Promise<BetslipResult> {
  await waitForSelector(priceSelector);

  for (let attempt = 0; attempt < 20 && document.querySelector(stakeSelector) != null; attempt++) {
    click(document.querySelector('sx-bet-slip-remove-button button'));
    await new Promise((resolve) => window.setTimeout(resolve, 200));
  }
  await waitForCondition(() => document.querySelector(stakeSelector) == null, 'empty betslip');

  const price = request.betType === 'PLACE' ? null : Array.from(document.querySelectorAll('[data-testid="hr-selection-row"]'))
    .find((row) => row.querySelector('[data-testid="no-sad"]')?.textContent?.trim() === String(request.selectionNumber))
    ?.querySelector(priceSelector);
  if (price == null || readFraction(price.textContent) == null) {
    throw new Error(`Could not find runner ${request.selectionNumber} ${request.betType} outcome`);
  }
  click(price);

  const stake = await waitForSelector(stakeSelector);
  if (!(stake instanceof HTMLInputElement)) throw new Error('Could not find stake input');
  if (request.stake === 0) await holdFocus(stake);
  else {
    stake.focus();
    setInputValue(stake, String(request.stake));
  }

  const name = document.querySelector('sx-bet-slip-selection-details [data-testid="selection-name"]');
  return {
    runnerName: readRunnerName(name?.textContent),
    price: readFraction(name?.nextElementSibling?.textContent),
  };
}
