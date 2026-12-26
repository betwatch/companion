import type { BetRequest } from '../utils/bet-request';
import { readRunnerName, type BetslipResult } from '../utils/betslip-result';
import { holdFocus, holdStake, requireWidth, waitForCondition, waitForSelector } from '../utils/dom';

// Hollywoodbets platform (hollywoodbets, luckyfish; React, checked live Dec 2026). Prices leave
// out the returned stake: 0.60 here is 1.60 on Betwatch.
const rowSelector = '[data-testid="hr-fixed-race-container"]';
const stakeSelector = '[data-testid="input-stake"]';

function click(element: Element | null | undefined): void {
  (element instanceof HTMLElement ? element : null)?.click();
}

/** The slip's price. Its odds cut 0.606 to 0.60, so the payout gives the exact figure. */
export function hollywoodbetsPrice(): number | undefined {
  const read = (selector: string) => {
    const element = document.querySelector(selector);
    return Number(element instanceof HTMLInputElement ? element.value : element?.textContent);
  };
  const shown = read('[data-testid="bet-odds"]');
  const exact = read('[data-testid="input-payout"]') / read(stakeSelector);
  const winnings = Math.abs(exact - shown) < 0.015 ? exact : shown;
  return winnings > 0 ? Math.round((winnings + 1) * 100) / 100 : undefined;
}

export async function hollywoodbetsAdapter(request: BetRequest): Promise<BetslipResult> {
  requireWidth(1280);
  await waitForSelector(`${rowSelector} .race-odds-value`);

  if (document.querySelector(stakeSelector) != null) {
    click(document.querySelector('[data-testid="clear-all-btn"]'));
    await waitForCondition(() => document.querySelector(stakeSelector) == null, 'empty betslip');
  }

  const market = request.betType === 'WIN' ? 'Win' : 'Place';
  const findPrice = () => {
    // Desktop and mobile cards are both in the page; only one is shown.
    const row = Array.from(document.querySelectorAll(rowSelector)).filter((element) => element.checkVisibility())
      .find((element) => element.querySelector('.horse-number')?.textContent?.trim() === String(request.selectionNumber));
    const column = Array.from(document.querySelectorAll('[data-testid="fixed-race-header-container"] .odd'))
      .findIndex((header) => header.textContent?.trim().replace(/ \(\d\)$/, '') === market);
    const cell = row?.querySelectorAll('.odd')[column]?.querySelector('.race-odds-value');
    return Number(cell?.textContent) > 0 ? cell : undefined;
  };
  // Runners arrive one at a time.
  for (let attempt = 0; attempt < 25 && findPrice() == null; attempt++) {
    await new Promise((resolve) => window.setTimeout(resolve, 200));
  }
  const price = findPrice();
  if (price == null) throw new Error(`Could not find runner ${request.selectionNumber} ${request.betType} outcome`);
  click(price);

  const stake = await waitForSelector(stakeSelector);
  if (!(stake instanceof HTMLInputElement)) throw new Error('Could not find stake input');
  const name = document.querySelector('[data-testid="bet-name"]')?.textContent?.trim();
  if (!new RegExp(`^Fixed ${market}\\b.* - \\(${request.selectionNumber}\\) `).test(name ?? '')) {
    click(document.querySelector('[data-testid="bet-cancel"]'));
    throw new Error(`Could not find the fixed ${market} price`);
  }
  const odds = hollywoodbetsPrice();
  if (request.stake === 0) await holdFocus(stake);
  else await holdStake(stakeSelector, request.stake);

  return {
    runnerName: readRunnerName(name?.replace(/^.* - \(\d+\) /, '')),
    price: odds,
  };
}
