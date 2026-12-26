import { playwright } from '@vitest/browser-playwright';
import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    // Adapters depend on layout, visibility and focus, so test them in the browsers we ship to.
    browser: {
      enabled: true,
      headless: true,
      viewport: { width: 1440, height: 900 },
      provider: playwright(),
      instances: [{ browser: 'chromium' }, { browser: 'firefox' }],
    },
  },
});
