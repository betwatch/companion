import { afterEach, beforeEach, describe, expect, it } from 'vitest';

import { betgoldAdapter } from '../betgold';

const race = '/racing/horse/flemington/howden-victoria-derby-world-pools-race-7/2622635';
type Leg = { href: string; runner: string; product: string; price: string };

// Live BetGold markup (Oct 2026), trimmed. Wide: a table of Fixed Win, Fixed Place and
// tote columns beside an always-open slip. Narrow: WIN and PLC columns; the slip only
// renders while open, opens when a price is added, and a selected price toggles off.
function site({ narrow = false, legs = [] as Leg[], product = (label: string) => label } = {}) {
  const headers = narrow
    ? ['Runners', 'WIN', 'PLC']
    : ['Runners', 'Pre-Post Flucs', 'Fixed Win', 'Fixed Place', 'Best TOTE and Start Price', 'Middle Tote (Place)', 'Top Fluc'];
  const prices = narrow
    ? [['Fixed Win', '5.00'], ['Fixed Place', '2.10']]
    : [['Fixed Win', '5.00'], ['Fixed Place', '2.10'], ['Best TOTE and Start Price', 'BT3SP'], ['Middle Tote (Place)', '4.00'], ['Top Fluc', 'TF']];
  let slipOpen = !narrow;
  const runner = (number: number, name: string) => `
    <tr><td><div data-testid="runner-name">${number}. ${name}<span class="ml-xs">(3)</span></div></td>
    ${narrow ? '' : '<td><span>8</span><span>6</span></td>'}
    ${prices.map(([label, price]) => `<td><button type="button" class="odds-badge bg-oddsBg" data-label="${label}" data-runner="${number}. ${name}"><span>${price}</span></button></td>`).join('')}</tr>`;
  document.body.innerHTML = `
    ${narrow ? '<button data-testid="hamburger-menu">Menu</button>' : ''}
    <table><thead><tr>${headers.map((header) => `<th><div>${header}</div><svg></svg></th>`).join('')}</tr></thead>
    <tbody>${runner(1, 'Cormier')}${runner(7, 'Skua')}</tbody></table>
    <aside id="slip"></aside>`;
  const slip = document.querySelector('#slip')!;
  const buttons = Array.from(document.querySelectorAll<HTMLButtonElement>('button.odds-badge'));
  const final = { clicks: 0 };

  function render(): void {
    for (const button of buttons) {
      const active = legs.some((leg) => leg.href === race && leg.runner === button.dataset.runner && leg.product === product(button.dataset.label!));
      button.className = `odds-badge ${active ? 'bg-oddsActiveBg' : 'bg-oddsBg'}`;
    }
    if (!slipOpen) return slip.replaceChildren();
    slip.innerHTML = `<div data-testid="betslip-container">
      <div data-testid="singles-section">${legs.map((leg) => `
        <div class="bet">
          <div data-testid="leg-card"><div><div data-testid="leg-card-event"><a href="${leg.href}"><div>Race</div></a></div><button type="button" aria-label="Remove bet"></button></div></div>
          <div><div><p>${leg.runner}<span>(3)</span></p><div>${leg.product}</div></div><div><p>${leg.price}</p></div></div>
          <div><input inputmode="${narrow ? 'none' : 'decimal'}" placeholder="$0.00" type="text" value=""></div>
        </div>`).join('')}</div>
      <div data-testid="submit-section"><button type="button"><div><span>Clear</span></div></button><button type="button"><div><span>Login</span></div></button></div>
    </div>`;
    // Narrow stakes ignore typed values and open a keypad on focus instead.
    slip.querySelectorAll<HTMLInputElement>('input[inputmode="none"]').forEach((input) => input.addEventListener('focus', () => {
      document.querySelector('[data-custom-keyboard]')?.remove();
      slip.insertAdjacentHTML('beforeend', `<div data-custom-keyboard="true"><div role="group" aria-label="Numeric keypad">
        ${['1', '2', '5', 'Decimal point', 'Backspace'].map((key) => `<button type="button" aria-label="${key}"></button>`).join('')}
        <button type="button" aria-label="Place Bet">Place Bet</button></div></div>`);
      slip.querySelectorAll<HTMLButtonElement>('[aria-label="Numeric keypad"] button').forEach((key) => key.addEventListener('click', () => {
        const label = key.getAttribute('aria-label')!;
        if (label === 'Place Bet') return final.clicks++;
        // Like the live keypad, a key applies to the value it saw, a tick later.
        const digits = input.value.replace('$', '');
        const next = label === 'Backspace' ? digits.slice(0, -1) : digits + (label === 'Decimal point' ? '.' : label);
        window.setTimeout(() => { input.value = next === '' ? '' : `$${next}`; });
      }));
    }));
    slip.querySelectorAll('[aria-label="Remove bet"]').forEach((remove, index) => remove.addEventListener('click', () => {
      legs.splice(index, 1);
      render();
    }));
    const [clear, login] = slip.querySelectorAll<HTMLButtonElement>('[data-testid="submit-section"] button');
    clear!.addEventListener('click', () => {
      legs.splice(0);
      if (narrow) slipOpen = false;
      render();
    });
    login!.addEventListener('click', () => final.clicks++);
  }

  for (const button of buttons) button.addEventListener('click', () => {
    const leg = { href: race, runner: button.dataset.runner!, product: product(button.dataset.label!), price: button.textContent!.trim() };
    const index = legs.findIndex((other) => other.href === leg.href && other.runner === leg.runner && other.product === leg.product);
    if (index >= 0) legs.splice(index, 1);
    else {
      if (legs.length === 0) slipOpen = true;
      legs.push(leg);
      // The server's verify response re-renders the new bet with an empty stake.
      window.setTimeout(() => slip.querySelectorAll('input').forEach((input) => { input.value = ''; }), 150);
    }
    render();
  });
  render();
  return { legs, final, button: (label: string) => buttons.find((button) => button.dataset.runner === '7. Skua' && button.dataset.label === label)! };
}

