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

    // 8. Speed buttons target size >= 24px and unobstructed inside .game-menu-panel
    assert.match(soloHtml, /\.game-menu\s+\.juice-speed\s+button\s*\{[^}]*min-height:\s*(2[4-9]|[3-9]\d)px/, 'speed buttons must be >= 24px tall');
    const menuPanel = doc.querySelector('.game-menu .game-menu-panel');
    assert.ok(menuPanel, '.game-menu must wrap menu items in .game-menu-panel');
    assert.ok(menuPanel.querySelector('.juice-settings'), '.juice-settings must live inside .game-menu-panel flow');
    assert.doesNotMatch(soloHtml, /\.game-menu\[open\]\s*>\s*button:nth-of-type/, 'must not absolutely stack menu buttons over .juice-settings');
  });
});

describe('Wave GG7 Hardening — DOM XSS, incremental ledger, balance report perf, contrast, and semantic HTML', () => {
  it('[bb5ace0b] removes stacked ledger opacity, translucent tax backgrounds, --rule text colors, and #B07A1F amber', () => {
    assert.doesNotMatch(soloHtml, /\.board-cell\.tax\s*\{\s*background\s*:\s*rgba\(/, 'tax cell must use an opaque background');
    assert.match(soloHtml, /\.board-cell\.tax\s*\{\s*background\s*:\s*#[0-9a-fA-F]{6}/, 'light-mode tax cell must use opaque hex background');
    assert.match(soloHtml, /body\.dark-mode\s+\.board-cell\.tax\s*\{\s*background\s*:\s*#[0-9a-fA-F]{6}/, 'dark-mode tax cell must use opaque hex background');
    assert.doesNotMatch(soloHtml, /body\.decision-active\s+\.ledger-pane\s*\{\s*opacity\s*:\s*0?\.[0-8]/, 'ledger-pane must not lower opacity during decisions');
    assert.doesNotMatch(soloHtml, /body:not\(\.ledger-expanded\)\s+\.ledger\s*\{\s*opacity\s*:\s*0?\.[0-9]/, 'collapsed ledger must not stack reduced opacity');
    assert.doesNotMatch(soloHtml, /\.treasury\s+\.tier-badge\.muted\s*\{[^}]*opacity\s*:\s*0?\.[0-8]/, 'muted tier-badge must use --ink-muted at full opacity');
    assert.doesNotMatch(soloHtml, /\.event-toast\s+\.toast-dismiss\s*\{[^}]*opacity\s*:\s*0?\.[0-8]/, 'toast dismiss button must not lower opacity below 1');
    assert.doesNotMatch(soloHtml, /opacity:\.5">no expand<\/span>/, 'narration no-expand label must use --ink-muted at full opacity');

    const protoHtml = readFileSync(resolve(ROOT, 'release/design-history/02-phase2-prototype.html'), 'utf8');
    assert.doesNotMatch(protoHtml, /opacity:\.6;padding:10px 4px">No entries yet/, 'prototype empty-ledger hint must use --ink-muted at full opacity');

    const printAudit = readFileSync(resolve(ROOT, 'release/board-game/sovereign-print-audit.html'), 'utf8');
    assert.doesNotMatch(printAudit, /color\s*:\s*var\(--rule\)/, 'sovereign-print-audit must not use translucent --rule for text');
    assert.doesNotMatch(printAudit, /background\s*:\s*var\(--rule\)/, 'sovereign-print-audit must not use translucent --rule for badge backgrounds');

    for (const rel of [
      'release/design-history/03-phase3-audit.html',
      'release/design-history/04-phase4-audit.html',
      'release/design-history/05-phase5-audit.html',
    ]) {
      const html = readFileSync(resolve(ROOT, rel), 'utf8');
      assert.doesNotMatch(html, /#B07A1F/i, `${rel} must not use low-contrast #B07A1F amber`);
    }
  });

  it('[16f5bb26] all 18 release HTML pages include <main>, semantic headings/tables/SVGs, and keyboardable prototype controls', () => {
    const releasePages = [
      'release/00-START-HERE.html',
      'release/balance-evidence/sovereign-batch-v0.10-canonical-400.html',
      'release/balance-evidence/sovereign-batch-v0.10-canonical-slot-swap.html',
      'release/balance-evidence/sovereign-batch-v0.10-canonical.html',
      'release/balance-evidence/sovereign-batch-v0.10-mc-mirror.html',
      'release/balance-evidence/sovereign-batch-v0.10-mfg-mirror.html',
      'release/balance-evidence/sovereign-batch-v0.10-summary.html',
      'release/balance-evidence/sovereign-batch-v0.10-tf-mirror.html',
      'release/board-game/sovereign-board-game.html',
      'release/board-game/sovereign-economy-audit.html',
      'release/board-game/sovereign-print-audit.html',
      'release/design-history/01-phase1-concept.html',
      'release/design-history/02-phase2-prototype.html',
      'release/design-history/03-phase3-audit.html',
      'release/design-history/04-phase4-audit.html',
      'release/design-history/05-phase5-audit.html',
      'release/digital-mode/sovereign-solo.html',
      'release/digital-mode/sovereign-v0.10-freeze-audit.html',
    ];
    for (const rel of releasePages) {
      const html = readFileSync(resolve(ROOT, rel), 'utf8');
      assert.match(html, /<main\b/i, `${rel} is missing a <main> landmark`);
    }

    const boardGame = readFileSync(resolve(ROOT, 'release/board-game/sovereign-board-game.html'), 'utf8');
    assert.match(boardGame, /<th scope="row" class="tier">Base<\/th>/, 'property rent table must include <th> header cells');
    assert.match(boardGame, /<thead><tr><th scope="col">Sheets<\/th>/, 'cover TOC table must include <thead><th> headers');
    assert.match(boardGame, /function svgUse\(id\)\s*\{\s*return `<svg aria-hidden="true" focusable="false"/, 'decorative SVGs in board-game must carry aria-hidden="true"');
    assert.doesNotMatch(boardGame, /<h3><span class="num">01<\/span>/, 'rules headings must not skip from h1 to h3');

    const proto = readFileSync(resolve(ROOT, 'release/design-history/02-phase2-prototype.html'), 'utf8');
    assert.match(proto, /<h1 class="title">/, 'prototype page must include an <h1>');
    assert.match(proto, /cell\.setAttribute\('role',\s*'button'\)/, 'prototype board cells must expose button role');
    assert.match(proto, /cell\.setAttribute\('tabindex',\s*'0'\)/, 'prototype board cells must be keyboard focusable');
    assert.match(proto, /<button type="button" class="expand"/, 'prototype expand control must be a native <button>');
  });

  it('[6af63b77, 4dc0da79, ecff71b4] blocks save-import DOM XSS, appends ledger incrementally, and avoids regex/duplicate balance report passes', { skip: NODE_MAJOR < 20 }, async () => {
    const { bootGame } = await import('./playability.harness.mjs');
    const g = bootGame({ seed: 2026 });
    const doc = g.w.document;

    // 1. [6af63b77] Crafted save file with XSS payloads in roster name, role, and glyph
    const payload = g.w.buildSavePayload();
    payload.roster = [
      { profile: 'human', name: '<img src=x onerror="window.__xss=1">', role: '<svg onload="window.__xss=2">', glyph: '<script>window.__xss=3</script>' },
      { profile: 'treasury-finance', name: '<b id="injected-opp">Hamilton</b>', role: 'Treasury / Finance', glyph: '★' },
      { profile: 'merchant-infrastructure', name: 'Morris<img src=x onerror="window.__xss=4">', role: 'Merchant / Infrastructure', glyph: '⚖' },
    ];
    const ok = g.w.loadFromPayload(payload);
    assert.equal(ok, true, 'crafted save should still load safely with escaped output');
    assert.equal(g.w.__xss, undefined, 'XSS payload must not execute');
    assert.equal(doc.querySelector('img[onerror]'), null, 'must not inject <img> elements into DOM');
    assert.equal(doc.getElementById('injected-opp'), null, 'must not inject HTML elements from opponent names');
    assert.equal(g.S('STATE.players[0].glyph'), '§', 'untrusted glyph must fall back to allowlisted sigil');
    assert.doesNotMatch(g.S('STATE.players[0].role'), /<svg/, 'untrusted role must fall back to allowlisted label');

    // Also verify endgame + balanceReportHTML + replay escape player names
    g.S("STATE.status = 'gameOver'; STATE.phase = 'game-over'; STATE.finalScores = STATE.players.map((_, i) => scorePlayer(STATE, i)); renderEndgame(); renderBalanceReport(STATE); openReplay();");
    assert.equal(doc.querySelector('img[onerror]'), null, 'endgame/balance-report/replay must not inject <img>');
    assert.equal(doc.getElementById('injected-opp'), null, 'endgame/balance-report/replay must not inject <b>');
    g.S('closeReplay()');

    // 2. [4dc0da79] Incremental renderLedger preserves existing row DOM nodes on append
    g.w.startNewGame(2026);
    const ledgerRows = doc.getElementById('ledgerRows');
    const initialCount = ledgerRows.children.length;
    assert.ok(initialCount > 0, 'ledger must have initial rows');
    const existingFirstRow = ledgerRows.firstElementChild;
    const existingLastRow = ledgerRows.lastElementChild;
    g.S("STATE.ledger.push({ lap: 1, turn: 99, actor: 'You', event: 'CASH', detail: 'Test +10 TN', cls: 'cash' }); renderLedger();");
    assert.equal(ledgerRows.children.length, initialCount + 1, 'append must add exactly 1 row');
    assert.equal(ledgerRows.children[1], existingFirstRow, 'existing newest row DOM node must be reused, not rebuilt');
    assert.equal(ledgerRows.lastElementChild, existingLastRow, 'existing oldest row DOM node must be reused, not rebuilt');

    // 3. [ecff71b4] computeBalanceReport runs without dynamic RegExp & caches report for downloadBatchJSON
    assert.doesNotMatch(soloHtml, /new RegExp\('\^Rent from/, 'computeBalanceReport must not compile dynamic RegExp in loop');
    assert.match(soloHtml, /g\.report\s*\|\|\s*\(g\.report\s*=\s*computeBalanceReport/, 'batchAggregate and downloadBatchJSON must share cached per-game report');
    const report = g.S(`(() => {
      const s = initialState(2026);
      s.ledger.push({ lap: 1, turn: 1, actor: s.players[0].name, event: 'CASH', detail: 'Upgrade Continental Certificates → Tier I · -100 TN · cash 1400', cls: 'cash' });
      s.ledger.push({ lap: 1, turn: 2, actor: s.players[0].name, event: 'CASH', detail: 'Rent from Hamilton for Continental Certificates · +50 TN · cash 1450', cls: 'cash' });
      s.ledger.push({ lap: 2, turn: 3, actor: s.players[0].name, event: 'CASH', detail: 'Upgrade Continental Certificates → Tier II · -100 TN · cash 1350', cls: 'cash' });
      s.ledger.push({ lap: 2, turn: 4, actor: s.players[0].name, event: 'CASH', detail: 'Rent from Morris for Continental Certificates · +150 TN · cash 1500', cls: 'cash' });
      return computeBalanceReport(s, []);
    })()`);
    assert.equal(report.upgradeROI[0].count, 2);
    assert.equal(report.upgradeROI[0].spend, 200);
    // 50 after 1st upgrade + 150 counted for both 1st and 2nd upgrade = 350
    assert.equal(report.upgradeROI[0].postRent, 350);
  });

  it('[9578f898, 79910939] replay reuses DOM without duplicating ledger and reduce schedules zero timers', { skip: NODE_MAJOR < 20 }, async () => {
    const { bootGame } = await import('./playability.harness.mjs');
    const g = bootGame({ seed: 2026 });
    const doc = g.w.document;

    // 1. [79910939] Running a full batch game via runBatchGame schedules ZERO setTimeout timers
    const timerCounts = g.S(`(() => {
      let scheduled = 0;
      const origSetTimeout = window.setTimeout;
      window.setTimeout = function(fn, ms) { scheduled++; return origSetTimeout(fn, ms); };
      try {
        const r = runBatchGame(2026, ['treasury-finance', 'merchant-infrastructure', 'manufacturer-industry'], true);
        return { scheduled, turns: r.state.turnIndex, logLen: r.decisionLog.length };
      } finally {
        window.setTimeout = origSetTimeout;
      }
    })()`);
    assert.equal(timerCounts.scheduled, 0, 'reduce()/runBatchGame must schedule zero setTimeout timers');
    assert.ok(timerCounts.turns > 0 && timerCounts.logLen > 0, 'batch game must run to completion');
    assert.doesNotMatch(soloHtml, /setTimeout\(\(\)\s*=>\s*\{\s*BATCH_GUARD\s*=\s*false;\s*\},\s*800\)/, 'must not retain 800ms post-batch BATCH_GUARD lockout');

    // 2. [9578f898] Replay stores ledgerLen (not duplicated ledger arrays) and reuses board + scrubber DOM across steps
    const replayInfo = g.S(`(() => {
      const r = runBatchGame(2026, ['treasury-finance', 'merchant-infrastructure', 'manufacturer-industry'], true);
      STATE = r.state;
      STATE.status = 'gameOver';
      DECISION_LOG = r.decisionLog.slice();
      openReplay();
      const firstCell = document.querySelector('#replayBoardGrid .board-cell:not(.empty)');
      const firstTick = document.querySelector('#scrubberTicks button.tick');
      const frameCount = REPLAY.frames.length;
      const hasDuplicatedLedger = REPLAY.frames.some(f => Array.isArray(f.ledger));
      const allHaveLedgerLen = REPLAY.frames.every(f => typeof f.ledgerLen === 'number');
      replayStep(-1);
      const cellReusedBack = document.querySelector('#replayBoardGrid .board-cell:not(.empty)') === firstCell;
      const tickReusedBack = document.querySelector('#scrubberTicks button.tick') === firstTick;
      const ledLenBack = document.querySelectorAll('#replayLedger .row').length;
      const expectedBack = REPLAY.frames[REPLAY.index].ledgerLen;
      replayStep(1);
      const cellReusedFwd = document.querySelector('#replayBoardGrid .board-cell:not(.empty)') === firstCell;
      const tickReusedFwd = document.querySelector('#scrubberTicks button.tick') === firstTick;
      const ledLenFwd = document.querySelectorAll('#replayLedger .row').length;
      const expectedFwd = REPLAY.frames[REPLAY.index].ledgerLen;
      closeReplay();
      return {
        frameCount,
        hasDuplicatedLedger,
        allHaveLedgerLen,
        cellReusedBack,
        tickReusedBack,
        cellReusedFwd,
        tickReusedFwd,
        ledLenBack,
        expectedBack,
        ledLenFwd,
        expectedFwd,
      };
    })()`);
    assert.ok(replayInfo.frameCount >= 3, 'replay must capture multiple turn frames');
    assert.equal(replayInfo.hasDuplicatedLedger, false, 'cloneFrame must not duplicate ledger arrays per frame');
    assert.equal(replayInfo.allHaveLedgerLen, true, 'every replay frame must carry numeric ledgerLen');
    assert.equal(replayInfo.cellReusedBack, true, 'replay board cell DOM must be reused when stepping back');
    assert.equal(replayInfo.tickReusedBack, true, 'replay scrubber tick DOM must be reused when stepping back');
    assert.equal(replayInfo.cellReusedFwd, true, 'replay board cell DOM must be reused when stepping forward');
    assert.equal(replayInfo.tickReusedFwd, true, 'replay scrubber tick DOM must be reused when stepping forward');
    assert.equal(replayInfo.ledLenBack, replayInfo.expectedBack, 'incremental replay ledger row count must match frame.ledgerLen on step back');
    assert.equal(replayInfo.ledLenFwd, replayInfo.expectedFwd, 'incremental replay ledger row count must match frame.ledgerLen on step forward');
  });
});
