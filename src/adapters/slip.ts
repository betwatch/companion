import type { BetView } from '../utils/status-overlay';
import { readFraction } from '../utils/betslip-result';
import { betfairRunnerNumber } from './betfair';
import { hollywoodbetsPrice } from './hollywoodbets';
import { livescorebetStake } from './livescorebet';

// Read the single, its total and the buttons from the slip, not the race card. The same
// footer slot can mean login, deposit, accept changes, place or confirm, so a button is
// only ever chosen by its exact label.
export type Step = 'review' | 'place' | 'confirm';

type Slip = {
  runner: string;
  event: string;
  /** "Fixed Win" or "Fixed Place". */
  product: string;
  odds: string;
  /** Some confirm screens drop the stake; the total of a one-bet slip still proves it. */
  stake?: string;
  total: string;
  /** An open stake keypad covers the total. */
  keypad?: boolean;
  /** Price change, each way, bonus bet or error. */
  blocked?: unknown;
  buttons: Iterable<Element>;
  labels?: Partial<Record<Step, RegExp>>;
};

type Side = 'Win' | 'Place';

const defaultLabels: Record<Step, RegExp> = {
  review: /^review bets?$/i,
  place: /^(place bets?|quick ?bet|bet now)$/i,
  confirm: /^confirm( bets?)?$/i,
};

function one(root: ParentNode | null | undefined, selector: string): Element | null {
  const nodes = root?.querySelectorAll(selector);
  return nodes?.length === 1 ? nodes[0]! : null;
}

function text(node: Node | null | undefined): string {
  return node?.textContent?.trim().replace(/\s+/g, ' ') ?? '';
}

/** An input's value, or the text that replaces it on a confirm screen. */
function value(node: Element | null | undefined): string {
  return node instanceof HTMLInputElement ? node.value : text(node);
}

function shown(node: Element): boolean {
  return node.checkVisibility({ checkOpacity: true, checkVisibilityCSS: true });
}

function labelled(root: ParentNode | null | undefined, selector: string, label: string | RegExp): Element | undefined {
  const matches = Array.from(root?.querySelectorAll(selector) ?? [])
    .filter(node => typeof label === 'string' ? text(node) === label : label.test(text(node)));
  return matches.length === 1 ? matches[0] : undefined;
}

function leaves(root: ParentNode, selector: string): string[] {
  return Array.from(root.querySelectorAll(selector)).filter(node => !node.childElementCount && text(node)).map(text);
}

function amount(value: string): number {
  return /^\$? ?(?:\d+|\d{1,3}(?:,\d{3})+)(?:\.\d{1,2})?$/.test(value)
    ? Number(value.replace(/[$, ]/g, '')) : NaN;
}

function plain(value: string): string {
  return value.toLowerCase().replace(/[^a-z0-9]/g, '');
}

/** "2. Master Yoda (14)", "2 Master Yoda(14)" and "2. MASTER YODA" are the same runner. */
function sameRunner(value: string, number: number, name: string): boolean {
  const match = value.match(/^(\d+)\.? ?(\D.*?) ?(?:\(\d+\))?$/);
  return match != null && Number(match[1]) === number && plain(match[2]!) === plain(name);
}

/** Sites write "Randwick R3" as "R3 Randwick", "Randwick Race 3" or "randwick R 3". */
function sameEvent(value: string, expected: string): boolean {
  const read = (event: string) => {
    const races = Array.from(event.matchAll(/\br(?:ace)? ?(\d+)\b/gi));
    return races.length === 1 ? [Number(races[0]![1]), plain(event.replace(races[0]![0], ''))] as const : null;
  };
  const [a, b] = [read(value), read(expected)];
  if (a == null || b == null) return plain(value) === plain(expected) && value !== '';
  // Venue names vary ("Sunshine Coast Poly"), so either may contain the other.
  return a[0] === b[0] && a[1] !== '' && b[1] !== '' && (a[1].includes(b[1]) || b[1].includes(a[1]));
}

const id = (name: string) => `[data-testid="${name}"]`;

