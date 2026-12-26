import { describe, expect, it } from 'vitest';

import { parseBetRequest } from '../bet-request';

const valid = '?bwcProtocol=1&bwcSelection=42&bwcStake=0&bwcBetType=win';

describe('parseBetRequest', () => {
  it('parses exact WIN and PLACE Companion requests', () => {
    expect(parseBetRequest(valid)).toEqual({ selectionNumber: 42, stake: 0, betType: 'WIN' });
    expect(parseBetRequest('?bwcProtocol=1&bwcSelection=7&bwcStake=12&bwcBetType=place'))
      .toEqual({ selectionNumber: 7, stake: 12, betType: 'PLACE' });
    expect(parseBetRequest('?bwcProtocol=1&bwcSelection=7&bwcStake=11.42&bwcBetType=place'))
      .toEqual({ selectionNumber: 7, stake: 11.42, betType: 'PLACE' });
  });


  it.each([
    '?bwcProtocol=1&bwcSelection=42&bwcStake=0&bwcBetType=win&bwcStake=1',
    '?bwcProtocol=1&bwcSelection=42&bwcStake=0&bwcBetType=win&bwcUnknown=yes',
    '?bwcProtocol=1&bwcSelection=42.5&bwcStake=0&bwcBetType=win',
    '?bwcProtocol=1&bwcSelection=-42&bwcStake=0&bwcBetType=win',
    '?bwcProtocol=1&bwcSelection=42x&bwcStake=0&bwcBetType=win',
    '?bwcProtocol=1&bwcSelection=9007199254740992&bwcStake=0&bwcBetType=win',
    '?bwcProtocol=1&bwcSelection=42&bwcStake=0&bwcBetType=plc',
    '?bwcProtocol=1&bwcSelection=42&bwcStake=0&bwcBetType=WIN',
    '?bwcProtocol=1&bwcSelection=42&bwcStake=11.423&bwcBetType=win',
    '?bwcProtocol=1&bwcSelection=42&bwcStake=.42&bwcBetType=win',
    '?bwcProtocol=1&bwcSelection=42&bwcStake=-1&bwcBetType=win',
  ])('rejects malformed or unsafe requests: %s', (search) => {
    expect(parseBetRequest(search)).toBeNull();
  });
});
