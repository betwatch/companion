import type { BetRequest } from '../utils/bet-request';
import { readPrice, readRunnerName, type BetslipResult } from '../utils/betslip-result';
import { setInputValue, waitForCondition, waitForSelector } from '../utils/dom';

function click(element: Element): void {
  const button = element instanceof HTMLButtonElement ? element : element.querySelector<HTMLButtonElement>('button');
  (button ?? (element instanceof HTMLElement ? element : null))?.click();
}

function betCount(): number {
  const count = document.querySelector('[data-automation-id="header-bet-count"]')?.textContent?.trim();
  return count != null && /^\d+$/.test(count) ? Number(count) : Number.NaN;
}

async function slipSettled(): Promise<void> {
  const panel = document.querySelector('[data-automation-id="layout-right-panel"]');
  if (panel == null) return;
  const sleep = () => new Promise((resolve) => window.setTimeout(resolve, 50));
  const deadline = performance.now() + 2_000;
  do await sleep();
  while (panel.getAnimations({ subtree: true }).length > 0 && performance.now() < deadline);
}

async function clearExistingBets(): Promise<void> {
  if (betCount() <= 0) return;

  const panel = document.querySelector('div[data-automation-id="layout-right-panel"]');
  if (panel == null) {
    const openSlip = document.querySelector<HTMLButtonElement>(
      'button[data-automation-id="header-betslip-touchable"]',
    );
    if (openSlip == null) throw new Error('Could not open betslip');
    openSlip.click();
  }

  // Clearing while the slip is still animating open makes Sportsbet throw in its own slip code.
  await waitForSelector('[data-automation-id^="betslip-single-"]');
  await slipSettled();
  // Sportsbet has rendered these as both <div> wrappers and plain <button>s.
  const action = document.querySelector(
    '[data-automation-id="betslip-edit-bets-button"], [data-automation-id="betslip-clear-button"]',
  );
  if (action != null) {
    click(action);
    if (action.getAttribute('data-automation-id') === 'betslip-edit-bets-button') {
      click(await waitForSelector('[data-automation-id="betslip-clear-button"]'));
    }
  } else {
    // Narrow layouts swap the footer (and Clear Bet) for a stake keypad; remove bets one by one.
    while (betCount() > 0) {
      const remaining = betCount();
      const remove = document.querySelector('[data-automation-id="betslip-bet-remove"]');
      if (remove == null) throw new Error('Could not clear existing betslip');
      click(remove);
      await waitForCondition(() => betCount() < remaining, 'remove Sportsbet bet');
    }
  }
  await waitForCondition(() => betCount() === 0, 'empty Sportsbet betslip');
}

export async function sportsbetAdapter(request: BetRequest): Promise<BetslipResult> {
  await waitForSelector('span[data-automation-id="header-bet-count"]');
  await clearExistingBets();
  await waitForSelector('[data-automation-id="racecard-outcome-name"]');
  const runnerName = Array.from(document.querySelectorAll<HTMLElement>(
    '[data-automation-id="racecard-outcome-name"]',
  )).find((candidate) => candidate.textContent?.trim().startsWith(`${request.selectionNumber}.`));
  if (runnerName == null) throw new Error(`Could not find runner ${request.selectionNumber}`);

  const side = request.betType === 'WIN' ? 0 : 1;
  const priceSelector = `[data-automation-id="racecard-outcome-${side}-L-price"] button`;
  let outcome = runnerName.parentElement;
  while (outcome != null && outcome.querySelector(priceSelector) == null) outcome = outcome.parentElement;
  const price = outcome?.querySelector<HTMLButtonElement>(priceSelector);
  if (price == null) throw new Error(`Could not find ${request.betType} price`);
  price.click();

  const stake = await waitForSelector('[data-automation-id="betslip-stake"]');
  if (stake instanceof HTMLInputElement) {
    if (request.stake === 0) stake.focus();
    else setInputValue(stake, String(request.stake));
  } else if (request.stake > 0) {
    // Narrow layouts render the stake as a div that Sportsbet focuses itself, with an
    // on-screen keypad. Press digit keys only; the keypad's CTA is Place Bet.
    for (const key of String(request.stake)) {
      click(await waitForSelector(`[data-automation-id="keypad-button-${key}"]`));
    }
  }
  // Sportsbet follows the name with barrier or country suffixes: "(Sr4)", "(NZ)", "(2)".
  return { runnerName: readRunnerName(runnerName.querySelector('span')?.textContent ?? runnerName.textContent), price: readPrice(price.textContent) };
}
