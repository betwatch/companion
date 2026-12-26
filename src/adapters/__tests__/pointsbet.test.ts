import { afterEach, describe, expect, it } from 'vitest';

import { pointsbetAdapter } from '../pointsbet';

// Live PointsBet markup (Oct 2026): price buttons indexed by list position, not runner
// number, and a Quickbet card that names the product ("Fixed Win").
function fixture(existing = false) {
  const card = (market: string) => `
    <div data-test="BetCardSelection"><div></div><div><span>7. Example Runner (3)</span><span>${market}</span></div>
      <div data-test="betPrice">${market === 'Fixed Win' ? '5.00' : '2.10'}</div></div>
    <input data-test="stakeInput" />`;
  document.body.innerHTML = `
    <div data-test="runner-list"><ul>
      <li><div>1. First Runner <span>(1)</span></div>
        <button data-test="racingRunners0OutcomeRunnerWinOddsButton">9.00</button>
        <button data-test="racingRunners0OutcomeRunnerPlaceOddsButton">3.00</button></li>
      <li><div>7. Example Runner <span>(3)</span></div>
        <button data-test="racingRunners1OutcomeRunnerWinInsightOddsButtonOddsButton">5.00Fav</button>
        <button data-test="racingRunners1OutcomeRunnerPlaceInsightOddsButtonOddsButton">2.10</button></li>
      <li><div>2. Scratched <span>(5)</span></div>
        <button data-test="racingRunners2OutcomeRunnerWinOddsButton">SUSP</button></li>
    </ul></div>
    <div id="slip">${existing ? card('Fixed Win') : ''}</div>
    <button data-test="clearBetSlipButton"></button>
    <button id="final" data-test="logInToPlaceBetButton">Log in to place bets</button>
  `;
  const slip = document.querySelector('#slip')!;
  const [win, place] = Array.from(document.querySelectorAll<HTMLButtonElement>('li:nth-child(2) button')) as [HTMLButtonElement, HTMLButtonElement];
  win.addEventListener('click', () => { slip.innerHTML = card('Fixed Win'); });
  place.addEventListener('click', () => { slip.innerHTML = card('Fixed Place'); });
  document.querySelector('[data-test="clearBetSlipButton"]')!.addEventListener('click', () => slip.replaceChildren());
  return { win, final: document.querySelector<HTMLButtonElement>('#final')! };
}

const stakeInput = () => document.querySelector<HTMLInputElement>('input[data-test="stakeInput"]');

afterEach(() => document.body.replaceChildren());

describe('pointsbetAdapter', () => {
  it('clears the slip, selects the runner by number not list position, sets stake, and never submits', async () => {
    const { final } = fixture(true);
    let finalClicks = 0;
    final.addEventListener('click', () => finalClicks++);

    const found = await pointsbetAdapter({ selectionNumber: 7, stake: 12, betType: 'WIN' });

    expect(document.querySelectorAll('[data-test="BetCardSelection"]')).toHaveLength(1);
    expect(stakeInput()!.value).toBe('12');
    expect(finalClicks).toBe(0);
    expect(found).toEqual({ runnerName: 'Example Runner', price: 5 });
  });

  it('selects fixed PLACE and focuses the empty stake for $0', async () => {
    fixture();
    const found = await pointsbetAdapter({ selectionNumber: 7, stake: 0, betType: 'PLACE' });
    expect(document.querySelector('[data-test="BetCardSelection"]')!.textContent).toContain('Fixed Place');
    expect(document.activeElement).toBe(stakeInput());
    expect(found.price).toBe(2.1);
  });

  it('clears and fails when the card is not the fixed product', async () => {
    const { win } = fixture();
    win.addEventListener('click', () => {
      document.querySelector('[data-test="BetCardSelection"] span + span')!.textContent = 'Tote Win';
    });
    await expect(pointsbetAdapter({ selectionNumber: 7, stake: 5, betType: 'WIN' })).rejects.toThrow('fixed Win');
    expect(document.querySelector('[data-test="BetCardSelection"]')).toBeNull();
  });

  it('does not add a suspended (scratched) runner', async () => {
    fixture();
    await expect(pointsbetAdapter({ selectionNumber: 2, stake: 5, betType: 'WIN' })).rejects.toThrow('runner 2');
    expect(stakeInput()).toBeNull();
  });
});
