import { afterEach, expect, it } from 'vitest';

import { rasAdapter } from '../ras';

afterEach(() => document.body.replaceChildren());

// Trimmed Grsbet page (Dec 2026). The slip card resets the first stake entered.
function fixture({ pressed = '' } = {}) {
  document.body.innerHTML = `<ul>${['3', '7'].map((number) => `<li><div>${number}. EXAMPLE RUNNER</div>${[['win', '4.60'], ['place', '1.75']]
    .map(([market, price]) => `<div ras-action="bet-${market}"><span>${price}</span></div>`).join('')}</li>`).join('')}</ul><section></section>`;
  document.querySelectorAll('li:last-child span').forEach((price, index) => price.addEventListener('click', () => {
    const market = pressed || ['Win', 'Place'][index]!;
    document.querySelector('section')!.innerHTML = `<div><div>#7 EXAMPLE RUNNER</div><div>@ ${price.textContent}</div>
      <div aria-label="Bet type"><button aria-pressed="true">${market}</button></div><i title="close"></i><input name="betAmount"></div>`;
    const input = document.querySelector('input')!;
    input.addEventListener('input', () => setTimeout(() => { input.value = ''; }, 50), { once: true });
  }));
}

it.each([['WIN', 4.6], ['PLACE', 1.75]] as const)('enters a %s stake again until it holds', async (betType, price) => {
  fixture();
  expect(await rasAdapter({ selectionNumber: 7, stake: 12, betType })).toEqual({ runnerName: 'EXAMPLE RUNNER', price });
  expect(document.querySelector('input')!.value).toBe('12');
});

it('stops when the slip chose another market', async () => {
  fixture({ pressed: 'Each Way' });
  await expect(rasAdapter({ selectionNumber: 7, stake: 12, betType: 'WIN' })).rejects.toThrow('fixed Win');
});
