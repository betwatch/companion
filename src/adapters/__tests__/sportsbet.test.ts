import { afterEach, describe, expect, it } from 'vitest';

import { sportsbetAdapter } from '../sportsbet';

function fixture(count = '0'): { price: HTMLButtonElement; final: HTMLButtonElement; stake: HTMLInputElement } {
  document.body.innerHTML = `
    <span data-automation-id="header-bet-count">${count}</span>
    <div>
      <div>
        <div data-automation-id="racecard-outcome-name">7. Example Runner</div>
        <div data-automation-id="racecard-outcome-0-L-price"><button id="win">WIN</button></div>
        <div data-automation-id="racecard-outcome-1-L-price"><button id="place">PLACE</button></div>
      </div>
    </div>
    <input data-automation-id="betslip-stake" />
    <button id="final">Place Bet</button>
  `;
  return {
    price: document.querySelector<HTMLButtonElement>('#win')!,
    final: document.querySelector<HTMLButtonElement>('#final')!,
    stake: document.querySelector<HTMLInputElement>('[data-automation-id="betslip-stake"]')!,
  };
}

afterEach(() => document.body.replaceChildren());

describe('sportsbetAdapter', () => {
  it('selects exactly the requested WIN and sets a positive stake without submitting', async () => {
    const { price, final, stake } = fixture();
    let priceClicks = 0;
    let finalClicks = 0;
    price.addEventListener('click', () => priceClicks++);
    final.addEventListener('click', () => finalClicks++);

    await sportsbetAdapter({ selectionNumber: 7, stake: 12, betType: 'WIN' });

    expect(priceClicks).toBe(1);
    expect(stake.value).toBe('12');
    expect(finalClicks).toBe(0);
    expect(document.activeElement).not.toBe(final);
  });

  it.each(['(NZ)', '(Sr4)', '(2)'])('ignores the runner suffix %s when reading the name', async (suffix) => {
    const { stake } = fixture();
    const name = document.querySelector('[data-automation-id="racecard-outcome-name"]')!;
    name.innerHTML = `<span>7. Example Runner</span><span>&nbsp;${suffix}</span>`;
    document.querySelector('#win')!.textContent = '2.1';
    const found = await sportsbetAdapter({ selectionNumber: 7, stake: 5, betType: 'WIN' });
    expect(stake.value).toBe('5');
    expect(found).toEqual({ runnerName: 'Example Runner', price: 2.1 });
  });

  it('selects PLACE and focuses an empty stake input for $0', async () => {
    const { stake, final } = fixture();
    const place = document.querySelector<HTMLButtonElement>('#place')!;
    let placeClicks = 0;
    let finalClicks = 0;
    place.addEventListener('click', () => placeClicks++);
    final.addEventListener('click', () => finalClicks++);

    await sportsbetAdapter({ selectionNumber: 7, stake: 0, betType: 'PLACE' });

    expect(placeClicks).toBe(1);
    expect(stake.value).toBe('');
    expect(document.activeElement).toBe(stake);
    expect(finalClicks).toBe(0);
  });

  it('clears an existing betslip before selecting the requested outcome', async () => {
    const { price } = fixture('1');
    const panel = document.createElement('div');
    panel.dataset.automationId = 'layout-right-panel';
    panel.innerHTML = '<div data-automation-id="betslip-single-1276756202"></div>';
    // Live Sportsbet (Oct 2026) renders Clear Bet as a plain <button>.
    const clear = document.createElement('button');
    clear.dataset.automationId = 'betslip-clear-button';
    document.body.append(panel, clear);
    let clearClicks = 0;
    let priceClicks = 0;
    clear.addEventListener('click', () => {
      clearClicks++;
      document.querySelector('[data-automation-id="header-bet-count"]')!.textContent = '0';
    });
    price.addEventListener('click', () => priceClicks++);

    await sportsbetAdapter({ selectionNumber: 7, stake: 5, betType: 'WIN' });

    expect(clearClicks).toBe(1);
    expect(priceClicks).toBe(1);
  });

  it('handles the narrow slip: removes bets one by one and types the stake on the keypad', async () => {
    const { price } = fixture('1');
    // Live narrow Sportsbet (Oct 2026): no Clear Bet, a per-bet remove, a div stake and a keypad whose CTA is Place Bet.
    document.querySelector('input[data-automation-id="betslip-stake"]')!.remove();
    document.body.insertAdjacentHTML('beforeend', `
      <div data-automation-id="layout-right-panel">
        <div data-automation-id="betslip-single-1"><button data-automation-id="betslip-bet-remove"></button></div>
      </div>
      <div data-automation-id="betslip-stake"></div>
      ${['1', '2', '5', '.', 'cta'].map((key) => `<button data-automation-id="keypad-button-${key}">${key}</button>`).join('')}
    `);
    document.querySelector('[data-automation-id="betslip-bet-remove"]')!.addEventListener('click', () => {
      document.querySelector('[data-automation-id="header-bet-count"]')!.textContent = '0';
      document.querySelector('[data-automation-id^="betslip-single-"]')!.remove();
    });
    const pressed: string[] = [];
    for (const key of document.querySelectorAll<HTMLElement>('[data-automation-id^="keypad-button-"]')) {
      key.addEventListener('click', () => pressed.push(key.textContent!));
    }
    let priceClicks = 0;
    price.addEventListener('click', () => priceClicks++);

    await sportsbetAdapter({ selectionNumber: 7, stake: 12.5, betType: 'WIN' });

    expect(document.querySelector('[data-automation-id="header-bet-count"]')!.textContent).toBe('0');
    expect(priceClicks).toBe(1);
    expect(pressed).toEqual(['1', '2', '.', '5']);
  });

  it('does not select a price when the runner is missing or clearing fails', async () => {
    const missing = fixture();
    let missingPriceClicks = 0;
    missing.price.addEventListener('click', () => missingPriceClicks++);
    await expect(sportsbetAdapter({ selectionNumber: 9, stake: 5, betType: 'WIN' })).rejects.toThrow('runner 9');
    expect(missingPriceClicks).toBe(0);

    const failedClear = fixture('1');
    let failedClearPriceClicks = 0;
    failedClear.price.addEventListener('click', () => failedClearPriceClicks++);
    await expect(sportsbetAdapter({ selectionNumber: 7, stake: 5, betType: 'WIN' }))
      .rejects.toThrow('Could not open betslip');
    expect(failedClearPriceClicks).toBe(0);
  });
});
