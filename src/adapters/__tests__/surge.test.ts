import { afterEach, describe, expect, it } from 'vitest';

import { surgeAdapter } from '../surge';

// Live Surge markup (Oct 2026): desktop and mobile price buttons both rendered, the
// app-bar slip button carries the count, and each slip card names its product.
const buttons = (layout: string) => `
  <div data-testid="RaceCard-WinPlace-Panel-Runner-0-Runner-Card-Buttons-${layout}-7">
    <button data-testid="RaceCard-WinPlace-Panel-Runner-0-Runner-Card-Buttons-${layout}-7-FIXED-WinBtn" class="${layout}-win">10.00</button>
    <button data-testid="RaceCard-WinPlace-Panel-Runner-0-Runner-Card-Buttons-${layout}-7-FIXED-PlaceBtn" class="${layout}-place">3.30</button>
    <button data-testid="RaceCard-WinPlace-Panel-Runner-0-Runner-Card-Buttons-${layout}-7-NT-WinBtn">Tote</button>
  </div>`;

function fixture({ existing = 0, keypad = false } = {}): { final: HTMLButtonElement } {
  document.body.innerHTML = `
    <button data-testid="AppBar-BetSlipBtn">Bet Slip${existing}</button>
    <div data-testid="RaceCard-WinPlace-Panel-Runner-0-card-row">
      <div data-testid="RaceCard-WinPlace-Panel-Runner-0-7-Runner-Runner-Label-RunnerName">7. Example Runner(13)</div>
      ${buttons('Desktop')}${buttons('Mobile')}
    </div>
    <div id="slip"></div>
    <button id="final">Sign Up / Sign In</button>
  `;
  const slip = document.querySelector('#slip')!;
  const count = document.querySelector('[data-testid="AppBar-BetSlipBtn"]')!;
  const stake = keypad
    ? `<div data-testid="BetActiveCardSingle0-Stake"><input readonly id="stake" /></div>`
    : `<div data-testid="BetActiveCardSingle0-Stake"><input id="stake" /></div>`;
  const add = (market: 'WIN' | 'PLC') => () => {
    slip.innerHTML = `
      <div data-testid="BetActiveCardSingle0">
        <button data-testid="BetActiveCardSingle0-Contents-BetTypeSelect-DividendType-DropdownButton">Fixed</button>
        <button data-testid="BetActiveCardSingle0-Contents-BetTypeSelect-MarketType-WIN" aria-selected="${market === 'WIN'}">Win</button>
        <button data-testid="BetActiveCardSingle0-Contents-BetTypeSelect-MarketType-PLC" aria-selected="${market === 'PLC'}">Place</button>
        ${stake}
        <button data-testid="BetActiveCardSingle0-Footer-Actions-Remove">Remove</button>
      </div>
      <button data-testid="BetSlipFooterActions-PrimaryButton-Clear All">Clear All</button>
      ${keypad ? ['1', '2', '5', 'Period', 'Done'].map((key) => `<button data-testid="BetSlipDrawer-Footer-Active-CurrencyKeyboard-Button-${key}">${key}</button>`).join('') : ''}`;
    count.textContent = 'Bet Slip1';
    for (const key of slip.querySelectorAll('[data-testid*="CurrencyKeyboard-Button-"]')) {
      key.addEventListener('click', () => {
        const input = slip.querySelector<HTMLInputElement>('#stake')!;
        input.value += key.textContent === 'Period' ? '.' : key.textContent;
      });
    }
  };
  for (const button of document.querySelectorAll('[class$="-win"]')) button.addEventListener('click', add('WIN'));
  for (const button of document.querySelectorAll('[class$="-place"]')) button.addEventListener('click', add('PLC'));
  // A closed narrow slip renders nothing until the app-bar button opens it.
  count.addEventListener('click', () => {
    if (existing > 0 && slip.childElementCount === 0) {
      slip.innerHTML = '<button data-testid="BetSlipFooterActions-PrimaryButton-Clear All">Clear All</button>';
      slip.firstElementChild!.addEventListener('click', () => {
        slip.replaceChildren();
        count.textContent = 'Bet Slip0';
      });
    }
  });
  return { final: document.querySelector<HTMLButtonElement>('#final')! };
}

function showOnly(layout: 'Desktop' | 'Mobile'): void {
  const hidden = layout === 'Desktop' ? 'Mobile' : 'Desktop';
  document.body.insertAdjacentHTML('beforeend', `<style>[data-testid*="-${hidden}-"] { display: none }</style>`);
}

afterEach(() => document.body.replaceChildren());

describe('surgeAdapter', () => {
  it('opens and clears a closed slip, selects fixed WIN, sets stake, and never submits', async () => {
    const { final } = fixture({ existing: 2 });
    showOnly('Desktop');
    let finalClicks = 0;
    final.addEventListener('click', () => finalClicks++);

    const found = await surgeAdapter({ selectionNumber: 7, stake: 12, betType: 'WIN' });

    expect(document.querySelector('[data-testid$="MarketType-WIN"]')!.getAttribute('aria-selected')).toBe('true');
    expect(document.querySelector<HTMLInputElement>('#stake')!.value).toBe('12');
    expect(finalClicks).toBe(0);
    expect(found).toEqual({ runnerName: 'Example Runner', price: 10 });
  });

  it('uses the visible mobile button and fills the read-only keypad stake without pressing keys', async () => {
    fixture({ keypad: true });
    showOnly('Mobile');
    const pressed: string[] = [];
    document.addEventListener('click', (event) => {
      const id = (event.target as Element).getAttribute('data-testid') ?? '';
      if (id.includes('CurrencyKeyboard-Button-')) pressed.push(id.replace(/.*-Button-/, ''));
    });

    const found = await surgeAdapter({ selectionNumber: 7, stake: 12.5, betType: 'PLACE' });

    expect(document.querySelector('[data-testid$="MarketType-PLC"]')!.getAttribute('aria-selected')).toBe('true');
    expect(pressed).toEqual([]);
    expect(document.querySelector<HTMLInputElement>('#stake')!.value).toBe('12.5');
    expect(found.price).toBe(3.3);
  });

  it('focuses the empty stake for $0', async () => {
    fixture();
    await surgeAdapter({ selectionNumber: 7, stake: 0, betType: 'WIN' });
    expect(document.activeElement).toBe(document.querySelector('#stake'));
  });

  it('removes the bet and fails when the slip did not add the fixed product', async () => {
    fixture();
    document.querySelector('.Desktop-win')!.addEventListener('click', () => {
      document.querySelector('[data-testid$="DividendType-DropdownButton"]')!.textContent = 'Tote';
      document.querySelector('[data-testid$="Footer-Actions-Remove"]')!.addEventListener('click', () => {
        document.querySelector('#slip')!.replaceChildren();
      });
    });

    await expect(surgeAdapter({ selectionNumber: 7, stake: 5, betType: 'WIN' })).rejects.toThrow('fixed Win');
    expect(document.querySelector('[data-testid^="BetActiveCardSingle"]')).toBeNull();
  });

  it('keeps the previous slip for a missing runner', async () => {
    fixture({ existing: 1 });
    await expect(surgeAdapter({ selectionNumber: 9, stake: 5, betType: 'WIN' })).rejects.toThrow('runner 9');
    expect(document.querySelector('[data-testid="AppBar-BetSlipBtn"]')!.textContent).toBe('Bet Slip1');
    expect(document.querySelector('[data-testid^="BetActiveCardSingle"]')).toBeNull();
  });
});
