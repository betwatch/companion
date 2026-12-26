// Trimmed logged-out slips from the live sites, with the signed-in buttons put back. The
// confirm screens come from each site's own scripts, because reaching one needs an account.
// Every slip holds "3. Blue Skies Ahead", Southwell R4, Fixed Place at 1.75 for $12.50.
type Slip = { place: string; confirm: string };

const betgold = (stake: string, buttons: string) => `<div><div data-testid="leg-card"><div data-testid="leg-card-event"><a><div>Southwell Race 4</div></a></div></div>
  <div><div><p>3. Blue Skies Ahead<span>(2)</span></p><div>Fixed Place</div></div><p>1.75</p></div>${stake}<div>$21.88</div></div>
  <div data-testid="submit-section"><div data-testid="total-stake"><span>Total Stake</span><span>$12.50</span></div>${buttons}</div>`;

const betmakers = (disabled: string, buttons: string) => `<button>Singles (1)</button><div><span>3. Blue Skies Ahead</span><span>(2)</span>
  <span>Place</span><span>Southwell R4</span><span>1.75</span>
  <div><div><select ${disabled}><option value="win:TBF">Win</option><option selected value="place:TBF">Place</option></select></div></div>
  <input type="checkbox"><input inputmode="decimal" value="12.50" ${disabled}></div><span>Total Stake</span><span>$12.50</span>${buttons}`;

const betr = (disabled: string, buttons: string) => `<div data-test-id="BET-1"><h6>Bet Placed #undefined</h6><h3>3. Blue Skies Ahead </h3><a>Southwell R4</a>
  <div><span>Fixed</span> plc<span>1.75</span></div><input type="checkbox" name="isEachWay" ${disabled}><input id="adornment-amount" value="12.5" ${disabled}><p>Payout 21.88</p></div>
  <div><div><h4>Total Wager</h4><h4>$12.50</h4></div><div><h4>Possible Payout</h4><h4>$21.88</h4></div><div>${buttons}</div></div>`;

const betright = (stake: string, button: string) => `<ul><li><h6 data-testid="betslip-singleBets-blue_skies_ahead-R4">3. Blue Skies Ahead</h6>
  <a data-testid="betslip-singleBets-eventLink-handicap">Southwell R4 - PLC FIXED</a><p data-testid="betslip-singleBets-odds">1.75</p>${stake}</li></ul>
  <p>Total Stake (1)</p><p data-testid="totalStake-12.5">$12.50</p>${button}`;

const betcloud = (stake: string, button: string) => `<div data-cy="betCardContainer-3 Blue Skies Ahead"><p data-cy="betSelection">3 Blue Skies Ahead<span>(2)</span></p>
  <p data-cy="EventMarketName">Fixed Place</p><div data-testid="betCard-Header-flexEventOddsProps"><p>1.75</p></div><p data-cy="eventName"><a>southwell r4</a></p>${stake}</div>
  <p data-cy="betSlipModalTotalStake">$12.50</p><button data-cy="submitBetSlipButton"><span>${button}</span></button>`;

const colossalbet = (stake: string, buttons: string) => `<div class="betslip-wrapper" style="display:none"></div><div class="betslip-wrapper"><div class="bet-list"><label>Singles (1)</label>
  <p>3. Blue Skies Ahead (20)</p><p>Place</p><a><p>Southwell R4</p></a><p>1.75</p>${stake}<p>Est. Return</p><p>$21.88</p></div>
  <div class="footer"><p>Total Stake</p><p>$12.50</p>${buttons}<div style="display:none"><button>Yes</button><button>Login</button></div></div></div>`;

const entain = (stake: string, buttons: string) => `<form><span data-testid="bet-card-event-title">Southwell Race 4</span><span data-testid="bet-card-title">3. Blue Skies Ahead</span>
  <div class="label-md">Fixed Place</div><span data-testid="bet-odds-price-text">1.75</span>${stake}</form>
  <footer><div><span>Total Stake</span><span>$12.50</span></div>${buttons}</footer>`;

