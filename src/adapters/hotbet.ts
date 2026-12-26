import type { BetRequest } from '../utils/bet-request';
import { readPrice, readRunnerName, type BetslipResult } from '../utils/betslip-result';
import { holdFocus, setInputValue, waitForCondition, waitForSelector } from '../utils/dom';

// HotBet (Next.js + MUI, checked live Oct 2026). The race card has no hooks: rows hold a
// ".fieldText" label and a grid of ".oddsBtn" cells whose product is only given by the
// column header above ("Win Fixed", "Place Fixed", "Win Tote", ...), so a cell is matched
// to its header by horizontal position. The slip is an MUI dialog whose stake inputs name
// the product (data-pg="fixed" data-btype="win").
const stakeSelector = '.MuiDialog-root input[data-field="stake"]';

function click(element: Element | null | undefined): void {
  (element instanceof HTMLElement ? element : null)?.click();
}

function slipButton(): Element | undefined {
  // Desktop and mobile headers each have one; only one is shown.
  return Array.from(document.querySelectorAll('button'))
    .find((button) => /^\d+\s*BetSlip$/i.test(button.textContent?.trim() ?? '')
      && button.checkVisibility());
}

// The header count is stale while the slip dialog is open.
function slipCount(): number {
  return Number(slipButton()?.textContent?.match(/^\d+/)?.[0] ?? Number.NaN);
}

function centre(element: Element): number {
  const box = element.getBoundingClientRect();
  return box.left + box.width / 2;
}

function removeBet(stake: Element): void {
  let card: Element | null = stake;
  while (card != null && card.querySelector('button[aria-label="close"]') == null) card = card.parentElement;
  click(card?.querySelector('button[aria-label="close"]'));
}

function closeSlip(): void {
  click(document.querySelector('.MuiDialog-root [data-testid="CloseIcon"]')?.closest('button'));
}

async function clearExistingBets(): Promise<void> {
  if (!(slipCount() > 0)) return;
  // A click before hydration is lost, so retry until the dialog opens.
  for (let attempt = 0; attempt < 20 && document.querySelector('.MuiDialog-root') == null; attempt++) {
    click(slipButton());
    await new Promise((resolve) => window.setTimeout(resolve, 500));
  }
  await waitForSelector(stakeSelector);
  // Remove clicks during a re-render are lost, so keep removing the first bet until none are left.
  for (let attempt = 0; attempt < 20; attempt++) {
    const stake = document.querySelector(stakeSelector);
    if (stake == null) break;
    removeBet(stake);
    await new Promise((resolve) => window.setTimeout(resolve, 400));
  }
  if (document.querySelector(stakeSelector) != null) throw new Error('Could not clear the betslip');
  closeSlip();
  await waitForCondition(() => document.querySelector('.MuiDialog-root') == null, 'closed HotBet betslip');
}

function findPrice(request: BetRequest): { name: Element; price: Element } | undefined {
  const label = new RegExp(`^${request.selectionNumber}\\.\\s`);
  const name = Array.from(document.querySelectorAll('span.fieldText'))
    .find((element) => label.test(element.textContent?.trim() ?? ''));
  // The row is the largest ancestor of the label that holds no other runner.
  let row: Element | null | undefined = name;
  while (row?.parentElement != null && row.parentElement.querySelectorAll('span.fieldText').length === 1) row = row.parentElement;
  // The header row is the list's first child. Wide headers read "Win Fixed"; narrow ones read
  // "Win" beside a Fixed/Tote dropdown (the slip check below rejects a tote bet either way).
  const header = row?.parentElement?.firstElementChild;
  const market = request.betType === 'WIN' ? 'Win' : 'Place';
  const columns = Array.from(header?.querySelectorAll('div') ?? []);
  const column = columns.find((element) => element.textContent?.replace(/\s+/g, '') === `${market}Fixed`)
    ?? columns.find((element) => element.textContent?.trim() === market);
  const price = column == null || row == null ? undefined : Array.from(row.querySelectorAll('.oddsBtn .FavBadge'))
    .find((cell) => Math.abs(centre(cell) - centre(column)) < 20);
  if (name == null || price == null || readPrice(price.textContent) == null) return undefined;
  return { name, price };
}

export async function hotbetAdapter(request: BetRequest): Promise<BetslipResult> {
  await waitForSelector('.oddsBtn .FavBadge');
  await clearExistingBets();

  // Column widths settle a moment after hydration (and after the slip dialog closes), so
  // retry the header/cell match briefly before calling the runner missing.
  let found = findPrice(request);
  for (let attempt = 0; attempt < 15 && found == null; attempt++) {
    await new Promise((resolve) => window.setTimeout(resolve, 200));
    found = findPrice(request);
  }
  if (found == null) throw new Error(`Could not find runner ${request.selectionNumber} ${request.betType} outcome`);
  const { name, price } = found;
  click(price);
  // A click on a cell React is about to replace is lost. Click again only while the slip
  // count shows nothing was added (a second click on an added price would remove it).
  for (let attempt = 0; attempt < 15 && document.querySelector(stakeSelector) == null; attempt++) {
    await new Promise((resolve) => window.setTimeout(resolve, 300));
    if (document.querySelector('.MuiDialog-root') != null) continue;
    if (slipCount() > 0) click(slipButton());
    else click(findPrice(request)?.price);
  }

  const stake = await waitForSelector(stakeSelector);
  if (!(stake instanceof HTMLInputElement)) throw new Error('Could not find stake input');
  if (stake.dataset.pg !== 'fixed' || stake.dataset.btype !== request.betType.toLowerCase()) {
    removeBet(stake);
    throw new Error(`Could not find the fixed ${request.betType === 'WIN' ? 'Win' : 'Place'} price`);
  }

  if (request.stake === 0) await holdFocus(stake);
  else setInputValue(stake, String(request.stake));

  return {
    runnerName: readRunnerName(name.textContent),
    price: readPrice(stake.dataset.price) ?? readPrice(price.textContent),
  };
}
