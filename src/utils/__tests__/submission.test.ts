import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { submissionSession } from '../submission';
import { PendingSingles, validDestination, trustedOrigin } from '../intent';
import { onePress, slips, spreadexSlip } from './slips';

const labels = /^(place|confirm|bet now|submit|continue$)/i;

// Swallows nothing real: these are static copies of the slips. Never use an account.
function setup(name: string, { place = slips[name]!.place, confirm = slips[name]!.confirm, betType = 'PLACE' as 'WIN' | 'PLACE' } = {}) {
  document.body.innerHTML = place;
  const pressed: string[] = [];
  document.body.onclick = event => {
    const label = (event.target as Element).textContent!.trim();
    pressed.push(label);
    // Anything but the expected first press leaves the slip where it is.
    if (pressed.length === 1) document.body.innerHTML = confirm;
  };
  const finish = submissionSession();
  const session = async (expires = Date.now() + 30_000) => {
    const result = finish(name.split(' ')[0]!, {
      hostname: location.hostname,
      request: { selectionNumber: 3, stake: 12.5, betType },
      found: { runnerName: 'Blue Skies Ahead', price: 1.75 },
      context: { runnerName: 'Blue Skies Ahead', eventName: 'Southwell R4', price: 1.75 },
    }, expires);
    await vi.advanceTimersByTimeAsync(12_000);
    return result;
  };
  return { pressed, session };
}

const main = () => Array.from(document.querySelectorAll<HTMLElement>('button, a, [tabindex]')).find(node => labels.test(node.textContent!.trim()))!;

beforeEach(() => { vi.useFakeTimers(); });
afterEach(() => {
  window.dispatchEvent(new Event('pagehide'));
  document.body.onclick = null;
  document.body.replaceChildren();
  vi.useRealTimers();
});

describe.each(Object.keys(slips))('%s submission', name => {
  const { place, confirm } = slips[name]!;

  it('presses Place, then Confirm, once each', async () => {
    const { pressed, session } = setup(name);
    expect(await session()).toBe('confirm');
    expect(pressed).toHaveLength(2);
    expect(await session()).toBeUndefined();
    expect(pressed).toHaveLength(2);
  });

  it('needs a live grant', async () => {
    const { pressed, session } = setup(name);
    expect(await session(0)).toBeUndefined();
    expect(pressed).toEqual([]);
  });

  it('presses Place once when the site places in one press or returns to the slip', async () => {
    const { pressed, session } = setup(name, { confirm: place });
    expect(await session()).toBe('place');
    expect(pressed).toHaveLength(1);
  });

  it.each([
    ['price', '1.75', '1.70'], ['stake', '12.50', '125.00'], ['race', /(R ?|Race |r)4/g, '$15'],
    ['number', /\b3(?=\.? +Blue|<)/gi, '4'], ['runner', /Skies/gi, 'Skys'], ['product', /Place(?= ?<| - Fixed|\))|\bplc\b(?=<| FIXED)|(?<=btype=")place|PLC(?=")|\d To Be Placed/gi, 'Win'],
  ] as const)('stops when the %s is different', async (_field, from, to) => {
    const change = (html: string) => typeof from === 'string' ? html.replaceAll(from, to) : html.replace(from, to);
    expect(change(place)).not.toBe(place);
    const before = setup(name, { place: change(place) });
    expect(await before.session()).toBeUndefined();
    expect(before.pressed).toEqual([]);
    if (change(confirm) === confirm) return;
    const between = setup(name, { confirm: change(confirm) });
    expect(await between.session()).toBe('place');
    expect(between.pressed).toHaveLength(1);
  });

  it('never presses another label in the same place', async () => {
    for (const label of ['Log in to place bet', 'Accept changes', 'Accept & Confirm', 'Update & Confirm (1)', 'Confirm (1)', 'Deposit Now', 'Verify Account']) {
      const { pressed, session } = setup(name);
      main().textContent = label;
      expect(await session(), label).toBeUndefined();
      expect(pressed).toEqual([]);
    }
  });
});

