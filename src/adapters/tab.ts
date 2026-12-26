import type { BetRequest } from '../utils/bet-request';
import { readPrice, readRunnerName, type BetslipResult } from '../utils/betslip-result';
import { setInputValue, waitForCondition, waitForSelector } from '../utils/dom';

export async function tabAdapter(request: BetRequest): Promise<BetslipResult> {
  await waitForSelector('div.bet-builder');

  const clear = document.querySelector<HTMLButtonElement>('button[data-id="delete-all"]');
  if (clear != null) {
    clear.click();
    await waitForCondition(
      () => document.querySelector('button[data-id="delete-all"]') == null,
      'empty TAB betslip',
    );
  }

  // A fixed selection goes on the slip from the WIN price and gets both a Win and a
  // Place stake there; the fixed PLACE price cell only displays the place odds.
  const row = document.querySelector(`div[data-testid="runner-number-${request.selectionNumber}"]`);
  const win = row?.querySelector<HTMLElement>('div[data-id="fixed-odds-price"]');
  if (row == null || win == null) throw new Error(`Could not find runner ${request.selectionNumber} ${request.betType} outcome`);
  const price = request.betType === 'WIN' ? win : row.querySelector('div[data-id="fixed-odds-place-price"]');
  win.dispatchEvent(new MouseEvent('click', { bubbles: true }));

  await waitForSelector('input[data-id="bet-stake"]');
  const stakes = Array.from(document.querySelectorAll<HTMLInputElement>('input[data-id="bet-stake"]'));
  const stake = stakes[request.betType === 'WIN' ? 0 : 1];
  if (stake == null) throw new Error(`Could not find ${request.betType} stake input`);
  if (request.stake === 0) stake.focus();
  else setInputValue(stake, String(request.stake));

  document.querySelector<HTMLButtonElement>('button[id="mobile-bet-slip-button"]')?.click();
  // TAB has no data hook for the name; .runner-name holds "CORMIER (3)".
  return {
    runnerName: readRunnerName(row.querySelector('.runner-name')?.textContent),
    price: readPrice(price?.textContent),
  };
}
