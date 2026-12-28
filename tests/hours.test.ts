import assert from 'node:assert/strict';
import test from 'node:test';
import { parseClosures, withClosures } from '../src/lib/editor/hours';
import { nextOpenDay, openState, type HoursConfig } from '../src/lib/hours';

const base: HoursConfig = {
  regular: { days: [1, 2, 3, 4, 5], open: '12:40', close: '18:10' },
  periods: [{ from: '2027-01-01', to: '2027-01-31', label: '短縮', open: '13:00' }],
  exceptions: [],
  note: '',
};
const config = withClosures(base, parseClosures([{ from: '2026-12-28', to: '2027-01-05', label: '年末年始' }]));
const at = (value: string) => new Date(`${value}+09:00`);

test('closure covers both end dates and reopens the day after', () => {
  assert.equal(openState(at('2026-12-25T14:00'), config).state, 'open');
  assert.equal(openState(at('2026-12-28T14:00'), config).state, 'closed');
  assert.equal(openState(at('2027-01-05T14:00'), config).state, 'closed');
  assert.equal(openState(at('2027-01-06T14:00'), config).state, 'open');
  assert.equal(nextOpenDay(at('2026-12-28T14:00'), config)?.date, '2027-01-06');
});

test('next open day is found after a long vacation', () => {
  const long = withClosures(base, [{ from: '2027-02-01', to: '2027-04-04', label: '春季休暇' }]);
  assert.equal(nextOpenDay(at('2027-02-01T14:00'), long)?.date, '2027-04-05');
});

test('saving closures keeps the other hours settings', () => {
  assert.deepEqual(withClosures(config, []), base);
});

test('invalid closures are rejected', () => {
  for (const item of [
    { from: '', to: '2027-01-05', label: 'x' },
    { from: '2027-02-30', to: '2027-03-01', label: 'x' },
    { from: '2027-01-05', to: '2026-12-28', label: 'x' },
    { from: '2026-12-28', to: '2027-01-05', label: ' ' },
  ]) assert.throws(() => parseClosures([item]));
});
