import type { BetRequest } from '../utils/bet-request';
import { readPrice, readRunnerName, type BetslipResult } from '../utils/betslip-result';
import { holdFocus, setInputValue, waitForCondition, waitForSelector } from '../utils/dom';

// PlayUp platform (playup, nextbet; styled-components, checked live Oct 2026). No data hooks: the
// stable parts are the styled component names in class prefixes ("BaseRow__Row",
// "PriceButton__Button", "Betslip__BetslipContent") and visible text. Price buttons end in
// "WIN" / "PLC"; slip cards name the product ("Fixed Win") and have their own Remove button.
// The slip footer's Bet Now button is never touched.
const contentSelector = '[class*="Betslip__BetslipContent"]';

function click(element: Element | null | undefined): void {
  (element instanceof HTMLElement ? element : null)?.click();
}

function shown(element: Element): boolean {
  return element.checkVisibility();
}

function stakes(): HTMLInputElement[] {
  return Array.from(document.querySelectorAll<HTMLInputElement>(`${contentSelector} input[placeholder="$0.00"]`)).filter(shown);
}

const isRemove = (button: Element) => button.textContent?.trim() === 'Remove';

// A slip card is the closest ancestor of its stake input that holds a Remove button.
function cardOf(stake: Element): Element | null {
  let card: Element | null = stake;
  while (card != null && !Array.from(card.querySelectorAll('button')).some(isRemove)) card = card.parentElement;
  return card;
}

function removeButton(stake: Element): Element | undefined {
  return Array.from(cardOf(stake)?.querySelectorAll('button') ?? []).find(isRemove);
}

function slipCount(): number {
  const counter = Array.from(document.querySelectorAll('button, a, div'))
    .find((element) => element.childElementCount <= 3 && /^\d+\s*Betslip$/i.test(element.textContent?.trim() ?? '') && shown(element));
  return Number(counter?.textContent?.match(/^\d+/)?.[0] ?? Number.NaN);
}

// Narrow layouts show the slip only after the header "N Betslip" button is pressed.
async function showSlip(): Promise<void> {
  if (stakes().length > 0) return;
  const open = Array.from(document.querySelectorAll('button, a, div'))
    .filter((element) => element.childElementCount <= 3 && /^\d+\s*Betslip$/i.test(element.textContent?.trim() ?? '') && shown(element))
    .pop();
  click(open);
  await waitForCondition(() => stakes().length > 0, 'NextBet betslip');
}

export async function playupAdapter(request: BetRequest): Promise<BetslipResult> {
  await waitForSelector('[class*="BaseRow__Row"] [class*="PriceButton__Button"]');

  if (stakes().length > 0 || slipCount() > 0) {
    await showSlip();
    for (let attempt = 0; attempt < 20 && stakes().length > 0; attempt++) {
      click(removeButton(stakes()[0]!));
      await new Promise((resolve) => window.setTimeout(resolve, 300));
    }
    if (stakes().length > 0) throw new Error('Could not clear the betslip');
  }

  const label = new RegExp(`^${request.selectionNumber}\\.\\s`);
  const name = Array.from(document.querySelectorAll('[class*="SelectionData__SelectionName"]'))
    .find((element) => label.test(element.textContent?.trim() ?? ''));
  const row = name?.closest('[class*="BaseRow__Row"]');
  const market = request.betType === 'WIN' ? 'WIN' : 'PLC';
  const price = Array.from(row?.querySelectorAll('[class*="PriceButton__Button"]') ?? [])
    .find((button) => button.querySelector('span')?.textContent?.trim() === market);
  if (name == null || price == null || readPrice(price.textContent) == null) {
    throw new Error(`Could not find runner ${request.selectionNumber} ${request.betType} outcome`);
  }
  click(price);

  await waitForCondition(() => stakes().length > 0 || slipCount() > 0, 'add bet');
  await showSlip();
  const stake = stakes()[0]!;
  const card = cardOf(stake);
  const product = Array.from(card?.querySelectorAll('div') ?? [])
    .find((element) => element.childElementCount === 0 && /^(fixed|tote)\s/i.test(element.textContent?.trim() ?? ''));
  if (product?.textContent?.trim().toLowerCase() !== `fixed ${request.betType === 'WIN' ? 'win' : 'place'}`) {
    click(removeButton(stake));
    throw new Error(`Could not find the fixed ${request.betType === 'WIN' ? 'Win' : 'Place'} price`);
  }

  if (request.stake === 0) await holdFocus(stake);
  else setInputValue(stake, String(request.stake));

  const cardName = product.previousElementSibling?.textContent;
  const cardPrice = Array.from(card?.querySelectorAll('span') ?? []).find((span) => /^\d+\.\d+$/.test(span.textContent?.trim() ?? ''));
  return {
    runnerName: readRunnerName(cardName ?? name.textContent),
    price: readPrice(cardPrice?.textContent ?? price.textContent),
  };
}
