import { afterEach, expect, it } from 'vitest';

import { worldsportsbettingAdapter } from '../worldsportsbetting';

afterEach(() => document.body.replaceChildren());

// Trimmed race card (Dec 2026) with one column per market.
function fixture(field: number) {
  const markets = [['Win', 'Win Only', '4.30'], ['Place (2)', 'Place Only (2 Places)', '2.20'], ['Place (3)', 'Place Only (3 Places)', '1.55']];
  const line = (cells: string) => `<div style="display:grid;grid-template-columns:200px repeat(3, 100px)">${cells}</div>`;
  document.body.innerHTML = line(`<div>Runner</div>${markets.map(([label]) => `<div>${label}</div>`).join('')}`)
    + Array.from({ length: field }, (_, index) => line(`<p><img alt="Jockey Silk"><span>${index + 1}</span><span>(4)</span></p>
      ${markets.map(([,, price]) => `<button data-testid="horse-racing-button">${price}</button>`).join('')}`)).join('') + '<div id="slip"></div>';
  document.querySelectorAll('button').forEach((button, index) => button.addEventListener('click', () => {
    document.querySelector('#slip')!.innerHTML = `<div data-testid="single-tile-container"><div class="css-1-eventLabel">(${Math.floor(index / 3) + 1}) Example Runner</div>
      <div class="css-1-priceText ">${button.textContent}</div><div class="css-1-market">${markets[index % 3]![1]}</div><input data-testid="stake-text-field" value="R"></div>`;
  }));
}

it.each([['WIN', 8, 4.3], ['PLACE', 8, 1.55], ['PLACE', 7, 2.2]] as const)('takes the standard %s market in a field of %i', async (betType, field, price) => {
  fixture(field);
  expect(await worldsportsbettingAdapter({ selectionNumber: 3, stake: 12, betType })).toEqual({ runnerName: 'Example Runner', price });
});

it('has no standard place market below five runners', async () => {
  fixture(4);
  await expect(worldsportsbettingAdapter({ selectionNumber: 3, stake: 12, betType: 'PLACE' })).rejects.toThrow('runner 3');
});
