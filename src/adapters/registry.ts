import type { BetslipAdapter } from '../utils/run-adapter';
import { hostPattern, matchesBaseHostname, betaCandidateHostsByFamily } from '../utils/hosts';
import { advAdapter } from './adv';
import { apollotechAdapter } from './apollotech';
import { betcloudAdapter } from './betcloud';
import { betfairAdapter } from './betfair';
import { betgoldAdapter } from './betgold';
import { betmakersAdapter } from './betmakers';
import { betrAdapter } from './betr';
import { betrightAdapter } from './betright';
import { colossalbetAdapter } from './colossalbet';
import { entainAdapter } from './entain';
import { gwcoreAdapter } from './gwcore';
import { hollywoodbetsAdapter } from './hollywoodbets';
import { hotbetAdapter } from './hotbet';
import { livescorebetAdapter } from './livescorebet';
import { palmerbetAdapter } from './palmerbet';
import { picklebetAdapter } from './picklebet';
import { playupAdapter } from './playup';
import { pointsbetAdapter } from './pointsbet';
import { rasAdapter } from './ras';
import { sportsbetAdapter } from './sportsbet';
import { spreadexAdapter } from './spreadex';
import { surgeAdapter } from './surge';
import { tabAdapter } from './tab';
import { tabtouchAdapter } from './tabtouch';
import { unibetAdapter } from './unibet';
import { whitelabelAdapter } from './whitelabel';
import { worldsportsbettingAdapter } from './worldsportsbetting';

export type AdapterDefinition = Readonly<{
  id: string;
  hostnames: readonly string[];
  run: BetslipAdapter;
}>;

const adapterById: Readonly<Record<string, AdapterDefinition>> = {
  adv: {
    id: 'adv',
    hostnames: betaCandidateHostsByFamily.adv,
    run: advAdapter,
  },
  apollotech: {
    id: 'apollotech',
    hostnames: betaCandidateHostsByFamily.apollotech,
    run: apollotechAdapter,
  },
  betcloud: {
    id: 'betcloud',
    hostnames: betaCandidateHostsByFamily.betcloud,
    run: betcloudAdapter,
  },
  betfair: {
    id: 'betfair',
    hostnames: ['betfair.com.au'],
    run: betfairAdapter,
  },
  betgold: {
    id: 'betgold',
    hostnames: betaCandidateHostsByFamily.betgold,
    run: betgoldAdapter,
  },
  betmakers: {
    id: 'betmakers',
    hostnames: betaCandidateHostsByFamily.betmakers,
    run: betmakersAdapter,
  },
  betr: {
    id: 'betr',
    hostnames: ['betr.com.au'],
    run: betrAdapter,
  },
  betright: {
    id: 'betright',
    hostnames: ['betright.com.au'],
    run: betrightAdapter,
  },
  colossalbet: {
    id: 'colossalbet',
    hostnames: ['colossalbet.com.au'],
    run: colossalbetAdapter,
  },
  entain: {
    id: 'entain',
    hostnames: ['ladbrokes.com.au', 'neds.com.au'],
    run: entainAdapter,
  },
  gwcore: {
    id: 'gwcore',
    hostnames: betaCandidateHostsByFamily.gwcore,
    run: gwcoreAdapter,
  },
  hollywoodbets: {
    id: 'hollywoodbets',
    hostnames: betaCandidateHostsByFamily.hollywoodbets,
    run: hollywoodbetsAdapter,
  },
  hotbet: {
    id: 'hotbet',
    hostnames: betaCandidateHostsByFamily.hotbet,
    run: hotbetAdapter,
  },
  livescorebet: {
    id: 'livescorebet',
    hostnames: betaCandidateHostsByFamily.livescorebet,
    run: livescorebetAdapter,
  },
  palmerbet: {
    id: 'palmerbet',
    hostnames: ['palmerbet.com'],
    run: palmerbetAdapter,
  },
  picklebet: {
    id: 'picklebet',
    hostnames: betaCandidateHostsByFamily.picklebet,
    run: picklebetAdapter,
  },
  playup: {
    id: 'playup',
    hostnames: ['nextbet.com.au', 'playup.com.au'],
    run: playupAdapter,
  },
  pointsbet: {
    id: 'pointsbet',
    hostnames: ['pointsbet.com.au'],
    run: pointsbetAdapter,
  },
  ras: {
    id: 'ras',
    hostnames: betaCandidateHostsByFamily.ras,
    run: rasAdapter,
  },
  sportsbet: {
    id: 'sportsbet',
    hostnames: ['sportsbet.com.au'],
    run: sportsbetAdapter,
  },
  spreadex: {
    id: 'spreadex',
    hostnames: ['spreadex.com'],
    run: spreadexAdapter,
  },
  surge: {
    id: 'surge',
    hostnames: betaCandidateHostsByFamily.surge,
    run: surgeAdapter,
  },
  tab: {
    id: 'tab',
    hostnames: ['tab.com.au'],
    run: tabAdapter,
  },
  tabtouch: {
    id: 'tabtouch',
    hostnames: ['tabtouch.com.au'],
    run: tabtouchAdapter,
  },
  unibet: {
    id: 'unibet',
    hostnames: ['unibet.com.au'],
    run: unibetAdapter,
  },
  whitelabel: {
    id: 'whitelabel',
    hostnames: betaCandidateHostsByFamily.whitelabel,
    run: whitelabelAdapter,
  },
  worldsportsbetting: {
    id: 'worldsportsbetting',
    hostnames: ['worldsportsbetting.co.za'],
    run: worldsportsbettingAdapter,
  },
};

export const adapters = Object.values(adapterById);
export const supportedHostnames = adapters.flatMap((adapter) => adapter.hostnames);
export const hostPatterns = supportedHostnames.map(hostPattern);

export function adapterForHostname(hostname: string): AdapterDefinition | undefined {
  return adapters.find((adapter) => adapter.hostnames.some(
    (supported) => matchesBaseHostname(hostname, supported),
  ));
}
