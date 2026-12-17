import test from 'node:test';
import assert from 'node:assert/strict';
import * as m from '../src/model.js';

const near = (a, b, e = 1e-6) => assert.ok(Math.abs(a - b) < e, `${a} vs ${b}`);

test('probabilities add up to one', () => {
  m.TRANSITION.forEach((row) => near(row.reduce((a, b) => a + b), 1));
  m.DEMAND.forEach((d) => near(d.reduce((a, x) => a + x[1], 0), 1));
});

test('bagels are conserved and old ones never survive two nights', () => {
  for (let left = 0; left <= 14; left++)
    for (let bake = 0; bake <= 14; bake++)
      for (const d of [1, 2, 4, 5, 7, 9, 11, 13]) {
        const r = m.step(left, bake, d);
        assert.equal(left + bake, r.sold + r.wasted + r.next);
        assert.ok(r.next <= bake);
        assert.equal(r.sold + r.missed, d);
      }
});

// Independent check: expectimax by plain recursion, no tables.
test('dynamic program matches brute force', () => {
  const brute = (day, days, w, left, max) => {
    if (day === days) return 0;
    let best = -Infinity;
    for (let b = 0; b <= max; b++) {
      let ev = 0;
      for (let t = 0; t < 3; t++)
        for (const [d, p] of m.DEMAND[t]) {
          const r = m.step(left, b, d);
          ev += m.TRANSITION[w][t] * p * (r.profit + brute(day + 1, days, t, r.next, max));
        }
      best = Math.max(best, ev);
    }
    return best;
  };
  near(m.solve(2, 14).value, brute(0, 2, 0, 0, 14));
  near(m.solve(3, 8).value, brute(0, 3, 0, 0, 8));
});

test('policy value equals its exact average over every future', () => {
  const { policy, value } = m.solve();
  let total = 0;
  const walk = (future, w, p) => {
    if (future.length === m.DAYS) {
      total += p * m.playPolicy(policy, future).profit;
      return;
    }
    for (let t = 0; t < 3; t++)
      for (const [d, q] of m.DEMAND[t])
        walk([...future, { weather: t, demand: d }], t, p * m.TRANSITION[w][t] * q);
  };
  walk([], m.START_WEATHER, 1);
  near(total, value);
});

test('hindsight is never beaten and its plan earns what it claims', () => {
  const { policy } = m.solve();
  const random = m.rng(7);
  for (let i = 0; i < 2000; i++) {
    const f = m.sampleFuture(random);
    const h = m.hindsight(f.map((x) => x.demand));
    assert.ok(h.profit >= m.playPolicy(policy, f).profit);
    let left = 0, sum = 0;
    h.bakes.forEach((b, d) => { const r = m.step(left, b, f[d].demand); sum += r.profit; left = r.next; });
    assert.equal(sum, h.profit);
  }
});

test('the same seed gives the same game', () => {
  assert.deepEqual(m.sampleFuture(m.rng(42)), m.sampleFuture(m.rng(42)));
});
