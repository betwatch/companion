import type { BetRequest } from '../utils/bet-request';
import { readPrice, readRunnerName, type BetslipResult } from '../utils/betslip-result';
import { holdFocus, setInputValue, waitForCondition, waitForSelector } from '../utils/dom';

// ColossalBet (Nuxt, checked live Oct 2026). Rows are data-component="runner-item" and
// their price group data-rule="win-place" starts with Fixed Win, Fixed Place (the narrow
// FX selector shows just those two). The slip has no hooks beyond class names; its product
// dropdown (".select__selected") names the bet type. Clearing the whole slip needs a
// confirmation, so bets are removed one at a time with their own remove icon instead.
// Desktop and mobile each render a .betslip-wrapper; only one is shown.
const stakeSelector = 'input.stake-primary';

function click(element: Element | null | undefined): void {
  element?.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true }));
}

function shown(element: Element | null): boolean {
  return element?.checkVisibility() ?? false;
}

function betCount(): number {
  return Number(document.querySelector('.bet-slip-section .count-number')?.textContent?.trim() ?? Number.NaN);
}

// A slip bet card is the closest ancestor of its stake input that also holds the silk.
function betCard(stake: Element): Element {
  let card: Element = stake;
  while (card.parentElement != null && card.querySelector('img') == null) card = card.parentElement;
  return card;
}

function slip(): Element | undefined {
  return Array.from(document.querySelectorAll('.betslip-wrapper')).find(shown);
}

async function showSlip(): Promise<Element> {
  if (slip() == null) click(document.querySelector('.bet-slip-section'));
  await waitForCondition(() => slip()?.querySelector(stakeSelector) != null, 'ColossalBet betslip');
  return slip()!;
}

function removeBet(stake: Element): void {
  click(Array.from(betCard(stake).querySelectorAll('svg')).find((icon) => icon.closest('.select') == null));
}

export async function colossalbetAdapter(request: BetRequest): Promise<BetslipResult> {
  await waitForSelector('[data-component="runner-item"] [data-rule="win-place"] button');

  // A restored slip renders before its handlers are attached, so keep removing until empty.
  for (let attempt = 0; attempt < 20 && betCount() > 0; attempt++) {
    const stake = (await showSlip()).querySelector(stakeSelector);
    if (stake != null) removeBet(stake);
    await new Promise((resolve) => window.setTimeout(resolve, 500));
  }
  if (betCount() > 0) throw new Error('Could not clear the betslip');

  const label = new RegExp(`^${request.selectionNumber}\\.\\s`);
  const row = Array.from(document.querySelectorAll('[data-component="runner-item"]'))
    .find((item) => Array.from(item.querySelectorAll('span'))
      .some((span) => label.test(span.textContent?.trim() ?? '')));
  const price = row?.querySelectorAll('[data-rule="win-place"] button')[request.betType === 'WIN' ? 0 : 1];
  if (row == null || price == null || readPrice(price.textContent) == null) {
    throw new Error(`Could not find runner ${request.selectionNumber} ${request.betType} outcome`);
  }
  click(price);

  await waitForCondition(() => betCount() > 0, 'add bet');
  const stake = (await showSlip()).querySelector(stakeSelector);
  if (!(stake instanceof HTMLInputElement)) throw new Error('Could not find stake input');
  const card = betCard(stake);
  const expected = request.betType === 'WIN' ? 'fixed win' : 'fixed place';
  if (card.querySelector('.select__selected')?.textContent?.trim().toLowerCase() !== expected) {
    removeBet(stake);
    throw new Error(`Could not find the fixed ${request.betType === 'WIN' ? 'Win' : 'Place'} price`);
  }

  if (request.stake === 0) await holdFocus(stake);
  else setInputValue(stake, String(request.stake));

  const name = Array.from(row.querySelectorAll('span')).find((span) => label.test(span.textContent?.trim() ?? ''));
  return {
    runnerName: readRunnerName(name?.firstChild?.textContent),
    price: readPrice(price.textContent),
  };
}
