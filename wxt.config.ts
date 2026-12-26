import { hostPatterns } from './src/adapters/registry';
import { defineConfig } from 'wxt';

export default defineConfig({
  srcDir: 'src',
  manifestVersion: 3,
  manifest: ({ browser }) => ({
    name: 'Betwatch Companion',
    description: 'Prefill racing singles from Betwatch. Optionally auto-confirm matching bets from Betwatch preferences.',
    permissions: [],
    host_permissions: hostPatterns,
    // The ID is permanent once Mozilla signs it. Firefox 140 is the first with built-in data consent.
    ...(browser === 'firefox' && {
      browser_specific_settings: {
        gecko: {
          id: 'companion@betwatch.com',
          strict_min_version: '140.0',
          // Installed copies keep checking this address, so it must keep working.
          update_url: 'https://beta.betwatch.com/companion/updates.json',
          data_collection_permissions: { required: ['none'] },
        },
      },
    }),
  }),
});
