import { afterEach, describe, expect, it } from 'vitest';

import { betcloudAdapter } from '../betcloud';

// Live BetCloud markup (Oct 2026): data-cy hooks, lower-case runner names, and a
// slip card that names its product ("Fixed Win").
function fixture(existing = false): { win: HTMLButtonElement; place: HTMLButtonElement; final: HTMLButtonElement } {
  const card = (market: string) => `
    <div data-cy="betCardContainer-7 Example Runner">
      <p data-cy="EventMarketName">${market}</p>
      <svg data-cy="betCardRemoveBet"></svg>
      <input data-cy="betCardStakeInput" inputmode="none" />
    </div>`;
  document.body.innerHTML = `
    <div data-cy="raceRunnerListItem">
      <div data-cy="runnerName">7. example runner (3)</div><div data-cy="displayName">example runner</div>
      <button data-cy="selectWin">Fav5.00</button><button data-cy="selectPlace">2.10</button><button data-cy="selectWinTote">BT</button>
    </div>
    <div data-cy="betSlipHeading">Bet Slip${existing ? 1 : 0}</div>
    <div id="slip">${existing ? card('Fixed Win') : ''}</div>
    <button data-cy="clearBetSlipButton">Clear</button>
    <button id="final" data-cy="submitBetSlipButton">Login &amp; Bet</button>
  `;
  const slip = document.querySelector('#slip')!;
  const heading = document.querySelector('[data-cy="betSlipHeading"]')!;
  const add = (market: string) => () => {
    slip.innerHTML = card(market);
    heading.textContent = 'Bet Slip1';
    slip.querySelector('[data-cy="betCardRemoveBet"]')!.addEventListener('click', () => slip.replaceChildren());
  };
  const win = document.querySelector<HTMLButtonElement>('[data-cy="selectWin"]')!;
  const place = document.querySelector<HTMLButtonElement>('[data-cy="selectPlace"]')!;
  win.addEventListener('click', add('Fixed Win'));
  place.addEventListener('click', add('Fixed Place'));
  document.querySelector('[data-cy="clearBetSlipButton"]')!.addEventListener('click', () => {
    slip.replaceChildren();
    heading.textContent = 'Bet Slip0';
  });
  return { win, place, final: document.querySelector<HTMLButtonElement>('#final')! };
}

afterEach(() => document.body.replaceChildren());

describe('betcloudAdapter', () => {
  it('clears the slip, selects fixed WIN, sets stake, and never submits', async () => {
    const { final } = fixture(true);
    let finalClicks = 0;
    final.addEventListener('click', () => finalClicks++);

    const found = await betcloudAdapter({ selectionNumber: 7, stake: 12, betType: 'WIN' });

    expect(document.querySelectorAll('[data-cy^="betCardContainer"]')).toHaveLength(1);
    expect(document.querySelector<HTMLInputElement>('[data-cy="betCardStakeInput"]')!.value).toBe('12');
    expect(finalClicks).toBe(0);
    expect(found).toEqual({ runnerName: 'Example Runner', price: 5 });
  });

  it('selects fixed PLACE and focuses the empty stake for $0', async () => {
    fixture();
    const found = await betcloudAdapter({ selectionNumber: 7, stake: 0, betType: 'PLACE' });
    expect(document.querySelector('[data-cy="EventMarketName"]')!.textContent).toBe('Fixed Place');
    expect(document.activeElement).toBe(document.querySelector('[data-cy="betCardStakeInput"]'));
    expect(found.price).toBe(2.1);
  });

  it('removes the bet and fails when the slip did not add the fixed product', async () => {
    const { win } = fixture();
    win.addEventListener('click', () => {
      document.querySelector('[data-cy="EventMarketName"]')!.textContent = 'Tote Win';
    });
    await expect(betcloudAdapter({ selectionNumber: 7, stake: 5, betType: 'WIN' })).rejects.toThrow('fixed Win');
    expect(document.querySelector('[data-cy^="betCardContainer"]')).toBeNull();
  });

  it('does not add an outcome for a missing runner', async () => {
    fixture();
    await expect(betcloudAdapter({ selectionNumber: 9, stake: 5, betType: 'WIN' })).rejects.toThrow('runner 9');
    expect(document.querySelector('[data-cy^="betCardContainer"]')).toBeNull();
  });
});
