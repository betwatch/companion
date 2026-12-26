import { afterEach, describe, expect, it, vi } from 'vitest';

import { tabAdapter } from '../tab';

function fixture(withClear = false): { win: HTMLElement; place: HTMLElement; winStake: HTMLInputElement; placeStake: HTMLInputElement; final: HTMLButtonElement } {
  document.body.innerHTML = `
    <div class="bet-builder"></div>
    ${withClear ? '<button data-id="delete-all">Clear</button>' : ''}
    <!-- Live TAB (Oct 2026): one fixed WIN cell adds the runner; the PLACE cell only shows odds. -->
    <div data-testid="runner-number-7">
      <div class="runner-name">EXAMPLE RUNNER <span class="barrier">(3) </span></div>
      <div data-id="fixed-odds-price" id="win">5.00</div><div data-id="fixed-odds-place-price" id="place">2.10</div>
    </div>
    <input data-id="bet-stake" id="win-stake" /><input data-id="bet-stake" id="place-stake" />
    <button id="final" data-id="bet-now">Bet Now</button>
  `;
  return {
    win: document.querySelector<HTMLElement>('#win')!,
    place: document.querySelector<HTMLElement>('#place')!,
    winStake: document.querySelector<HTMLInputElement>('#win-stake')!,
    placeStake: document.querySelector<HTMLInputElement>('#place-stake')!,
    final: document.querySelector<HTMLButtonElement>('#final')!,
  };
}

afterEach(() => {
  document.body.replaceChildren();
  vi.useRealTimers();
});

describe('tabAdapter', () => {
  it('selects WIN, enters stake, and never clicks Bet Now', async () => {
    const { win, winStake, final } = fixture();
    let winClicks = 0;
    let finalClicks = 0;
    win.addEventListener('click', () => winClicks++);
    final.addEventListener('click', () => finalClicks++);

    const found = await tabAdapter({ selectionNumber: 7, stake: 12, betType: 'WIN' });

    expect(winClicks).toBe(1);
    expect(winStake.value).toBe('12');
    expect(found).toEqual({ runnerName: 'EXAMPLE RUNNER', price: 5 });
    expect(finalClicks).toBe(0);
  });

  it('adds PLACE from the WIN cell, focuses the place stake for $0 and reports the place price', async () => {
    const { win, place, placeStake, final } = fixture();
    let winClicks = 0;
    let placeClicks = 0;
    let finalClicks = 0;
    win.addEventListener('click', () => winClicks++);
    place.addEventListener('click', () => placeClicks++);
    final.addEventListener('click', () => finalClicks++);

    const found = await tabAdapter({ selectionNumber: 7, stake: 0, betType: 'PLACE' });

    expect(winClicks).toBe(1);
    expect(placeClicks).toBe(0);
    expect(document.activeElement).toBe(placeStake);
    expect(finalClicks).toBe(0);
    expect(found).toEqual({ runnerName: 'EXAMPLE RUNNER', price: 2.1 });
  });

  it('clears an existing betslip before selecting the requested outcome', async () => {
    const { win } = fixture(true);
    const clear = document.querySelector<HTMLButtonElement>('[data-id="delete-all"]')!;
    let clearClicks = 0;
    let winClicks = 0;
    clear.addEventListener('click', () => {
      clearClicks++;
      clear.remove();
    });
    win.addEventListener('click', () => winClicks++);

    await tabAdapter({ selectionNumber: 7, stake: 5, betType: 'WIN' });

    expect(clearClicks).toBe(1);
    expect(winClicks).toBe(1);
  });

  it('does not select an outcome when the runner is missing or clear fails', async () => {
    const missing = fixture();
    let missingClicks = 0;
    missing.win.addEventListener('click', () => missingClicks++);
    await expect(tabAdapter({ selectionNumber: 9, stake: 5, betType: 'WIN' })).rejects.toThrow('runner 9');
    expect(missingClicks).toBe(0);

    const failedClear = fixture(true);
    let failedClearClicks = 0;
    failedClear.win.addEventListener('click', () => failedClearClicks++);
    vi.useFakeTimers();
    const result = tabAdapter({ selectionNumber: 7, stake: 5, betType: 'WIN' });
    const rejected = expect(result).rejects.toThrow('Condition not met within 10000ms: empty TAB betslip');
    await Promise.resolve();
    await vi.advanceTimersByTimeAsync(10_000);
    await rejected;
    expect(failedClearClicks).toBe(0);
  });
});
