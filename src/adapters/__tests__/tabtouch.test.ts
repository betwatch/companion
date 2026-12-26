import { afterEach, describe, expect, it } from 'vitest';

import { tabtouchAdapter } from '../tabtouch';

// Live TABtouch markup (Knockout, Oct 2026): starter rows with fixed/tote price links, and a
// slip that leaves the bet in "Configure your bet" with whole-dollar Fixed Win/Place inputs.
function fixture({ existing = false } = {}) {
  const bet = (number: string, name: string) => `
    <div class="bet-item fixed-bet"><a class="remove">x</a>
      <div class="starter-number">${number}</div><span class="starter-name">${name}</span>
      <ol><li><label><span class="position-name">Fixed Win</span><span class="dividend">$6.00</span></label><input type="number" name="investment1" class="win" /></li>
        <li><label><span class="position-name">Fixed Place</span><span class="dividend">$2.20</span></label><input type="number" name="investment2" class="place" /></li></ol>
    </div>`;
  document.body.innerHTML = `
    <table>
      <tr data-ui="starter" data-starter="2"><td class="acceptor">ABOUT TO EXPLODE</td>
        <td class="fixed win"><a><span class="dividend">6.00</span></a></td><td class="fixed place"><a><span class="dividend">2.20</span></a></td>
        <td class="tote win"><a><span class="dividend">7.00</span></a></td></tr>
      <tr data-ui="starter" data-starter="11"><td class="acceptor">STREET CHASE</td><td class="fixed win">SCRATCHED</td></tr>
    </table>
    <div id="bet-slip"><div id="items">${existing ? bet('5', 'POCKET FULL') : ''}</div>
      <button id="clear">CLEAR BETS</button><button id="final">CONTINUE</button></div>
  `;
  const items = document.querySelector('#items')!;
  const wire = () => {
    items.querySelector('a.remove')?.addEventListener('click', () => items.replaceChildren());
    // Like the live slip, fixed stakes are whole dollars.
    items.querySelectorAll('input').forEach((input) => input.addEventListener('change', () => {
      input.value = Math.floor(Number(input.value)).toFixed(2);
    }));
  };
  wire();
  const add = () => {
    items.innerHTML = bet('2', 'ABOUT TO EXPLODE');
    wire();
  };
  document.querySelectorAll('tr[data-starter="2"] td.fixed a').forEach((price) => price.addEventListener('click', add));
  return { tote: document.querySelector('td.tote a')!, forbidden: [document.querySelector('#clear')!, document.querySelector('#final')!] };
}

const input = (market: string) => document.querySelector<HTMLInputElement>(`#bet-slip input.${market}`);

afterEach(() => document.body.replaceChildren());

describe('tabtouchAdapter', () => {
  it('removes old bets, selects fixed WIN, sets stake, and never clears, continues, or picks tote', async () => {
    const { tote, forbidden } = fixture({ existing: true });
    let clicks = 0;
    for (const element of [tote, ...forbidden]) element.addEventListener('click', () => clicks++);

    const found = await tabtouchAdapter({ selectionNumber: 2, stake: 5, betType: 'WIN' });

    expect(document.querySelectorAll('#bet-slip .bet-item')).toHaveLength(1);
    expect(input('win')!.value).toBe('5.00');
    expect(clicks).toBe(0);
    expect(found).toEqual({ runnerName: 'ABOUT TO EXPLODE', price: 6 });
  });

  it('focuses the Fixed Place stake for $0', async () => {
    fixture();
    const found = await tabtouchAdapter({ selectionNumber: 2, stake: 0, betType: 'PLACE' });
    expect(document.activeElement).toBe(input('place'));
    expect(found.price).toBe(2.2);
  });

  it('reports a stake the slip rounded to whole dollars', async () => {
    fixture();
    await expect(tabtouchAdapter({ selectionNumber: 2, stake: 12.5, betType: 'WIN' })).rejects.toThrow('$12 on the slip');
  });

  it('does not add a scratched runner', async () => {
    fixture();
    await expect(tabtouchAdapter({ selectionNumber: 11, stake: 5, betType: 'WIN' })).rejects.toThrow('runner 11');
    expect(document.querySelector('#bet-slip .bet-item')).toBeNull();
  });
});