const readers: Record<string, (side: Side) => Slip | null> = {
  adv() {
    const input = one(document, '[id^="single-input-"]');
    const bet = input?.closest('.line');
    const total = labelled(document, '.slip-totals .line .type', 'Total stake')?.nextElementSibling;
    return bet ? {
      runner: text(one(bet, '.horse')),
      // "Horse Racing: ZA Greyville Turftrack R1"
      event: text(one(bet, '.event-name')).replace(/^.*?: [A-Z]{2} /, ''),
      // SP and tote bets show no odds.
      product: `Fixed ${text(one(bet, '.option'))}`,
      odds: text(one(bet, '.odds')),
      stake: value(input),
      total: text(total).replace(/^R/, ''),
      blocked: Array.from(document.querySelectorAll('[data-testid="error-list"] > *, .warning-list > *')).some(shown),
      buttons: document.querySelectorAll('[data-testid="place-your-bets-button"]'),
      // This one press places the bet.
      labels: { place: /(?!)/, confirm: /^(place your bets|bet now)$/i },
    } : null;
  },

  apollotech(side) {
    const leg = one(document, '.bets__betslip .itemList__bets--single .itemList__item');
    if (!leg || text(one(document, '.bets__betslip .bets-count')) !== '1'
      || !leg.classList.contains(side === 'Win' ? 'marketType--f_win' : 'marketType--f_plc')) return null;
    return {
      runner: text(one(leg, '.event__outcome-name')),
      event: text(one(leg, '.event__name-name')),
      product: text(one(leg, '.event__outcome-details .event__name')),
      odds: text(one(leg, '.odd__default')),
      stake: value(one(leg, '.block--input-money input[type="tel"]')),
      total: text(one(document, '.bets__betslip .total-amount__amount')),
      blocked: document.querySelector('.buttonBet__acceptChanges, .buttonBet__clearExpired'),
      buttons: document.querySelectorAll('.bets__betslip .place-bet-controls__place-bet button.buttonBet'),
    };
  },

  betcloud() {
    const card = one(document, '[data-cy^="betCardContainer"]');
    return card && {
      runner: text(one(card, '[data-cy="betSelection"]')),
      event: text(one(card, '[data-cy="eventName"]')),
      product: text(one(card, '[data-cy="EventMarketName"]')),
      odds: text(one(card, '[data-testid="betCard-Header-flexEventOddsProps"] p')),
      stake: value(one(card, 'input[data-cy="betCardStakeInput"], [class$="-forms-ReviewStake"]')),
      total: text(one(document, '[data-cy="betSlipModalTotalStake"]')),
      blocked: document.querySelector('[class*="OddsChangedContainer"]'),
      buttons: document.querySelectorAll('[data-cy="submitBetSlipButton"]'),
    };
  },

  betfair() {
    // The confirm screen swaps the inputs for plain text.
    const bet = one(document, '.betslip__potential-bet--back, .betslip-bet--back');
    const market = text(one(document, '.event-header .market-name'));
    const name = text(one(bet, '.betslip__editable-bet__runner, .betslip-bet__runner-name'));
    const row = Array.from(document.querySelectorAll('tr.runner-line')).find(node => text(one(node, '.runner-name')) === name);
    if (!bet || !row) return null;
    const confirming = bet.querySelectorAll('.betslip-bet__runner-detail');
    // "15:51 Pinjarra (AUS)". Only the menu entry for that time names the race in every market:
    // "15:51 R1 1000m CL1".
    const [, time, venue] = text(one(document, '.event-header .venue-name')).match(/^(\d+:\d+) (.+?)(?: \([A-Z]+\))?$/) ?? [];
    const race = text(labelled(document, 'a.navigation-link', new RegExp(`^${time} R\\d+ `))).split(' ')[1];
    return {
      runner: `${betfairRunnerNumber(row)}. ${name}`,
      event: `${venue} ${race}`,
      product: /^\d to be placed$/i.test(market) ? 'Fixed Place' : 'Fixed Win',
      odds: value(confirming[0] ?? one(bet, '.betslip-price-ladder__input')),
      stake: value(confirming[1] ?? one(bet, '.betslip-size-input')),
      // A back bet's liability is its stake, unless free bets or other bets change it.
      total: text(one(document, '.potentials-footer__liability--value, .confirmation-footer__liability--value')),
      blocked: document.querySelector('.betslip__potential-bet--lay, .betslip-bet--lay, .betslip-bet__runner-match-me, betslip-error-message'),
      buttons: document.querySelectorAll('betslip-potentials-footer button, betslip-confirmation-footer button'),
    };
  },

  betgold(side) {
    const leg = one(document, id('leg-card'))?.parentElement;
    if (!leg) return null;
    const footer = one(document, id('submit-section'));
    const stake = one(leg, 'input');
    return {
      runner: text(labelled(leg, 'p', /^\d+\. /)),
      event: text(one(leg, id('leg-card-event'))),
      product: text(labelled(leg, 'div', `Fixed ${side}`)),
      odds: text(labelled(leg, 'p', /^\d+\.\d+$/)),
      stake: stake ? value(stake) : undefined,
      total: text(one(footer, `${id('total-stake')} > :last-child`)),
      keypad: !one(footer, id('total-stake')) && document.querySelector('[data-custom-keyboard]') != null,
      buttons: document.querySelectorAll(`${id('submit-section')} button, [data-custom-keyboard] button`),
    };
  },

  betmakers(side) {
    const select = one(document, 'select:has(option[value="win:TBF"])');
    const leg = select?.parentElement?.parentElement?.parentElement;
    if (!(select instanceof HTMLSelectElement) || !leg || select.value !== `${side.toLowerCase()}:TBF`
      || !labelled(document, 'button', 'Singles (1)')) return null;
    const labels = leaves(leg, 'span');
    const index = labels.indexOf(side);
    const button = labelled(document, 'button', /^(Clear Slip|Edit Bets?)$/)?.nextElementSibling;
    if (index < 1 || !(button instanceof HTMLButtonElement)) return null;
    return {
      runner: labels[0]!,
      event: labels[index + 1] ?? '',
      product: `Fixed ${side}`,
      odds: labels[index + 2] ?? '',
      stake: value(one(leg, 'input[inputmode="decimal"]:not([readonly])')),
      total: text(labelled(document, 'span', 'Total Stake')?.nextElementSibling),
      blocked: leg.querySelector('input:checked') || /Price has changed/i.test(text(leg)),
      buttons: [button],
    };
  },

  betr() {
    const bet = one(document, '[data-test-id^="BET-"]');
    const product = text(labelled(bet, 'div', /^fixed (win|plc) ?[\d.]+$/i)).match(/^fixed (win|plc) ?([\d.]+)$/i);
    const total = labelled(document, 'h4', 'Total Wager')?.nextElementSibling;
    if (!bet || !product || !total) return null;
    return {
      runner: text(one(bet, 'h3')),
      event: text(one(bet, 'a')),
      product: product[1]!.toLowerCase() === 'win' ? 'Fixed Win' : 'Fixed Place',
      odds: product[2]!,
      stake: value(one(bet, 'input#adornment-amount, input[placeholder="0.00"]')),
      total: text(total),
      blocked: bet.querySelector('input:checked'),
      buttons: total.parentElement?.parentElement?.querySelectorAll('button') ?? [],
    };
  },

  betright() {
    const link = one(document, '[data-testid^="betslip-singleBets-eventLink"]');
    const [, event, side] = text(link).match(/^(.*) - (WIN|PLC) FIXED$/i) ?? [];
    const bet = link?.closest('li');
    if (!bet || !event || !side) return null;
    return {
      runner: text(one(bet, 'h6[data-testid^="betslip-singleBets-"]')),
      event,
      product: side.toUpperCase() === 'WIN' ? 'Fixed Win' : 'Fixed Place',
      odds: text(one(bet, id('betslip-singleBets-odds'))),
      stake: value(one(bet, `input${id('betslip-singleBets-stake-input')}, [data-testid$="-stake-value"]`)),
      total: text(one(document, '[data-testid^="totalStake-"]')),
      blocked: bet.querySelector('input:checked'),
      buttons: document.querySelectorAll(`${id('betslip-place-bet-btn')}, ${id('betslip-confirm-bet-btn')}`),
    };
  },

  colossalbet(side) {
    // Desktop and mobile each render a slip; only one is shown.
    const slips = Array.from(document.querySelectorAll('.betslip-wrapper')).filter(shown);
    const slip = slips.length === 1 ? slips[0]! : null;
    const bets = one(slip, '.bet-list');
    if (!slip || !bets) return null;
    const labels = leaves(bets, 'p');
    const runners = labels.filter(label => /^\d+\. /.test(label));
    const index = labels.indexOf(runners[0]!);
    if (runners.length !== 1 || labels[index + 1] !== side) return null;
    const select = one(bets, '.select__selected');
    const stake = one(bets, 'input.stake-primary');
    return {
      runner: runners[0]!,
      event: labels[index + 2] ?? '',
      // The confirm screen drops the product menu. The adapter and the first press both read it.
      product: select ? text(select) : `Fixed ${side}`,
      odds: labels[index + 3] ?? '',
      stake: stake ? value(stake) : undefined,
      total: text(labelled(slip, '.footer p', 'Total Stake')?.nextElementSibling),
      buttons: slip.querySelectorAll('.footer button'),
    };
  },

  entain() {
    const card = one(document, id('bet-card-title'))?.closest('form');
    if (!card) return null;
    const total = labelled(document, 'footer span', 'Total Stake')?.nextElementSibling;
    return {
      runner: text(one(card, id('bet-card-title'))),
      event: text(one(card, id('bet-card-event-title'))),
      product: leaves(card, 'div').filter(label => /^fixed /i.test(label)).join(),
      odds: text(one(card, id('bet-odds-price-text'))),
      stake: value(one(card, `${id('stake-input')}, ${id('bet-footer-stake')}`)).replace(/^Stake /, ''),
      total: text(total),
      keypad: !total && document.querySelector(id('betslip-keyboard-place')) != null,
      blocked: card.classList.contains('border-warning') || document.querySelector(id('betslip-placement-notification')),
      buttons: document.querySelectorAll(`${id('betslip-place')}, ${id('betslip-confirm')}, ${id('betslip-keyboard-place')}`),
      // The label can carry a count badge.
      labels: { place: /^place( bet)? ?1?$/i, confirm: /^confirm bet ?1?$/i },
    };
  },

  gwcore() {
    const leg = one(document, '.bettingLeg[data-leghash]');
    return leg && {
      runner: text(one(leg, '.selection')),
      event: text(one(leg, '.eventName')),
      // Each way adds " / ..." to the product.
      product: text(one(leg, '.product')),
      odds: text(one(leg, '.dividend .normalDivi')),
      stake: value(one(leg, '.stakeUnit input, .stakeUnit > span:not(.moneyInput)')),
      total: text(one(document, '[id$="_couponTotal"]')),
      // An unused boost is empty or a hidden "##".
      blocked: leg.querySelector('.benefits input:checked')
        || Array.from(leg.querySelectorAll('.dividend .boostedDivi')).some(boost => text(boost) && shown(boost))
        || Array.from(document.querySelectorAll('.mainCoupon .coupErrMsg')).some(error => text(error) && shown(error)),
      buttons: document.querySelectorAll('[id$="_CouponConfirm"], [id$="_CouponSubmit"]'),
      // "Confirm" only asks the server to check the bet; "Submit" places it.
      labels: { place: /^confirm$/i, confirm: /^submit$/i },
    };
  },

  hollywoodbets() {
    const name = text(one(document, '[data-testid="bet-name"]')).match(/^(Fixed (?:Win|Place))(?: \(\d\))? - \((\d+)\) (.+)$/);
    const stake = one(document, id('input-stake'));
    return name && {
      runner: `${name[2]}. ${name[3]}`,
      event: text(one(document, '[data-testid="bet-info"] .event-name')),
      product: name[1]!,
      odds: String(hollywoodbetsPrice() ?? ''),
      stake: value(stake),
      // A single shows no total. The stake is the total unless each way doubles it.
      total: value(stake),
      blocked: document.querySelector(`${id('each-way-total-cost')}, ${id('accept-all-price-changes-btn')}, ${id('component-betitem-alert')}`),
      buttons: document.querySelectorAll(id('submit-btn')),
      // This one press places the bet.
      labels: { confirm: /^submit$/i },
    };
  },

  hotbet() {
    const slip = one(document, '.MuiDialog-root');
    const stake = one(slip, 'input[data-field="stake"]');
    const name = labelled(slip, 'p', /^\d+\. /);
    if (!(stake instanceof HTMLInputElement) || !name) return null;
    return {
      runner: text(name),
      event: text(name.nextElementSibling),
      product: `${stake.dataset.pg} ${stake.dataset.btype}`,
      odds: text(one(slip, '[name^="price-"]')),
      // The confirm screen keeps the stake in a hidden input's data attribute.
      stake: stake.type === 'hidden' ? stake.dataset.stake : stake.value,
      total: text(labelled(slip, 'span', /^total stake: /i)).replace(/^total stake: /i, ''),
      blocked: Number(stake.dataset.bonus ?? 0) !== 0 || slip!.querySelector('.MuiAlert-root'),
      buttons: slip!.querySelectorAll('.MuiDrawer-root button'),
    };
  },

  livescorebet() {
    const slip = document.querySelector('#bet-slip');
    const leg = one(slip, '[data-uia]');
    const name = labelled(leg, 'div:not(:has(*))', /^\d+\. /);
    // The race link reads "11:07 Greyville". The card lists the meeting's races by time.
    const [, time, venue] = text(leg?.previousElementSibling).match(/^(\d+:\d+) (.+)$/) ?? [];
    const race = Array.from(document.querySelectorAll('a')).find(link => text(link) === time);
    const button = labelled(slip, 'button', /^Place Bet ?£[\d,.]+$/);
    if (!leg || !name || !race || !button) return null;
    return {
      runner: text(name),
      event: `${venue} R${Array.from(race.parentElement!.children).indexOf(race) + 1}`,
      product: labelled(leg, 'div:not(:has(*))', 'To win') ? 'Fixed Win' : '',
      odds: String(readFraction(text(labelled(leg, 'div:not(:has(*))', /^(\d+\/\d+|\d+\.\d+)$/))) ?? ''),
      stake: text(livescorebetStake()).replace('£', ''),
      total: text(button).replace(/^.*£/, ''),
      blocked: leg.querySelector('input:checked'),
      buttons: [button],
      // This one press places the bet.
      labels: { place: /(?!)/, confirm: /^place bet ?£[\d,.]+$/i },
    };
  },

  palmerbet() {
    const bet = one(document, 'app-betslip app-single-bet');
    if (!bet) return null;
    const summary = (label: string) => text(one(labelled(bet, '.price-summary .label', label)?.parentElement, '.value'));
    const confirming = bet.querySelector('app-betslip-price-summary') != null;
    return {
      runner: text(one(bet, '.outcome-title')),
      event: text(one(bet, '.venue')),
      // The slip names the product only when it is not fixed.
      product: bet.querySelector('.derivative') ? '' : `Fixed ${text(one(bet, '.market'))}`,
      odds: confirming ? summary('Price') : text(one(bet, 'app-betslip-price')),
      stake: confirming ? summary('Stake') : value(one(bet, 'input.stake')),
      total: text(labelled(document, 'app-betslip-footer .summary-line > span', 'Grand Total Stakes')?.nextElementSibling),
      blocked: bet.querySelector('.is-updated, .is-pushed'),
      buttons: document.querySelectorAll('app-betslip-footer button.action-primary'),
      labels: { place: /^place bets? now$/i, confirm: /^submit$/i },
    };
  },

  picklebet() {
    const bet = one(document, '[data-testid^="bet-row-"]');
    const stake = one(document, 'input[data-testid^="stake-input-"]');
    return bet && {
      runner: text(one(bet, '[class*="BetRow-module--name--"]')),
      event: text(one(document, '[data-testid^="header-single-"] p')),
      product: `Fixed ${text(one(bet, '[class*="BetRow-module--market--"]'))}`,
      odds: text(one(document, '[data-testid^="stake-strip-"][data-testid$="-odds"] [title]')),
      stake: stake ? value(stake) : undefined,
      total: text(one(document, id('total-stake'))),
      buttons: document.querySelectorAll(`${id('footer-place')}, ${id('footer-confirm')}`),
    };
  },

  playup() {
    const stakes = Array.from(document.querySelectorAll('[class*="Betslip__BetslipContent"] input[placeholder="$0.00"]')).filter(shown);
    const footers = Array.from(document.querySelectorAll('[class*="BetslipFooter__Wrapper"]')).filter(shown);
    if (stakes.length !== 1 || footers.length !== 1) return null;
    let card: Element | null = stakes[0]!;
    while (card && !card.querySelector('a')) card = card.parentElement;
    const name = labelled(card, 'div:not(:has(*))', /^\d+\. /);
    if (!card || !name) return null;
    return {
      runner: text(name),
      event: text(one(card, 'a')).replace(/^.*• /, ''),
      product: text(name.nextElementSibling),
      odds: leaves(card, 'span').filter(label => /^\d+\.\d+$/.test(label)).join(),
      stake: value(stakes[0]),
      total: text(labelled(footers[0], 'p', 'Total Stake:')?.nextElementSibling),
      blocked: document.querySelector(id('odds-change-message')),
      buttons: footers[0]!.querySelectorAll('button'),
    };
  },

  pointsbet() {
    const card = one(document, '[data-test="BetCardSelection"]');
    const details = one(document, 'a[data-test^="betCardEventDetails"]')?.querySelectorAll('span');
    if (!card || !details) return null;
    const [runner, product] = leaves(card, 'span');
    const stake = one(document, '[data-test="stakeInput"]');
    return {
      runner: runner ?? '',
      // The race time follows in the same label: "Race 3Today, 12:45pm".
      event: `${text(details[0])} ${text(details[1]?.firstChild)}`,
      product: product ?? '',
      odds: text(one(card, '[data-test="betPrice"]')),
      stake: stake ? value(stake) : undefined,
      total: text(labelled(one(document, '[data-test="betslipFooterSummary"]'), 'span', 'Total Stake')?.nextElementSibling),
      blocked: document.querySelector('[data-test="betSlipAcceptChangeButton"], [data-test="betSlipBetChanged"], [data-test="acceptPriceChangeAndPlaceBetButton"]'),
      buttons: document.querySelectorAll('[data-test="betSlipPlaceBetButton"], [data-test="betSlipConfirmBetButton"]'),
    };
  },

  ras() {
    const type = one(document, '[role="group"][aria-label="Bet type"]');
    let card: Element | null = type;
    while (card && !/#\d+ /.test(text(card))) card = card.parentElement;
    const name = labelled(card, 'div', /^#\d+ /);
    if (!card || !name) return null;
    const stake = one(card, 'input[name="betAmount"]');
    const buttons = Array.from(document.querySelectorAll('button[type="calltoaction"]'));
    return {
      runner: text(name).slice(1),
      event: text(name.previousElementSibling),
      product: `Fixed ${text(one(type, '[aria-pressed="true"]'))}`,
      odds: text(labelled(card, 'div', /^@ [\d.]+$/)).slice(2),
      stake: stake ? value(stake) : undefined,
      // The slip shows its total only on the button.
      total: buttons.map(button => text(button).match(/^(?:submit|confirm) (\$[\d,.]+) bet$/i)?.[1]).find(Boolean) ?? '',
      // A label here names a product other than fixed odds.
      blocked: text(name.nextElementSibling),
      buttons,
      labels: { place: /^submit \$[\d,.]+ bet$/i, confirm: /^confirm \$[\d,.]+ bet$/i },
    };
  },

  sportsbet() {
    const hook = (name: string) => `[data-automation-id="${name}"]`;
    const bet = one(document, '[data-automation-id^="betslip-single-"]');
    if (!bet) return null;
    const badge = text(one(bet, hook('bet-info-price-type-badge'))).match(/^(\w+) - (\w+)$/);
    const total = one(document, hook('betslip-footer-stake-value'));
    return {
      runner: text(one(bet, hook('betslip-bet-title'))),
      event: text(one(bet, hook('betslip-bet-subtitle'))),
      product: badge ? `${badge[2]} ${badge[1]}`
        : `${text(one(bet, hook('BetslipBetLegTypelabel')))} ${text(one(bet, '[data-automation-id^="betslip-bet-leg-type-toggle-"][data-automation-id$="-selected-text"]'))}`,
      odds: text(one(bet, hook('betslip-bet-odds'))),
      stake: value(one(bet, `${hook('betslip-stake')}, ${hook('betslip-bet-confirm-stake')}`)),
      total: text(total),
      keypad: !total && document.querySelector(hook('keypad-button-cta')) != null,
      blocked: bet.querySelector(`${hook('betslip-bet-message-header')}, ${hook('betslip-bet-crossed-out-odds')}`),
      buttons: document.querySelectorAll(`${hook('betslip-footer-right-button')}, ${hook('keypad-button-cta')}`),
    };
  },

  spreadex() {
    const card = one(document, 'sx-bet-slip-selection-details');
    const name = text(one(card, id('selection-name')));
    const [, time, venue, market] = text(one(card, id('selection-description'))).match(/^(\d+:\d+) (.+) • (.+)$/) ?? [];
    const row = Array.from(document.querySelectorAll(id('hr-selection-row')))
      .find(node => text(one(node, `${id('horse-name')} > span:first-child`)) === name);
    // The page lists the meeting's races by time, after "All".
    const race = Array.from(document.querySelectorAll(id('pp-header-event'))).map(text).filter(label => label !== 'All').indexOf(time!) + 1;
    const buttons = Array.from(document.querySelectorAll('sx-place-bet-button button'));
    return row ? {
      runner: `${text(one(row, id('no-sad')))}. ${name}`,
      event: `${venue} R${race}`,
      product: market === 'Race Winner' ? 'Fixed Win' : '',
      odds: String(readFraction(text(one(card, id('selection-name'))?.nextElementSibling)) ?? ''),
      stake: value(one(document, 'sx-bet-slip-stake-input input')).replace('£', ''),
      // Only the button shows the total: "Place Bet £37.00 To Return £240.50".
      total: text(buttons[0]).match(/£([\d,.]+) To Return/)?.[1] ?? '',
      blocked: card!.querySelector('input:checked') || text(one(document, 'sx-bet-slip-rejection-message')),
      buttons,
      labels: { place: /^place bet £[\d,.]+ to return £[\d,.]+$/i },
    } : null;
  },

  surge(side) {
    const leg = one(document, '[data-testid^="BetActiveCardSingle"]:not([data-testid*="-"])');
    const footer = one(document, id('BetSlipDrawer-Footer-Active'));
    if (!leg || !footer || !/^Bet Slip\s*1$/.test(text(one(document, id('AppBar-BetSlipBtn'))))) return null;
    const field = (suffix: string) => one(leg, `[data-testid$="-${suffix}"]`);
    // Confirming swaps the product menus and stake input for "Fixed Win" and "$37.00 Stake".
    const confirming = field('Returns-Type') != null;
    const market = field(`MarketType-${side === 'Win' ? 'WIN' : 'PLC'}`)?.getAttribute('aria-selected') === 'true' ? side : '';
    return {
      runner: text(field('LegRow-Title')),
      event: text(field('Header-Venue-Title')),
      product: confirming ? text(field('Returns-Type')) : `${text(field('DividendType-DropdownButton'))} ${market}`,
      odds: text(field('LegRow-Odds')),
      stake: confirming ? text(field('Returns-Stake')).replace(/ Stake$/, '')
        : value(one(leg, 'input[id$="-Stake"], [data-testid$="-Stake"] input')),
      total: text(labelled(footer, 'p, h4', 'Total Stake')?.nextElementSibling),
      blocked: field('Footer-AlertList'),
      buttons: footer.querySelectorAll('button[data-testid^="BetSlipFooterActions-SecondaryButton-"]'),
    };
  },

  tab(side) {
    const card = one(document, '[data-id="bet"]');
    if (!card || text(one(card, '.bet-card-type')) !== 'FO') return null;
    // One card holds both the Win and the Place stake.
    const row = (name: string) => labelled(card, '.bet-odds', new RegExp(`^${name} [\\d.]+$`))?.closest('li');
    const stakeOf = (node: Element | null | undefined) => value(one(node, 'input[data-id="bet-stake"], .bet-stake'));
    const mine = row(side);
    if (!mine) return null;
    return {
      runner: text(one(card, '[data-test-bet-card-title]')),
      event: text(labelled(card, '.bet-card-info-list li', /Race \d+$/)).replace(/\([^)]*\)/g, ''),
      product: `Fixed ${side}`,
      odds: text(one(mine, '.bet-odds span')),
      stake: stakeOf(mine),
      total: text(labelled(document, 'h3', 'Total cost')?.nextElementSibling),
      blocked: Number(stakeOf(row(side === 'Win' ? 'Place' : 'Win')).replace('$', '')) !== 0
        || card.querySelector('.bonus-bet-amount, .bonus-bet-used, .bet-info-value-change'),
      buttons: document.querySelectorAll('button[data-id="bet-now"], button[data-id="submit-bet"]'),
      labels: { confirm: /^submit$/i },
    };
  },

  tabtouch(side) {
    const bet = one(document, '#bet-slip .bet-item');
    if (!bet || text(one(document, '#bet-slip-total-bets')) !== '1') return null;
    // One bet holds both the Win and the Place stake.
    const row = (name: string) => labelled(bet, '.position-name', `Fixed ${name}`)?.closest('li');
    const stakeOf = (node: Element | null | undefined) => {
      const input = node?.querySelector('input[name^="investment"]');
      return value(input && shown(input) ? input : one(node, 'span.value'));
    };
    const mine = row(side);
    const other = row(side === 'Win' ? 'Place' : 'Win');
    if (!mine) return null;
    return {
      runner: `${text(one(bet, '.starter-number'))}. ${text(one(bet, '.starter-name'))}`,
      event: `${text(one(bet, '.meeting'))} ${text(one(bet, '.race'))}`,
      product: `Fixed ${side}`,
      odds: text(one(mine, '.dividend')),
      stake: stakeOf(mine),
      total: text(one(document, '#bet-slip-total-cost')),
      blocked: (other && shown(other) && Number(stakeOf(other)) !== 0) || bet.querySelector('.bonus-bet')
        || Array.from(bet.querySelectorAll('[data-ui="bet-item-response-message"]')).some(shown),
      buttons: document.querySelectorAll('#betslip-continue-button, #betslip-confirm-bets-button'),
      labels: { place: /^continue$/i },
    };
  },

  unibet() {
    const hook = (name: string) => `[data-test-id="${name}"]`;
    const card = one(document, hook('bet-card'));
    return card && {
      runner: text(one(card, hook('bet-history-runner'))),
      event: text(one(card, hook('bet-card-race-title'))),
      product: text(one(card, hook('bet-card-bet-odds-price-type'))).replace(/[()]/g, ''),
      odds: text(one(card, hook('bet-card-bet-odds-price-per-market'))),
      stake: value(one(card, `input${hook('bet-card-bet-input')}`)),
      total: text(one(document, hook('bet-card-total-stake'))),
      blocked: card.querySelector('input:checked'),
      buttons: document.querySelectorAll('#betslip button'),
      labels: { confirm: /^submit$/i },
    };
  },

  whitelabel(side) {
    const leg = one(document, '[data-testid^="betslip-selection-"]');
    // The confirm screen swaps "Clear All Bets" and "Place Bets" for "Edit Bets" and "Confirm".
    const footer = one(document, id('clear-all-bets'))?.parentElement;
    const button = one(document, id('confirm-bets-button'))
      ?? one(footer, `:scope > [tabindex="0"]:not(${id('clear-all-bets')})`);
    if (!leg || !button) return null;
    const labels = leaves(leg, 'span, div');
    if (labels[2] !== side) return null;
    return {
      runner: labels[0]!,
      event: labels[1]!.replace(/ Fixed$/, ''),
      product: one(leg, id('betslip-market-option-selector'))?.getAttribute('aria-label')?.replace('Select market. Current market ', '') ?? '',
      odds: labels.slice(3).find(label => !['▲', '▼'].includes(label)) ?? '',
      stake: value(one(leg, id('stake-input'))),
      total: text(one(document, id('total-stake'))),
      buttons: [button],
    };
  },

  worldsportsbetting() {
    const card = one(document, id('single-tile-container'));
    const [market, event] = Array.from(card?.querySelectorAll('[class$="-market"]') ?? []).map(text);
    const total = labelled(document, `#betslip-container div:not(:has(*))`, 'Bet Amount')?.nextElementSibling;
    return card && {
      runner: text(one(card, '[class$="-eventLabel"]')).replace(/^\((\d+)\)/, '$1.'),
      event: event ?? '',
      product: `Fixed ${market?.match(/^(Win|Place) Only/)?.[1]}`,
      odds: text(one(card, '[class*="-priceText"]')),
      stake: value(one(card, id('stake-text-field'))).replace(/^R/, ''),
      // "R1 037,00"
      total: text(total).replace(/[R\s]/g, '').replace(',', '.'),
      buttons: document.querySelectorAll(id('placebet-button')),
      // This one press places the bet.
      labels: { place: /(?!)/, confirm: /^bet now$/i },
    };
  },
};

/** The next button to press and what it does, or null unless the whole slip still matches. */
export function submissionButton(adapter: string, view: BetView): { step: Step; button: HTMLElement } | null {
  const { request, context, found } = view;
  const { runnerName, eventName, price } = context;
  if (!runnerName || !eventName || !price || !found?.runnerName || plain(found.runnerName) !== plain(runnerName)
    || found.price !== price || request.stake <= 0) return null;

  const side = request.betType === 'WIN' ? 'Win' : 'Place';
  const slip = readers[adapter]?.(side);
  if (!slip || slip.blocked) return null;

  const labels = { ...defaultLabels, ...slip.labels };
  const steps = Object.keys(defaultLabels) as Step[];
  // An open keypad repeats the footer's button, so the first match is enough.
  const button = Array.from(slip.buttons).find(node => shown(node) && steps.some(step => labels[step].test(text(node))));
  const step = steps.find(step => labels[step].test(text(button)));
  if (!(button instanceof HTMLElement) || !step
    || button.closest(':disabled, .disabled, .Mui-disabled, [hidden], [inert], [aria-disabled="true"], [aria-hidden="true"]')
    || getComputedStyle(button).pointerEvents === 'none') return null;

  if (!sameRunner(slip.runner, request.selectionNumber, runnerName) || !sameEvent(slip.event, eventName)
    || slip.product.toLowerCase() !== `fixed ${side.toLowerCase()}` || amount(slip.odds) !== price) return null;
  if (slip.stake == null ? step !== 'confirm' : amount(slip.stake) !== request.stake) return null;
  if (slip.keypad ? step === 'confirm' : amount(slip.total) !== request.stake) return null;
  return { step, button };
}
