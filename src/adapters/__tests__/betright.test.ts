import { afterEach, describe, expect, it } from 'vitest';

import { betrightAdapter } from '../betright';

// Live BetRight markup (Oct 2026): "fw-/fp-<race>-<runner>" price buttons ("fav-" on the
// favourite), and a narrow slip that is a drawer rendered only while open.
function fixture({ existing = false, drawer = false } = {}) {
  document.body.innerHTML = `
    <button data-testid="fav-fw-64639428-7">2.60</button><button data-testid="fp-64639428-7">1.35</button>
    <button data-testid="tw-64639428-7">WIN</button>
    <button data-testid="bottom-bar-betslip-btn"></button>
    <div id="slip"></div>
    <button id="final" data-testid="betslip-place-bet-btn">Place Bets</button>
  `;
  const slip = document.querySelector('#slip')!;
  let bets: string[] = existing ? ['WIN'] : [];
  let open = !drawer;
  const render = () => {
    slip.innerHTML = !open ? '' : `
      ${drawer ? '<button data-testid="mobile-betslip-close-btn">x</button>' : ''}
      ${bets.map((market) => `
        <h6 data-testid="betslip-singleBets-example_runner-R9">7. Example Runner</h6>
        <button data-testid="betslip-singleBets-delete-btn"></button>
        <a data-testid="betslip-singleBets-eventLink-race">Flemington R9 - ${market} FIXED</a>
        <p data-testid="betslip-singleBets-odds">${market === 'WIN' ? '2.60' : '1.35'}</p>
        <input data-testid="betslip-singleBets-stake-input" inputmode="none" />`).join('')}
      ${bets.length > 0 || !drawer ? '<button data-gtm-button="place-bets-step-clear-betslip-btn"></button>' : ''}`;
    slip.querySelector('[data-gtm-button="place-bets-step-clear-betslip-btn"]')?.addEventListener('click', () => {
      bets = [];
      render();
    });
    slip.querySelector('[data-testid="betslip-singleBets-delete-btn"]')?.addEventListener('click', () => {
      bets = [];
      render();
    });
    slip.querySelector('[data-testid="mobile-betslip-close-btn"]')?.addEventListener('click', () => {
      open = false;
      render();
    });
  };
  render();
  document.querySelector('[data-testid="bottom-bar-betslip-btn"]')!.addEventListener('click', () => {
    open = true;
    render();
  });
  const add = (market: string) => () => {
    bets = [market];
    render();
  };
  document.querySelector('[data-testid="fav-fw-64639428-7"]')!.addEventListener('click', add('WIN'));
  document.querySelector('[data-testid="fp-64639428-7"]')!.addEventListener('click', add('PLC'));
  return { final: document.querySelector<HTMLButtonElement>('#final')! };
}

const stakeInput = () => document.querySelector<HTMLInputElement>('[data-testid="betslip-singleBets-stake-input"]');

afterEach(() => document.body.replaceChildren());

describe('betrightAdapter', () => {
  it('clears the slip, selects the favourite fixed WIN, sets stake, and never submits', async () => {
    const { final } = fixture({ existing: true });
    let finalClicks = 0;
    final.addEventListener('click', () => finalClicks++);

    const found = await betrightAdapter({ selectionNumber: 7, stake: 12, betType: 'WIN' });

    expect(document.querySelectorAll('[data-testid^="betslip-singleBets-eventLink"]')).toHaveLength(1);
    expect(stakeInput()!.value).toBe('12');
    expect(finalClicks).toBe(0);
    expect(found).toEqual({ runnerName: 'Example Runner', price: 2.6 });
  });

  it('opens the narrow drawer, selects fixed PLACE, and focuses the stake for $0', async () => {
    fixture({ drawer: true });
    const found = await betrightAdapter({ selectionNumber: 7, stake: 0, betType: 'PLACE' });
    expect(document.querySelector('[data-testid^="betslip-singleBets-eventLink"]')!.textContent).toContain('PLC FIXED');
    expect(document.activeElement).toBe(stakeInput());
    expect(found.price).toBe(1.35);
  });

  it('removes the bet and fails when the slip did not add the fixed product', async () => {
    fixture();
    document.querySelector('[data-testid="fav-fw-64639428-7"]')!.addEventListener('click', () => {
      document.querySelector('[data-testid^="betslip-singleBets-eventLink"]')!.textContent = 'Flemington R9 - WIN TOTE';
    });
    await expect(betrightAdapter({ selectionNumber: 7, stake: 5, betType: 'WIN' })).rejects.toThrow('fixed Win');
    expect(stakeInput()).toBeNull();
  });

  it('does not add an outcome for a missing runner', async () => {
    fixture();
    await expect(betrightAdapter({ selectionNumber: 2, stake: 5, betType: 'WIN' })).rejects.toThrow('runner 2');
    expect(stakeInput()).toBeNull();
  });
});
