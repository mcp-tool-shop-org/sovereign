/**
 * Sovereign · property-based fuzz tests (fast-check)
 *
 * Exercises core CLI parsing, deterministic simulation engine, track-source
 * classification, and live HTML save/load payload validation under
 * deterministic fast-check seeds (numRuns >= 100 per property).
 */

import test from 'node:test';
import assert from 'node:assert/strict';
import fc from 'fast-check';
import { parseCliArgs, KNOWN_FLAGS } from '../bin/cli-args.js';
import {
  runBatchGame,
  runDiagnosisGame,
  classifyTrackSource,
  PROFILES,
} from '../tools/diagnosis/sim.mjs';

const FUZZ_SEED = 20261208;
const VALID_PROFILES = Object.keys(PROFILES);
const PROTO_POISON = ['__proto__', 'constructor', 'toString', 'valueOf', 'hasOwnProperty'];

test('fuzz: CLI parseCliArgs handles arbitrary argv without throwing or prototype pollution', () => {
  const argArb = fc.oneof(
    fc.constantFrom(...KNOWN_FLAGS, ...PROTO_POISON, '--unknown', '-x', '--', ''),
    fc.string({ minLength: 0, maxLength: 32 }),
  );

  fc.assert(
    fc.property(fc.array(argArb, { maxLength: 16 }), (argv) => {
      const res = parseCliArgs(argv);
      assert.equal(typeof res.ok, 'boolean');
      assert.equal(typeof res.quiet, 'boolean');
      assert.equal(typeof res.debug, 'boolean');

      const hasHelp = argv.includes('--help') || argv.includes('-h');
      const hasVer = argv.includes('--version') || argv.includes('-v');
      const firstUnknown = argv.find((a) => a.startsWith('-') && !KNOWN_FLAGS.has(a));

      if (hasHelp) {
        assert.equal(res.ok, true);
        assert.equal(res.action, 'help');
      } else if (hasVer) {
        assert.equal(res.ok, true);
        assert.equal(res.action, 'version');
      } else if (firstUnknown !== undefined) {
        assert.equal(res.ok, false);
        assert.equal(res.exitCode, 1);
        assert.equal(res.error?.code, 'E_UNKNOWN_FLAG');
      } else {
        assert.equal(res.ok, true);
        assert.ok(['path', 'open'].includes(res.action));
        assert.ok(['game', 'print', 'start'].includes(res.targetKey));
      }

      assert.equal(({}).polluted, undefined);
    }),
    { seed: FUZZ_SEED, numRuns: 250 },
  );
});

test('fuzz: sim.mjs runDiagnosisGame is deterministic and respects track/score bounds across seeds and triplets', () => {
  const tripletArb = fc.tuple(
    fc.constantFrom(...VALID_PROFILES),
    fc.constantFrom(...VALID_PROFILES),
    fc.constantFrom(...VALID_PROFILES),
  );

  fc.assert(
    fc.property(
      fc.integer({ min: -0x80000000, max: 0x7fffffff }),
      tripletArb,
      fc.boolean(),
      (seed, triplet, charter) => {
        const a = runDiagnosisGame(seed, triplet, charter);
        const b = runDiagnosisGame(seed, triplet, charter);

        assert.deepEqual(a.scores, b.scores);
        assert.equal(a.winner.slotIndex, b.winner.slotIndex);
        assert.equal(a.totalTurns, b.totalTurns);
        assert.equal(a.lapsReached, b.lapsReached);
        assert.equal(a.finalCapacity, b.finalCapacity);

        assert.equal(a.scores.length, 3);
        for (const score of a.scores) {
          assert.ok(Number.isFinite(score));
        }
        assert.ok(a.lapsReached >= 1);
        assert.ok(a.totalTurns > 0);
        assert.ok(a.finalCapacity >= 0 && a.finalCapacity <= 12);

        for (const key of ['credit', 'resistance', 'capacity']) {
          const tr = a.telemetry.tracks[key];
          assert.ok(tr.min >= 0 && tr.max <= 12 && tr.min <= tr.max);
        }
      },
    ),
    { seed: FUZZ_SEED, numRuns: 100 },
  );
});

