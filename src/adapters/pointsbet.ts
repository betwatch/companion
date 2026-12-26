import type { BetRequest } from '../utils/bet-request';
import { readPrice, readRunnerName, type BetslipResult } from '../utils/betslip-result';
import { setInputValue, waitForCondition, waitForSelector } from '../utils/dom';

// PointsBet (checked live Oct 2026). Price buttons are indexed by list position
// ("racingRunners2OutcomeRunnerWinOddsButton", with an "Insight" variant), so the row is
// found by its "4. Name (15)" label. A price click opens a Quickbet card, or adds to the
// betslip; both use the same BetCardSelection / stakeInput / clearBetSlipButton hooks.
const cardSelector = '[data-test="BetCardSelection"]';
const clearSelector = 'button[data-test="clearBetSlipButton"]';

function click(element: Element | null | undefined): void {
  (element instanceof HTMLElement ? element : null)?.click();
}

export async function pointsbetAdapter(request: BetRequest): Promise<BetslipResult> {
  await waitForSelector('[data-test="runner-list"] button[data-test^="racingRunners"]');

  if (document.querySelector(cardSelector) != null) {
    click(document.querySelector(clearSelector));
    await waitForCondition(() => document.querySelector(cardSelector) == null, 'empty PointsBet betslip');
  }

  const label = new RegExp(`^${request.selectionNumber}\\.\\s`);
  const row = Array.from(document.querySelectorAll('[data-test="runner-list"] li'))
    .find((item) => Array.from(item.querySelectorAll('div'))
      .some((element) => element.childElementCount <= 1 && label.test(element.textContent?.trim() ?? '')));
  const market = request.betType === 'WIN' ? 'Win' : 'Place';
  const price = row?.querySelector(`button[data-test^="racingRunners"][data-test*="OutcomeRunner${market}"]`);
  if (row == null || price == null || readPrice(price.textContent) == null) {
    throw new Error(`Could not find runner ${request.selectionNumber} ${request.betType} outcome`);
  }
  click(price);

  const card = await waitForSelector(cardSelector);
  // The card names the product; never leave a tote bet on it.
  if (!card.textContent?.toLowerCase().includes(`fixed ${market.toLowerCase()}`)) {
    click(document.querySelector(clearSelector));
    throw new Error(`Could not find the fixed ${market} price`);
  }

  const stake = await waitForSelector('input[data-test="stakeInput"]');
  if (!(stake instanceof HTMLInputElement)) throw new Error('Could not find stake input');
  if (request.stake === 0) stake.focus();
  else setInputValue(stake, String(request.stake));

  return {
    runnerName: readRunnerName(card.querySelector('span')?.textContent),
    price: readPrice((card.querySelector('[data-test="betPrice"]') ?? price).textContent),
  };
}
