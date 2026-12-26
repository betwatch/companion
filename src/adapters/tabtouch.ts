import type { BetRequest } from '../utils/bet-request';
import { readPrice, readRunnerName, type BetslipResult } from '../utils/betslip-result';
import { holdFocus, setInputValue, waitForCondition, waitForSelector } from '../utils/dom';

// TABtouch (Knockout, checked live Oct 2026). Rows are tr[data-ui="starter"][data-starter=N]
// with td.fixed.win / td.fixed.place price links. A click puts a fixed bet into the slip's
// "Configure your bet" state with Fixed Win and Fixed Place stake inputs; it is left there.
// The slip's ✓ and CONTINUE buttons move towards placing a bet and are never touched.
const betSelector = '#bet-slip .bet-item';

function click(element: Element | null | undefined): void {
  (element instanceof HTMLElement ? element : null)?.click();
}

export async function tabtouchAdapter(request: BetRequest): Promise<BetslipResult> {
  await waitForSelector('tr[data-ui="starter"] td.fixed');

  // Each bet has its own remove (×); the footer CLEAR BETS is not needed.
  for (let attempt = 0; attempt < 20 && document.querySelector(betSelector) != null; attempt++) {
    click(document.querySelector(`${betSelector} a.remove`));
    await new Promise((resolve) => window.setTimeout(resolve, 300));
  }
  if (document.querySelector(betSelector) != null) throw new Error('Could not clear the betslip');

  const row = document.querySelector(`tr[data-ui="starter"][data-starter="${request.selectionNumber}"]`);
  const market = request.betType === 'WIN' ? 'win' : 'place';
  const price = row?.querySelector(`td.fixed.${market} a`);
  if (row == null || price == null || readPrice(price.textContent) == null) {
    throw new Error(`Could not find runner ${request.selectionNumber} ${request.betType} outcome`);
  }
  click(price);

  const bet = await waitForSelector(`${betSelector}.fixed-bet`);
  await waitForCondition(
    () => bet.querySelector('.starter-number')?.textContent?.trim() === String(request.selectionNumber),
    'TABtouch bet',
  );
  const stake = bet.querySelector(`input.${market}`);
  const label = stake?.closest('li')?.querySelector('.position-name')?.textContent?.trim().toLowerCase();
  if (!(stake instanceof HTMLInputElement) || label !== `fixed ${market}`) {
    click(bet.querySelector('a.remove'));
    throw new Error(`Could not find the fixed ${request.betType === 'WIN' ? 'Win' : 'Place'} price`);
  }

  if (request.stake === 0) await holdFocus(stake);
  else setInputValue(stake, String(request.stake));
  // Fixed stakes are whole dollars here; the slip silently rounds $12.50 down to $12.
  if (request.stake !== 0 && Number(stake.value) !== request.stake) {
    throw new Error(`Stake is $${Number(stake.value)} on the slip (whole dollars only)`);
  }

  return {
    runnerName: readRunnerName(bet.querySelector('.starter-name')?.textContent ?? row.querySelector('td.acceptor')?.textContent),
    price: readPrice(stake.closest('li')?.querySelector('.dividend')?.textContent ?? price.textContent),
  };
}
