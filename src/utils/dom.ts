export type QueryRoot = Document | Element;

export function queryXPath(xpath: string, root: QueryRoot = document): Element | null {
  return document.evaluate(
    xpath,
    root,
    null,
    XPathResult.FIRST_ORDERED_NODE_TYPE,
    null,
  ).singleNodeValue as Element | null;
}

export function queryXPathAll(xpath: string, root: QueryRoot = document): Element[] {
  const result = document.evaluate(
    xpath,
    root,
    null,
    XPathResult.ORDERED_NODE_SNAPSHOT_TYPE,
    null,
  );
  return Array.from({ length: result.snapshotLength }, (_, index) => result.snapshotItem(index)!)
    .filter((node): node is Element => node instanceof Element);
}

function waitFor(query: () => Element | null, root: QueryRoot, description: string): Promise<Element> {
  const immediate = query();
  if (immediate != null) return Promise.resolve(immediate);

  const { promise, resolve, reject } = Promise.withResolvers<Element>();
  let settled = false;
  const observer = new MutationObserver(() => finish(query()));
  const timeout = window.setTimeout(() => {
    finish(null, new Error(`Element not found within 18000ms: ${description}`));
  }, 18_000);

  function cleanup(): void {
    observer.disconnect();
    window.clearTimeout(timeout);
  }

  function finish(element: Element | null, error?: Error): void {
    // Unrelated mutations arrive first on real pages; keep observing until a match or the timeout.
    if (settled || (element == null && error == null)) return;
    settled = true;
    cleanup();
    if (error != null) reject(error);
    else if (element != null) resolve(element);
  }

  observer.observe(root, { attributes: true, childList: true, subtree: true });
  return promise;
}

export function waitForSelector(selector: string, root: QueryRoot = document): Promise<Element> {
  return waitFor(() => root.querySelector(selector), root, selector);
}

export function waitForXPath(xpath: string, root: QueryRoot = document): Promise<Element> {
  return waitFor(() => queryXPath(xpath, root), root, xpath);
}

export function waitForCondition(
  condition: () => boolean,
  description: string,
  root: QueryRoot = document,
): Promise<void> {
  if (condition()) return Promise.resolve();

  const { promise, resolve, reject } = Promise.withResolvers<void>();
  let settled = false;
  const observer = new MutationObserver(() => finish());
  const timeout = window.setTimeout(() => finish(new Error(`Condition not met within 18000ms: ${description}`)), 18_000);

  function cleanup(): void {
    observer.disconnect();
    window.clearTimeout(timeout);
  }

  function finish(error?: Error): void {
    if (settled) return;
    if (error == null && !condition()) return;
    settled = true;
    cleanup();
    if (error != null) reject(error);
    else resolve();
  }

  observer.observe(root, { attributes: true, childList: true, characterData: true, subtree: true });
  return promise;
}

function nativeValueSetter(input: HTMLInputElement | HTMLTextAreaElement): (value: string) => void {
  const prototype = input instanceof HTMLTextAreaElement
    ? HTMLTextAreaElement.prototype
    : HTMLInputElement.prototype;
  const setter = Object.getOwnPropertyDescriptor(prototype, 'value')?.set;
  if (setter == null) throw new Error('Input has no native value setter');
  return (value) => setter.call(input, value);
}

export function setInputValue(input: HTMLInputElement | HTMLTextAreaElement, value: string): void {
  nativeValueSetter(input)(value);
  input.dispatchEvent(new Event('input', { bubbles: true }));
  input.dispatchEvent(new Event('change', { bubbles: true }));
}

/** Some sites swap to a phone slip we cannot fill, such as one with its own keypad. */
export function requireWidth(pixels: number): void {
  if (window.innerWidth < pixels) throw new Error('Widen this window, then reload to fill the slip');
}

/** Enters a stake that the slip resets while it is still settling, until it holds. Ignores a currency prefix. */
export async function holdStake(selector: string, stake: number): Promise<void> {
  let held = 0;
  for (let attempt = 0; attempt < 30 && held < 4; attempt++) {
    const input = document.querySelector<HTMLInputElement>(selector);
    if (input != null && Number(input.value.replace(/^\D+/, '')) === stake) held++;
    else if (input != null) {
      held = 0;
      input.focus();
      setInputValue(input, String(stake));
    }
    await new Promise((resolve) => window.setTimeout(resolve, 150));
  }
  if (held < 4) throw new Error('Could not set the stake');
}

/** Focuses an input and re-focuses it for ~1s, because slip drawers and expansion panels
 * move focus to their own header or close button as they finish opening. */
export async function holdFocus(input: HTMLElement): Promise<void> {
  // Bounded by time, not by count: Firefox slows these timers to one a second in background tabs.
  const end = performance.now() + 1000;
  while (performance.now() < end) {
    if (document.activeElement !== input) input.focus();
    await new Promise((resolve) => window.setTimeout(resolve, 100));
  }
}
