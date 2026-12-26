import type { BetRequest } from '../utils/bet-request';
import { readPrice, readRunnerName, type BetslipResult } from '../utils/betslip-result';
import { holdFocus, setInputValue, waitForCondition, waitForSelector } from '../utils/dom';

// Betfair Exchange (Angular.js, checked live Dec 2026). Betwatch links to the Win market; the
// place market is a separate page of the same app, titled "3 To Be Placed". Only Back prices
// are ever clicked. The slip names the runner without its number.
const betSelector = 'betslip-potential-bet';

function click(element: Element | null | undefined): void {
  (element instanceof HTMLElement ? element : null)?.click();
}

function marketName(): string {
  return document.querySelector('.event-header .market-name')?.textContent?.trim() ?? '';
}

/** Horses print the number; greyhounds only show it as a numbered rug. */
export function betfairRunnerNumber(row: Element): number {
  const cloth = row.querySelector('.saddle-cloth')?.textContent?.trim()
    || row.querySelector('.greyhound-silk')?.className.match(/greyhound-silk-(\d+)/)?.[1];
  return Number(cloth || Number.NaN);
}

export async function betfairAdapter(request: BetRequest): Promise<BetslipResult> {
  await waitForSelector('tr.runner-line .last-back-cell button');

  if (request.betType === 'PLACE') {
    // "Top 2 Finish" and "Top 4 Finish" are other markets. The place market follows Win.
    // A click while the page is still starting is lost.
    for (let attempt = 0; attempt < 20 && !/to be placed$/i.test(marketName()); attempt++) {
      const tabs = Array.from(document.querySelectorAll('.market-tab-label'));
      click(tabs[tabs.findIndex((tab) => tab.textContent?.trim() === 'Win') + 1]);
      await new Promise((resolve) => window.setTimeout(resolve, 500));
    }
    await waitForCondition(() => /^\d To Be Placed$/i.test(marketName()), 'place market');
    await waitForSelector('tr.runner-line .last-back-cell button');
  }

  if (document.querySelector(betSelector) != null) {
    click(Array.from(document.querySelectorAll('betslip-potentials-footer button'))
      .find((button) => button.textContent?.trim() === 'Cancel all selections'));
    await waitForCondition(() => document.querySelector(betSelector) == null, 'empty betslip');
  }

  const row = Array.from(document.querySelectorAll('tr.runner-line'))
    .find((element) => betfairRunnerNumber(element) === request.selectionNumber);
  const name = row?.querySelector('.runner-name');
  const price = row?.querySelector('.last-back-cell button');
  if (price == null || readPrice(price.querySelector('label')?.textContent) == null) {
    throw new Error(`Could not find runner ${request.selectionNumber} ${request.betType} outcome`);
  }
  click(price);

  const bet = await waitForSelector(betSelector);
  const stake = bet.querySelector('.betslip-size-input');
  if (!(stake instanceof HTMLInputElement)) throw new Error('Could not find stake input');
  if (request.stake === 0) await holdFocus(stake);
  else setInputValue(stake, String(request.stake));

  const odds = bet.querySelector('.betslip-price-ladder__input');
  return {
    runnerName: readRunnerName(bet.querySelector('.betslip__editable-bet__runner')?.textContent ?? name?.textContent),
    price: readPrice(odds instanceof HTMLInputElement ? odds.value : undefined),
  };
}
