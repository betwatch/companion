import type { BetRequest } from '../utils/bet-request';
import { readPrice, readRunnerName, type BetslipResult } from '../utils/betslip-result';
import { holdFocus, setInputValue, waitForSelector } from '../utils/dom';

// GWCORE platform (havabet, vicbet and the betnova family; server-rendered, checked live Dec 2026). Price links are
// a.betlink[data-special="FWIN" | "FPLC"] and the coupon leg they add has the same hash
// (.bettingLeg[data-leghash]). Legs name the product ("Fixed Win"). The coupon's Confirm and
// Clear buttons are never touched; each leg is removed with its own delete button.
const legSelector = '.bettingLeg[data-leghash]';

function click(element: Element | null | undefined): void {
  (element instanceof HTMLElement ? element : null)?.click();
}

export async function gwcoreAdapter(request: BetRequest): Promise<BetslipResult> {
  await waitForSelector('a.betlink[data-special="FWIN"]');

  for (let attempt = 0; attempt < 20 && document.querySelector(legSelector) != null; attempt++) {
    click(document.querySelector(`${legSelector} .buttonDeleteLeg`));
    await new Promise((resolve) => window.setTimeout(resolve, 300));
  }
  if (document.querySelector(legSelector) != null) throw new Error('Could not clear the betslip');

  // BetRaven and OnlyBets lay runners out in div rows instead of a table.
  const row = Array.from(document.querySelectorAll('tr:has(.competitorCell), .runnerRow'))
    .find((element) => element.querySelector('.saddle')?.textContent?.trim() === `${request.selectionNumber}.`);
  const special = request.betType === 'WIN' ? 'FWIN' : 'FPLC';
  const price = row?.querySelector(`a.betlink[data-special="${special}"]`);
  if (row == null || price == null || readPrice(price.textContent) == null) {
    throw new Error(`Could not find runner ${request.selectionNumber} ${request.betType} outcome`);
  }
  click(price);

  const leg = await waitForSelector(`${legSelector}[data-leghash="${price.getAttribute('data-hash')}"]`);
  const product = leg.querySelector('.product span')?.textContent?.trim().toLowerCase();
  if (product !== `fixed ${request.betType === 'WIN' ? 'win' : 'place'}`) {
    click(leg.querySelector('.buttonDeleteLeg'));
    throw new Error(`Could not find the fixed ${request.betType === 'WIN' ? 'Win' : 'Place'} price`);
  }

  const stake = leg.querySelector('input[id^="CouponBlock_BetAmt"]');
  if (!(stake instanceof HTMLInputElement)) throw new Error('Could not find stake input');
  // The m. sites keep the slip behind a tab. Logged out, that tab opens the login page instead.
  const loggedOut = Array.from(document.querySelectorAll('.stateLoggedOut')).some((element) => element.checkVisibility());
  if (!leg.checkVisibility() && !loggedOut) click(document.querySelector('.betcounter a'));
  // Vicbet isn't responsive; on a phone the coupon sits off to the side.
  leg.scrollIntoView({ block: 'center', inline: 'center' });
  if (request.stake === 0) await holdFocus(stake);
  else setInputValue(stake, String(request.stake));

  return {
    runnerName: readRunnerName(leg.querySelector('.selection')?.textContent ?? row.querySelector('.name')?.textContent),
    price: readPrice(leg.querySelector('.normalDivi')?.textContent ?? price.textContent),
  };
}