const gwcore = (stake: string, buttons: string) => `<div class="mainCoupon"><div class="bettingLeg" data-leghash="-1"><div class="eventName"><a>Southwell Race 4</a></div><div class="selection">3. Blue Skies Ahead</div>
  <div class="coupErrMsg"></div><div class="product"> <span>Fixed Place</span> <span id="CouponBlock_ShowEWProd-1"></span></div>
  <div class="dividend"><span class="normalDivi">1.75</span><span class="boostedDivi"></span></div><div class="stakeUnit">${stake}</div>
  <div class="benefits"><input type="checkbox"></div></div>$<span id="CouponBlock_couponTotal">12.50</span><div class="coupErrMsg" style="display:none">ERROR</div>${buttons}</div>`;

const hotbet = (price: string, stake: string, button: string) => `<div class="MuiDialog-root"><p>Stake all singles:</p><p>3. Blue Skies Ahead (20)</p><div><span>southwell </span><span>R4</span></div>
  <span>${price}</span>${stake}<div class="MuiDrawer-root"><span>Total stake:&nbsp;<span><span>$12.50</span></span></span>${button}</div></div>`;

const palmerbet = (details: string, button: string) => `<app-betslip><app-single-bet><span class="outcome-title">3. blue skies ahead</span><span class="market">Place</span>
  <span class="venue">southwell R 4</span>${details}</app-single-bet><app-betslip-footer><div class="summary-line"><span>Grand Total Stakes</span><span>$ 12.50</span></div>
  <div class="actions">${button}</div></app-betslip-footer></app-betslip>`;

const playup = (disabled: string, buttons: string) => `<div class="Betslip__BetslipContent-x"><div><a>Thoroughbreds • Southwell - Race 4</a><div><div>3. Blue Skies Ahead (2)</div><div>Fixed Place</div></div>
  <span>1.75</span><input placeholder="$0.00" value="$12.50" ${disabled}><span>$21.88</span></div>
  <div class="BetslipFooter__Wrapper-x"><p>Total Stake:</p><p><span>$12.50</span></p>${buttons}</div></div>`;

const pointsbet = (stake: string, button: string) => `<a data-test="betCardEventDetailsSouthwellLink"><span>Southwell</span><span>Race 4<span>Today</span>, <span>12:45pm</span></span></a>
  <div data-test="BetCardSelection"><span>3. Blue Skies Ahead (2)</span><span>Fixed Place</span><div data-test="betPrice"><span><span>1.75</span></span></div></div>${stake}
  <div data-test="betslipFooterSummary"><span>Total Stake</span><div><span>$12.50</span></div></div>${button}`;

const sportsbet = (details: string, footer: string) => `<div data-automation-id="betslip-single-1"><span data-automation-id="betslip-bet-subtitle">Southwell R4&nbsp;</span>
  <span data-automation-id="betslip-bet-title">3. Blue Skies Ahead (2)</span><span data-automation-id="betslip-bet-market">Win or Place</span><span data-automation-id="betslip-bet-odds">1.75</span>${details}</div>${footer}`;
const sportsbetEdit = `<span data-automation-id="BetslipBetLegTypelabel">Fixed</span><div data-automation-id="betslip-bet-leg-type-toggle"><span data-automation-id="betslip-bet-leg-type-toggle-Win-text">Win</span>
  <span data-automation-id="betslip-bet-leg-type-toggle-Place-selected-text">Place</span></div>`;
const sportsbetFooter = (label: string) => `<span data-automation-id="betslip-footer-stake-value">$12.50</span><button data-automation-id="betslip-footer-right-button"><span>${label}</span></button>`;
const sportsbetConfirm = sportsbet('<span data-automation-id="bet-info-price-type-badge">Place - Fixed</span><span data-automation-id="betslip-bet-confirm-stake">$12.50</span>', sportsbetFooter('Confirm Bet'));

const surge = (details: string, label: string) => `<button data-testid="AppBar-BetSlipBtn">Bet Slip1</button><div data-testid="BetActiveCardSingle0">
  <span data-testid="0-LegRow-Title">3. Blue Skies Ahead (5)</span><span data-testid="0-Header-Venue-Title">Southwell R4</span><span data-testid="0-LegRow-Odds">1.75</span>${details}</div>
  <div data-testid="BetSlipDrawer-Footer-Active"><p>Total Stake</p><h3>$12.50</h3><button data-testid="BetSlipFooterActions-SecondaryButton-${label}">${label}</button></div>`;

