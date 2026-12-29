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

// Trimmed Laserbet and Grsbet rows (Dec 2026). Before fixed prices open, cells read SP or MID.
it.each([
  ['WIN', 7, 'No fixed Win price for runner 7'],
  ['PLACE', 7, 'No fixed Place price for runner 7'],
  ['PLACE', 8, 'No fixed Place price for runner 8'],
  ['WIN', 9, 'Runner 9 is scratched'],
  ['WIN', 10, 'Could not find runner 10'],
] as const)('explains why it cannot fill %s for number %i', async (betType, selectionNumber, message) => {
  const cell = (market: string, text: string) => `<div ras-action="bet-${market}"><span>${text} </span></div>`;
  document.body.innerHTML = `<ul>
    <li><div>7. EXAMPLE RUNNER</div>${cell('win', 'SP')}${cell('win', 'MID')}${cell('place', 'MID')}</li>
    <li><div>8. NO PLACE CELL</div>${cell('win', 'SP')}</li>
    <li><div>9. LATE SCRATCHING</div><div><span>Scratched</span></div>${cell('win', '4.60')}</li></ul>`;
  await expect(rasAdapter({ selectionNumber, stake: 12, betType })).rejects.toThrow(message);
});
