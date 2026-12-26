import type { BetRequest } from '../utils/bet-request';
import { readPrice, readRunnerName, type BetslipResult } from '../utils/betslip-result';
import { holdFocus, holdStake, requireWidth, waitForCondition, waitForSelector } from '../utils/dom';

// World Sports Betting (React + MUI, checked live Dec 2026). The card sells several place
// markets, "Place (2)" to "Place (5)". Betwatch shows the standard one for the field size.
const priceSelector = '[data-testid="horse-racing-button"]';
const stakeSelector = '[data-testid="stake-text-field"]';

function click(element: Element | null | undefined): void {
  (element instanceof HTMLElement ? element : null)?.click();
}

function centre(element: Element): number {
  const box = element.getBoundingClientRect();
  return box.left + box.width / 2;
}

/** The runners on the card with the prices beside each. The page also holds a hidden phone card. */
function rows(): Map<number, Element[]> {
  const found = new Map<number, Element[]>();
  for (const price of document.querySelectorAll(priceSelector)) {
    if (!price.checkVisibility()) continue;
    let row: Element | null = price;
    while (row != null && row.querySelector('img[alt="Jockey Silk"]') == null) row = row.parentElement;
    const number = Number(Array.from(row?.querySelectorAll('span') ?? []).find((span) => /^\d+$/.test(span.textContent?.trim() ?? ''))?.textContent);
    if (number > 0) found.set(number, [...found.get(number) ?? [], price]);
  }
  return found;
}

export async function worldsportsbettingAdapter(request: BetRequest): Promise<BetslipResult> {
  requireWidth(1200);
  await waitForSelector(priceSelector);

  if (document.querySelector(stakeSelector) != null) {
    click(Array.from(document.querySelectorAll('button')).find((button) => button.textContent?.trim() === 'Clear All'));
    await waitForCondition(() => document.querySelector(stakeSelector) == null, 'empty betslip');
  }

  const runners = rows();
  const starters = Array.from(runners.values()).filter((prices) => prices.some((price) => readPrice(price.textContent) != null)).length;
  const places = starters >= 8 ? 3 : starters >= 5 ? 2 : undefined;
  const label = request.betType === 'WIN' ? 'Win' : `Place (${places})`;
  const header = Array.from(document.querySelectorAll('div:not(:has(div))'))
    .find((element) => element.textContent?.trim() === label && element.checkVisibility());
  const price = header == null ? undefined : runners.get(request.selectionNumber)
    ?.find((cell) => Math.abs(centre(cell) - centre(header)) < 30);
  if (price == null || readPrice(price.textContent) == null) {
    throw new Error(`Could not find runner ${request.selectionNumber} ${request.betType} outcome`);
  }
  click(price);

  const stake = await waitForSelector(stakeSelector);
  if (!(stake instanceof HTMLInputElement)) throw new Error('Could not find stake input');
  const card = stake.closest('[data-testid="single-tile-container"]');
  const name = card?.querySelector('[class$="-eventLabel"]')?.textContent?.trim();
  const market = card?.querySelector('[class$="-market"]')?.textContent?.trim();
  if (market !== (request.betType === 'WIN' ? 'Win Only' : `Place Only (${places} Places)`)
    || !name?.startsWith(`(${request.selectionNumber}) `)) {
    throw new Error(`Could not find the fixed ${request.betType === 'WIN' ? 'Win' : 'Place'} price`);
  }

  if (request.stake === 0) await holdFocus(stake);
  else await holdStake(stakeSelector, request.stake);

  return {
    runnerName: readRunnerName(name.replace(/^\(\d+\) /, '')),
    price: readPrice(card?.querySelector('[class*="-priceText"]')?.textContent),
  };
}
