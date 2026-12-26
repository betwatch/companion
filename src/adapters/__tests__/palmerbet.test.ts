import { afterEach, describe, expect, it } from 'vitest';

import { palmerbetAdapter } from '../palmerbet';

// Live Palmerbet markup (Angular, Dec 2026): component tags as hooks, fixed prices in
// td.win-price-column / td.place-Fixed, and a slip drawer that stays mounted while closed.
// Wide layouts open it when a price is added; narrow ones need the header button.
function fixture({ existing = false, tote = false, narrow = false } = {}) {
  const bet = (market: string) => `
    <app-single-bet>
      <span class="title"><span class="outcome-title">7. example runner</span><span class="divider">|</span><span class="market">${market}</span></span>
      <mat-icon class="delete-icon"></mat-icon>
      <app-betslip-price><span> ${market === 'Win' ? '5.00' : '2.10'} </span></app-betslip-price>
      <input class="stake" type="text" />
    </app-single-bet>`;
  document.body.innerHTML = `
    <app-header><div class="betslip-container"><mat-icon></mat-icon></div></app-header>
    <app-race-runner>
      <span class="runner-number">7. Example Runner<span>(3)</span></span>
      <table><tr>
        <td class="win-price-column"><app-runner-price><button class="price">5.00</button></app-runner-price></td>
        <td class="${tote ? 'place-Tote' : 'place-Fixed'}"><app-runner-price><button class="price">2.10</button></app-runner-price></td>
      </tr></table>
    </app-race-runner>
    <app-race-runner><span class="runner-number">2. Scratched<span>(5)</span></span></app-race-runner>
    <div id="drawer" hidden><app-betslip><div id="slip">${existing ? bet('Win') : ''}</div>
      <app-betslip-footer><button><mat-icon class="trash-icon"></mat-icon></button><button><mat-icon class="reuse-icon"></mat-icon></button>
        <button class="login" id="final">Log In To Place Bets</button></app-betslip-footer>
    </app-betslip></div>
  `;
  const slip = document.querySelector('#slip')!;
  const drawer = document.querySelector<HTMLElement>('#drawer')!;
  document.querySelector('app-header .betslip-container')!.addEventListener('click', () => { drawer.hidden = false; });
  const [win, place] = Array.from(document.querySelectorAll<HTMLButtonElement>('button.price')) as [HTMLButtonElement, HTMLButtonElement];
  const add = (market: string) => () => {
    slip.innerHTML = bet(market);
    if (!narrow) drawer.hidden = false;
    slip.querySelector('.delete-icon')!.addEventListener('click', () => slip.replaceChildren());
  };
  win.addEventListener('click', add('Win'));
  place.addEventListener('click', add('Place'));
  document.querySelector('.trash-icon')!.parentElement!.addEventListener('click', () => slip.replaceChildren());
  return { win, final: document.querySelector<HTMLElement>('#final')! };
}

const stakeInput = () => document.querySelector<HTMLInputElement>('app-single-bet input.stake');

afterEach(() => document.body.replaceChildren());

describe('palmerbetAdapter', () => {
  it('clears the slip, selects fixed WIN, sets stake, and never submits', async () => {
    const { final } = fixture({ existing: true });
    let finalClicks = 0;
    final.addEventListener('click', () => finalClicks++);

    const found = await palmerbetAdapter({ selectionNumber: 7, stake: 12, betType: 'WIN' });

    expect(document.querySelectorAll('app-single-bet')).toHaveLength(1);
    expect(stakeInput()!.value).toBe('12');
    expect(finalClicks).toBe(0);
    expect(found).toEqual({ runnerName: 'Example Runner', price: 5 });
  });

  it.each([false, true])('selects fixed PLACE and focuses the empty stake for $0 (narrow: %s)', async (narrow) => {
    fixture({ narrow });
    const found = await palmerbetAdapter({ selectionNumber: 7, stake: 0, betType: 'PLACE' });
    expect(document.querySelector('.market')!.textContent).toBe('Place');
    expect(document.activeElement).toBe(stakeInput());
    expect(found.price).toBe(2.1);
  });

  it('removes the bet and fails when the slip added a different market', async () => {
    const { win } = fixture();
    win.addEventListener('click', () => { document.querySelector('.market')!.textContent = 'Top Fluc'; });
    await expect(palmerbetAdapter({ selectionNumber: 7, stake: 5, betType: 'WIN' })).rejects.toThrow('fixed Win');
    expect(stakeInput()).toBeNull();
  });

  it('adds nothing while the race card shows tote prices', async () => {
    fixture({ tote: true });
    await expect(palmerbetAdapter({ selectionNumber: 7, stake: 5, betType: 'WIN' })).rejects.toThrow('runner 7');
    expect(stakeInput()).toBeNull();
  });

  it('does not add an outcome for a scratched runner', async () => {
    fixture();
    await expect(palmerbetAdapter({ selectionNumber: 2, stake: 5, betType: 'WIN' })).rejects.toThrow('runner 2');
    expect(stakeInput()).toBeNull();
  });
});
