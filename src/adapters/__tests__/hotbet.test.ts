import { afterEach, describe, expect, it } from 'vitest';

import { hotbetAdapter } from '../hotbet';

// Live HotBet markup (Next.js + MUI, Oct 2026): rows have no hooks, each price cell's product
// comes from the column header above it, and the slip is an MUI dialog whose stake inputs
// name the product. Each header and cell is pinned to an x position.
function place(element: Element, x: number): void {
  element.setAttribute('style', `position: absolute; left: ${x}px; width: 40px`);
}

function fixture({ existing = false } = {}) {
  const cells = (prices: string[]) => prices.map((price) => `<div><div class="oddsBtn"><span class="FavBadge"><span>${price}</span></span></div></div>`).join('');
  document.body.innerHTML = `
    <button id="slip-button">${existing ? 1 : 0}BetSlip</button>
    <div id="list">
      <div id="header"><span>Runner</span><div><div>Win</div><div>Fixed</div></div><div><div>Place</div><div>Fixed</div></div>
        <div><div>Win</div><div>Tote</div></div></div>
      <div><p><span class="fieldText">1. Other Runner (4) </span></p>${cells(['9.00', '3.00', '8.80'])}</div>
      <div><p><span class="fieldText">7. Example Runner (3) </span></p>${cells(['5.00', '2.10', '4.80'])}</div>
      <div><p><span class="fieldText">2. Scratched (5) </span></p></div>
    </div>
    <div id="dialog-host"></div>
  `;
  const columns = Array.from(document.querySelectorAll('#header > div'));
  columns.forEach((column, index) => place(column, 100 * (index + 1)));
  for (const row of Array.from(document.querySelectorAll('#list > div:not(#header)'))) {
    row.querySelectorAll('.FavBadge').forEach((cell, index) => place(cell, 100 * (index + 1)));
  }

  const host = document.querySelector('#dialog-host')!;
  const button = document.querySelector('#slip-button')!;
  let bets: string[] = existing ? ['win'] : [];
  const render = (open: boolean) => {
    host.innerHTML = !open ? '' : `<div class="MuiDialog-root">
      <button aria-label="close"><svg data-testid="CloseIcon"></svg></button>
      ${bets.map((type) => `<div><span>7. Example Runner</span><button aria-label="close" data-remove="${type}"></button>
        <input data-field="stake" data-pg="fixed" data-btype="${type}" data-price="${type === 'win' ? '5.00' : '2.10'}" /></div>`).join('')}
      <button id="final">Login &amp; BET</button></div>`;
    button.textContent = `${bets.length}BetSlip`;
    host.querySelector('[data-testid="CloseIcon"]')?.closest('button')!.addEventListener('click', () => render(false));
    host.querySelectorAll('[data-remove]').forEach((remove) => remove.addEventListener('click', () => {
      bets = bets.filter((type) => type !== remove.getAttribute('data-remove'));
      render(true);
    }));
  };
  button.addEventListener('click', () => render(true));
  const prices = document.querySelectorAll<HTMLElement>('#list > div:nth-child(3) .FavBadge');
  prices[0]!.addEventListener('click', () => { bets.push('win'); render(true); });
  prices[1]!.addEventListener('click', () => { bets.push('place'); render(true); });
  return { tote: prices[2]! };
}

const stakes = () => Array.from(document.querySelectorAll<HTMLInputElement>('input[data-field="stake"]'));

afterEach(() => document.body.replaceChildren());

describe('hotbetAdapter', () => {
  it('clears the slip, picks the Win Fixed column, sets stake, and never submits', async () => {
    fixture({ existing: true });
    let finalClicks = 0;
    document.addEventListener('click', (event) => { if ((event.target as Element).id === 'final') finalClicks++; });

    const found = await hotbetAdapter({ selectionNumber: 7, stake: 12, betType: 'WIN' });

    expect(stakes().map((input) => input.dataset.btype)).toEqual(['win']);
    expect(stakes()[0]!.value).toBe('12');
    expect(finalClicks).toBe(0);
    expect(found).toEqual({ runnerName: 'Example Runner', price: 5 });
  });

  it('picks the Place Fixed column, not Win or Tote, and focuses the stake for $0', async () => {
    const { tote } = fixture();
    let toteClicks = 0;
    tote.addEventListener('click', () => toteClicks++);

    const found = await hotbetAdapter({ selectionNumber: 7, stake: 0, betType: 'PLACE' });

    expect(stakes().map((input) => input.dataset.btype)).toEqual(['place']);
    expect(document.activeElement).toBe(stakes()[0]);
    expect(toteClicks).toBe(0);
    expect(found.price).toBe(2.1);
  });

  it('does not add an outcome for a scratched runner', async () => {
    fixture();
    await expect(hotbetAdapter({ selectionNumber: 2, stake: 5, betType: 'WIN' })).rejects.toThrow('runner 2');
    expect(stakes()).toHaveLength(0);
  });
});
