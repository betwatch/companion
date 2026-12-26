import type { BetRequest } from '../utils/bet-request';
import { readPrice, readRunnerName, type BetslipResult } from '../utils/betslip-result';
import { holdFocus, setInputValue, waitForCondition, waitForSelector } from '../utils/dom';

// Palmerbet (Angular, checked live Dec 2026). No test ids; Angular component tags are the
// stable hooks. The slip names the market ("Win") but not the product, so the row must
// be showing fixed prices (its place cell is "td.place-Fixed") before anything is clicked.
const betSelector = 'app-betslip app-single-bet';

function click(element: Element | null | undefined): void {
  (element instanceof HTMLElement ? element : null)?.click();
}

// The slip is a drawer that stays mounted while closed. Wide layouts open it when a
// price is added; narrow ones leave it behind the header's betslip button.
async function showSlip(bet: Element): Promise<void> {
  if (bet.checkVisibility()) return;
  click(document.querySelector('app-header .betslip-container'));
  await waitForCondition(() => bet.checkVisibility(), 'Palmerbet betslip');
}

export async function palmerbetAdapter(request: BetRequest): Promise<BetslipResult> {
  await waitForSelector('app-race-runner .runner-number');

  if (document.querySelector(betSelector) != null) {
    click(document.querySelector('app-betslip-footer button:has(.trash-icon)'));
    await waitForCondition(() => document.querySelector(betSelector) == null, 'empty Palmerbet betslip');
  }

  const label = new RegExp(`^${request.selectionNumber}\\.\\s`);
  const row = Array.from(document.querySelectorAll('app-race-runner'))
    .find((runner) => label.test(runner.querySelector('.runner-number')?.textContent?.trim() ?? ''));
  const cell = request.betType === 'WIN' ? 'td.win-price-column' : 'td.place-Fixed';
  const price = row?.querySelector('td.place-Fixed') == null ? null : row.querySelector(`${cell} button.price`);
  if (row == null || price == null || readPrice(price.textContent) == null) {
    throw new Error(`Could not find runner ${request.selectionNumber} ${request.betType} outcome`);
  }
  click(price);

  const bet = await waitForSelector(betSelector);
  await showSlip(bet);
  const market = request.betType === 'WIN' ? 'win' : 'place';
  if (bet.querySelector('.market')?.textContent?.trim().toLowerCase() !== market) {
    click(bet.querySelector('.delete-icon'));
    throw new Error(`Could not find the fixed ${request.betType === 'WIN' ? 'Win' : 'Place'} price`);
  }

  const stake = bet.querySelector('input.stake');
  if (!(stake instanceof HTMLInputElement)) throw new Error('Could not find stake input');
  if (request.stake === 0) await holdFocus(stake);
  else setInputValue(stake, String(request.stake));

  // The slip lower-cases names; the race card has them as printed ("4. Flying For Fun(16)").
  const name = row.querySelector('.runner-number')?.firstChild?.textContent;
  return {
    runnerName: readRunnerName(name),
    price: readPrice(bet.querySelector('app-betslip-price')?.textContent ?? price.textContent),
  };
}
