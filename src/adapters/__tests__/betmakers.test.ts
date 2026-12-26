import { afterEach, describe, expect, it } from 'vitest';

import { betmakersAdapter } from '../betmakers';

// Live readybet markup (Oct 2026): runner rows found by the name's title, a slip
// bet per <select> naming its product, an editable stake plus a read-only keypad twin.
function fixture(withExistingBet = false): { win: HTMLButtonElement; place: HTMLButtonElement; final: HTMLButtonElement } {
  const bet = (value: string) => `
    <div class="card">
      <select><option value="win:TBF">Win - Fixed</option><option value="place:TBF">Place - Fixed</option><option value="win:Tote">Win - Tote</option></select>
      <div><input inputmode="decimal" id="stake" /><input inputmode="decimal" readonly id="keypad-stake" /></div>
    </div>`;
  document.body.innerHTML = `
    <div class="row">
      <span class="gs-runner-name-label"><span title="7. Example Runner (3)">7. Example Runner</span><span>(3)</span></span>
      <div><button id="win"><span>5.00</span></button><button id="place"><span>2.10</span></button></div>
    </div>
    <div id="slip">${withExistingBet ? bet('win:TBF') : ''}</div>
    <button id="clear">Clear Slip</button>
    <button id="final">Log In</button>
  `;
  const slip = document.querySelector('#slip')!;
  const add = (value: string) => () => {
    slip.innerHTML = bet(value);
    slip.querySelector('select')!.value = value;
  };
  const win = document.querySelector<HTMLButtonElement>('#win')!;
  const place = document.querySelector<HTMLButtonElement>('#place')!;
  win.addEventListener('click', add('win:TBF'));
  place.addEventListener('click', add('place:TBF'));
  document.querySelector('#clear')!.addEventListener('click', () => slip.replaceChildren());
  return { win, place, final: document.querySelector<HTMLButtonElement>('#final')! };
}

afterEach(() => document.body.replaceChildren());

describe('betmakersAdapter', () => {
  it('clears the slip, selects fixed WIN, sets the editable stake, and never logs in or submits', async () => {
    const { final } = fixture(true);
    let finalClicks = 0;
    final.addEventListener('click', () => finalClicks++);

    const found = await betmakersAdapter({ selectionNumber: 7, stake: 12, betType: 'WIN' });

    expect(document.querySelectorAll('#slip select')).toHaveLength(1);
    expect(document.querySelector<HTMLSelectElement>('#slip select')!.value).toBe('win:TBF');
    expect(document.querySelector<HTMLInputElement>('#stake')!.value).toBe('12');
    expect(finalClicks).toBe(0);
    expect(found).toEqual({ runnerName: 'Example Runner', price: 5 });
  });

  it('selects fixed PLACE and focuses the visible keypad stake for $0 on narrow layouts', async () => {
    fixture();
    document.body.insertAdjacentHTML('beforeend', '<style>#stake { display: none }</style>');

    const found = await betmakersAdapter({ selectionNumber: 7, stake: 0, betType: 'PLACE' });

    expect(document.querySelector<HTMLSelectElement>('#slip select')!.value).toBe('place:TBF');
    expect(document.activeElement).toBe(document.querySelector('#keypad-stake'));
    expect(found).toEqual({ runnerName: 'Example Runner', price: 2.1 });
  });

  it('clears and fails when the page adds a non-fixed product', async () => {
    const { win } = fixture();
    win.addEventListener('click', () => {
      document.querySelector<HTMLSelectElement>('#slip select')!.value = 'win:Tote';
    });

    await expect(betmakersAdapter({ selectionNumber: 7, stake: 5, betType: 'WIN' })).rejects.toThrow('fixed Win');
    expect(document.querySelectorAll('#slip select')).toHaveLength(0);
  });

  it('leaves the slip alone when only a neighbouring runner has prices', async () => {
    fixture(true);
    const existing = document.querySelector('#stake');
    document.querySelector('.row')!.insertAdjacentHTML('afterend',
      '<div class="row"><span class="gs-runner-name-label"><span title="8. Scratched">8. Scratched</span></span></div>');
    await expect(betmakersAdapter({ selectionNumber: 8, stake: 5, betType: 'WIN' })).rejects.toThrow('runner 8');
    expect(document.querySelector('#stake')).toBe(existing);
  });

  it('does not add an outcome for a missing runner', async () => {
    const { win } = fixture();
    let clicks = 0;
    win.addEventListener('click', () => clicks++);
    await expect(betmakersAdapter({ selectionNumber: 9, stake: 2, betType: 'WIN' })).rejects.toThrow('runner 9');
    expect(clicks).toBe(0);
  });
});
