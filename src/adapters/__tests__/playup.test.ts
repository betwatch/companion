import { afterEach, describe, expect, it } from 'vitest';

import { playupAdapter } from '../playup';

// Live NextBet/PlayUp markup (PlayUp platform, Oct 2026): styled-component class prefixes, WIN/PLC
// price buttons, and slip cards that name the product and carry their own Remove button.
function fixture({ existing = false } = {}) {
  const card = (name: string, product: string, price: string) => `
    <div class="card"><div><div>${name}</div><div>${product}</div></div><div><span>${price}</span></div>
      <div><div>Fixed</div><button>Win</button><button>Place</button><button>Each Way</button></div>
      <input inputmode="decimal" placeholder="$0.00" type="text" />
      <div><button><span>Remove</span></button></div></div>`;
  document.body.innerHTML = `
    <div class="BaseRow__Row-abc"><p class="SelectionData__SelectionName-x">1. Other Runner (4)</p>
      <button class="PriceButton__Button-y">9.00<br><span>WIN</span></button><button class="PriceButton__Button-y">3.00<br><span>PLC</span></button></div>
    <div class="BaseRow__Row-abc"><p class="SelectionData__SelectionName-x">7. Example Runner (3)</p>
      <button class="PriceButton__Button-y">5.00<br><span>WIN</span></button><button class="PriceButton__Button-y">2.10<br><span>PLC</span></button></div>
    <div class="BaseRow__Row-abc"><p class="SelectionData__SelectionName-x">2. Scratched (5)</p></div>
    <div class="Betslip__BetslipContent-z"><div id="cards">${existing ? card('1. Other Runner (4)', 'Fixed Win', '9.00') : ''}</div>
      <button id="clear">Clear</button><button id="final">Bet Now</button></div>
  `;
  const cards = document.querySelector('#cards')!;
  const wire = () => cards.querySelector('.card button:last-of-type span')?.closest('button')!.addEventListener('click', () => cards.replaceChildren());
  wire();
  const buttons = document.querySelectorAll<HTMLButtonElement>('.BaseRow__Row-abc:nth-of-type(2) .PriceButton__Button-y');
  const add = (product: string, price: string) => () => {
    cards.innerHTML = card('7. Example Runner (3)', product, price);
    wire();
  };
  buttons[0]!.addEventListener('click', add('Fixed Win', '5.00'));
  buttons[1]!.addEventListener('click', add('Fixed Place', '2.10'));
  return { win: buttons[0]!, forbidden: [document.querySelector('#clear')!, document.querySelector('#final')!] };
}

const stake = () => document.querySelector<HTMLInputElement>('input[placeholder="$0.00"]');

afterEach(() => document.body.replaceChildren());

describe('playupAdapter', () => {
  it('removes old bets, selects fixed WIN, sets stake, and never clears or bets', async () => {
    const { forbidden } = fixture({ existing: true });
    let clicks = 0;
    for (const element of forbidden) element.addEventListener('click', () => clicks++);

    const found = await playupAdapter({ selectionNumber: 7, stake: 12, betType: 'WIN' });

    expect(document.querySelectorAll('input[placeholder="$0.00"]')).toHaveLength(1);
    expect(stake()!.value).toBe('12');
    expect(clicks).toBe(0);
    expect(found).toEqual({ runnerName: 'Example Runner', price: 5 });
  });

  it('selects fixed PLACE and focuses the stake for $0', async () => {
    fixture();
    const found = await playupAdapter({ selectionNumber: 7, stake: 0, betType: 'PLACE' });
    expect(document.activeElement).toBe(stake());
    expect(found.price).toBe(2.1);
  });

  it('removes the bet and fails when the slip did not add the fixed product', async () => {
    const { win } = fixture();
    win.addEventListener('click', () => {
      document.querySelector('.card > div > div:nth-child(2)')!.textContent = 'Tote Win';
    });
    await expect(playupAdapter({ selectionNumber: 7, stake: 5, betType: 'WIN' })).rejects.toThrow('fixed Win');
    expect(stake()).toBeNull();
  });

  it('does not add an outcome for a scratched runner', async () => {
    fixture();
    await expect(playupAdapter({ selectionNumber: 2, stake: 5, betType: 'WIN' })).rejects.toThrow('runner 2');
    expect(stake()).toBeNull();
  });
});
