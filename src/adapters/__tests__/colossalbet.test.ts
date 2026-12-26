import { afterEach, describe, expect, it } from 'vitest';

import { colossalbetAdapter } from '../colossalbet';

// Live ColossalBet markup (Oct 2026): data-component/data-rule hooks on the race card, a
// class-only slip whose product dropdown names the bet type, a per-bet remove icon, and a
// whole-slip clear that asks for confirmation (never used).
function fixture({ existing = false } = {}) {
  const bet = (product: string) => `
    <div class="bet"><img alt="Runner image" />
      <p> 7. Example Runner (3) </p><svg class="remove"></svg>
      <div class="select"><svg></svg><div class="select__selected"><p> ${product} </p></div></div>
      <input type="text" class="stake-primary" />
    </div>`;
  document.body.innerHTML = `
    <div data-component="runner-item"><span> 7. Example Runner<span> (57kg)</span><span> (3)</span></span>
      <div data-rule="win-place"><button> 5.00 <div>FAV</div></button><button> 2.10 </button><button> B+SP </button></div></div>
    <div data-component="runner-item"><span> 2. Scratched<span> (55kg)</span></span><div data-rule="win-place"></div></div>
    <div class="bet-slip-section"><span class="count-number">${existing ? 1 : 0}</span></div>
    <div class="betslip-wrapper"><div id="slip">${existing ? bet('Fixed Win') : ''}</div>
      <button id="clear">Clear Bets</button><button id="final">Place Bet</button></div>
  `;
  const slip = document.querySelector('#slip')!;
  const count = document.querySelector('.count-number')!;
  const wire = () => slip.querySelector('svg.remove')?.addEventListener('click', () => {
    slip.replaceChildren();
    count.textContent = '0';
  });
  wire();
  const [win, place] = Array.from(document.querySelectorAll<HTMLButtonElement>('[data-rule="win-place"] button')) as [HTMLButtonElement, HTMLButtonElement];
  const add = (product: string) => () => {
    slip.innerHTML = bet(product);
    count.textContent = '1';
    wire();
  };
  win.addEventListener('click', add('Fixed Win'));
  place.addEventListener('click', add('Fixed Place'));
  return { win, clear: document.querySelector('#clear')!, final: document.querySelector('#final')! };
}

const stakeInput = () => document.querySelector<HTMLInputElement>('input.stake-primary');

afterEach(() => document.body.replaceChildren());

describe('colossalbetAdapter', () => {
  it('removes old bets one by one, selects fixed WIN, sets stake, and never clears or submits', async () => {
    const { clear, final } = fixture({ existing: true });
    let forbidden = 0;
    clear.addEventListener('click', () => forbidden++);
    final.addEventListener('click', () => forbidden++);

    const found = await colossalbetAdapter({ selectionNumber: 7, stake: 12, betType: 'WIN' });

    expect(document.querySelectorAll('input.stake-primary')).toHaveLength(1);
    expect(stakeInput()!.value).toBe('12');
    expect(forbidden).toBe(0);
    expect(found).toEqual({ runnerName: 'Example Runner', price: 5 });
  });

  it('selects fixed PLACE and focuses the empty stake for $0', async () => {
    fixture();
    const found = await colossalbetAdapter({ selectionNumber: 7, stake: 0, betType: 'PLACE' });
    expect(document.querySelector('.select__selected')!.textContent).toContain('Fixed Place');
    expect(document.activeElement).toBe(stakeInput());
    expect(found.price).toBe(2.1);
  });

  it('removes the bet and fails when the slip did not add the fixed product', async () => {
    const { win } = fixture();
    win.addEventListener('click', () => {
      document.querySelector('.select__selected')!.textContent = 'BestDiv +SP';
    });
    await expect(colossalbetAdapter({ selectionNumber: 7, stake: 5, betType: 'WIN' })).rejects.toThrow('fixed Win');
    expect(stakeInput()).toBeNull();
  });

  it('does not add an outcome for a scratched runner', async () => {
    fixture();
    await expect(colossalbetAdapter({ selectionNumber: 2, stake: 5, betType: 'WIN' })).rejects.toThrow('runner 2');
    expect(stakeInput()).toBeNull();
  });
});
