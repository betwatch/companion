import { afterEach, expect, it } from 'vitest';

import { picklebetAdapter } from '../picklebet';

afterEach(() => document.body.replaceChildren());

// Trimmed Picklebet page (Dec 2026). Links open Top 4, whose Top 3 price is not a place price.
function fixture() {
  document.body.innerHTML = '<a role="tab" href="#/win-place">Win/Place</a><div id="card"></div><div id="slip"></div>';
  const show = (markets: string[][]) => {
    document.querySelector('#card')!.innerHTML = `<div class="Competitor-module--competitor--1"><div class="nameAndNumber">7. Example Runner (5)</div>
      ${markets.map(([label, price]) => `<div class="Outcome-module--outcome--1"><span class="Outcome-module--label--1">${label}</span><span title="${price}">${price}</span></div>`).join('')}</div>`;
    document.querySelectorAll('.Outcome-module--outcome--1').forEach((outcome, index) => outcome.addEventListener('click', () => {
      const [label, price] = markets[index]!;
      document.querySelector('#slip')!.innerHTML = `<div data-testid="bet-row-1"><div class="BetRow-module--name--1">7. Example Runner (5)</div><div class="BetRow-module--market--1">${label}</div></div>
        <div data-testid="stake-strip-1-odds"><div title="${price}">${price}</div></div><input data-testid="stake-input-1">`;
    }));
  };
  show([['Top 4', '1.20'], ['Top 3', '1.60']]);
  document.querySelector('a')!.addEventListener('click', () => show([['Win', '4.60'], ['Place', '1.75']]));
}

it.each([['WIN', 4.6], ['PLACE', 1.75]] as const)('takes the %s price from the Win/Place tab', async (betType, price) => {
  fixture();
  expect(await picklebetAdapter({ selectionNumber: 7, stake: 12, betType })).toEqual({ runnerName: 'Example Runner', price });
  expect(document.querySelector('input')!.value).toBe('12');
});
