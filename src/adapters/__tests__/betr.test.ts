import { afterEach, describe, expect, it } from 'vitest';

import { betrAdapter } from '../betr';

// Live Betr markup (Oct 2026): RUNNER-<n> rows with Fixed Win, Fixed Place buttons, and
// BET-<uuid> slip cards that name the product ("Fixed win6.00", "Fixed plc1.37").
function fixture({ existing = false } = {}) {
  const bet = (name: string, market: string, price: string) => `
    <div data-test-id="BET-1"><h3>${name}</h3><button aria-label="close"></button>
      <div><span>Fixed</span> ${market}<span>${price}</span></div>
      <label><input type="checkbox" name="isEachWay" />Win &amp; Place</label>
      <input id="adornment-amount" placeholder="0.00" type="text" /></div>`;
  document.body.innerHTML = `
    <div data-test-id="RUNNER-7"><span>7. </span><span>Example Runner </span>
      <button>5.00</button><button>1.37</button></div>
    <div data-test-id="RUNNER-2"><span>2. </span><span>Scratched </span></div>
    <div id="slip">${existing ? bet('1. Other Runner', 'win', '9.00') : ''}</div>
    <button id="final">Place Bet</button>
  `;
  const slip = document.querySelector('#slip')!;
  const wire = () => slip.querySelector('button[aria-label="close"]')?.addEventListener('click', () => slip.replaceChildren());
  wire();
  const [win, place] = Array.from(document.querySelectorAll<HTMLButtonElement>('[data-test-id="RUNNER-7"] button')) as [HTMLButtonElement, HTMLButtonElement];
  const add = (market: string, price: string) => () => {
    slip.innerHTML = bet('7. Example Runner', market, price);
    wire();
  };
  win.addEventListener('click', add('win', '5.00'));
  place.addEventListener('click', add('plc', '1.37'));
  return { win, final: document.querySelector('#final')! };
}

const stake = () => document.querySelector<HTMLInputElement>('#adornment-amount');

afterEach(() => document.body.replaceChildren());

describe('betrAdapter', () => {
  it('clears the slip, selects fixed WIN, sets stake, and never submits or ticks each-way', async () => {
    const { final } = fixture({ existing: true });
    let finalClicks = 0;
    final.addEventListener('click', () => finalClicks++);

    const found = await betrAdapter({ selectionNumber: 7, stake: 12, betType: 'WIN' });

    expect(document.querySelectorAll('[data-test-id^="BET-"]')).toHaveLength(1);
    expect(stake()!.value).toBe('12');
    expect(document.querySelector<HTMLInputElement>('input[name="isEachWay"]')!.checked).toBe(false);
    expect(finalClicks).toBe(0);
    expect(found).toEqual({ runnerName: 'Example Runner', price: 5 });
  });

  it('selects fixed PLACE ("plc"), reads 1.37 not 37, and focuses the stake for $0', async () => {
    fixture();
    const found = await betrAdapter({ selectionNumber: 7, stake: 0, betType: 'PLACE' });
    expect(document.activeElement).toBe(stake());
    expect(found.price).toBe(1.37);
  });

  it('removes the bet and fails when the slip did not add the fixed product', async () => {
    const { win } = fixture();
    win.addEventListener('click', () => {
      document.querySelector('[data-test-id="BET-1"] div')!.innerHTML = '<span>Tote</span> win<span>5.00</span>';
    });
    await expect(betrAdapter({ selectionNumber: 7, stake: 5, betType: 'WIN' })).rejects.toThrow('fixed Win');
    expect(stake()).toBeNull();
  });

  it('does not add an outcome for a scratched runner', async () => {
    fixture();
    await expect(betrAdapter({ selectionNumber: 2, stake: 5, betType: 'WIN' })).rejects.toThrow('runner 2');
    expect(stake()).toBeNull();
  });
});