const tab = (win: string, place: string, buttons: string) => `<div data-id="bet"><span data-test-bet-card-title>3. BLUE SKIES AHEAD</span><span class="bet-card-type">FO</span>
  <ul class="bet-card-info-list"><li>Win Place</li><li>SOUTHWELL <span>(GBR) </span><span>- Race 4 </span></li></ul>
  <ul><li><span class="bet-odds">Win <span>4.20</span> </span>${win}</li><li><span class="bet-odds">Place <span>1.75</span> </span>${place}</li></ul></div>
  <h3>Total cost</h3><p>$12.50</p>${buttons}`;

const tabtouch = (win: string, place: string, button: string) => `<div id="bet-slip"><div class="bet-item"><a class="meeting">SOUTHWELL</a><a class="race">Race 4</a>
  <div class="starter-number">3</div><span class="starter-name">BLUE SKIES AHEAD</span><div data-ui="bet-item-response-message" style="display:none"></div>
  <ol>${win}<li><span class="position-name">Fixed Place</span><span class="dividend">$1.75</span>${place}</li></ol></div>
  <span id="bet-slip-total-bets">1</span><span id="bet-slip-total-cost">$12.50</span>${button}</div>`;
const tabtouchWin = (stake: string, style = '') => `<li ${style}><span class="position-name">Fixed Win</span><span class="dividend">$4.20</span>${stake}</li>`;

const unibet = (buttons: string) => `<div id="betslip"><button>Bet Slip (1)</button><div data-test-id="bet-card"><div data-test-id="bet-card-race-title">R4 Southwell</div>
  <div data-test-id="bet-history-runner">3.  Blue Skies Ahead</div><input data-test-id="bet-card-bet-input" value="12.5"><span data-test-id="bet-card-bet-odds-price-per-market">1.75</span>
  <span data-test-id="bet-card-bet-odds-price-type">Fixed (Place)</span><input type="checkbox" data-test-id="bet-card-eachway"></div><span data-test-id="bet-card-total-stake">$12.50</span>${buttons}</div>`;

const whitelabel = (disabled: string, buttons: string) => `<div data-testid="betslip-selection-0"><span>3. Blue Skies Ahead</span><div>Southwell R4 Fixed </div>
  <div>Place</div><div>▲</div><div>▼</div><div>1.75</div><input data-testid="stake-input" value="12.50" ${disabled}>
  <button ${disabled} data-testid="betslip-market-option-selector" aria-label="Select market. Current market Fixed Place"></button></div>
  <div data-testid="total-stake">$12.50</div><div>${buttons}</div>`;

const apollotech = (buttons: string) => `<div class="bets__betslip"><span class="bets-count">1</span>
  <div class="itemList__bets--single"><div class="itemList__item marketType--f_plc"><span class="event__name-name">Southwell R4</span><span class="event__outcome-name">3. Blue Skies Ahead</span>
  <div class="event__outcome-details"><span class="event__name">Fixed Place</span></div><span class="odd__default">1.75</span><div class="block--input-money"><input type="tel" value="$12.50"></div></div></div></div>
  <div class="bets__betslip"><span class="total-amount__amount">$12.50</span><div class="place-bet-controls__place-bet">${buttons}</div></div>`;

const betfair = (bet: string, footer: string) => `<div class="event-header"><span class="venue-name">12:45 Southwell (GBR)</span><span class="market-name">2 To Be Placed</span></div>
  <a class="navigation-link">12:10 R3 1200m Hcap</a><a class="navigation-link">12:45 R4 1400m Hcap</a>
  <table><tr class="runner-line"><td><p class="saddle-cloth">3</p><h3 class="runner-name">Blue Skies Ahead</h3></td></tr></table>${bet}${footer}`;