describe.each([...Object.entries(onePress), ['spreadex', { betType: 'WIN', slip: spreadexSlip }] as const])('%s submission', (name, { betType, slip }) => {
  const button = name === 'spreadex' ? 'place' : 'confirm';

  it('presses once, and only with a live grant', async () => {
    const without = setup(name, { place: slip, confirm: slip, betType });
    expect(await without.session(0)).toBeUndefined();
    const { pressed, session } = setup(name, { place: slip, confirm: slip, betType });
    expect(await session()).toBe(button);
    expect(without.pressed.length + pressed.length).toBe(1);
  });

  it.each([
    ['price', /1\.75|\b0\.75|3\/4/g, '5/4'], ['stake', /12([.,])50/g, '125$100'], ['race', /(R|RACE |Race )4|11:45(?= Southwell)/g, '11:10 R5'],
    ['number', /\b3(?=\.? +<?s?p?a?n?>?Blue|\) Blue|<)/gi, '4'], ['runner', /Skies/gi, 'Skys'], ['product', /Place(?= <| \(| Only)|To win|Race Winner/g, 'Each Way'],
  ] as const)('stops when the %s is different', async (_field, from, to) => {
    const changed = slip.replace(from, to);
    expect(changed).not.toBe(slip);
    const { pressed, session } = setup(name, { place: changed, confirm: changed, betType });
    expect(await session()).toBeUndefined();
    expect(pressed).toEqual([]);
  });
});

it.each(['style="display: none"', 'style="visibility: hidden"', 'style="opacity: 0"', 'style="pointer-events: none"', 'class="disabled"', 'aria-disabled="true"', 'disabled'])('never presses a button with %s', async attribute => {
  const { pressed, session } = setup('betcloud', { place: slips.betcloud!.place.replace('<button', `<button ${attribute}`) });
  expect(await session()).toBeUndefined();
  expect(pressed).toEqual([]);
});

it('stops when the page navigates between the presses', async () => {
  const { pressed, session } = setup('betcloud');
  document.body.addEventListener('click', () => window.dispatchEvent(new Event('pagehide')), { once: true });
  expect(await session()).toBe('place');
  expect(pressed).toHaveLength(1);
});

it.each([
  ['betfair', '<betslip-confirmation-footer>', '<betslip-error-message>Odds changed</betslip-error-message><betslip-confirmation-footer>'],
  ['ras', '<div></div>', '<div>Best Tote</div>'],
  ['betgold', 'Fixed Place</div></div>', 'Fixed Place</div></div><div data-testid="leg-card"></div>'],
  ['betcloud', '<button', '<div class="css-1-oddChangedBanner-OddsChangedContainer">Your odds have changed.</div><button'],
  ['betmakers', '<div><div><select', '<span>Price has changed from 1.80 to 1.75</span><div><div><select'],
  ['betr', 'name="isEachWay"', 'name="isEachWay" checked'],
  ['entain', '<form>', '<form class="border border-warning">'],
  ['gwcore', '<input type="checkbox">', '<input type="checkbox" checked>'],
  ['gwcore', ' style="display:none">ERROR', '>Price has changed'],
  ['hotbet', 'data-field="stake"', 'data-field="stake" data-bonus="1"'],
  ['palmerbet', 'class="value"', 'class="value is-updated"'],
  ['playup', '<button>', '<div data-testid="odds-change-message">Odds have decreased</div><button>'],
  ['pointsbet', '<button', '<button data-test="betSlipAcceptChangeButton">Accept New Odds &amp; Retry</button><button'],
  ['sportsbet', '<span data-automation-id="betslip-bet-title"', '<span data-automation-id="betslip-bet-message-header">Odds have decreased for this bet.</span><span data-automation-id="betslip-bet-title"'],
  ['surge', '<span data-testid="0-LegRow-Odds"', '<div data-testid="0-Footer-AlertList">The odds have changed</div><span data-testid="0-LegRow-Odds"'],
  ['tab', '<span>4.20</span> </span>', '<span>4.20</span> </span><span class="bet-stake">$5.00</span>'],
  ['unibet', 'type="checkbox"', 'type="checkbox" checked'],
  ['apollotech', '<button', '<button class="buttonBet buttonBet__acceptChanges">Accept</button><button'],
])('%s leaves Confirm alone when the confirm screen flags a change', async (name, from, to) => {
  const { confirm } = slips[name]!;
  expect(confirm).toContain(from);
  const { pressed, session } = setup(name, { confirm: confirm.replace(from, to) });
  expect(await session()).toBe('place');
  expect(pressed).toHaveLength(1);
});

