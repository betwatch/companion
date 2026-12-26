import { afterEach, describe, expect, it } from 'vitest';

import { unibetAdapter } from '../unibet';

// Live Unibet markup (Oct 2026): runner labels and price buttons in separate grid columns,
// matched by row position (each is pinned to a y position), and slip cards
// that name the product ("Fixed (Win)").
function at(element: Element, top: number): void {
  element.setAttribute('style', `position: absolute; top: ${top}px; height: 20px`);
}

function fixture({ existing = false, late = false } = {}) {
  const card = (name: string, type: string, price: string) => `
    <div data-test-id="bet-card"><div data-test-id="bet-card-remove"></div>
      <div data-test-id="bet-history-runner">${name}</div>
      <span data-test-id="bet-card-bet-odds-price-per-market">${price}</span><span data-test-id="bet-card-bet-odds-price-type">${type}</span>
      <input data-test-id="bet-card-bet-input" type="text" /><button data-test-id="bet-card-button">Log In to Place a Bet</button></div>`;
  document.body.innerHTML = `
    <div id="names">
      <div data-test-id="squence-1-First Runner">1. First Runner (4)</div>
      <div data-test-id="squence-7-Example Runner">7. Example Runner (3)</div>
      <div data-test-id="squence-2-Scratched">2. Scratched (5)</div>
    </div>
    <div id="prices">
      <button data-test-id="a-FXD-FixedWin">9.00</button><button data-test-id="b-FXD-FixedPlace">3.00</button>
      <button data-test-id="c-FXD-FixedWin">5.00</button><button data-test-id="d-TOTE-Place">2.40</button><button data-test-id="e-FXD-FixedPlace">2.10</button>
    </div>
    <div id="slip">${existing && !late ? card('1.  First Runner', 'Fixed (Win)', '9.00') : ''}</div>
  `;
  const q = (id: string) => document.querySelector(`[data-test-id="${id}"]`)!;
  at(q('squence-1-First Runner'), 100);
  at(q('squence-7-Example Runner'), 180);
  at(q('squence-2-Scratched'), 260);
  for (const [id, top] of [['a-FXD-FixedWin', 120], ['b-FXD-FixedPlace', 120], ['c-FXD-FixedWin', 200], ['d-TOTE-Place', 200], ['e-FXD-FixedPlace', 200]] as const) at(q(id), top);

  const slip = document.querySelector('#slip')!;
  const wire = () => slip.querySelector('[data-test-id="bet-card-remove"]')?.addEventListener('click', () => slip.replaceChildren());
  wire();
  // Restoring the saved slip overwrites a bet added before it.
  let restoring = late;
  if (late) {
    window.setTimeout(() => {
      restoring = false;
      slip.innerHTML = card('1.  First Runner', 'Fixed (Win)', '9.00');
      wire();
    }, 200);
  }
  const add = (type: string, price: string) => () => {
    if (restoring) return;
    slip.innerHTML = card('7.  Example Runner', type, price);
    wire();
  };
  q('c-FXD-FixedWin').addEventListener('click', add('Fixed (Win)', '5.00'));
  q('e-FXD-FixedPlace').addEventListener('click', add('Fixed (Place)', '2.10'));
  return { win: q('c-FXD-FixedWin'), tote: q('d-TOTE-Place') };
}

const stake = () => document.querySelector<HTMLInputElement>('[data-test-id="bet-card-bet-input"]');

afterEach(() => {
  document.body.replaceChildren();
  localStorage.clear();
});

describe('unibetAdapter', () => {
  it('clears the slip, picks the runner row by position, sets stake, and never submits', async () => {
    fixture({ existing: true });
    let submits = 0;
    document.addEventListener('click', (event) => {
      if ((event.target as Element).getAttribute('data-test-id') === 'bet-card-button') submits++;
    });

    const found = await unibetAdapter({ selectionNumber: 7, stake: 12, betType: 'WIN' });

    expect(document.querySelectorAll('[data-test-id="bet-card"]')).toHaveLength(1);
    expect(stake()!.value).toBe('12');
    expect(submits).toBe(0);
    expect(found).toEqual({ runnerName: 'Example Runner', price: 5 });
  });

  it('waits for a saved bet that renders after the prices, then replaces it', async () => {
    localStorage.setItem('krcBetSlipState', JSON.stringify({ betslip: { userBets: { byHash: { abc: {} } } } }));
    fixture({ late: true });
    const found = await unibetAdapter({ selectionNumber: 7, stake: 12, betType: 'WIN' });
    expect(document.querySelectorAll('[data-test-id="bet-card"]')).toHaveLength(1);
    expect(found).toEqual({ runnerName: 'Example Runner', price: 5 });
    expect(stake()!.value).toBe('12');
  });

  it('never stakes another runner that lands on the slip', async () => {
    const { win } = fixture();
    win.addEventListener('click', () => {
      document.querySelector('[data-test-id="bet-history-runner"]')!.textContent = '1.  First Runner';
    });
    await expect(unibetAdapter({ selectionNumber: 7, stake: 12, betType: 'WIN' })).rejects.toThrow('Other bets');
    expect(stake()!.value).toBe('');
  });

  it('selects fixed PLACE (not tote) and focuses the stake for $0', async () => {
    const { tote } = fixture();
    let toteClicks = 0;
    tote.addEventListener('click', () => toteClicks++);
    const found = await unibetAdapter({ selectionNumber: 7, stake: 0, betType: 'PLACE' });
    expect(document.activeElement).toBe(stake());
    expect(toteClicks).toBe(0);
    expect(found.price).toBe(2.1);
  });

  it('removes the bet and fails when the slip did not add the fixed product', async () => {
    const { win } = fixture();
    win.addEventListener('click', () => {
      document.querySelector('[data-test-id="bet-card-bet-odds-price-type"]')!.textContent = 'Tote (Win)';
    });
    await expect(unibetAdapter({ selectionNumber: 7, stake: 5, betType: 'WIN' })).rejects.toThrow('fixed Win');
    expect(stake()).toBeNull();
  });

  it('does not borrow a neighbour price for a scratched runner', async () => {
    fixture();
    await expect(unibetAdapter({ selectionNumber: 2, stake: 5, betType: 'WIN' })).rejects.toThrow('runner 2');
    expect(stake()).toBeNull();
  });
});
