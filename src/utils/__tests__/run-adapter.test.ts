import { afterEach, describe, expect, it, vi } from 'vitest';

import { parseBetContext } from '../bet-context';
import { parseBetRequest } from '../bet-request';
import { readPrice, readRunnerName } from '../betslip-result';
import { runAdapter } from '../run-adapter';
import { showStatus } from '../status-overlay';

const valid = '?bwcProtocol=1&bwcSelection=42&bwcStake=5&bwcBetType=win';
const withContext = `${valid}&bwcName=Snapshot%20Sprint&bwcEvent=Orb%20Park%20R1&bwcPrice=3.2`;

function overlay(): HTMLElement | null {
  return document.getElementById('betwatch-companion-next-status');
}

function statusText(): string {
  // Visible text only; the style element is not content.
  return Array.from(overlay()?.shadowRoot?.querySelectorAll('aside') ?? [])
    .map((node) => node.textContent ?? '').join('');
}

afterEach(() => overlay()?.remove());

describe('runAdapter', () => {
  it('does not invoke an adapter for absent or malformed Companion requests', async () => {
    const adapter = vi.fn();
    await runAdapter('test', '?selection=42', adapter);
    await runAdapter('test', '?bwcSelection=42&bwcProtocol=2', adapter);
    expect(adapter).not.toHaveBeenCalled();
    expect(overlay()).toBeNull();
  });

  it('leaves the slip alone when the same link is reloaded or revisited', async () => {
    const adapter = vi.fn();
    const entries = vi.spyOn(performance, 'getEntriesByType');
    for (const type of ['reload', 'back_forward']) {
      entries.mockReturnValue([{ type } as PerformanceNavigationTiming]);
      await runAdapter('test', valid, adapter);
    }
    expect(adapter).not.toHaveBeenCalled();
    expect(overlay()).toBeNull();

    entries.mockReturnValue([{ type: 'navigate' } as PerformanceNavigationTiming]);
    await runAdapter('test', valid, adapter);
    expect(adapter).toHaveBeenCalledOnce();
    entries.mockRestore();
  });

  it('passes parsed requests and contains controlled adapter errors', async () => {
    const adapter = vi.fn().mockRejectedValue(new Error('runner not found'));
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined);

    await runAdapter('test', valid, adapter);

    expect(adapter).toHaveBeenCalledWith({ selectionNumber: 42, stake: 5, betType: 'WIN' });
    expect(overlay()?.dataset.state).toBe('error');
    expect(statusText()).toContain('runner not found');
    expect(warn).toHaveBeenCalledWith('[Betwatch Companion][test] runner not found');
  });

  it('shows the runner, bet and a price that moved since the Betwatch click', async () => {
    await runAdapter('test', withContext, vi.fn().mockResolvedValue({ runnerName: 'Snapshot Sprint', price: 3 }));

    expect(overlay()?.dataset.state).toBe('ready');
    const text = statusText();
    expect(text).toContain('Snapshot Sprint');
    expect(text).toContain('Orb Park R1');
    expect(text).toContain('$5');
    expect(text).toContain('Shortened from 3.2 on Betwatch');
    expect(overlay()?.shadowRoot?.querySelector('.moved')?.getAttribute('data-direction')).toBe('down');
  });

  it('flags a different runner under the requested number instead of reporting ready', async () => {
    await runAdapter('test', withContext, vi.fn().mockResolvedValue({ runnerName: 'Warm Cache', price: 3.2 }));

    expect(overlay()?.dataset.state).toBe('error');
    expect(statusText()).toContain('Not Snapshot Sprint. Check the slip.');
  });

  it('dismisses from the close button, which stays clickable during hover passthrough', async () => {
    showStatus('ready', 'Added to your betslip.');
    const host = overlay()!;
    host.dispatchEvent(Object.assign(new MouseEvent('pointerover', { bubbles: true }), { pointerType: 'mouse' }));
    expect(host.dataset.passthrough).toBe('true');
    expect(host.shadowRoot?.querySelector('img')?.src.startsWith('data:image/png;base64,')).toBe(true);

    host.shadowRoot!.querySelector<HTMLButtonElement>('.close')!.click();
    await expect.poll(overlay).toBeNull();
  });
});

describe('display context', () => {
  it('is optional, display-only, and rejects malformed values without blocking the fill', () => {
    const search = `${valid}&bwcName=%3Cimg%20src%3Dx%3E&bwcPrice=0.5&bwcEvent=${'x'.repeat(81)}`;
    expect(parseBetRequest(search)).toEqual({ selectionNumber: 42, stake: 5, betType: 'WIN' });
    expect(parseBetContext(search)).toEqual({ runnerName: '<img src=x>' });
    expect(parseBetContext(`${valid}&bwcPrice=3.2&bwcPrice=4`)).toEqual({});
    expect(parseBetContext(withContext)).toEqual({ runnerName: 'Snapshot Sprint', eventName: 'Orb Park R1', price: 3.2 });
  });

  it('accepts only Betwatch silk renderer URLs, and rugs instead of silks for greyhounds', () => {
    const id = '6ae54e679ae8de94f8fe227a';
    const silk = (url: string) => parseBetContext(`${valid}&bwcSilk=${encodeURIComponent(url)}`).silkUrl;
    expect(silk(`https://api-beta.betwatch.com/racing/selections/${id}/silk`)).toBe(`https://api-beta.betwatch.com/racing/selections/${id}/silk`);
    expect(silk(`https://api.betwatch.com.evil.example/racing/selections/${id}/silk`)).toBeUndefined();
    expect(silk(`http://api.betwatch.com/racing/selections/${id}/silk`)).toBeUndefined();
    expect(silk(`https://api.betwatch.com/racing/selections/${id}/silk?track=1`)).toBeUndefined();
    expect(silk(`https://beta.betwatch.com/api/racing/selections/${id}/silk`)).toBe(`https://beta.betwatch.com/api/racing/selections/${id}/silk`);
    expect(silk(`https://beta.betwatch.com/api/v2/racing/selections/${id}/silk`)).toBeUndefined();
    expect(silk('https://api.betwatch.com/avatar.png')).toBeUndefined();
    expect(parseBetContext(`${valid}&bwcRug=eu&bwcSilk=${encodeURIComponent(`https://api.betwatch.com/racing/selections/${id}/silk`)}`))
      .toEqual({ rug: 'eu' });
    expect(parseBetContext(`${valid}&bwcRug=nz`)).toEqual({});
  });

  it('reads bookmaker price and runner text', () => {
    expect(readPrice('$3.20 ▲')).toBe(3.2);
    expect(readPrice('SUS')).toBeUndefined();
    expect(readRunnerName('7. Example Runner (4)')).toBe('Example Runner');
    expect(readRunnerName('  12 Big Name ')).toBe('Big Name');
  });
});
