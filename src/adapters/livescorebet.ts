import type { BetRequest } from '../utils/bet-request';
import { readFraction, readRunnerName, type BetslipResult } from '../utils/betslip-result';
import { waitForCondition, waitForSelector } from '../utils/dom';

// LiveScore Bet platform (livescorebet, virginbet; React, checked live Dec 2026). Class names
// are generated, so elements are found by their text. The stake is typed on an on-screen
// keypad: there is no input. Betwatch only shows Win prices here.
const legSelector = '#bet-slip [data-uia]';

function click(element: Element | null | undefined): void {
  (element instanceof HTMLElement ? element : null)?.click();
}

function byText(root: ParentNode | null, selector: string, text: string | RegExp): Element | undefined {
  return Array.from(root?.querySelectorAll(selector) ?? []).find((element) => {
    const value = element.textContent?.trim() ?? '';
    return element.childElementCount === 0 && (typeof text === 'string' ? value === text : text.test(value));
  });
}

/** The leg's stake: "£10.00", or "10" while the keypad edits it. */
export function livescorebetStake(): Element | undefined {
  return document.querySelector(`${legSelector} div[tabindex="0"]`)?.firstElementChild ?? undefined;
}

export async function livescorebetAdapter(request: BetRequest): Promise<BetslipResult> {
  await waitForCondition(() => byText(document, 'button', /^(\d+\/\d+|\d+\.\d+)$/) != null, 'race prices');

  if (document.querySelector(legSelector) != null) {
    click(document.querySelector('#bet-slip button[aria-label="Clear"]'));
    await waitForCondition(() => document.querySelector(legSelector) == null, 'empty betslip');
  }

  // Each row starts with "7" above "(3)", the runner number and its stall. The stall can be empty.
  const number = Array.from(document.querySelectorAll('main div, div')).find((element) => element.childElementCount === 0
    && element.textContent?.trim() === String(request.selectionNumber)
    && /^(\(\d+\))?$/.test(element.nextElementSibling?.textContent?.trim() ?? '-') && element.checkVisibility());
  let row = number?.parentElement;
  while (row != null && byText(row, 'button', /^(\d+\/\d+|\d+\.\d+|SP)$/) == null) row = row.parentElement;
  const price = request.betType === 'PLACE' ? undefined : byText(row ?? null, 'button', /^(\d+\/\d+|\d+\.\d+)$/);
  if (price == null) throw new Error(`Could not find runner ${request.selectionNumber} ${request.betType} outcome`);
  click(price);

  const leg = await waitForSelector(legSelector);
  const name = byText(leg, 'div', new RegExp(`^${request.selectionNumber}\\. `));
  if (name == null || byText(leg, 'div', 'To win') == null) {
    click(leg.querySelector('button[aria-label="Delete"]'));
    throw new Error('Could not find the fixed Win price');
  }

  click(livescorebetStake()?.parentElement);
  await waitForCondition(() => byText(document.querySelector('#bet-slip'), 'button', 'Done') != null, 'stake keypad');
  const pad = byText(document.querySelector('#bet-slip'), 'button', 'Done')?.parentElement ?? null;
  const empty = () => !Number(livescorebetStake()?.textContent?.replace(/[£,]/g, ''));
  if (request.stake === 0) {
    // Remove the default stake with the keypad's backspace, its last key, and leave the keypad open.
    for (let attempt = 0; attempt < 10 && !empty(); attempt++) {
      click(pad?.firstElementChild?.lastElementChild);
      await new Promise((resolve) => window.setTimeout(resolve, 60));
    }
    if (!empty()) throw new Error('Could not clear the default stake');
  } else {
    // The first digit replaces the default stake.
    for (const key of String(request.stake)) {
      click(byText(pad, 'div', key));
      await new Promise((resolve) => window.setTimeout(resolve, 60));
    }
    click(byText(pad, 'button', 'Done'));
    await waitForCondition(() => Number(livescorebetStake()?.textContent?.replace(/[£,]/g, '')) === request.stake, 'stake');
  }

  return {
    runnerName: readRunnerName(name.textContent),
    price: readFraction(byText(leg, 'div', /^(\d+\/\d+|\d+\.\d+)$/)?.textContent),
  };
}
