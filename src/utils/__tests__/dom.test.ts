import { afterEach, describe, expect, it, vi } from 'vitest';

import { holdFocus, queryXPath, setInputValue, waitForCondition, waitForSelector, waitForXPath } from '../dom';

afterEach(() => {
  document.body.replaceChildren();
  vi.useRealTimers();
});

describe('DOM queries', () => {
  it('resolves immediate CSS and XPath matches', async () => {
    document.body.innerHTML = '<div class="runner" data-runner="42">Runner</div>';

    await expect(waitForSelector('[data-runner="42"]')).resolves.toBe(document.querySelector('.runner'));
    await expect(waitForXPath('//*[@data-runner="42"]')).resolves.toBe(document.querySelector('.runner'));
    expect(queryXPath('//*[@data-runner="42"]')).toBe(document.querySelector('.runner'));
  });

  it('resolves delayed CSS and XPath matches through a MutationObserver', async () => {
    const cssWait = waitForSelector('.delayed');
    const xpathWait = waitForXPath('//*[@data-delayed="yes"]');
    const delayed = document.createElement('button');
    delayed.className = 'delayed';
    delayed.dataset.delayed = 'yes';
    document.body.append(delayed);

    await expect(cssWait).resolves.toBe(delayed);
    await expect(xpathWait).resolves.toBe(delayed);
  });

  it('keeps waiting through unrelated mutations until a match appears', async () => {
    const cssWait = waitForSelector('.late');
    const xpathWait = waitForXPath('//*[@data-late="yes"]');
    document.body.append(document.createElement('span'));
    await new Promise((resolve) => setTimeout(resolve, 0));

    const late = document.createElement('button');
    late.className = 'late';
    late.dataset.late = 'yes';
    document.body.append(late);

    await expect(cssWait).resolves.toBe(late);
    await expect(xpathWait).resolves.toBe(late);
  });

  it('resolves elements that become eligible through attribute changes', async () => {
    const runner = document.createElement('button');
    document.body.append(runner);

    const cssWait = waitForSelector('.ready');
    const xpathWait = waitForXPath('//*[@data-betslip-ready="true"]');
    runner.className = 'ready';
    runner.dataset.betslipReady = 'true';

    await expect(cssWait).resolves.toBe(runner);
    await expect(xpathWait).resolves.toBe(runner);
  });

  it('waits for a changing condition through a MutationObserver', async () => {
    const count = document.createElement('span');
    count.textContent = '1';
    document.body.append(count);

    const wait = waitForCondition(() => count.textContent === '0', 'empty betslip');
    count.textContent = '0';

    await expect(wait).resolves.toBeUndefined();
  });

  it('waits for a condition that becomes true through an attribute change', async () => {
    const betslip = document.createElement('div');
    document.body.append(betslip);

    const wait = waitForCondition(
      () => betslip.dataset.ready === 'true',
      'ready betslip',
    );
    betslip.dataset.ready = 'true';

    await expect(wait).resolves.toBeUndefined();
  });

  it('cleans up after the ten-second timeout', async () => {
    vi.useFakeTimers();
    const wait = waitForSelector('.never');
    const rejected = expect(wait).rejects.toThrow('Element not found within 10000ms: .never');
    await vi.advanceTimersByTimeAsync(10_000);
    await rejected;
  });
});

describe('setInputValue', () => {
  it('uses the native setter and emits bubbling input and change events', () => {
    const input = document.createElement('input');
    const events: string[] = [];
    input.addEventListener('input', () => events.push('input'));
    input.addEventListener('change', () => events.push('change'));

    setInputValue(input, '12');

    expect(input.value).toBe('12');
    expect(events).toEqual(['input', 'change']);
  });
});

describe('holdFocus', () => {
  it('finishes within a few seconds when a background tab slows its timers', async () => {
    const input = document.body.appendChild(document.createElement('input'));
    const original = window.setTimeout;
    const slow = vi.spyOn(window, 'setTimeout').mockImplementation(((run: () => void, ms = 0) => original(run, Math.max(ms, 1000))) as typeof window.setTimeout);
    try {
      const start = performance.now();
      await holdFocus(input);
      expect(performance.now() - start).toBeLessThan(3000);
      expect(document.activeElement).toBe(input);
    } finally {
      slow.mockRestore();
      input.remove();
    }
  });
});
