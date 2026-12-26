import { afterEach, expect, it } from 'vitest';

import { betfairAdapter } from '../betfair';

afterEach(() => document.body.replaceChildren());

// Trimmed Exchange page (Dec 2026). Each market is its own page behind a tab.
const markets = [['Win', 'R4 1200m Hcap', '3.05'], ['Top 3 Finish', '3 To Be Placed', '1.50'], ['Top 2 Finish', 'Top 2 Finish', '1.90']] as const;

function fixture(number = '<p class="saddle-cloth">7</p>') {
  const clicks: string[] = [];
  const show = (index: number) => {
    const [, name, price] = markets[index]!;
    document.body.innerHTML = `<div class="event-header"><span class="market-name">${name}</span></div>
      ${markets.map(([tab]) => `<a class="market-tab-label">${tab}</a>`).join('')}
      <table><tr class="runner-line"><td>${number}<h3 class="runner-name">Example Runner</h3></td>
        <td class="back-cell"><button><label>1.02</label></button></td><td class="back-cell last-back-cell"><button><label>${price}</label><label>$41</label></button></td>
        <td class="lay-cell first-lay-cell"><button><label>9.99</label></button></td></tr></table><div id="slip"></div>`;
    document.querySelectorAll('.market-tab-label').forEach((tab, i) => tab.addEventListener('click', () => show(i)));
    document.querySelectorAll('td button').forEach((button) => button.addEventListener('click', () => {
      clicks.push(button.querySelector('label')!.textContent!);
      document.querySelector('#slip')!.innerHTML = `<betslip-potential-bet><span class="betslip__editable-bet__runner">Example Runner</span>
        <input class="betslip-price-ladder__input" value="${price}"><input class="betslip-size-input"></betslip-potential-bet>`;
    }));
  };
  show(0);
  return clicks;
}

const stake = () => document.querySelector<HTMLInputElement>('.betslip-size-input')!.value;

it('backs the best price in the win market', async () => {
  const clicks = fixture();
  expect(await betfairAdapter({ selectionNumber: 7, stake: 12, betType: 'WIN' })).toEqual({ runnerName: 'Example Runner', price: 3.05 });
  expect(clicks).toEqual(['3.05']);
  expect(stake()).toBe('12');
});

it('moves to the place market for a place bet', async () => {
  const clicks = fixture();
  expect((await betfairAdapter({ selectionNumber: 7, stake: 12, betType: 'PLACE' })).price).toBe(1.5);
  expect(clicks).toEqual(['1.50']);
});

it('reads a greyhound number from its rug', async () => {
  fixture('<div class="greyhound-silk greyhound-silk-7"></div>');
  expect((await betfairAdapter({ selectionNumber: 7, stake: 12, betType: 'WIN' })).price).toBe(3.05);
});
