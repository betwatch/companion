import { afterEach, expect, it } from 'vitest';

import { livescorebetAdapter } from '../livescorebet';

afterEach(() => document.body.replaceChildren());

// Trimmed LiveScore Bet page (Dec 2026). The keypad's first key replaces the default stake.
function fixture() {
  document.body.innerHTML = `${[['3', '6/5', '(1)'], ['7', '11/2', '']].map(([number, price, stall]) => `<section><div><div>${number}</div><div>${stall}</div></div><button>${price}</button></section>`).join('')}<div id="bet-slip"></div>`;
  const slip = document.querySelector('#bet-slip')!;
  document.querySelectorAll('section button')[1]!.addEventListener('click', () => {
    slip.innerHTML = `<div data-uia="1"><div>11/2</div><div>7. Example Runner</div><div>To win</div><div tabindex="0"><div>£10.00</div></div></div>
      <div><div>${[...'123456789.0'].map((key) => `<div>${key}</div>`).join('')}<div><svg></svg></div></div><button>Done</button></div>`;
    let typed = '';
    let shown = '10';
    slip.lastElementChild!.addEventListener('click', (event) => {
      const key = (event.target as Element).textContent!;
      if (key === 'Done') shown = `£${Number(typed).toFixed(2)}`;
      else if (key === '') shown = shown.slice(0, -1);
      else shown = typed += key;
      slip.querySelector('[tabindex] div')!.textContent = shown;
    });
  });
}

it('types the stake on the keypad and reads fractional odds', async () => {
  fixture();
  expect(await livescorebetAdapter({ selectionNumber: 7, stake: 12.5, betType: 'WIN' })).toEqual({ runnerName: 'Example Runner', price: 6.5 });
  expect(document.querySelector('[tabindex]')!.textContent).toBe('£12.50');
});

it('removes the default stake for $0', async () => {
  fixture();
  await livescorebetAdapter({ selectionNumber: 7, stake: 0, betType: 'WIN' });
  expect(document.querySelector('[tabindex]')!.textContent).toBe('');
});

it('never takes the win price for a place bet', async () => {
  fixture();
  await expect(livescorebetAdapter({ selectionNumber: 7, stake: 12, betType: 'PLACE' })).rejects.toThrow('PLACE');
  expect(document.querySelector('#bet-slip')!.childElementCount).toBe(0);
});
