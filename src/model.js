// The bagel shop: a five-stage decision problem under uncertainty.
// No page code here, so the same file runs in the browser and in the tests.

export const DAYS = 5;
export const MAX_BAKE = 14; // dozens the oven can make in a day
export const PRICE = 14; // revenue per dozen sold
export const COST = 5; // cost per dozen baked
export const START_WEATHER = 0;

// Weather: 0 clear, 1 snow, 2 storm. Row = yesterday, column = today.
export const TRANSITION = [
  [0.6, 0.3, 0.1],
  [0.3, 0.4, 0.3],
  [0.3, 0.5, 0.2],
];

// Demand in dozens, given today's weather.
export const DEMAND = [
  [[9, 0.25], [11, 0.5], [13, 0.25]],
  [[5, 0.25], [7, 0.5], [9, 0.25]],
  [[1, 0.25], [2, 0.5], [4, 0.25]],
];

// Yesterday's bagels sell first. Those still unsold tonight are thrown out;
// unsold fresh bagels can be sold tomorrow.
export function step(leftover, bake, demand) {
  const oldSold = Math.min(leftover, demand);
  const freshSold = Math.min(bake, demand - oldSold);
  const sold = oldSold + freshSold;
  return {
    sold,
    wasted: leftover - oldSold,
    missed: demand - sold,
    next: bake - freshSold,
    profit: PRICE * sold - COST * bake,
  };
}

// Exact dynamic program. policy[day][yesterday's weather][leftover] = dozens.
export function solve(days = DAYS, maxBake = MAX_BAKE) {
  let future = [0, 1, 2].map(() => new Float64Array(maxBake + 1));
  const policy = [];
  for (let day = days - 1; day >= 0; day--) {
    const value = [0, 1, 2].map(() => new Float64Array(maxBake + 1));
    const choice = [0, 1, 2].map(() => new Uint8Array(maxBake + 1));
    for (let w = 0; w < 3; w++) {
      for (let left = 0; left <= maxBake; left++) {
        let best = -Infinity;
        for (let bake = 0; bake <= maxBake; bake++) {
          let ev = 0;
          for (let today = 0; today < 3; today++) {
            for (const [d, p] of DEMAND[today]) {
              const r = step(left, bake, d);
              ev += TRANSITION[w][today] * p * (r.profit + future[today][r.next]);
            }
          }
          if (ev > best + 1e-9) {
            best = ev;
            choice[w][left] = bake;
          }
        }
        value[w][left] = best;
      }
    }
    policy[day] = choice;
    future = value;
  }
  return { policy, value: future[START_WEATHER][0] };
}

// Best possible plan for one future, if it were known in advance.
export function hindsight(demands, maxBake = MAX_BAKE) {
  let future = new Float64Array(maxBake + 1);
  const plan = [];
  for (let day = demands.length - 1; day >= 0; day--) {
    const value = new Float64Array(maxBake + 1).fill(-Infinity);
    const choice = new Uint8Array(maxBake + 1);
    for (let left = 0; left <= maxBake; left++) {
      for (let bake = 0; bake <= maxBake; bake++) {
        const r = step(left, bake, demands[day]);
        const total = r.profit + future[r.next];
        if (total > value[left]) {
          value[left] = total;
          choice[left] = bake;
        }
      }
    }
    plan[day] = choice;
    future = value;
  }
  let left = 0;
  const bakes = demands.map((d, day) => {
    const bake = plan[day][left];
    left = step(left, bake, d).next;
    return bake;
  });
  return { profit: future[0], bakes };
}

export function rng(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function draw(random, probs) {
  let u = random();
  for (let i = 0; i < probs.length; i++) {
    u -= probs[i];
    if (u < 0) return i;
  }
  return probs.length - 1;
}

// One future: weather and demand for every day.
export function sampleFuture(random, days = DAYS) {
  const future = [];
  let w = START_WEATHER;
  for (let day = 0; day < days; day++) {
    w = draw(random, TRANSITION[w]);
    const k = draw(random, DEMAND[w].map((x) => x[1]));
    future.push({ weather: w, demand: DEMAND[w][k][0] });
  }
  return future;
}

export function playPolicy(policy, future) {
  let left = 0;
  let w = START_WEATHER;
  let profit = 0;
  const bakes = future.map((day, i) => {
    const bake = policy[i][w][left];
    const r = step(left, bake, day.demand);
    profit += r.profit;
    left = r.next;
    w = day.weather;
    return bake;
  });
  return { profit, bakes };
}

export function simulate(policy, n, seed) {
  const random = rng(seed);
  const out = Array.from({ length: n }, () => playPolicy(policy, sampleFuture(random)).profit);
  return out.sort((a, b) => a - b);
}
