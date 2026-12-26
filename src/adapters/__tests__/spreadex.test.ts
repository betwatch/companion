import { afterEach, expect, it } from 'vitest';

import { spreadexAdapter } from '../spreadex';

afterEach(() => document.body.replaceChildren());

// Trimmed Spreadex page (Dec 2026). It only sells Win.
function fixture() {
  document.body.innerHTML = `${[['3', '12/1'], ['7', '11/8']].map(([number, price]) => `<div data-testid="hr-selection-row"><div data-testid="no-sad">${number}</div>
    <button data-testid="fo-price-button">${price}</button><button data-testid="fo-price-button-sp">SP</button></div>`).join('')}<div id="slip"></div>`;
  document.querySelectorAll('[data-testid="fo-price-button"]')[1]!.addEventListener('click', () => {
    document.querySelector('#slip')!.innerHTML = `<sx-bet-slip-selection-details><label data-testid="selection-name">Example Runner</label><span>11/8</span></sx-bet-slip-selection-details>
      <sx-bet-slip-stake-input><input></sx-bet-slip-stake-input>`;
  });
}

it('fills a win bet and reads fractional odds', async () => {
  fixture();
  expect(await spreadexAdapter({ selectionNumber: 7, stake: 12, betType: 'WIN' })).toEqual({ runnerName: 'Example Runner', price: 2.38 });
  expect(document.querySelector('input')!.value).toBe('12');
});

it('never takes the win price for a place bet', async () => {
  fixture();
  await expect(spreadexAdapter({ selectionNumber: 7, stake: 12, betType: 'PLACE' })).rejects.toThrow('PLACE');
  expect(document.querySelector('#slip')!.childElementCount).toBe(0);
});