const picklebet = (stake: string, button: string) => `<div data-testid="header-single-1"><p>Southwell - R4</p></div><div data-testid="bet-row-1">
  <div class="BetRow-module--name--1">3. Blue Skies Ahead (5)</div><div class="BetRow-module--market--1">Place</div></div>
  <div data-testid="stake-strip-1-odds"><div title="1.75"><span>1.75</span></div></div>${stake}<div data-testid="total-stake">$12.50</div>${button}`;

const ras = (stake: string, button: string) => `<div><div><div>R4 SOUTHWELL</div><div>#3 BLUE SKIES AHEAD</div><div></div></div><div>@ 1.75</div>
  <div role="group" aria-label="Bet type"><span aria-pressed="false">Win</span><span aria-pressed="true">Place</span></div>${stake}</div>${button}`;

/** Slips on sites that place the bet with one press. Two of them only sell Win here. */
export const onePress: Record<string, { betType: 'WIN' | 'PLACE'; slip: string }> = {
  adv: {
    betType: 'PLACE',
    slip: `<div class="line"><div class="event-name">Horse Racing: GB Southwell R4</div><span class="option">Place </span><span class="horse">3 <span>BLUE SKIES AHEAD #</span></span>
      <div class="odds"><span>1.75</span></div><input id="single-input-0" value="12.50"></div><div class="slip-totals"><div class="line"><span class="type">Total stake</span><span class="value">R12.50</span></div></div>
      <div data-testid="error-list"></div><div class="warning-list"></div><div data-testid="place-your-bets-button">Place your bets</div>`,
  },
  hollywoodbets: {
    betType: 'PLACE',
    slip: `<div data-testid="bet-name">Fixed Place (2) - (3) BLUE SKIES AHEAD</div><div data-testid="bet-odds">0.75</div><div data-testid="bet-info"><div class="event-name">SOUTHWELL RACE 4</div></div>
      <input data-testid="input-stake" value="12.50"><input data-testid="input-payout" value="9.37"><button data-testid="submit-btn">Submit</button>`,
  },
  livescorebet: {
    betType: 'WIN',
    slip: `<nav><a>10:10</a><a>10:40</a><a>11:10</a><a>11:45</a></nav><div id="bet-slip"><div>11:45 Southwell</div><div data-uia="1"><div>3/4</div><div>3. Blue Skies Ahead</div><div>To win</div>
      <div tabindex="0"><div>£12.50</div></div><input type="checkbox"></div><button><div><span>Place Bet</span>£12.50</div></button></div>`,
  },
  worldsportsbetting: {
    betType: 'PLACE',
    slip: `<div id="betslip-container"><div data-testid="single-tile-container"><div class="css-1-eventLabel">(3) Blue Skies Ahead</div><div class="css-1-priceText ">1.75</div>
      <div class="css-1-market"><span>Place Only (2 Places)</span></div><div class="css-1-market">Race 4 - Southwell</div><input data-testid="stake-text-field" value="R12.50"></div>
      <div>Bet Amount</div><div>R12,50</div><div data-testid="placebet-button">Bet Now</div></div>`,
  },
};

/** Spreadex shows the total only on the button. No confirm screen is known. */
export const spreadexSlip = `<div data-testid="pp-header-event">All</div><div data-testid="pp-header-event">10:10</div><div data-testid="pp-header-event">10:40</div><div data-testid="pp-header-event">11:10</div>
  <div data-testid="pp-header-event">11:45</div><div data-testid="hr-selection-row"><div data-testid="no-sad">3</div><div data-testid="horse-name"><span>Blue Skies Ahead</span><span></span></div></div>
  <sx-bet-slip-selection-details><label data-testid="selection-name">Blue Skies Ahead</label><span>3/4</span><p data-testid="selection-description">11:45 Southwell • Race Winner</p><input type="checkbox"></sx-bet-slip-selection-details>
  <sx-bet-slip-stake-input><input value="12.50"></sx-bet-slip-stake-input><sx-place-bet-button><button>Place Bet £12.50 To Return £21.88</button></sx-place-bet-button>`;