test('fuzz: sim.mjs runBatchGame rejects prototype-polluting and invalid profile triplets', () => {
  const badProfileArb = fc.oneof(
    fc.constantFrom(...PROTO_POISON),
    fc.string().filter((s) => !Object.hasOwn(PROFILES, s)),
    fc.constant(null),
    fc.constant(123),
  );

  fc.assert(
    fc.property(
      fc.integer(),
      badProfileArb,
      fc.integer({ min: 0, max: 2 }),
      (seed, badProf, slot) => {
        const triplet = ['human', 'treasury-finance', 'merchant-infrastructure'];
        triplet[slot] = badProf;
        assert.throws(() => runBatchGame(seed, triplet, true), (err) => err instanceof Error);
        assert.equal(({}).polluted, undefined);
      },
    ),
    { seed: FUZZ_SEED, numRuns: 120 },
  );
});

test('fuzz: sim.mjs classifyTrackSource handles arbitrary strings and non-strings safely', () => {
  const reasonArb = fc.oneof(
    fc.string({ maxLength: 80 }),
    fc.constantFrom(null, undefined, 0, 42, {}, [], ...PROTO_POISON),
  );

  fc.assert(
    fc.property(reasonArb, (reason) => {
      const res = classifyTrackSource(reason);
      assert.equal(typeof res, 'object');
      assert.ok(res !== null);
      assert.equal(typeof res.type, 'string');
      assert.equal(typeof res.name, 'string');
    }),
    { seed: FUZZ_SEED, numRuns: 200 },
  );
});

const NODE_MAJOR = Number(process.versions.node.split('.')[0]);
if (NODE_MAJOR >= 20) {
  const { bootGame } = await import('./playability.harness.mjs');

  test('fuzz: live HTML loadFromPayload rejects malformed/prototype-polluting saves without crashing or corrupting state', () => {
    const game = bootGame({ seed: 1 });
    const saveVersion = game.S('SAVE_VERSION');
    const baselineSeed = game.S('STATE.rngSeed');
    const baselineTurn = game.S('STATE.turnIndex');

    const malformedPayloadArb = fc.oneof(
      fc.jsonValue(),
      fc.record({
        version: fc.constant(saveVersion),
        seed: fc.oneof(fc.constant(NaN), fc.constant(Infinity), fc.constant(-Infinity), fc.string(), fc.integer({ min: 1, max: 9999 })),
        roster: fc.oneof(
          fc.constant(null),
          fc.array(fc.oneof(
            fc.constant(null),
            fc.string(),
            fc.record({
              profile: fc.oneof(fc.constantFrom(...PROTO_POISON, 'invalid-profile'), fc.integer()),
              name: fc.oneof(fc.string(), fc.integer()),
            }),
          ), { minLength: 0, maxLength: 4 }),
        ),
        decisionLog: fc.oneof(
          fc.constant(null),
          fc.string(),
          fc.array(fc.oneof(
            fc.constant(null),
            fc.string(),
            fc.record({
              action: fc.oneof(fc.constant(''), fc.constant(123), fc.constantFrom(...PROTO_POISON, 'BOGUS_ACTION', 'END_GAME')),
              params: fc.oneof(
                fc.constant(null),
                fc.constant('bad'),
                fc.constant([1, 2]),
                fc.record({ type: fc.constant('END_GAME'), amount: fc.integer() }),
              ),
            }),
          ), { maxLength: 5 }),
        ),
        finalState: fc.oneof(
          fc.constant(null),
          fc.constant('bad-hash'),
          fc.record({ hash: fc.oneof(fc.string(), fc.integer()) }),
        ),
      }),
    );

    fc.assert(
      fc.property(malformedPayloadArb, (payload) => {
        const res = game.w.loadFromPayload(payload);
        assert.equal(typeof res, 'boolean');
        if (!res) {
          assert.equal(game.S('STATE.rngSeed'), baselineSeed);
          assert.equal(game.S('STATE.turnIndex'), baselineTurn);
        }
        assert.equal(game.S('({}).polluted'), undefined);
        assert.equal(game.S('PROFILES.polluted'), undefined);
      }),
      { seed: FUZZ_SEED, numRuns: 150 },
    );
  });

  test('fuzz: live HTML buildSavePayload + loadFromPayload roundtrips valid seeds cleanly', () => {
    const game = bootGame({ seed: 1 });

    fc.assert(
      fc.property(fc.integer({ min: 1, max: 100000 }), (seed) => {
        game.w.startNewGame(seed);
        const savedJson = JSON.stringify(game.w.buildSavePayload());
        const parsed = JSON.parse(savedJson);
        const ok = game.w.loadFromPayload(parsed);
        assert.equal(ok, true);
        assert.equal(game.S('STATE.rngSeed'), seed);
      }),
      { seed: FUZZ_SEED, numRuns: 100 },
    );
  });
}
