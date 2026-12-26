// Bookmakers grouped by the racing app they run.
export const betaCandidateHostsByFamily = {
  adv: ['topbet.co.za', 'betfred.co.za'],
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
  betgold: [
    'betgold.com.au', 'allbets.com.au', 'boostbet.com.au', 'goldbet.com.au', 'ultrabet.com.au',
  ],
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
  picklebet: ['picklebet.com'],
  ras: ['grsbet.com.au', 'laserbet.com.au'],
  hollywoodbets: ['hollywoodbets.net', 'luckyfish.co.za'],
  hotbet: ['hotbet.com.au', 'elitebet.com.au'],
  livescorebet: ['livescorebet.com', 'virginbet.com'],
  gwcore: [
    'havabet.com.au', 'vicbet.com', 'betnova.com.au', 'betnow.com.au', 'betraven.com.au', 'dashbet.com.au',
    'midasbet.com.au', 'ninjabet.com.au', 'onlybets.com.au', 'pandabet.com.au', 'puntzone.com.au', 'winnersbet.com.au',
  ],
  direct: [
    'betfair.com.au', 'betr.com.au', 'betright.com.au', 'colossalbet.com.au',
    'ladbrokes.com.au', 'neds.com.au',
    'palmerbet.com', 'playup.com.au', 'nextbet.com.au',
    'pointsbet.com.au', 'sportsbet.com.au', 'spreadex.com', 'tab.com.au',
    'tabtouch.com.au', 'unibet.com.au', 'worldsportsbetting.co.za',
  ],
} as const;

export const betaCandidateHostnames = Object.values(betaCandidateHostsByFamily).flat();

export function hostPattern(hostname: string): string {
  return `https://*.${hostname}/*`;
}

/** The addresses Betwatch links to. Auto-confirm runs nowhere else, such as another subdomain. */
export function isLinkedHostname(hostname: string, baseHostname: string): boolean {
  return [baseHostname, `www.${baseHostname}`, `m.${baseHostname}`].includes(hostname);
}

export function matchesBaseHostname(hostname: string, baseHostname: string): boolean {
  const normalized = hostname.toLowerCase().replace(/\.$/, '');
  return normalized === baseHostname || normalized.endsWith(`.${baseHostname}`);
}
