// Derived from the active beta registry at apps/platform/bookmaker. Candidate
// hosts are not permission grants: only a certified adapter becomes supported.
export const betaCandidateHostsByFamily = {
  apollotech: ['puntsport.com.au'],
  betmakers: [
    'okebet.com.au', 'realbookie.com.au', 'wishbet.com.au', 'picnicbet.com',
    'swiftbet.com.au', 'upcoz.com', 'betlegends.com.au', 'marantellibet.com',
    'premiumbet.com.au', 'betestate.com.au', 'bossbet.com.au', 'playwestbet.com',
    'ponybet.com.au', 'punt123.bet', 'readybet.com.au', 'robwaterhouse.com',
    'baggybet.com', 'betaus.com.au', 'betlocal.com.au', 'betsupreme.com.au',
    'betzooka.com.au', 'crownbet.com.au', 'earlycrow.bet', 'fatbet.com.au',
    'knucklebet.com.au', 'next2go.com.au', 'puntx.com.au', 'upyago.com.au',
    'ballrbet.com', 'betabets.com.au', 'betdash.com.au', 'betfans.com.au',
    'betit.com.au', 'businessbet.com.au', 'capitalbet.com.au', 'clubbet.au',
    'dafabet.com.au', 'donniebet.com.au', 'gamblr.com.au', 'gembet.com.au',
    'mcbet.com.au', 'redbet.com.au', 'riverbet.com.au', 'roosterbet.com.au',
    'stablebet.com.au', 'steakbet.com.au', 'betjoey.com.au', 'betstation.com.au',
    'getthejump.com.au', 'sprintbet.com.au',
  ],
  // Was a Betmakers white-label; now runs its own front end (Oct 2026).
  betgold: ['betgold.com.au'],
  surge: [
    'surge.com.au', 'betdeluxe.com.au', 'betnation.com.au', 'noisy.com.au', 'pulsebet.com.au',
    'bigbet.com.au', 'yesbet.com.au', 'betexpress.com.au', 'mightybet.com.au', 'betjet.com.au',
  ],
  betcloud: [
    'betprofessor.com.au', 'wellbet.com.au', 'bet777.com.au',
    'betgalaxy.com.au', 'chromabet.com.au', 'epicodds.com.au',
    'juicybet.com.au', 'junglebet.com.au', 'titanbet.com.au', 'questbet.com.au',
  ],
  whitelabel: [
    'bearbet.com.au', 'betbuzz.au', 'ripperbet.au', 'betaces.com.au', 'betblitz.com.au',
    'betbunker.com.au', 'betchamps.com.au', 'betdragon.au', 'millennialbet.com.au', 'teambet.com.au',
  ],
  // Launch, app-only or maintenance pages, not browser race cards.
  pending: ['betaroo.com.au', 'betpinnacle.com.au', 'commanderbet.com.au', 'dependabet.com.au', 'xbet.net.au'],
  direct: [
    'betr.com.au', 'betright.com.au', 'bet365.com.au', 'colossalbet.com.au',
    'dabble.com.au', 'hotbet.com.au', 'ladbrokes.com.au', 'neds.com.au',
    'palmerbet.com', 'picklebet.com', 'playup.com.au', 'nextbet.com.au',
    'pointsbet.com.au', 'sportsbet.com.au', 'tab.com.au', 'tab.co.nz',
    'tabtouch.com.au', 'unibet.com.au', 'boombet.com.au', 'havabet.com.au', 'vicbet.com',
  ],
} as const;

export const betaCandidateHostnames = Object.values(betaCandidateHostsByFamily).flat();

export function hostPattern(hostname: string): string {
  return `https://*.${hostname}/*`;
}

export function matchesBaseHostname(hostname: string, baseHostname: string): boolean {
  const normalized = hostname.toLowerCase().replace(/\.$/, '');
  return normalized === baseHostname || normalized.endsWith(`.${baseHostname}`);
}
