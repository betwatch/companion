import type { BetRequest } from '../utils/bet-request';
import { readPrice, readRunnerName, type BetslipResult } from '../utils/betslip-result';
import { holdFocus, setInputValue, waitForCondition, waitForSelector } from '../utils/dom';

// Unibet AU racing (checked live Dec 2026). Runner labels are data-test-id="squence-<n>-<name>"
// (sic) and price buttons end in "-FXD-FixedWin" / "-FXD-FixedPlace", but they sit in separate
// grid columns, so a button is matched to its runner by vertical position. The slip's bet
// cards name the product ("Fixed (Win)"); its "Log In to Place a Bet" button is never touched.
const cardSelector = '[data-test-id="bet-card"]';

function click(element: Element | null | undefined): void {
  (element instanceof HTMLElement ? element : null)?.click();
}

function middle(element: Element): number {
  const box = element.getBoundingClientRect();
  return box.top + box.height / 2;
}

function findPrice(request: BetRequest): { label: Element; price: Element } | undefined {
  const label = document.querySelector(`[data-test-id^="squence-${request.selectionNumber}-"]`);
  if (label == null) return undefined;
  const product = request.betType === 'WIN' ? 'FixedWin' : 'FixedPlace';
  const prices = Array.from(document.querySelectorAll(`[data-test-id$="-FXD-${product}"]`));
  // Row height is the gap between two runner labels; fall back to a generous bound.
  const labels = Array.from(document.querySelectorAll('[data-test-id^="squence-"]')).map(middle).sort((a, b) => a - b);
  const gaps = labels.slice(1).map((value, index) => value - labels[index]!).filter((gap) => gap > 0);
  const half = (gaps.length > 0 ? Math.min(...gaps) : 80) / 2;
  const price = prices
    .map((element) => ({ element, distance: Math.abs(middle(element) - middle(label)) }))
    .filter(({ distance }) => distance < half)
    .sort((a, b) => a.distance - b.distance)[0]?.element;
  return price == null ? undefined : { label, price };
}

function hasSavedBets(): boolean {
  try {
    const saved = JSON.parse(localStorage.getItem('krcBetSlipState') ?? '{}');
    return Object.keys(saved.betslip?.userBets?.byHash ?? {}).length > 0;
  } catch {
    return false;
  }
}

export async function unibetAdapter(request: BetRequest): Promise<BetslipResult> {
  await waitForSelector('[data-test-id$="-FXD-FixedWin"]');
  // Saved bets can render after the prices do; an early look finds an empty slip.
  // Unibet may discard an old saved bet, so carry on if none appears.
  await waitForCondition(() => document.querySelector(cardSelector) != null || !hasSavedBets(), 'load Unibet betslip').catch(() => undefined);

  for (let attempt = 0; attempt < 20 && document.querySelector(cardSelector) != null; attempt++) {
    click(document.querySelector(`${cardSelector} [data-test-id="bet-card-remove"]`));
    await new Promise((resolve) => window.setTimeout(resolve, 300));
  }
  if (document.querySelector(cardSelector) != null) throw new Error('Could not clear the betslip');

  const found = findPrice(request);
  if (found == null || readPrice(found.price.textContent) == null) {
    throw new Error(`Could not find runner ${request.selectionNumber} ${request.betType} outcome`);
  }
  click(found.price);
  // A click during a re-render is lost; with no card on the slip a second click cannot remove one.
  for (let attempt = 0; attempt < 10 && document.querySelector(cardSelector) == null; attempt++) {
    await new Promise((resolve) => window.setTimeout(resolve, 500));
    if (document.querySelector(cardSelector) == null) click(findPrice(request)?.price);
  }

  const card = await waitForSelector(cardSelector);
  const runner = card.querySelector('[data-test-id="bet-history-runner"]');
  await waitForCondition(() => Boolean(runner?.textContent?.trim()), 'bet runner').catch(() => undefined);
  if (document.querySelectorAll(cardSelector).length > 1 || Number.parseInt(runner?.textContent ?? '', 10) !== request.selectionNumber) {
    throw new Error('Other bets are on the slip');
  }
  const typeOf = () => card.querySelector('[data-test-id="bet-card-bet-odds-price-type"]')?.textContent?.replace(/\s+/g, '').toLowerCase() ?? '';
  await waitForCondition(() => typeOf() !== '', 'bet product').catch(() => undefined);
  const type = typeOf();
  if (type !== `fixed(${request.betType.toLowerCase()})`) {
    click(card.querySelector('[data-test-id="bet-card-remove"]'));
    throw new Error(`Could not find the fixed ${request.betType === 'WIN' ? 'Win' : 'Place'} price`);
  }

  const stake = card.querySelector('input[data-test-id="bet-card-bet-input"]');
  if (!(stake instanceof HTMLInputElement)) throw new Error('Could not find stake input');
  if (request.stake === 0) await holdFocus(stake);
  else {
    setInputValue(stake, String(request.stake));
    await waitForCondition(() => Number(stake.value) === request.stake, 'stake entry');
  }

  return {
    runnerName: readRunnerName(runner?.textContent),
    price: readPrice(card.querySelector('[data-test-id="bet-card-bet-odds-price-per-market"]')?.textContent ?? found.price.textContent),
  };
}
