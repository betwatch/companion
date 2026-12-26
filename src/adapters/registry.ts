import type { BetslipAdapter } from '../utils/run-adapter';
import { hostPattern, matchesBaseHostname, betaCandidateHostsByFamily } from '../utils/hosts';
import { apollotechAdapter } from './apollotech';
import { betcloudAdapter } from './betcloud';
import { betgoldAdapter } from './betgold';
import { betmakersAdapter } from './betmakers';
import { betrAdapter } from './betr';
import { betrightAdapter } from './betright';
import { colossalbetAdapter } from './colossalbet';
import { entainAdapter } from './entain';
import { gwcoreAdapter } from './gwcore';
import { hotbetAdapter } from './hotbet';
import { palmerbetAdapter } from './palmerbet';
import { playupAdapter } from './playup';
import { pointsbetAdapter } from './pointsbet';
import { sportsbetAdapter } from './sportsbet';
import { surgeAdapter } from './surge';
import { tabAdapter } from './tab';
import { tabtouchAdapter } from './tabtouch';
import { unibetAdapter } from './unibet';
import { whitelabelAdapter } from './whitelabel';

export type AdapterDefinition = Readonly<{
  id: string;
  hostnames: readonly string[];
  run: BetslipAdapter;
}>;

const adapterById: Readonly<Record<string, AdapterDefinition>> = {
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
    hostnames: ['havabet.com.au', 'vicbet.com'],
    run: gwcoreAdapter,
  },
  hotbet: {
    id: 'hotbet',
    hostnames: ['hotbet.com.au'],
    run: hotbetAdapter,
  },
  palmerbet: {
    id: 'palmerbet',
    hostnames: ['palmerbet.com'],
    run: palmerbetAdapter,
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
  sportsbet: {
    id: 'sportsbet',
    hostnames: ['sportsbet.com.au'],
    run: sportsbetAdapter,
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
};

export const adapters = Object.values(adapterById);
export const supportedHostnames = adapters.flatMap((adapter) => adapter.hostnames);
export const hostPatterns = supportedHostnames.map(hostPattern);

export function adapterForHostname(hostname: string): AdapterDefinition | undefined {
  return adapters.find((adapter) => adapter.hostnames.some(
    (supported) => matchesBaseHostname(hostname, supported),
  ));
}
