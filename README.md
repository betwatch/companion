# Betwatch Companion

A Chrome and Firefox Manifest V3 extension that prefills one fixed-odds WIN or PLACE single from Betwatch. A link alone cannot place a bet. **Auto-confirm can wager real money immediately.**

## Install

Download Companion and follow the steps at [beta.betwatch.com/companion](https://beta.betwatch.com/companion). It needs a computer and a Betwatch Premium account. Betwatch tells you when a new version is out.

Refresh Betwatch after installing or reloading the extension. A zero stake leaves the amount for you to enter. Prefill can replace the bookmaker's existing slip. In Firefox, a link opened in a background tab is prefilled when you first view the tab.

## Review and place

Sign in at the bookmaker first. In Betwatch → Account → [Betslip prefill](https://beta.betwatch.com/account/betslip), enable prefill and check your stake for each race type. Opening a slip advances through a recognised Review Bet step and stops before Place Bet or Confirm Bet. Some sites go straight to Place Bet. On Topbet, Betfred South Africa, Hollywoodbets, Lucky Fish, World Sports Betting, LiveScore Bet and Virgin Bet, that one press places the bet.

Optional: enable **Auto-confirm bets in this browser**. This applies to both price clicks with quick fill and Open betslip in price history, for this user and browser only. Companion then presses Place Bet and the Confirm Bet or Submit that follows, on every supported bookmaker. Check the bookmaker for a receipt before trying again.

Companion presses nothing if the price moved from the one you clicked, the stake is zero, or the runner, race, product, stake or total on the slip does not match. It checks what the confirm screen shows again before Confirm, and stops there if the site flags a price change or an error. Clicking, typing or leaving the tab also stops it. If only Place was pressed, the overlay says so: either the site places in one press (Quick Bet, 1-Click) or its confirm screen did not match.

**No signed-in account has been tested.** Both presses were checked on live races while logged out, with every press blocked before the site saw it. Confirm screens appear only to signed-in users, so those checks follow each site's own scripts and are tested against saved slips.

## Install for development

```sh
pnpm install --frozen-lockfile
pnpm build
```

In Chrome, open `chrome://extensions`, enable Developer mode, select **Load unpacked**, and choose `.output/chrome-mv3`.

In Firefox 140 or later, run `pnpm build:firefox`, open `about:debugging#/runtime/this-firefox`, select **Load Temporary Add-on**, and choose `.output/firefox-mv3/manifest.json`. Firefox removes it on restart; a permanent install needs a build signed by Mozilla.

## Browser coverage

The [registry](src/adapters/registry.ts) drives both browser permissions and the list of supported sites sent to Betwatch. The [host list](src/utils/hosts.ts) groups brands using the same racing app. Shared app support does not mean every brand has been tested individually.

Prefill was last checked on live races in December 2026, for fixed WIN and PLACE at desktop width and on a sample at phone width.

- Betfair is the Exchange, Back prices only. PLACE uses the "To Be Placed" market.
- LiveScore Bet, Virgin Bet and Spreadex fill WIN only.
- Hollywoodbets and Lucky Fish need a window at least 1280 pixels wide, World Sports Betting 1200, Topbet and Betfred South Africa 900.
- PuntSport could not be checked again because it blocked the test machine.

Many UK sites only open in the UK, so they could not be built or tested: Sky Bet, Paddy Power, William Hill, Coral, Ladbrokes UK and others. Bet365 is not supported either: its race card stays empty in the test browser.

TABtouch takes whole dollars only. PlayWest sends a new browser to its shop on the first visit, and BetRight sometimes shows no runners on a first visit; open the race again. HavaBet had no race links to check. Bookmakers change their sites often, so please open an issue if a slip stops filling.

## Development, checks, and packaging

```sh
pnpm exec playwright install chromium firefox # once, for the tests
pnpm dev
pnpm test
pnpm compile
pnpm build
pnpm zip
pnpm zip:firefox
```

Tests run in headless Chromium and Firefox because the adapters depend on real layout, visibility and focus. Add `--browser=chromium` to `pnpm test` for one browser.

`pnpm zip` creates the Chrome archive in `.output/`. `pnpm zip:firefox` creates the addons.mozilla.org upload and the source archive its reviewers need.

## Releasing

Companion is distributed from Betwatch, not a browser store.

1. Bump `version` in `package.json`, add its notes to [CHANGELOG.md](CHANGELOG.md), then run `pnpm zip`.
2. Maintainers publish the zip, and the signed Firefox `.xpi` if there is one, to the install page.

That updates the download on the install page. The extension puts its version on the Betwatch page, so Betwatch can tell anyone with an older copy to update; the extension does not check for updates itself. Firefox updates itself from `companion/updates.json`.

## Firefox signing and browser stores

Firefox goes to Mozilla as an unlisted add-on, signed for self-distribution. Add the repository secrets `WEB_EXT_API_KEY` and `WEB_EXT_API_SECRET` from [Mozilla's key page](https://addons.mozilla.org/developers/addon/api/key/), then run the **Sign Firefox** workflow. It uploads the source archive and the reviewer notes in `store/mozilla.json`, and keeps the signed `.xpi` as an artifact. Mozilla accepts each version once.

Chrome Web Store [bans extensions that facilitate online gambling on other sites](https://developer.chrome.com/docs/webstore/troubleshooting), including unlisted ones. [Edge Add-ons](https://learn.microsoft.com/en-us/legal/microsoft-edge/extensions/developer-policies) has the same rule.

To reproduce the Firefox package from the source archive, use Node 22 and pnpm 12.30.1:

```sh
pnpm install --frozen-lockfile
pnpm build:firefox
```

The result is in `.output/firefox-mv3`.

## Safety boundary

The URL carries prefill details only. Auto-confirm requires a trusted Betwatch click and a one-use grant for the exact new tab and URL, valid for 30 seconds. Only a redirect that adds or drops `www.`, or Betfair's short link opening the page of the same market, is allowed. Before Place, Companion checks the runner, race, product, price, stake and total on the slip. Before Confirm, it checks every one of those that the confirm screen shows. It presses Place and Confirm at most once each. It stores nothing, sends no data to Betwatch and never handles credentials. The only request it causes is loading the runner's silk image from Betwatch. It never accepts price changes, retries, or treats a button click as a receipt.

## Licence

Copyright © 2026 Betwatch Pty Ltd. All rights reserved. The source is public so anyone can check what Companion does; it is not open source. You may read it and build it privately to check it. Anything else needs permission: see [LICENSE](LICENSE).