it.each([false, true])('advances a review step with auto-confirm %s', async enabled => {
  const { place, confirm } = slips.surge!;
  const { pressed, session } = setup('surge', { place: place.replaceAll('Place Bet', 'Review Bet'), confirm });
  expect(await session(enabled ? Date.now() + 30_000 : 0)).toBe(enabled ? 'confirm' : 'review');
  expect(pressed).toHaveLength(enabled ? 2 : 1);
});

it('waits for a site that checks the bet with its server before showing Confirm', async () => {
  const { pressed, session } = setup('hotbet', { confirm: '<div class="MuiDialog-root"><button disabled></button></div>' });
  document.body.addEventListener('click', () => setTimeout(() => { document.body.innerHTML = slips.hotbet!.confirm; }, 5000), { once: true });
  expect(await session()).toBe('confirm');
  expect(pressed).toEqual(['Place Bet', 'Confirm Bet']);
});

it("reads Surge's phone footer", async () => {
  const { place, confirm } = slips.surge!;
  const phone = (html: string) => html.replace('<p>Total Stake</p>', '<h4>Total Stake</h4>');
  const { session } = setup('surge', { place: phone(place), confirm: phone(confirm) });
  expect(await session()).toBe('confirm');
});

it('allows the site to rewrite its URL while loading, but not once the slip is filled', async () => {
  const original = location.href;
  try {
    const { session, pressed } = setup('betmakers');
    history.replaceState(null, '', '#rewritten');
    const moved = session();
    history.replaceState(null, '', '#another-race');
    expect(await moved).toBeUndefined();
    expect(pressed).toEqual([]);
  } finally {
    history.replaceState(null, '', original);
  }
});

it('binds a single use to the exact tab and URL for 30 seconds', () => {
  vi.useFakeTimers();
  const pending = new PendingSingles();
  const url = 'https://readybet.com.au/race?bwcProtocol=1&bwcSelection=3&bwcStake=12&bwcBetType=win';
  expect(trustedOrigin('https://beta.betwatch.com.evil.com')).toBe(false);
  expect(validDestination(url)).toBe(true);
  expect(validDestination(url.replace('readybet', 'fake.readybet'))).toBe(false);
  pending.issue(2, url);
  expect(pending.claim(3, url)).toBe(0);
  expect(pending.claim(2, url)).toBeGreaterThan(Date.now());
  expect(pending.claim(2, url)).toBe(0);
  pending.issue(4, url);
  expect(pending.claim(4, url + 'x')).toBe(0);
  // Betfair's short link opens the page of the same market. Another market is another bet.
  const betfair = 'https://betfair.com.au/dl/1.234?bwcProtocol=1';
  const page = 'https://www.betfair.com.au/exchange/plus/horse-racing/market/1.234?bwcProtocol=1';
  pending.issue(5, betfair);
  expect(pending.claim(5, page)).toBeGreaterThan(Date.now());
  pending.issue(5, betfair);
  expect(pending.claim(5, page.replace('1.234', '1.235'))).toBe(0);
  expect(pending.claim(4, url)).toBe(0);
  // Some brands redirect www to the bare domain; no other difference is allowed.
  const www = url.replace('https://', 'https://www.');
  pending.issue(6, www);
  expect(pending.claim(6, url)).toBeGreaterThan(Date.now());
  pending.issue(6, www);
  expect(pending.claim(6, url.replace('readybet', 'm.readybet'))).toBe(0);
  pending.issue(6, www);
  expect(pending.claim(6, url.replace('bwcStake=12', 'bwcStake=120'))).toBe(0);
  pending.issue(5, url);
  vi.advanceTimersByTime(30000);
  expect(pending.claim(5, url)).toBe(0);
});
