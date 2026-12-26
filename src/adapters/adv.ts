import type { BetRequest } from '../utils/bet-request';
import { readPrice, readRunnerName, type BetslipResult } from '../utils/betslip-result';
import { holdFocus, requireWidth, setInputValue, waitForCondition, waitForSelector } from '../utils/dom';

// ADV platform (topbet, betfred.co.za; Vue, checked live Dec 2026). Names and prices are two
// columns whose rows only line up by position, so the slip is checked for the runner number.
// A menu above the card switches the prices between Win and Place. Below about 1200px the slip
// is a drawer; on phones the card has other markup.
const stakeSelector = '#single-input-0';

function click(element: Element | null | undefined): void {
  (element instanceof HTMLElement ? element : null)?.click();
}

export async function advAdapter(request: BetRequest): Promise<BetslipResult> {
  requireWidth(900);
  await waitForSelector('.bet-group .bet-line.fixed .bet-btn');
  const market = request.betType === 'WIN' ? 'Win' : 'Place';

  if (document.querySelector(stakeSelector) != null) {
    click(document.querySelector('#clear-slip'));
    await waitForCondition(() => document.querySelector(stakeSelector) == null, 'empty betslip');
  }

  if (document.querySelector('#bets-show-select')?.textContent?.trim() !== market) {
    click(document.querySelector('#bets-show-select'));
    click(await waitForSelector(`#bets-show-option-${market.toLowerCase()}`));
    await waitForCondition(() => document.querySelector('.bet-group > .types-line')?.textContent?.trim() === market, `${market} prices`);
  }

  const row = Array.from(document.querySelectorAll('.horses .horse-line'))
    .findIndex((line) => line.querySelector('.number-wrapper .number')?.textContent?.trim() === String(request.selectionNumber));
  const price = document.querySelectorAll('.bet-group .bet-line.fixed')[row]?.querySelector('.bet-btn');
  if (price == null || readPrice(price.textContent) == null) {
    throw new Error(`Could not find runner ${request.selectionNumber} ${request.betType} outcome`);
  }
  click(price);

  const stake = await waitForSelector(stakeSelector);
  if (!(stake instanceof HTMLInputElement)) throw new Error('Could not find stake input');
  const line = stake.closest('.line');
  const runner = line?.querySelector('.horse')?.textContent?.trim();
  if (line?.querySelector('.option')?.textContent?.trim() !== market || !runner?.startsWith(`${request.selectionNumber} `)) {
    click(line?.querySelector('.remove-line'));
    throw new Error(`Could not find the fixed ${market} price`);
  }
  if (document.querySelector('#betting-slip-comp.mobile:not(.show)') != null) {
    click(document.querySelector('#mobile-header-slip-toggle'));
  }
  // The slip starts with a default stake, such as R5.
  stake.focus();
  setInputValue(stake, request.stake === 0 ? '' : String(request.stake));
  if (request.stake === 0) await holdFocus(stake);
  else stake.blur();

  return {
    // Some names end with a "#" marker.
    runnerName: readRunnerName(runner.replace(/\s*#$/, '')),
    price: readPrice(line.querySelector('.odds')?.textContent),
  };
}
