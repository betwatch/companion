import { afterEach, expect, it } from 'vitest';

import { advAdapter } from '../adv';

afterEach(() => document.body.replaceChildren());

// Trimmed Topbet card (Dec 2026). Names and prices are separate columns in the same order.
function fixture({ slipNumber = '7' } = {}) {
  const prices: Record<string, string[]> = { Win: ['2.20', '4.00'], Place: ['1.30', '1.80'] };
  document.body.innerHTML = `<button id="bets-show-select"><span>Win</span></button><button id="bets-show-option-place">Place</button>
    <div class="horses">${['3', '7', '9'].map((number) => `<div class="horse-line"><div class="number-wrapper"><div class="number">${number}</div></div></div>`).join('')}</div>
    <div class="bet-group"><div class="types-line"></div><div id="prices"></div></div><div id="slip"></div>`;
  const show = (market: string) => {
    document.querySelector('.types-line')!.textContent = market;
    document.querySelector('#prices')!.innerHTML = `${prices[market]!.map((price) => `<div class="bet-line fixed"><div class="bet-btn">${price} </div></div>`).join('')}
      <div class="bet-line fixed"></div><div class="bet-line sp"><div class="bet-btn">SP</div></div>`;
    document.querySelectorAll('.fixed .bet-btn').forEach((button) => button.addEventListener('click', () => {
      document.querySelector('#slip')!.innerHTML = `<div class="line"><span class="option">${market} </span><span class="horse">${slipNumber} <span>EXAMPLE RUNNER #</span></span>
        <div class="odds"><span>${button.textContent}</span></div><div class="remove-line"></div><input id="single-input-0" value="5.00"></div>`;
    }));
  };
  document.querySelector('#bets-show-option-place')!.addEventListener('click', () => show('Place'));
  show('Win');
}

it.each([['WIN', 4], ['PLACE', 1.8]] as const)('takes the %s price beside the runner', async (betType, price) => {
  fixture();
  expect(await advAdapter({ selectionNumber: 7, stake: 12, betType })).toEqual({ runnerName: 'EXAMPLE RUNNER', price });
  expect(document.querySelector<HTMLInputElement>('#single-input-0')!.value).toBe('12');
});

it('empties the default stake for $0', async () => {
  fixture();
  await advAdapter({ selectionNumber: 7, stake: 0, betType: 'WIN' });
  expect(document.querySelector<HTMLInputElement>('#single-input-0')!.value).toBe('');
});

it('stops when the slip holds another runner or the runner has no price', async () => {
  fixture({ slipNumber: '3' });
  await expect(advAdapter({ selectionNumber: 7, stake: 12, betType: 'WIN' })).rejects.toThrow('fixed Win');
  fixture();
  await expect(advAdapter({ selectionNumber: 9, stake: 12, betType: 'WIN' })).rejects.toThrow('runner 9');
});
