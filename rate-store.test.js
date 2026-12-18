import test from 'node:test';
import assert from 'node:assert/strict';
import { createRateStore } from './income-check.js';

function setup() {
  let time = Date.UTC(2026, 11, 18), calls = 0, status = 200;
  const data = new Map();
  const storage = () => ({ getItem: key => data.get(key), setItem: (key, value) => data.set(key, value) });
  const request = async () => {
    calls++;
    return { status, ok: status === 200, json: async () => ({
      result: 'success', base_code: 'USD', rates: { USD: 1, RUB: 90, EUR: 0.9 },
      time_last_update_unix: time / 1000
    }) };
  };
  return {
    store: () => createRateStore({ storage, request, now: () => time, lock: task => task() }),
    advance: ms => { time += ms; }, status: n => { status = n; }, calls: () => calls
  };
}

test('one request for all currencies and parallel checks, persisted for a day', async () => {
  const env = setup(), get = env.store();
  const values = await Promise.all([get(), get(), get()]);
  assert.equal(env.calls(), 1);
  assert.equal(values[0].rates.EUR, 0.9);
  await env.store()();
  assert.equal(env.calls(), 1);
  env.advance(86400000);
  await get();
  assert.equal(env.calls(), 2);
});

test('429 cooldown survives reload and retains a usable snapshot', async () => {
  const env = setup(), get = env.store();
  await get();
  env.advance(86400000);
  env.status(429);
  assert.equal((await get()).rates.RUB, 90);
  await env.store()();
  env.advance(29 * 60000);
  await get();
  assert.equal(env.calls(), 2);
  env.advance(60000);
  env.status(200);
  await get();
  assert.equal(env.calls(), 3);
});

test('works without local storage', async () => {
  let calls = 0;
  const get = createRateStore({
    storage: () => { throw Error('denied'); }, lock: task => task(),
    request: async () => {
      calls++;
      return { ok: true, json: async () => ({ result: 'success', base_code: 'USD',
        rates: { USD: 1 }, time_last_update_unix: Date.now() / 1000 }) };
    }
  });
  assert.ok(await get());
  assert.ok(await get());
  assert.equal(calls, 1);
});

test('keeps old rates when the provider is unavailable', async () => {
  const env = setup(), get = env.store();
  await get();
  env.advance(90 * 86400000);
  env.status(503);
  assert.equal((await env.store()()).rates.RUB, 90);
  assert.equal(env.calls(), 2);
});

test('salary calculations accept an old saved rate and retain its date', async () => {
  const { salaryComment } = await import('./income-check.js');
  const date = Date.UTC(2020, 0, 1);
  const result = await salaryComment('90000', 'RUSSIA', async () => ({ rates: { RUB: 90 }, date }));
  assert.equal(result.checked, true);
  assert.equal(result.conversion.date, '2020-01-01');
  assert.match(result.comment, /01\.01\.2020/);
});
