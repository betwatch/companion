import { describe, expect, it, vi } from 'vitest';

import { adapterForHostname, hostPatterns, supportedHostnames } from '../../adapters/registry';
import { betaCandidateHostnames } from '../hosts';
import { installMarker, markerId, markerReadyEvent, protocol } from '../marker';

describe('host registry', () => {
  it('tracks active beta candidates without granting them permission before certification', () => {
    expect(new Set(betaCandidateHostnames).size).toBe(betaCandidateHostnames.length);
    expect(betaCandidateHostnames.filter((host) => !adapterForHostname(host)).sort()).toEqual([
      'bet365.com.au', 'betaroo.com.au', 'betpinnacle.com.au', 'boombet.com.au', 'commanderbet.com.au',
      'dabble.com.au', 'dependabet.com.au', 'picklebet.com', 'tab.co.nz', 'xbet.net.au',
    ]);
    expect(betaCandidateHostnames).toContain('dabble.com.au');
    expect(betaCandidateHostnames).toContain('hotbet.com.au');
    expect(betaCandidateHostnames).toContain('palmerbet.com');
    expect(betaCandidateHostnames).toContain('tab.co.nz');
  });

  it('derives supported HTTPS patterns from registered adapters only', () => {
    expect(new Set(supportedHostnames).size).toBe(supportedHostnames.length);
    expect(betaCandidateHostnames).toEqual(expect.arrayContaining(supportedHostnames));
    for (const hostname of ['palmerbet.com', 'colossalbet.com.au', 'hotbet.com.au', 'tabtouch.com.au', 'unibet.com.au', 'betr.com.au', 'playup.com.au', 'nextbet.com.au', 'havabet.com.au', 'vicbet.com']) {
      expect(supportedHostnames).toContain(hostname);
    }
    expect(supportedHostnames).toContain('betright.com.au');
    expect(supportedHostnames).toContain('pointsbet.com.au');
    expect(supportedHostnames).toContain('surge.com.au');
    expect(supportedHostnames).toContain('wellbet.com.au');
    expect(supportedHostnames).toContain('bearbet.com.au');
    expect(supportedHostnames).toContain('betlegends.com.au');
    expect(supportedHostnames).toContain('neds.com.au');
    expect(supportedHostnames).toContain('sportsbet.com.au');
    expect(supportedHostnames).toContain('tab.com.au');
    expect(hostPatterns).toEqual(supportedHostnames.map((hostname) => `https://*.${hostname}/*`));
  });

  it('accepts exact hosts and subdomains but rejects lookalikes', () => {
    expect(adapterForHostname('sportsbet.com.au')?.id).toBe('sportsbet');
    expect(adapterForHostname('www.sportsbet.com.au')?.id).toBe('sportsbet');
    expect(adapterForHostname('sportsbet.com.au.evil.example')).toBeUndefined();
    expect(adapterForHostname('notsportsbet.com.au')).toBeUndefined();
    expect(adapterForHostname('betgold.com.au')?.id).toBe('betgold');
    expect(adapterForHostname('readybet.com.au')?.id).toBe('betmakers');
    expect(adapterForHostname('earlycrow.bet')?.id).toBe('betmakers');
    expect(adapterForHostname('clubbet.au')?.id).toBe('betmakers');
    expect(adapterForHostname('www.bigbet.com.au')?.id).toBe('surge');
    expect(adapterForHostname('www.betaces.com.au')?.id).toBe('whitelabel');
    expect(adapterForHostname('www.puntsport.com.au')?.id).toBe('apollotech');
  });
});

describe('Companion marker', () => {
  it('installs exactly one hidden marker and dispatches a document event', () => {
    const event = vi.fn();
    document.addEventListener(markerReadyEvent, event);

    installMarker();
    installMarker();

    const marker = document.getElementById(markerId);
    expect(marker).not.toBeNull();
    expect(document.querySelectorAll(`#${markerId}`)).toHaveLength(1);
    expect(marker?.hidden).toBe(true);
    expect(marker?.dataset.protocol).toBe(protocol);
    expect(marker?.dataset.version).toMatch(/^\d+\.\d+\.\d+$/);
    expect(JSON.parse(marker?.dataset.supportedHostnames ?? '[]')).toEqual(supportedHostnames);
    expect(event).toHaveBeenCalledTimes(2);
  });
});
