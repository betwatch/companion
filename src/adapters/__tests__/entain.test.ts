import { afterEach, describe, expect, it } from 'vitest';

import { entainAdapter } from '../entain';

// Live Ladbrokes/Neds markup (Oct 2026): four price buttons per row, Fixed Win,
// Fixed Place, then tote; the slip names the product it added.
function fixture(withExistingBet = false): { win: HTMLButtonElement; place: HTMLButtonElement; stake: HTMLInputElement; final: HTMLButtonElement } {
  document.body.innerHTML = `
    <div class="flex flex-row">
      <div><span data-testid="runner-number">7.</span><span data-testid="runner-name">Example Runner</span><span data-testid="runner-barrier">(3)</span></div>
      <div data-testid="price-button"><button data-testid="price-button-racing" id="win">5.00</button></div>
      <div data-testid="price-button"><button data-testid="price-button-racing" id="place">2.10</button></div>
      <div data-testid="price-button"><button data-testid="price-button-racing" id="tote-win">11.80</button></div>
      <div data-testid="price-button"><button data-testid="price-button-racing" id="tote-place">4.00</button></div>
    </div>
    <header><button id="count"><span>${withExistingBet ? 1 : 0}</span><span> Betslip </span></button></header>
    <div id="slip">${withExistingBet ? '<button data-testid="remove-bet-button"></button>' : ''}</div>
    <button data-testid="betslip-clear-bets" id="clear">Clear</button>
    <button id="final">Login to bet</button>
  `;
  const slip = document.querySelector('#slip')!;
  const count = document.querySelector('#count span')!;
  new MutationObserver(() => { count.textContent = String(slip.querySelectorAll('[data-testid="remove-bet-button"]').length); }).observe(slip, { childList: true });
  const add = (label: string) => () => {
    slip.innerHTML = `<button data-testid="bet-type-dropdown-trigger">${label}</button><input data-testid="stake-input" /><button data-testid="remove-bet-button"></button>`;
  };
  const win = document.querySelector<HTMLButtonElement>('#win')!;
  const place = document.querySelector<HTMLButtonElement>('#place')!;
  win.addEventListener('click', add('Fixed Win'));
  place.addEventListener('click', add('Fixed Place'));
  document.querySelector('#tote-win')!.addEventListener('click', add('Tote Win'));
  document.querySelector('#clear')!.addEventListener('click', () => slip.replaceChildren());
  slip.addEventListener('click', (event) => {
    if ((event.target as Element).matches('[data-testid="remove-bet-button"]')) slip.replaceChildren();
  });
  return {
    win,
    place,
    get stake() { return document.querySelector<HTMLInputElement>('[data-testid="stake-input"]')!; },
    final: document.querySelector<HTMLButtonElement>('#final')!,
  };
}

afterEach(() => document.body.replaceChildren());

describe('entainAdapter', () => {
  it('clears the slip, selects Fixed WIN, enters stake, and never submits', async () => {
    const page = fixture(true);
    let finalClicks = 0;
    page.final.addEventListener('click', () => finalClicks++);

    const found = await entainAdapter({ selectionNumber: 7, stake: 12, betType: 'WIN' });

    expect(document.querySelectorAll('[data-testid="remove-bet-button"]')).toHaveLength(1);
    expect(document.querySelector('[data-testid="bet-type-dropdown-trigger"]')!.textContent).toBe('Fixed Win');
    expect(page.stake.value).toBe('12');
    expect(finalClicks).toBe(0);
    expect(found).toEqual({ runnerName: 'Example Runner', price: 5 });
  });

  it('waits for a saved bet that renders after the race card, then clears it', async () => {
    const page = fixture();
    const slip = document.querySelector('#slip')!;
    const header = document.querySelector('header')!;
    const button = header.firstElementChild!;
    // Live order: race card, then the header count, then the saved bet.
    button.remove();
    setTimeout(() => { button.querySelector('span')!.textContent = '1'; header.append(button); }, 50);
    setTimeout(() => { slip.innerHTML = '<button id="saved" data-testid="remove-bet-button"></button>'; }, 130);

    await entainAdapter({ selectionNumber: 7, stake: 12, betType: 'WIN' });
    await new Promise((resolve) => setTimeout(resolve, 150));

    expect(document.querySelector('#saved')).toBeNull();
    expect(page.stake.value).toBe('12');
  });

  it('never stakes while another bet is on the slip', async () => {
    const page = fixture();
    page.win.addEventListener('click', () => {
      document.querySelector('#slip')!.insertAdjacentHTML('afterbegin', '<input data-testid="stake-input" /><button data-testid="remove-bet-button"></button>');
    });
    await expect(entainAdapter({ selectionNumber: 7, stake: 12, betType: 'WIN' })).rejects.toThrow('Other bets');
    expect(page.stake.value).toBe('');
  });

  it('leaves the slip alone when only a neighbouring runner has prices', async () => {
    fixture(true);
    const existing = document.querySelector('[data-testid="remove-bet-button"]');
    document.body.insertAdjacentHTML('afterbegin', '<div><span data-testid="runner-number">8.</span>Scratched</div>');
    await expect(entainAdapter({ selectionNumber: 8, stake: 5, betType: 'PLACE' })).rejects.toThrow('runner 8');
    expect(document.querySelector('[data-testid="remove-bet-button"]')).toBe(existing);
  });

  it('selects Fixed PLACE and focuses the empty stake field for $0', async () => {
    const page = fixture();

    const found = await entainAdapter({ selectionNumber: 7, stake: 0, betType: 'PLACE' });

    expect(document.querySelector('[data-testid="bet-type-dropdown-trigger"]')!.textContent).toBe('Fixed Place');
    expect(document.activeElement).toBe(page.stake);
    expect(found).toEqual({ runnerName: 'Example Runner', price: 2.1 });
  });

  it('removes a non-fixed bet and fails when the visible prices are tote', async () => {
    const { win, place } = fixture();
    // Narrow pages switched to Tote show the tote buttons first; the slip check catches it.
    win.hidden = place.hidden = true;

    await expect(entainAdapter({ selectionNumber: 7, stake: 5, betType: 'WIN' })).rejects.toThrow('Fixed Win');
    expect(document.querySelectorAll('[data-testid="remove-bet-button"]')).toHaveLength(0);
  });

  it('does not add an outcome for a missing runner', async () => {
    const page = fixture();
    let clicks = 0;
    page.win.addEventListener('click', () => clicks++);
    await expect(entainAdapter({ selectionNumber: 9, stake: 5, betType: 'WIN' })).rejects.toThrow('runner 9');
    expect(clicks).toBe(0);
  });
});
