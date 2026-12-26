import type { BetRequest } from '../utils/bet-request';
import { readPrice, readRunnerName, type BetslipResult } from '../utils/betslip-result';
import { holdFocus, holdStake, waitForCondition, waitForSelector } from '../utils/dom';

// Racing and Sports platform (grsbet, laserbet; React, checked live Dec 2026). Prices sit in
// [ras-action="bet-win" | "bet-place"]. Slip cards name the runner "#1 NAME" and choose the
// market with Win / Place / Each Way buttons.
const stakeSelector = 'input[name="betAmount"]';

function click(element: Element | null | undefined): void {
  (element instanceof HTMLElement ? element : null)?.click();
}

export async function rasAdapter(request: BetRequest): Promise<BetslipResult> {
  const market = request.betType === 'WIN' ? 'Win' : 'Place';
  const selector = `[ras-action="bet-${market.toLowerCase()}"]`;
  await waitForSelector(selector);

  if (document.querySelector(stakeSelector) != null) {
    click(Array.from(document.querySelectorAll('button')).find((button) => button.textContent?.trim() === 'Delete All'));
    await waitForCondition(() => document.querySelector(stakeSelector) == null, 'empty betslip');
  }

  const label = new RegExp(`^${request.selectionNumber}\\. `);
  const price = Array.from(document.querySelectorAll(selector))
    .find((cell) => Array.from(cell.closest('ul > li')?.querySelectorAll('div') ?? [])
      .some((element) => label.test(element.textContent?.trim() ?? '')))
    ?.querySelector('span');
  if (price == null || readPrice(price.textContent) == null) {
    throw new Error(`Could not find runner ${request.selectionNumber} ${request.betType} outcome`);
  }
  click(price);

  const stake = await waitForSelector(stakeSelector);
  if (!(stake instanceof HTMLInputElement)) throw new Error('Could not find stake input');
  let card: Element | null = stake;
  while (card != null && !/#\d+ /.test(card.textContent ?? '')) card = card.parentElement;
  const name = Array.from(card?.querySelectorAll('div') ?? []).find((element) => /^#\d+ /.test(element.textContent ?? ''));
  if (card?.querySelector('[aria-label="Bet type"] [aria-pressed="true"]')?.textContent !== market
    || !name?.textContent?.startsWith(`#${request.selectionNumber} `)) {
    click(card?.querySelector('i[title="close"]'));
    throw new Error(`Could not find the fixed ${market} price`);
  }

  if (request.stake === 0) await holdFocus(stake);
  else await holdStake(stakeSelector, request.stake);

  return {
    runnerName: readRunnerName(name.textContent.slice(1)),
    price: readPrice(card.textContent?.match(/@ ([\d.]+)/)?.[1]),
  };
}
