import type { BetRequest } from '../utils/bet-request';
import { readPrice, readRunnerName, type BetslipResult } from '../utils/betslip-result';
import { holdFocus, setInputValue, waitForCondition, waitForSelector } from '../utils/dom';

// PuntSport (Dec 2026). Some cards offer only SP and tote, including numeric tote odds.
const products = {
  WIN: { label: 'Fixed Win', market: 'marketType--f_win' },
  PLACE: { label: 'Fixed Place', market: 'marketType--f_plc' },
};
const rowSelector = '.racelist .event-group--races .event__main-period';
const columns = '.event__market-row > .event__market-row-market';
const legSelector = '.bets__betslip .itemList__bets--single .itemList__item';

export async function apollotechAdapter(request: BetRequest): Promise<BetslipResult> {
  await waitForSelector(`${rowSelector} .event-participants__participant-index`);
  const { label, market } = products[request.betType];
  const row = Array.from(document.querySelectorAll(rowSelector)).find((candidate) =>
    candidate.querySelector('.event-participants__participant-index')?.textContent?.trim() === `${request.selectionNumber}.`);
  const runnerName = readRunnerName(row?.querySelector('.event-participants__participant-name')?.textContent);
  const headers = Array.from(row?.closest('.racelist')?.querySelectorAll(`.tournament__header ${columns}`) ?? []);
  const index = headers.findIndex((header) => header.textContent?.trim() === label);
  const cells = row?.querySelectorAll(columns);
  const outcome = cells?.[index]?.querySelector<HTMLElement>('.event__outcome--race');
  if (!runnerName || cells?.length !== headers.length || !outcome || !readPrice(outcome.querySelector('.odds')?.textContent)) {
    throw new Error(`Could not find runner ${request.selectionNumber} ${label} outcome`);
  }

  if (document.querySelector(legSelector)) {
    const clear = document.querySelector<HTMLButtonElement>('.bets__betslip button.remove-all-bets');
    if (!clear) throw new Error('Could not clear existing betslip');
    clear.click();
    await waitForCondition(() => !document.querySelector(legSelector), 'empty ApolloTech betslip');
  }
  outcome.click();
  const leg = await waitForSelector(legSelector);
  const runner = leg.querySelector('.event__outcome-name')?.textContent?.trim();
  const price = readPrice(leg.querySelector('.odd__default')?.textContent);
  if (document.querySelectorAll(legSelector).length !== 1 || !leg.classList.contains(market)
    || leg.querySelector('.event__outcome-details .event__name')?.textContent?.trim() !== label
    || !runner?.startsWith(`${request.selectionNumber}. `) || readRunnerName(runner) !== runnerName || !price) {
    leg.querySelector<HTMLElement>('.close')?.click();
    throw new Error(`Could not verify runner ${request.selectionNumber} ${label} in the betslip`);
  }

  const stake = leg.querySelector<HTMLInputElement>('.block--input-money input[type="tel"]');
  if (!stake) throw new Error('Could not find stake input');
  // On mobile the slip stays mounted offscreen. Opening it activates the single's
  // keypad; the hidden native input still updates the displayed stake and return.
  const mobile = stake.closest('.block--input-money--mobile');
  if (mobile && !mobile.closest('.main--sidebar-right')) {
    document.querySelector<HTMLButtonElement>('button.btn-betslip-show')?.click();
    await waitForCondition(() => !!mobile.closest('.main--sidebar-right'), 'open ApolloTech betslip');
  }
  if (request.stake > 0) setInputValue(stake, String(request.stake));
  else if (!mobile) await holdFocus(stake);
  else if (!mobile.querySelector('.fake-input.active')) mobile.querySelector<HTMLElement>('.fake-input')?.click();
  return { runnerName, price };
}
