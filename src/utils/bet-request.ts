export type BetRequest = Readonly<{
  selectionNumber: number;
  stake: number;
  betType: 'WIN' | 'PLACE';
}>;

const contractKeys: Readonly<Record<string, true>> = {
  bwcProtocol: true,
  bwcSelection: true,
  bwcStake: true,
  bwcBetType: true,
  // Optional display-only context; see bet-context.ts.
  bwcName: true,
  bwcEvent: true,
  bwcPrice: true,
  bwcSilk: true,
  bwcRug: true,
};
const unsignedInteger = /^(?:0|[1-9]\d*)$/;
const positiveInteger = /^[1-9]\d*$/;
const stakeAmount = /^(?:0|[1-9]\d*)(?:\.\d{1,2})?$/;

function singleValue(params: URLSearchParams, key: string): string | null {
  const values = params.getAll(key);
  return values.length === 1 ? values[0] ?? null : null;
}

function toSafeInteger(value: string, pattern: RegExp): number | null {
  if (!pattern.test(value)) return null;
  const number = Number(value);
  return Number.isSafeInteger(number) ? number : null;
}

function toStake(value: string): number | null {
  if (!stakeAmount.test(value)) return null;
  const stake = Number(value);
  return Number.isFinite(stake) && stake >= 0 && stake <= Number.MAX_SAFE_INTEGER / 100
    ? stake
    : null;
}

export function parseBetRequest(search: string): BetRequest | null {
  const params = new URLSearchParams(search);
  if (!params.has('bwcSelection')) return null;

  for (const [key] of params) {
    if (key.startsWith('bwc') && !Object.hasOwn(contractKeys, key)) return null;
  }

  const protocol = singleValue(params, 'bwcProtocol');
  const selection = singleValue(params, 'bwcSelection');
  const stake = singleValue(params, 'bwcStake');
  const betType = singleValue(params, 'bwcBetType');
  if (protocol !== '1' || selection == null || stake == null || betType == null) return null;

  const selectionNumber = toSafeInteger(selection, positiveInteger);
  const stakeNumber = toStake(stake);
  if (selectionNumber == null || stakeNumber == null) return null;

  if (betType !== 'win' && betType !== 'place') return null;
  return { selectionNumber, stake: stakeNumber, betType: betType === 'win' ? 'WIN' : 'PLACE' };
}
