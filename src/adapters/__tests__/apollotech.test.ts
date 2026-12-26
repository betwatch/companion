import { afterEach, describe, expect, it, vi } from 'vitest';

import { apollotechAdapter } from '../apollotech';

// Trimmed from PuntSport's Southwell race card and singles drawer.
function site({ mobile = false, wrongProduct = false } = {}) {
  const cells = (values: string[]) => `<div class="event__market-row">${values.map((value) =>
    `<div class="event__market-row-market">${value}</div>`).join('')}</div>`;
  const prices = ['6.50', '1.75'];
  document.body.innerHTML = `
    <button class="btn-betslip-show">Bet Slip</button>
    <div class="racelist">
      <div class="tournament__header">${cells(['Fixed Win', 'Fixed Place'])}</div>
      <div class="event-group--races"><div class="event__main-period">
        <span class="event-participants__participant-index">3.</span>
        <span class="event-participants__participant-name">Blue Skies Ahead</span>
        ${cells(prices.map((price) => `<div class="event__outcome--race"><span class="odds">${price}</span></div>`))}
      </div></div>
    </div>
    <div class="bets__betslip">
      <div class="itemList__bets--single"></div>
      <button class="remove-all-bets">Clear All Bets</button><button class="login">Log in to place bet</button>
    </div>`;
  const singles = document.querySelector('.itemList__bets--single')!;
  const login = vi.fn();
  document.querySelector('.login')!.addEventListener('click', login);
  document.querySelector('.remove-all-bets')!.addEventListener('click', () => singles.replaceChildren());
  document.querySelector('.btn-betslip-show')!.addEventListener('click', () => {
    singles.parentElement!.classList.toggle('main--sidebar-right');
    singles.querySelector('.fake-input')?.classList.add('active');
  });
  document.querySelectorAll('.event__outcome--race').forEach((outcome, index) => outcome.addEventListener('click', () => {
    singles.insertAdjacentHTML('beforeend', `
      <div class="itemList__item marketType--${index ? 'f_plc' : 'f_win'}">
        <div class="close">×</div>
        <div class="event__outcome-details"><div class="event__outcome-name">3. Blue Skies Ahead</div>
          <div class="event__name">${wrongProduct ? 'TOTE' : index ? 'Fixed Place' : 'Fixed Win'}</div></div>
        <div class="odd__default">${prices[index]}</div>
        <div class="block--input-money ${mobile ? 'block--input-money--mobile' : ''}">
          <span class="fake-input">$</span><input type="tel">
        </div>
      </div>`);
    singles.querySelector('.close')!.addEventListener('click', () => singles.replaceChildren());
  }));
  return { singles, login };
}

afterEach(() => document.body.replaceChildren());

describe('apollotechAdapter', () => {
  it('replaces the previous single with Fixed Win, fills a decimal stake and stops', async () => {
    const { singles, login } = site();
    singles.innerHTML = '<div class="itemList__item">Other</div>';
    const result = await apollotechAdapter({ selectionNumber: 3, betType: 'WIN', stake: 12.5 });
    expect(result).toEqual({ runnerName: 'Blue Skies Ahead', price: 6.5 });
    expect(singles.children).toHaveLength(1);
    expect(singles.querySelector<HTMLInputElement>('.marketType--f_win input')?.value).toBe('12.5');
    expect(login).not.toHaveBeenCalled();
  });

  it('opens the mobile slip with the Fixed Place keypad active for a zero stake', async () => {
    const { singles, login } = site({ mobile: true });
    const result = await apollotechAdapter({ selectionNumber: 3, betType: 'PLACE', stake: 0 });
    expect(result).toEqual({ runnerName: 'Blue Skies Ahead', price: 1.75 });
    expect(singles.querySelector('.marketType--f_plc .fake-input.active')).not.toBeNull();
    expect(singles.querySelector('input')?.value).toBe('');
    expect(login).not.toHaveBeenCalled();
  });

  it('does not select a numeric tote price or a different runner', async () => {
    const { singles } = site();
    document.querySelector('.tournament__header .event__market-row-market')!.textContent = 'TOTE';
    await expect(apollotechAdapter({ selectionNumber: 3, betType: 'WIN', stake: 1 })).rejects.toThrow('Fixed Win outcome');
    await expect(apollotechAdapter({ selectionNumber: 1, betType: 'PLACE', stake: 1 })).rejects.toThrow('runner 1');
    expect(singles.children).toHaveLength(0);
  });

  it('removes a mismatched product rather than staking it', async () => {
    const { singles } = site({ wrongProduct: true });
    await expect(apollotechAdapter({ selectionNumber: 3, betType: 'PLACE', stake: 1 })).rejects.toThrow('verify');
    expect(singles.children).toHaveLength(0);
  });
});