beforeEach(() => history.replaceState(null, '', race));
afterEach(() => document.body.replaceChildren());

describe('betgoldAdapter', () => {
  it('clears the slip, adds the Fixed Win column, sets the stake, and never logs in', async () => {
    const { legs, final } = site({ legs: [{ href: '/racing/other/1', runner: '3. Other', product: 'Fixed Win', price: '9.00' }] });

    const found = await betgoldAdapter({ selectionNumber: 7, stake: 12, betType: 'WIN' });
    await new Promise((resolve) => window.setTimeout(resolve, 300));

    expect(legs).toEqual([{ href: race, runner: '7. Skua', product: 'Fixed Win', price: '5.00' }]);
    expect(document.querySelector<HTMLInputElement>('#slip .bet input')!.value).toBe('12');
    expect(final.clicks).toBe(0);
    expect(found).toEqual({ runnerName: 'Skua', price: 5 });
  });

  it('adds Fixed Place, not the tote place price, on wide layouts', async () => {
    const { legs } = site();

    const found = await betgoldAdapter({ selectionNumber: 7, stake: 3, betType: 'PLACE' });

    expect(legs.map((leg) => leg.product)).toEqual(['Fixed Place']);
    expect(found).toEqual({ runnerName: 'Skua', price: 2.1 });
  });

  it('on narrow layouts replaces hidden bets on this race and focuses the stake for $0', async () => {
    const hidden = { href: race, runner: '1. Cormier', product: 'Fixed Win', price: '5.00' };
    const { legs, button } = site({ narrow: true, legs: [hidden, { href: race, runner: '7. Skua', product: 'Fixed Place', price: '2.10' }] });
    expect(document.querySelector('[data-testid="leg-card"]')).toBeNull();
    expect(button('Fixed Place').className).toContain('oddsActiveBg');

    const found = await betgoldAdapter({ selectionNumber: 7, stake: 0, betType: 'PLACE' });

    expect(legs).toEqual([{ href: race, runner: '7. Skua', product: 'Fixed Place', price: '2.10' }]);
    expect(document.activeElement).toBe(document.querySelector('#slip .bet input'));
    expect(found).toEqual({ runnerName: 'Skua', price: 2.1 });
  });

  it('takes its bet back off when a hidden bet from another race keeps the narrow slip closed', async () => {
    const hidden = { href: '/racing/other/1', runner: '7. Other', product: 'Fixed Win', price: '9.00' };
    const { legs } = site({ narrow: true, legs: [hidden] });

    await expect(betgoldAdapter({ selectionNumber: 7, stake: 5, betType: 'WIN' })).rejects.toThrow('Clear your BetGold slip');
    expect(legs).toEqual([hidden]);
  });

  it('types the stake on the narrow keypad without pressing Place Bet', async () => {
    const { final } = site({ narrow: true });

    await betgoldAdapter({ selectionNumber: 7, stake: 12.5, betType: 'WIN' });
    await new Promise((resolve) => window.setTimeout(resolve, 300));

    expect(document.querySelector<HTMLInputElement>('#slip .bet input')!.value).toBe('$12.5');
    expect(final.clicks).toBe(0);
  });

  it('removes the bet and fails when the slip holds a tote product', async () => {
    const { legs } = site({ narrow: true, product: () => 'Best TOTE and Start Price' });

    await expect(betgoldAdapter({ selectionNumber: 7, stake: 5, betType: 'WIN' })).rejects.toThrow('fixed Win');
    expect(legs).toEqual([]);
  });

  it('does not add an outcome for a missing runner', async () => {
    const { legs } = site();
    await expect(betgoldAdapter({ selectionNumber: 9, stake: 2, betType: 'WIN' })).rejects.toThrow('runner 9');
    expect(legs).toEqual([]);
  });
});
