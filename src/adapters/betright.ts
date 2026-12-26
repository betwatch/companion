import type { BetRequest } from '../utils/bet-request';
import { readPrice, readRunnerName, type BetslipResult } from '../utils/betslip-result';
import { holdFocus, setInputValue, waitForCondition, waitForSelector } from '../utils/dom';

// BetRight (checked live Oct 2026). Fixed price buttons are "fw-<race>-<runner>" and
// "fp-<race>-<runner>", with a "fav-" prefix on the favourite. Narrow layouts show the
// slip as a full-screen drawer that is only in the DOM while open.
const openSlipButton = '[data-testid="bottom-bar-betslip-btn"]';
const closeSlipButton = '[data-testid="mobile-betslip-close-btn"]';
const clearSelector = 'button[data-gtm-button="place-bets-step-clear-betslip-btn"]';
const betSelector = '[data-testid^="betslip-singleBets-eventLink"]';

function click(element: Element | null | undefined): void {
  (element instanceof HTMLElement ? element : null)?.click();
}

function shown(element: Element | null): boolean {
  return element?.checkVisibility() ?? false;
}

// Wide layouts show the slip footer's clear button; the narrow drawer has a close button
// (and no clear button while empty).
const slipShown = () => shown(document.querySelector(clearSelector)) || shown(document.querySelector(closeSlipButton));

async function openSlip(): Promise<void> {
  if (slipShown()) return;
  click(document.querySelector(openSlipButton));
  await waitForCondition(slipShown, 'BetRight betslip');
}

async function closeSlip(): Promise<void> {
  const close = document.querySelector(closeSlipButton);
  if (!shown(close)) return;
  click(close);
  await waitForCondition(() => !shown(document.querySelector(closeSlipButton)), 'closed BetRight betslip');
}

export async function betrightAdapter(request: BetRequest): Promise<BetslipResult> {
  const pattern = new RegExp(`^(?:fav-)?${request.betType === 'WIN' ? 'fw' : 'fp'}-\\d+-${request.selectionNumber}$`);
  const findPrice = () => Array.from(document.querySelectorAll('button[data-testid]'))
    .find((button) => pattern.test(button.getAttribute('data-testid') ?? '') && shown(button));
  await waitForSelector('button[data-testid*="fw-"]');

  await openSlip();
  if (document.querySelector(betSelector) != null) {
    click(document.querySelector(clearSelector));
    await waitForCondition(() => document.querySelector(betSelector) == null, 'empty BetRight betslip');
  }
  await closeSlip();

  const price = findPrice();
  if (price == null) throw new Error(`Could not find runner ${request.selectionNumber} ${request.betType} outcome`);
  click(price);
  await openSlip();
  const event = await waitForSelector(betSelector);

  // The slip names the product; never leave a tote bet on it.
  const product = request.betType === 'WIN' ? 'WIN FIXED' : 'PLC FIXED';
  if (!event.textContent?.toUpperCase().includes(product)) {
    click(document.querySelector('[data-testid="betslip-singleBets-delete-btn"]'));
    throw new Error(`Could not find the fixed ${request.betType === 'WIN' ? 'Win' : 'Place'} price`);
  }

  const stake = document.querySelector('input[data-testid="betslip-singleBets-stake-input"]');
  if (!(stake instanceof HTMLInputElement)) throw new Error('Could not find stake input');
  if (request.stake === 0) await holdFocus(stake);
  else setInputValue(stake, String(request.stake));

  return {
    runnerName: readRunnerName(document.querySelector('h6[data-testid^="betslip-singleBets-"]')?.textContent),
    price: readPrice((document.querySelector('[data-testid="betslip-singleBets-odds"]') ?? price).textContent),
  };
}
