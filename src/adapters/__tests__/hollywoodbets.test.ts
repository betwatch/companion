import { afterEach, expect, it } from 'vitest';
import { page } from 'vitest/browser';

import { hollywoodbetsAdapter } from '../hollywoodbets';

afterEach(() => document.body.replaceChildren());

// Trimmed Lucky Fish card (Dec 2026). Prices leave out the stake and are cut to two decimals.
function fixture() {
  const row = '<div class="horse-number">7</div><div class="prev">9.99</div><div class="odd"><span class="race-odds-value">3.03</span></div><div class="odd"><span class="race-odds-value">0.6</span></div>';
  document.body.innerHTML = `<div data-testid="fixed-race-header-container"><div class="odd">Win</div><div class="odd">Place (3)</div></div>
    <div style="display:none"><div data-testid="hr-fixed-race-container">${row}</div></div><div data-testid="hr-fixed-race-container">${row}</div><div id="slip"></div>`;
  document.querySelectorAll('.race-odds-value').forEach((price, index) => price.addEventListener('click', () => {
    const [name, odds, payout] = index % 2 === 0 ? ['Fixed Win', '3.03', '30.3'] : ['Fixed Place (3)', '0.60', '6.06'];
    document.querySelector('#slip')!.innerHTML = `<div data-testid="bet-name">${name} - (7) EXAMPLE RUNNER</div><div data-testid="bet-odds">${odds}</div>
      <input data-testid="input-stake" value="10"><input data-testid="input-payout" value="${payout}">`;
  }));
}

it.each([['WIN', 4.03], ['PLACE', 1.61]] as const)('adds the stake back to the %s price', async (betType, price) => {
  fixture();
  expect(await hollywoodbetsAdapter({ selectionNumber: 7, stake: 12, betType })).toEqual({ runnerName: 'EXAMPLE RUNNER', price });
  expect(document.querySelector<HTMLInputElement>('[data-testid="input-stake"]')!.value).toBe('12');
});

it('asks for a wider window where the site shows its keypad slip', async () => {
  await page.viewport(1279, 900);
  fixture();
  await expect(hollywoodbetsAdapter({ selectionNumber: 7, stake: 12, betType: 'WIN' })).rejects.toThrow('Widen this window');
  expect(document.querySelector('#slip')!.innerHTML).toBe('');
  await page.viewport(1440, 900);
});
