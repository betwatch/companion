import { afterEach, describe, expect, it } from 'vitest';

import { whitelabelAdapter } from '../whitelabel';

// Live whitelabel markup (bearbet/betbuzz/ripperbet, Oct 2026): prices sit beside the
// runner card, the header "N Bet Slip" button has no hook, and the narrow full-page slip
// shows the stake as a <div> that opens an on-screen keypad.
function fixture({ existing = false, keypad = false } = {}) {
  const stake = keypad ? '<div data-testid="stake-input">0.00</div><div id="keypad"></div>' : '<input data-testid="stake-input" />';
  const selection = (market: string) => `
    <div data-testid="betslip-selection-1">
      <div data-testid="betslip-market-option-selector">${market}</div>
      <button data-testid="remove-selection">x</button>
      ${stake}
    </div>`;
  document.body.innerHTML = `
    <div class="row">
      <div data-testid="runner-card-7"><div>7. EXAMPLE RUNNER</div></div>
      <button data-testid="win-price">5.00</button><button data-testid="place-price">2.10</button>
    </div>
    <div class="row"><div data-testid="runner-card-8"><div>8. SCRATCHED</div></div></div>
    <div tabindex="0" id="count">${existing ? 1 : 0} Bet Slip</div>
    <div id="slip">${existing ? selection('Fixed Win') : ''}</div>
    <button data-testid="clear-all-bets">Clear All Bets</button>
    <button id="final">Log In</button>
  `;
  const slip = document.querySelector('#slip')!;
  const count = document.querySelector('#count')!;
  const empty = () => {
    slip.replaceChildren();
    count.textContent = '0 Bet Slip';
  };
  const add = (market: string) => () => {
    slip.innerHTML = selection(market);
    count.textContent = '1 Bet Slip';
    slip.querySelector('[data-testid="remove-selection"]')!.addEventListener('click', empty);
    const display = slip.querySelector('div[data-testid="stake-input"]');
    display?.addEventListener('click', () => {
      const pad = slip.querySelector('#keypad')!;
      if (pad.childElementCount > 0) return pad.replaceChildren();
      for (const key of ['1', '2', '5', '.', '0', 'backspace', 'check']) {
        const button = document.createElement('button');
        button.dataset.testid = `keypad-button-${key}`;
        button.addEventListener('click', () => {
          if (key === 'check') throw new Error('check pressed');
          const text = display.textContent === '0.00' ? '' : display.textContent!;
          display.textContent = key === 'backspace' ? text.slice(0, -1) || '0.00' : text + key;
        });
        pad.append(button);
      }
    });
  };
  document.querySelector('[data-testid="win-price"]')!.addEventListener('click', add('Fixed Win'));
  document.querySelector('[data-testid="place-price"]')!.addEventListener('click', add('Fixed Place'));
  document.querySelector('[data-testid="clear-all-bets"]')!.addEventListener('click', empty);
  const final = document.querySelector<HTMLButtonElement>('#final')!;
  return { final };
}

afterEach(() => document.body.replaceChildren());

describe('whitelabelAdapter', () => {
  it('clears the slip, selects fixed WIN, sets stake, and never submits', async () => {
    const { final } = fixture({ existing: true });
    let finalClicks = 0;
    final.addEventListener('click', () => finalClicks++);

    const found = await whitelabelAdapter({ selectionNumber: 7, stake: 12, betType: 'WIN' });

    expect(document.querySelectorAll('[data-testid^="betslip-selection-"]')).toHaveLength(1);
    expect(document.querySelector<HTMLInputElement>('[data-testid="stake-input"]')!.value).toBe('12');
    expect(finalClicks).toBe(0);
    expect(found).toEqual({ runnerName: 'EXAMPLE RUNNER', price: 5 });
  });

  it('selects fixed PLACE and focuses the empty stake for $0', async () => {
    fixture();
    const found = await whitelabelAdapter({ selectionNumber: 7, stake: 0, betType: 'PLACE' });
    expect(document.querySelector('[data-testid="betslip-market-option-selector"]')!.textContent).toBe('Fixed Place');
    expect(document.activeElement).toBe(document.querySelector('[data-testid="stake-input"]'));
    expect(found.price).toBe(2.1);
  });

  it('enters the stake on the narrow keypad with digit keys only', async () => {
    fixture({ keypad: true });
    await whitelabelAdapter({ selectionNumber: 7, stake: 12.5, betType: 'WIN' });
    expect(document.querySelector('[data-testid="stake-input"]')!.textContent).toBe('12.5');
  });

  it('opens the narrow keypad for $0', async () => {
    fixture({ keypad: true });
    await whitelabelAdapter({ selectionNumber: 7, stake: 0, betType: 'PLACE' });
    expect(document.querySelector('[data-testid="keypad-button-1"]')).not.toBeNull();
    expect(document.querySelector('[data-testid="stake-input"]')!.textContent).toBe('0.00');
  });

  it('removes the bet and fails when the slip did not add the fixed product', async () => {
    fixture();
    document.querySelector('[data-testid="win-price"]')!.addEventListener('click', () => {
      document.querySelector('[data-testid="betslip-market-option-selector"]')!.textContent = 'Tote Win';
    });
    await expect(whitelabelAdapter({ selectionNumber: 7, stake: 5, betType: 'WIN' })).rejects.toThrow('fixed Win');
    expect(document.querySelector('[data-testid^="betslip-selection-"]')).toBeNull();
  });

  it('does not borrow a neighbour price for a scratched runner', async () => {
    fixture({ existing: true });
    const existing = document.querySelector('[data-testid^="betslip-selection-"]');
    await expect(whitelabelAdapter({ selectionNumber: 8, stake: 5, betType: 'WIN' })).rejects.toThrow('runner 8');
    expect(document.querySelector('[data-testid^="betslip-selection-"]')).toBe(existing);
  });
});
