import { afterEach, describe, expect, it } from 'vitest';

import { gwcoreAdapter } from '../gwcore';

// Live GWCORE markup (havabet/vicbet, Oct 2026): price links carry the product code and a
// hash that the coupon leg they add repeats; legs name the product ("Fixed Win").
function fixture({ existing = false } = {}) {
  const leg = (hash: string, name: string, product: string, price: string) => `
    <div class="bettingLeg" data-leghash="${hash}"><a class="buttonDeleteLeg"></a>
      <div class="selection">${name}</div><div class="product"><span>${product}</span></div>
      <span class="normalDivi">${price}</span><input type="text" id="CouponBlock_BetAmt${hash}" value="0" /></div>`;
  document.body.innerHTML = `
    <table>
      <tr><td class="competitorCell"><span class="saddle">7. </span><span class="name">Example Runner</span></td>
        <td><a class="betlink" data-hash="11" data-special="FWIN">5.00</a></td><td><a class="betlink" data-hash="12" data-special="FPLC">2.10</a></td>
        <td><a class="betlink" data-hash="13" data-special="BT3SP">BT3SP</a></td></tr>
      <tr><td class="competitorCell"><span class="saddle">2. </span><span class="name">Scratched</span></td><td>SCR</td></tr>
    </table>
    <form><div id="legs">${existing ? leg('99', '1. Other Runner', 'Fixed Win', '9.00') : ''}</div>
      <a class="buttonClearCoupon">Clear</a><a class="buttonConfirmCoupon">Confirm</a></form>
  `;
  const legs = document.querySelector('#legs')!;
  const wire = () => legs.querySelector('.buttonDeleteLeg')?.addEventListener('click', () => legs.replaceChildren());
  wire();
  const add = (hash: string, product: string, price: string) => () => {
    legs.innerHTML = leg(hash, '7. Example Runner', product, price);
    wire();
  };
  const win = document.querySelector('[data-special="FWIN"]')!;
  win.addEventListener('click', add('11', 'Fixed Win', '5.00'));
  document.querySelector('[data-special="FPLC"]')!.addEventListener('click', add('12', 'Fixed Place', '2.10'));
  return {
    win,
    forbidden: [document.querySelector('.buttonClearCoupon')!, document.querySelector('.buttonConfirmCoupon')!, document.querySelector('[data-special="BT3SP"]')!],
  };
}

const stake = () => document.querySelector<HTMLInputElement>('input[id^="CouponBlock_BetAmt"]');

afterEach(() => document.body.replaceChildren());

describe('gwcoreAdapter', () => {
  it('deletes old legs, selects FWIN, sets stake, and never clears, confirms or picks tote', async () => {
    const { forbidden } = fixture({ existing: true });
    let clicks = 0;
    for (const element of forbidden) element.addEventListener('click', () => clicks++);

    const found = await gwcoreAdapter({ selectionNumber: 7, stake: 12, betType: 'WIN' });

    expect(document.querySelectorAll('.bettingLeg')).toHaveLength(1);
    expect(stake()!.value).toBe('12');
    expect(clicks).toBe(0);
    expect(found).toEqual({ runnerName: 'Example Runner', price: 5 });
  });

  it('selects FPLC and focuses the stake for $0', async () => {
    fixture();
    const found = await gwcoreAdapter({ selectionNumber: 7, stake: 0, betType: 'PLACE' });
    expect(document.activeElement).toBe(stake());
    expect(found.price).toBe(2.1);
  });

  it('removes the leg and fails when the coupon did not add the fixed product', async () => {
    const { win } = fixture();
    win.addEventListener('click', () => {
      document.querySelector('.product span')!.textContent = 'Best Tote';
    });
    await expect(gwcoreAdapter({ selectionNumber: 7, stake: 5, betType: 'WIN' })).rejects.toThrow('fixed Win');
    expect(stake()).toBeNull();
  });

  it('reads runners laid out in div rows', async () => {
    const { win } = fixture();
    const row = document.createElement('div');
    row.className = 'runnerRow';
    row.innerHTML = '<div class="title"><span class="saddle">7. </span><span class="name">Example Runner</span></div>';
    row.append(win);
    document.querySelector('table')!.replaceWith(row);
    const found = await gwcoreAdapter({ selectionNumber: 7, stake: 5, betType: 'WIN' });
    expect(found).toEqual({ runnerName: 'Example Runner', price: 5 });
  });

  it('does not add an outcome for a scratched runner', async () => {
    fixture();
    await expect(gwcoreAdapter({ selectionNumber: 2, stake: 5, betType: 'WIN' })).rejects.toThrow('runner 2');
    expect(stake()).toBeNull();
  });
});