export const slips: Record<string, Slip> = {
  apollotech: {
    place: apollotech('<button class="btn buttonBet">Bet Now</button>'),
    confirm: apollotech('<button class="btn buttonBet">Confirm Bets</button>'),
  },
  betcloud: {
    place: betcloud('<input data-cy="betCardStakeInput" value="12.50">', 'Place bet'),
    confirm: betcloud('<p class="css-1-forms-ReviewStakeText">Stake</p><p class="css-1-forms-ReviewStake">$12.50</p>', 'Confirm Bets'),
  },
  betfair: {
    place: betfair('<section class="betslip__potential-bet--back"><span class="betslip__editable-bet__runner">Blue Skies Ahead</span><input class="betslip-price-ladder__input" value="1.75"><input class="betslip-size-input" value="12.50"></section>',
      '<betslip-potentials-footer><span class="potentials-footer__liability--value">$12.50</span><button>Cancel all selections</button><button>Place bets</button></betslip-potentials-footer>'),
    confirm: betfair('<section class="betslip-bet betslip-bet--back"><div class="betslip-bet__runner-name">Blue Skies Ahead</div><div class="betslip-bet__runner-detail">1.75</div><div class="betslip-bet__runner-detail">$12.50</div><div class="betslip-bet__runner-detail">$9.38</div></section>',
      '<betslip-confirmation-footer><span class="confirmation-footer__liability--value">$12.50</span><button>Edit bets</button><button>Confirm bets</button></betslip-confirmation-footer>'),
  },
  betgold: {
    place: betgold('<input inputmode="decimal" value="$12.50">', '<button>Clear</button><button>Place Bet</button>'),
    confirm: betgold('', '<button>Edit</button><button>Confirm Bet</button>'),
  },
  betmakers: {
    place: betmakers('', '<button>Clear Slip</button><button>Place Bet</button>'),
    confirm: betmakers('disabled', '<button>Edit Bet</button><button>Confirm Bet</button>'),
  },
  betr: {
    place: betr('', '<button>Clear</button><button>Place Bet</button>'),
    confirm: betr('disabled', '<button>Back</button><button>Confirm Bet</button>'),
  },
  betright: {
    place: betright('<input data-testid="betslip-singleBets-stake-input" value="12.50">', '<button data-testid="betslip-place-bet-btn">Place Bets</button>'),
    confirm: betright('<p data-testid="betslip-singleBets-stake-input">Stake: <span data-testid="betslip-betslip-singleBets-stake-value">$12.50</span></p>', '<button data-testid="betslip-confirm-bet-btn">Confirm</button>'),
  },
  colossalbet: {
    place: colossalbet('<div class="select"><p>Fixed Win</p><p>Fixed Place</p><div class="select__selected"><p>Fixed Place</p></div></div><input class="stake-primary" value="$12.50">', '<button>Clear Bets</button><button>Place Bet</button>'),
    confirm: colossalbet('<p>Stake: $12.50</p>', '<button>Back</button><button>Confirm Bets</button>'),
  },
  entain: {
    place: entain('<input data-testid="stake-input" value="12.50">', '<button data-testid="betslip-clear-bets">Clear</button><button data-testid="betslip-place">Place bet<span>1</span></button>'),
    confirm: entain('<div data-testid="bet-footer-stake">Stake <span>$12.50</span></div>', '<button data-testid="betslip-cancel">Cancel</button><button data-testid="betslip-confirm">Confirm bet</button>'),
  },
  gwcore: {
    place: gwcore('<span class="moneyInput"><input value="12.50"></span>', '<a>Clear</a><a id="CouponBlock_CouponConfirm">Confirm</a>'),
    confirm: gwcore('<span>12.50</span>', '<a>Clear</a><a id="CouponBlock_CouponSubmit">Submit</a>'),
  },
  hotbet: {
    place: hotbet('<span name="price-">1.75</span>', '<div id="bettype">Place Fixed</div><input data-field="stake" data-pg="fixed" data-btype="place" data-bonus="0" value="12.50">', '<button></button><button><span>Place Bet</span></button>'),
    confirm: hotbet('<span name="price-99">1.75</span>', '<span>Stake:&nbsp;$12.50</span><input type="hidden" data-field="stake" data-pg="fixed" data-btype="place" data-stake="12.50">', '<button>Edit Bet</button><button><span>Confirm Bet</span></button>'),
  },
  palmerbet: {
    place: palmerbet('<app-betslip-price><span> 1.75 </span></app-betslip-price><input class="stake" value="12.50">', '<button class="action-primary">Place Bets Now</button>'),
    confirm: palmerbet(`<app-betslip-price-summary><div class="price-summary"><div><span class="label">Price</span><span class="value"><span>1.75</span></span></div>
      <div><span class="label">Stake</span><span class="value"><span>$12.50</span></span></div></div></app-betslip-price-summary>`, '<button class="action-primary">Submit</button>'),
  },
  picklebet: {
    place: picklebet('<input data-testid="stake-input-1" value="12.50">', '<button data-testid="footer-place">Place Bet</button>'),
    confirm: picklebet('', '<button data-testid="footer-confirm">Confirm Bets</button>'),
  },
  playup: {
    place: playup('', '<button>Clear</button><button>Bet Now</button>'),
    confirm: playup('disabled', '<button>Edit</button><button>Confirm</button>'),
  },
  pointsbet: {
    place: pointsbet('<input data-test="stakeInput" value="12.50">', '<button data-test="betSlipPlaceBetButton"><span>Place Bet</span></button>'),
    confirm: pointsbet('', '<button data-test="betSlipConfirmBetButton"><span>Confirm Bet</span></button>'),
  },
  ras: {
    place: ras('<input name="betAmount" value="12.50">', '<button type="calltoaction">Submit $12.50 Bet</button>'),
    confirm: ras('', '<button type="calltoaction">Confirm $12.50 Bet</button>'),
  },
  sportsbet: {
    place: sportsbet(`${sportsbetEdit}<input data-automation-id="betslip-stake" value="$12.50">`, sportsbetFooter('Place Bet')),
    confirm: sportsbetConfirm,
  },
  'sportsbet phone': {
    place: sportsbet(`${sportsbetEdit}<div data-automation-id="betslip-stake">$12.50</div>`, '<button data-automation-id="keypad-button-cta"><span>Place Bet</span></button>'),
    confirm: sportsbetConfirm,
  },
  surge: {
    place: surge('<span data-testid="0-DividendType-DropdownButton">Fixed</span><span data-testid="0-MarketType-PLC" aria-selected="true"></span><input id="0-Stake" value="12.50">', 'Place Bet'),
    confirm: surge('<span data-testid="0-Returns-Type">Fixed Place</span><span data-testid="0-Returns-Stake">$12.50 Stake</span>', 'Confirm'),
  },
  tab: {
    place: tab('<input data-id="bet-stake" value="">', '<input data-id="bet-stake" value="12.50">', '<button data-id="delete-all">Delete All</button><button data-id="bet-now">Bet Now</button>'),
    confirm: tab('', '<span class="bet-stake">$12.50 </span>', '<button data-id="edit-bet">Edit</button><button data-id="submit-bet">Submit</button>'),
  },
  tabtouch: {
    place: tabtouch(tabtouchWin('<input name="investment1" value="0.00">'), '<input name="investment2" value="12.50">', '<a>CLEAR BETS</a><a id="betslip-continue-button">CONTINUE</a>'),
    confirm: tabtouch(tabtouchWin('<span class="value">0.00</span>', 'style="display:none"'), '<span class="value">12.50</span>', '<a>EDIT</a><a id="betslip-confirm-bets-button">CONFIRM BETS</a>'),
  },
  unibet: {
    place: unibet('<button data-test-id="bet-card-button"><span>Place Bet</span></button>'),
    confirm: unibet('<button><span>Cancel</span></button><button><span>Submit</span></button>'),
  },
  whitelabel: {
    place: whitelabel('', '<div data-testid="clear-all-bets" tabindex="0">Clear All Bets</div><div data-testid="place-bets-button" tabindex="0">Place Bets</div>'),
    confirm: whitelabel('disabled', '<div data-testid="edit-bets-button" tabindex="0">Edit Bets</div><div data-testid="confirm-bets-button" tabindex="0">Confirm</div>'),
  },
};
