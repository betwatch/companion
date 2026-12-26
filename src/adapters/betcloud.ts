import type { BetRequest } from '../utils/bet-request';
import { readPrice, readRunnerName, type BetslipResult } from '../utils/betslip-result';
import { setInputValue, waitForCondition, waitForSelector } from '../utils/dom';

// BetCloud platform (betprofessor, wellbet, bet777, betgalaxy and the rest of the
// family; checked live Oct 2026). Hooks are data-cy attributes.
const rowSelector = '[data-cy="raceRunnerListItem"]';
const countSelector = '[data-cy="betSlipHeading"], [data-cy="betSlipCount"]';
const cardSelector = '[data-cy^="betCardContainer"]';

function click(element: Element): void {
  (element instanceof HTMLElement || element instanceof SVGElement ? element : null)?.dispatchEvent(
    new MouseEvent('click', { bubbles: true, cancelable: true }),
  );
}

function betCount(): number {
  const counts = Array.from(document.querySelectorAll(countSelector))
    .map((element) => Number(element.textContent?.match(/(\d+)\s*$/)?.[1]))
    .filter(Number.isFinite);
  return counts.length > 0 ? Math.max(...counts) : document.querySelectorAll(cardSelector).length;
}

async function clearExistingBets(): Promise<void> {
  if (betCount() === 0) return;
  // Narrow layouts render the slip only while it is open.
  if (document.querySelector('[data-cy="clearBetSlipButton"]') == null) {
    const open = document.querySelector('[data-cy="betSlipCount"]');
    if (open == null) throw new Error('Could not open betslip');
    click(open);
  }
  click(await waitForSelector('[data-cy="clearBetSlipButton"]'));
  await waitForCondition(() => document.querySelector(cardSelector) == null, 'empty BetCloud betslip');
}

export async function betcloudAdapter(request: BetRequest): Promise<BetslipResult> {
  await waitForSelector(`${rowSelector} button[data-cy="selectWin"]`);
  await clearExistingBets();

  const row = Array.from(document.querySelectorAll(rowSelector)).find((candidate) =>
    candidate.querySelector('[data-cy="runnerName"]')?.textContent?.trim().startsWith(`${request.selectionNumber}.`));
  const price = row?.querySelector<HTMLButtonElement>(`button[data-cy="${request.betType === 'WIN' ? 'selectWin' : 'selectPlace'}"]`);
  if (row == null || price == null || price.disabled) {
    throw new Error(`Could not find runner ${request.selectionNumber} ${request.betType} outcome`);
  }
  click(price);

  const card = await waitForSelector(cardSelector);
  // The card names the product; never leave a tote bet on the slip.
  const expected = request.betType === 'WIN' ? 'fixed win' : 'fixed place';
  if (card.querySelector('[data-cy="EventMarketName"]')?.textContent?.trim().toLowerCase() !== expected) {
    const remove = card.querySelector('[data-cy="betCardRemoveBet"]');
    if (remove != null) click(remove);
    throw new Error(`Could not find the fixed ${request.betType === 'WIN' ? 'Win' : 'Place'} price`);
  }
  const stake = card.querySelector('input[data-cy="betCardStakeInput"]');
  if (!(stake instanceof HTMLInputElement)) throw new Error('Could not find stake input');
  if (request.stake === 0) stake.focus();
  else setInputValue(stake, String(request.stake));
  return {
    // The DOM holds lower-case names ("geegees mistruth") that CSS capitalises.
    runnerName: readRunnerName(row.querySelector('[data-cy="displayName"]')?.textContent)
      ?.replace(/\b[a-z]/g, (letter) => letter.toUpperCase()),
    price: readPrice(price.textContent),
  };
}
