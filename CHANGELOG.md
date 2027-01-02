# Changelog

Betwatch shows these notes at [beta.betwatch.com/companion](https://beta.betwatch.com/companion#changelog). Keep each version to a `## version (date)` heading and one-line bullets of plain text.

## 0.6.4 (2027-01-02)

- Fixes Sportsbet runners with a barrier or country suffix, such as `(Sr4)` or `(NZ)`, stopping auto-confirm before Place.

## 0.6.3 (2026-12-30)

- Says when GRSBet or LaserBet has no fixed price for a runner, or the runner is scratched, instead of "Could not find runner".

## 0.6.2 (2026-12-27)

- Leaves bookmaker pages alone unless you open them from Betwatch. Earlier versions sent the extension's ID to every supported bookmaker page you visited, so a site could tell you had Companion.

## 0.6.1 (2026-12-26)

- Leaves the stake empty when Betwatch sends none. Topbet, Betfred South Africa, LiveScore Bet and Virgin Bet used to keep their own default stake.
- Fixes runners not being found on some LiveScore Bet and Virgin Bet races.

## 0.6.0 (2026-12-26)

- Fills slips on Betfair Exchange, at Back prices.
- Adds Picklebet, AllBets, BoostBet, GoldBet, UltraBet, EliteBet, GRSBet and LaserBet.
- Adds BetNova, BetNow, BetRaven, DashBet, MidasBet, NinjaBet, OnlyBets, PandaBet, PuntZone and WinnersBet.
- Adds Topbet, Betfred, Hollywoodbets, Lucky Fish and World Sports Betting in South Africa.
- Adds LiveScore Bet, Virgin Bet and Spreadex in the UK, for win bets only.
- Waits longer for slow bookmaker pages.

## 0.5.2 (2026-12-26)

- Betwatch can now tell you when a new version is out.

## 0.5.1 (2026-12-26)

- Uses the Betwatch app icon.

## 0.5.0 (2026-12-26)

- Auto-confirm now presses Place and then Confirm, on every supported bookmaker.
- Auto-confirm checks the bet again before each press, and stops if the price changed.
- Fixes auto-confirm stopping on correct slips at some bookmakers.

## 0.4.1 (2026-12-26)

- Fixes prefill on Palmerbet's new slip, and on BetGold in a narrow window.
- Fixes an old saved bet staying on the slip at Ladbrokes, Neds and Unibet.
- Fixes prefill in Firefox background tabs. The slip fills when you open the tab.

## 0.4.0 (2026-12-13)

- Moves auto-confirm from the toolbar popup to a setting in Betwatch. It is off by default.
