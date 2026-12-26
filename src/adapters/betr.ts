import type { BetRequest } from '../utils/bet-request';
import { readPrice, readRunnerName, type BetslipResult } from '../utils/betslip-result';
import { holdFocus, setInputValue, waitForCondition, waitForSelector } from '../utils/dom';

// Betr (Next.js + MUI, checked live Oct 2026). Rows are data-test-id="RUNNER-<n>" and hold
// two copies (desktop/mobile) of the Fixed Win, Fixed Place buttons; only one copy is shown.
// Slip bets are data-test-id="BET-<uuid>" and name the product ("Fixed win 6.00", "Fixed plc 1.37"). The
// each-way "Win & Place" box and the Place Bet button are never touched.
const betSelector = '[data-test-id^="BET-"]';

function click(element: Element | null | undefined): void {
  (element instanceof HTMLElement ? element : null)?.click();
}

function shown(element: Element): boolean {
  return element.checkVisibility();
}

// Narrow layouts keep the slip in a drawer behind a fixed "N Betslip" bottom bar; its bets
// are only in the DOM while the drawer is open.
function slipBar(): Element | undefined {
  return Array.from(document.querySelectorAll('header'))
    .find((element) => /^\d+\s*Betslip$/i.test(element.textContent?.trim() ?? '') && shown(element));
}

async function showBets(): Promise<void> {
  const bar = slipBar();
  if (bar == null || document.querySelector(betSelector) != null) return;
  if (!(Number(bar.textContent?.match(/\d+/)?.[0]) > 0)) return;
  // The click handler is on the bar's inner div, not the header itself.
  click(bar.firstElementChild ?? bar);
  await waitForSelector(betSelector);
}

export async function betrAdapter(request: BetRequest): Promise<BetslipResult> {
  await waitForSelector('[data-test-id^="RUNNER-"] button');

  await showBets();
  for (let attempt = 0; attempt < 20 && document.querySelector(betSelector) != null; attempt++) {
    click(document.querySelector(`${betSelector} button[aria-label="close"]`));
    await new Promise((resolve) => window.setTimeout(resolve, 300));
  }
  if (document.querySelector(betSelector) != null) throw new Error('Could not clear the betslip');

  const row = document.querySelector(`[data-test-id="RUNNER-${request.selectionNumber}"]`);
  const price = Array.from(row?.querySelectorAll('button') ?? []).filter(shown)[request.betType === 'WIN' ? 0 : 1];
  if (row == null || price == null || readPrice(price.textContent) == null) {
    throw new Error(`Could not find runner ${request.selectionNumber} ${request.betType} outcome`);
  }
  click(price);

  await waitForCondition(() => document.querySelector(betSelector) != null || Number(slipBar()?.textContent?.match(/\d+/)?.[0]) > 0, 'add bet');
  await showBets();
  const bet = await waitForSelector(betSelector);
  const market = request.betType === 'WIN' ? 'win' : 'plc';
  const product = Array.from(bet.querySelectorAll('div'))
    .find((element) => /^fixed\s+(win|plc)/i.test(element.textContent?.trim() ?? ''));
  if (!new RegExp(`^fixed\\s+${market}(?![a-z])`, 'i').test(product?.textContent?.trim() ?? '')) {
    click(bet.querySelector('button[aria-label="close"]'));
    throw new Error(`Could not find the fixed ${request.betType === 'WIN' ? 'Win' : 'Place'} price`);
  }

  const stake = bet.querySelector('input#adornment-amount, input[placeholder="0.00"]');
  if (!(stake instanceof HTMLInputElement)) throw new Error('Could not find stake input');
  if (request.stake === 0) await holdFocus(stake);
  else setInputValue(stake, String(request.stake));

  return {
    runnerName: readRunnerName(bet.querySelector('h3')?.textContent),
    price: readPrice(product?.textContent?.replace(/^fixed\s+(win|plc)/i, '')) ?? readPrice(price.textContent),
  };
}
