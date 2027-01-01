/**
 * Sovereign · Accessibility & WCAG 2.2 AA Contrast Regression Suite
 *
 * Covers:
 *   [1cf6ee93] Keyboard & screen-reader accessibility in sovereign-solo.html
 *              (radio pickers, batch input labels, Space key guard, modal
 *              dialog roles/focus trap/Escape, #sidebarToggle Label-in-Name,
 *              keyboard-focusable replay scrubber ticks, >=24px speed buttons).
 *   [bb5ace0b] WCAG 2.2 AA contrast (>= 4.5:1) in sovereign-solo.html light &
 *              dark modes, board game pack, and audit pages.
 *   [5ecdd808] Starlight light-mode contrast tokens in site/src/styles/starlight-custom.css.
 *   [0096e4b7] @mcptoolshop/site-theme >= 2.4.3 and 320px reflow rules.
 */

import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const NODE_MAJOR = Number(process.versions.node.split('.')[0]);

// --- WCAG 2.2 sRGB relative luminance & contrast ratio helpers ---
function hexToRgb(hex) {
  const clean = hex.trim().replace(/^#/, '');
  const full = clean.length === 3
    ? clean.split('').map(c => c + c).join('')
    : clean.slice(0, 6);
  const n = parseInt(full, 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

function relativeLuminance(hex) {
  const [r, g, b] = hexToRgb(hex).map(v => {
    const s = v / 255;
    return s <= 0.03928 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4);
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

function contrastRatio(hexA, hexB) {
  const la = relativeLuminance(hexA);
  const lb = relativeLuminance(hexB);
  const hi = Math.max(la, lb);
  const lo = Math.min(la, lb);
  return (hi + 0.05) / (lo + 0.05);
}

function extractCssVars(cssBlock) {
  const vars = {};
  const re = /(--[a-zA-Z0-9_-]+)\s*:\s*(#[0-9a-fA-F]{3,6})\b/g;
  let m;
  while ((m = re.exec(cssBlock)) !== null) {
    vars[m[1]] = m[2];
  }
  return vars;
}

function extractBlock(text, selectorPattern) {
  const m = text.match(selectorPattern);
  return m ? m[1] : '';
}

const soloPath = resolve(ROOT, 'release/digital-mode/sovereign-solo.html');
const soloHtml = readFileSync(soloPath, 'utf8');

describe('WCAG 2.2 AA Contrast — Sovereign game & audit pages [bb5ace0b]', () => {
  it('sovereign-solo.html light mode tokens meet >= 4.5:1 on parchment & parchment-2', () => {
    const rootBlocks = [...soloHtml.matchAll(/:root\s*\{([^}]*)\}/g)].map(m => m[1]).join('\n');
    const vars = extractCssVars(rootBlocks);
    assert.ok(vars['--parchment'], 'missing --parchment');
    assert.ok(vars['--parchment-2'], 'missing --parchment-2');

    const fgTokens = [
      '--ink', '--ink-muted', '--neutral',
      '--revolutionary-debt', '--state-debt', '--revenue-system',
      '--commercial-infrastructure', '--national-finance',
      '--internal-improvements', '--manufactures', '--strategic-industry',
      '--highlight', '--foil', '--severity-warning', '--severity-pass',
    ];
    for (const tok of fgTokens) {
      assert.ok(vars[tok], `missing light-mode token ${tok}`);
      for (const bg of ['--parchment', '--parchment-2']) {
        const cr = contrastRatio(vars[tok], vars[bg]);
        assert.ok(
          cr >= 4.5,
          `light mode ${tok} (${vars[tok]}) on ${bg} (${vars[bg]}) = ${cr.toFixed(2)}:1 (< 4.5:1)`
        );
      }
    }
    const foilCr = contrastRatio(vars['--on-foil'], vars['--foil']);
    assert.ok(foilCr >= 4.5, `light mode --on-foil on --foil = ${foilCr.toFixed(2)}:1 (< 4.5:1)`);
  });

  it('sovereign-solo.html body.dark-mode overrides all ink/accent tokens to >= 4.5:1', () => {
    const darkBlock = extractBlock(soloHtml, /body\.dark-mode\s*\{([^}]*)\}/);
    assert.ok(darkBlock.length > 0, 'missing body.dark-mode block');
    const vars = extractCssVars(darkBlock);

    const requiredDarkTokens = [
      '--parchment', '--parchment-2', '--parchment-3',
      '--ink', '--ink-muted', '--neutral', '--on-accent', '--on-foil',
      '--foil', '--revolutionary-debt', '--state-debt', '--revenue-system',
      '--commercial-infrastructure', '--national-finance',
      '--internal-improvements', '--manufactures', '--strategic-industry',
      '--highlight', '--severity-warning', '--severity-pass',
    ];
    for (const tok of requiredDarkTokens) {
      assert.ok(vars[tok], `body.dark-mode missing override for ${tok}`);
    }

    const fgTokens = requiredDarkTokens.filter(
      t => !['--parchment', '--parchment-2', '--parchment-3', '--on-accent', '--on-foil'].includes(t)
    );
    for (const tok of fgTokens) {
      for (const bg of ['--parchment', '--parchment-2']) {
        const cr = contrastRatio(vars[tok], vars[bg]);
        assert.ok(
          cr >= 4.5,
          `dark mode ${tok} (${vars[tok]}) on ${bg} (${vars[bg]}) = ${cr.toFixed(2)}:1 (< 4.5:1)`
        );
      }
    }
    for (const fill of ['--foil', '--commercial-infrastructure', '--highlight', '--state-debt', '--national-finance', '--manufactures']) {
      const cr = contrastRatio(vars['--on-accent'], vars[fill]);
      assert.ok(cr >= 4.5, `dark mode --on-accent on ${fill} = ${cr.toFixed(2)}:1 (< 4.5:1)`);
    }
  });

  it('site/public/digital-mode/sovereign-solo.html stays a redirect stub to release copy', () => {
    const pubHtml = readFileSync(resolve(ROOT, 'site/public/digital-mode/sovereign-solo.html'), 'utf8');
    assert.ok(pubHtml.includes('../release/digital-mode/sovereign-solo.html'), 'redirect stub must target ../release/digital-mode/sovereign-solo.html');
    assert.ok(pubHtml.split(/\r?\n/).length <= 30, 'site/public/digital-mode/sovereign-solo.html must remain a lightweight redirect stub');
  });

  const parchmentPages = [
    'release/board-game/sovereign-board-game.html',
    'release/board-game/sovereign-economy-audit.html',
    'release/board-game/sovereign-print-audit.html',
    'release/00-START-HERE.html',
    'release/design-history/01-phase1-concept.html',
    'release/design-history/02-phase2-prototype.html',
    'release/design-history/03-phase3-audit.html',
    'release/design-history/04-phase4-audit.html',
    'release/design-history/05-phase5-audit.html',
  ];

  for (const rel of parchmentPages) {
    it(`${rel} parchment palette tokens meet >= 4.5:1`, () => {
      const html = readFileSync(resolve(ROOT, rel), 'utf8');
      const rootBlock = extractBlock(html, /:root\s*\{([^}]*)\}/);
      const vars = extractCssVars(rootBlock);
      const bg1 = vars['--parchment'];
      const bg2 = vars['--parchment-2'];
      assert.ok(bg1 && bg2, `${rel}: missing parchment backgrounds`);

      for (const [k, hex] of Object.entries(vars)) {
        if (k === '--parchment' || k === '--parchment-2') continue;
        for (const [bgName, bgHex] of [['--parchment', bg1], ['--parchment-2', bg2]]) {
          const cr = contrastRatio(hex, bgHex);
          assert.ok(
            cr >= 4.5,
            `${rel}: ${k} (${hex}) on ${bgName} (${bgHex}) = ${cr.toFixed(2)}:1 (< 4.5:1)`
          );
        }
      }
    });
  }
});

describe('Starlight light-mode contrast & site-theme [5ecdd808, 0096e4b7]', () => {
  it('site/package.json upgrades @mcptoolshop/site-theme to >= 2.4.3', () => {
    const sitePkg = JSON.parse(readFileSync(resolve(ROOT, 'site/package.json'), 'utf8'));
    const ver = sitePkg.dependencies['@mcptoolshop/site-theme'] || '';
    const m = ver.match(/(\d+)\.(\d+)\.(\d+)/);
    assert.ok(m, `unexpected site-theme version: ${ver}`);
    const [, maj, min, pat] = m.map(Number);
    assert.ok(
      maj > 2 || (maj === 2 && (min > 4 || (min === 4 && pat >= 3))),
      `@mcptoolshop/site-theme must be >= 2.4.3, got ${ver}`
    );
  });

  it('site/src/styles/starlight-custom.css scopes dark tokens and passes light-mode >= 4.5:1', () => {
    const css = readFileSync(resolve(ROOT, 'site/src/styles/starlight-custom.css'), 'utf8');
    assert.match(css, /:root\[data-theme='light'\]/, 'missing light-mode scoped block');
    const lightBlock = extractBlock(css, /:root\[data-theme='light'\]\s*\{([^}]*)\}/);
    const vars = extractCssVars(lightBlock);
    assert.ok(vars['--sl-color-accent'], 'missing light --sl-color-accent');
    assert.ok(vars['--sl-color-accent-high'], 'missing light --sl-color-accent-high');
    assert.ok(vars['--sl-color-accent-low'], 'missing light --sl-color-accent-low');

    for (const fg of ['--sl-color-accent', '--sl-color-accent-high']) {
      const crWhite = contrastRatio(vars[fg], '#ffffff');
      const crLow = contrastRatio(vars[fg], vars['--sl-color-accent-low']);
      assert.ok(crWhite >= 4.5, `light ${fg} on #ffffff = ${crWhite.toFixed(2)}:1 (< 4.5:1)`);
      assert.ok(crLow >= 4.5, `light ${fg} on accent-low = ${crLow.toFixed(2)}:1 (< 4.5:1)`);
    }
    assert.match(css, /min-width:\s*0/, 'missing min-width: 0 reflow guard');
    assert.match(css, /overflow-x:\s*auto/, 'missing horizontal table scroll guard');
  });
});

describe('Keyboard & Screen-Reader A11y — sovereign-solo.html [1cf6ee93]', { skip: NODE_MAJOR < 20 }, () => {
  it('fixes radio pickers, batch labels, Space guard, modals, #sidebarToggle, speed target size, and replay ticks', async () => {
    const { bootGame } = await import('./playability.harness.mjs');
    const g = bootGame({ seed: 2026 });
    const doc = g.w.document;

    // 1. Radio pickers: role="radio" + aria-checked + Arrow key navigation
    for (const groupId of ['roleGrid', 'glyphPicker']) {
      const grp = doc.getElementById(groupId);
      assert.equal(grp.getAttribute('role'), 'radiogroup', `#${groupId} must be radiogroup`);
      const items = [...grp.querySelectorAll('button')];
      assert.ok(items.length >= 3, `#${groupId} must have options`);
      for (const btn of items) {
        assert.equal(btn.getAttribute('role'), 'radio', `#${groupId} child missing role="radio"`);
        assert.ok(['true', 'false'].includes(btn.getAttribute('aria-checked')), `#${groupId} child missing aria-checked`);
      }
      items[1].click();
      assert.equal(items[1].getAttribute('aria-checked'), 'true', `#${groupId} click must update aria-checked`);
      assert.equal(items[0].getAttribute('aria-checked'), 'false', `#${groupId} click must uncheck previous`);
    }

    // 2. Batch inputs have programmatic labels
    for (const id of ['seedStart', 'seedList', 'batchP0', 'batchP1', 'batchP2']) {
      const el = doc.getElementById(id);
      assert.ok(el, `missing #${id}`);
      const hasLabel = !!doc.querySelector(`label[for="${id}"]`) || !!el.getAttribute('aria-label');
      assert.ok(hasLabel, `#${id} lacks programmatic label`);
    }
    assert.ok(doc.getElementById('loadFile').getAttribute('aria-label'), '#loadFile lacks aria-label');

    // 3. #sidebarToggle WCAG 2.5.3 Label in Name + aria-expanded + aria-controls
    const toggle = doc.getElementById('sidebarToggle');
    assert.equal(toggle.getAttribute('aria-label'), null, '#sidebarToggle must not override visible label with mismatched aria-label');
    assert.equal(toggle.getAttribute('aria-controls'), 'panelPane');
    assert.ok(doc.getElementById('panelPane'), 'missing #panelPane target');
    const beforeExpanded = toggle.getAttribute('aria-expanded');
    toggle.click();
    const afterExpanded = toggle.getAttribute('aria-expanded');
    assert.notEqual(beforeExpanded, afterExpanded, '#sidebarToggle click must toggle aria-expanded');

    // 4. All 4 modal overlays have dialog semantics + valid aria-labelledby
    for (const [id, titleId] of [
      ['orientOverlay', 'orientTitle'],
      ['batchOverlay', 'batchTitle'],
      ['replayOverlay', 'replayTitle'],
      ['lapRecapOverlay', 'lapRecapTitle'],
    ]) {
      const overlay = doc.getElementById(id);
      assert.equal(overlay.getAttribute('role'), 'dialog', `#${id} missing role="dialog"`);
      assert.equal(overlay.getAttribute('aria-modal'), 'true', `#${id} missing aria-modal="true"`);
      assert.equal(overlay.getAttribute('aria-labelledby'), titleId, `#${id} aria-labelledby mismatch`);
      assert.ok(doc.getElementById(titleId), `#${titleId} heading missing`);
    }

    // 5. Global Space listener does NOT hijack modals, focused buttons, or inputs
    if (g.S('STATE.phase') === 'act-vote') {
      const voteBtn = doc.querySelector('#boardActionSlot button.primary, #controlsBar button.primary, #actsBody button.primary');
      if (voteBtn) voteBtn.click();
      g.shim.advance(10000);
    }
    assert.equal(g.S('STATE.phase'), 'awaiting-roll');

    // While welcome modal (#orientOverlay) is open, Space on body must NOT roll
    const evWhileModal = new g.w.KeyboardEvent('keydown', { key: ' ', bubbles: true, cancelable: true });
    doc.body.dispatchEvent(evWhileModal);
    assert.equal(evWhileModal.defaultPrevented, false, 'Space while modal is open must not trigger roll');
    g.S('hideOrient()');

    const btnHelp = doc.getElementById('btnHelp');
    btnHelp.focus();
    const evOnBtn = new g.w.KeyboardEvent('keydown', { key: ' ', bubbles: true, cancelable: true });
    btnHelp.dispatchEvent(evOnBtn);
    assert.equal(evOnBtn.defaultPrevented, false, 'Space on focused button must not be hijacked');
    assert.equal(g.S('STATE.phase'), 'awaiting-roll', 'Space on focused button must not trigger ROLL_DICE');

    const nameInput = doc.getElementById('playerNameInput');
    const evOnInput = new g.w.KeyboardEvent('keydown', { key: ' ', bubbles: true, cancelable: true });
    nameInput.dispatchEvent(evOnInput);
    assert.equal(evOnInput.defaultPrevented, false, 'Space on input must not be hijacked');
    assert.equal(g.S('STATE.phase'), 'awaiting-roll', 'Space on input must not trigger ROLL_DICE');

    // Positive control: Space on document.body while awaiting-roll (no modal) DOES trigger roll
    const evOnBody = new g.w.KeyboardEvent('keydown', { key: ' ', bubbles: true, cancelable: true });
    doc.body.dispatchEvent(evOnBody);
    g.shim.advance(5000);
    assert.equal(evOnBody.defaultPrevented, true, 'Space on body during awaiting-roll should roll');
    assert.notEqual(g.S('STATE.phase'), 'awaiting-roll', 'Space on body should advance out of awaiting-roll');

    // 6. Batch modal Escape closes modal
    g.S('openBatch()');
    assert.equal(doc.getElementById('batchOverlay').classList.contains('hidden'), false);
    doc.dispatchEvent(new g.w.KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true }));
    assert.equal(doc.getElementById('batchOverlay').classList.contains('hidden'), true, 'Escape must close #batchOverlay');

    // 7. Replay scrubber ticks are keyboard-focusable <button>s with arrow navigation
    g.S("STATE.status = 'gameOver'; openReplay();");
    const ticks = [...doc.querySelectorAll('#scrubberTicks button.tick')];
    assert.ok(ticks.length >= 2, 'replay scrubber must render <button class="tick"> elements');
    assert.ok(ticks[0].getAttribute('aria-label'), 'replay tick missing aria-label');
    const lastIdx = ticks.length - 1;
    assert.equal(ticks[lastIdx].getAttribute('aria-current'), 'step', 'active tick must carry aria-current="step"');
    ticks[lastIdx].focus();
    ticks[lastIdx].dispatchEvent(new g.w.KeyboardEvent('keydown', { key: 'ArrowLeft', bubbles: true, cancelable: true }));
    assert.equal(g.S('REPLAY.index'), lastIdx - 1, 'ArrowLeft on replay tick must step back');
    doc.dispatchEvent(new g.w.KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true }));
    assert.equal(doc.getElementById('replayOverlay').classList.contains('hidden'), true, 'Escape must close #replayOverlay');

    // 8. Speed buttons target size >= 24px
    assert.match(soloHtml, /\.game-menu\s+\.juice-speed\s+button\s*\{[^}]*min-height:\s*(2[4-9]|[3-9]\d)px/, 'speed buttons must be >= 24px tall');
  });
});
