import test from 'node:test';
import assert from 'node:assert/strict';
import {
  PEG_TYPES,
  RELICS,
  ORB_TYPES,
  BOSS_TRIBULATIONS,
  FOUNDRY_TABLES,
  DIFFICULTY_STAKES,
  ACHIEVEMENTS,
  FOUNDRY_EVENTS
} from '../src/core/catalog.js';
import {
  UI_STRINGS,
  VI_CATALOG_TRANSLATIONS,
  GUIDE_SECTIONS,
  TUTORIAL_STEPS,
  t,
  localizeGateLabel,
  localizeEvent
} from '../src/core/i18n.js';
import { createNewRun, buildShareableReceipt } from '../src/core/runState.js';

test('UI_STRINGS has 100% key parity between en and vi', () => {
  const enKeys = Object.keys(UI_STRINGS.en).sort();
  const viKeys = Object.keys(UI_STRINGS.vi).sort();
  assert.deepEqual(viKeys, enKeys);
  assert.equal(t('vi', 'btnDropOrb'), 'THẢ BÓNG');
  assert.equal(t('en', 'btnDropOrb'), 'DROP ORB');
});

test('VI_CATALOG_TRANSLATIONS covers every peg, relic, orb, boss, table, stake, gate, achievement, and event', () => {
  for (const id of Object.keys(PEG_TYPES)) {
    assert.ok(VI_CATALOG_TRANSLATIONS.pegs[id]?.name, `Missing VI peg name: ${id}`);
    assert.ok(VI_CATALOG_TRANSLATIONS.pegs[id]?.summary, `Missing VI peg summary: ${id}`);
    assert.ok(VI_CATALOG_TRANSLATIONS.pegs[id]?.detail, `Missing VI peg detail: ${id}`);
  }
  for (const r of RELICS) {
    assert.ok(VI_CATALOG_TRANSLATIONS.relics[r.id]?.name, `Missing VI relic name: ${r.id}`);
    assert.ok(VI_CATALOG_TRANSLATIONS.relics[r.id]?.summary, `Missing VI relic summary: ${r.id}`);
    assert.ok(VI_CATALOG_TRANSLATIONS.relics[r.id]?.detail, `Missing VI relic detail: ${r.id}`);
  }
  for (const id of Object.keys(ORB_TYPES)) {
    assert.ok(VI_CATALOG_TRANSLATIONS.orbs[id]?.name, `Missing VI orb name: ${id}`);
    assert.ok(VI_CATALOG_TRANSLATIONS.orbs[id]?.summary, `Missing VI orb summary: ${id}`);
  }
  for (const b of BOSS_TRIBULATIONS) {
    assert.ok(VI_CATALOG_TRANSLATIONS.bosses[b.id]?.name, `Missing VI boss name: ${b.id}`);
    assert.ok(VI_CATALOG_TRANSLATIONS.bosses[b.id]?.summary, `Missing VI boss summary: ${b.id}`);
  }
  for (const tbl of FOUNDRY_TABLES) {
    assert.ok(VI_CATALOG_TRANSLATIONS.tables[tbl.id]?.name, `Missing VI table name: ${tbl.id}`);
    for (const g of tbl.gates) {
      assert.ok(localizeGateLabel('vi', g.label), `Missing VI gate label: ${g.label}`);
    }
  }
  for (const st of DIFFICULTY_STAKES) {
    assert.ok(VI_CATALOG_TRANSLATIONS.stakes[st.id]?.name, `Missing VI stake name: ${st.id}`);
    assert.ok(VI_CATALOG_TRANSLATIONS.stakes[st.id]?.summary, `Missing VI stake summary: ${st.id}`);
  }
  for (const a of ACHIEVEMENTS) {
    assert.ok(VI_CATALOG_TRANSLATIONS.achievements[a.id]?.name, `Missing VI achievement name: ${a.id}`);
    assert.ok(VI_CATALOG_TRANSLATIONS.achievements[a.id]?.desc, `Missing VI achievement desc: ${a.id}`);
  }
  for (const ev of FOUNDRY_EVENTS) {
    const loc = localizeEvent('vi', ev);
    assert.ok(VI_CATALOG_TRANSLATIONS.events[ev.id]?.name, `Missing VI event name: ${ev.id}`);
    assert.ok(VI_CATALOG_TRANSLATIONS.events[ev.id]?.desc, `Missing VI event desc: ${ev.id}`);
    assert.ok(loc.choiceA && loc.choiceA !== ev.choiceA, `Missing VI event choiceA: ${ev.id}`);
    assert.ok(loc.choiceB && loc.choiceB !== ev.choiceB, `Missing VI event choiceB: ${ev.id}`);
  }
});

test('GUIDE_SECTIONS and TUTORIAL_STEPS match in length and IDs between en and vi', () => {
  assert.equal(GUIDE_SECTIONS.en.length, 4);
  assert.equal(GUIDE_SECTIONS.vi.length, 4);
  assert.equal(TUTORIAL_STEPS.en.length, 5);
  assert.equal(TUTORIAL_STEPS.vi.length, 5);
  assert.deepEqual(
    TUTORIAL_STEPS.vi.map((s) => s.id),
    TUTORIAL_STEPS.en.map((s) => s.id)
  );
});

test('buildShareableReceipt supports both English and Vietnamese', () => {
  const run = createNewRun({ mode: 'standard', tableId: 'standard_mill', stakeId: 'foreman', seed: 'I18NTEST' });
  const enReceipt = buildShareableReceipt(run, 'en');
  const viReceipt = buildShareableReceipt(run, 'vi');
  assert.ok(enReceipt.includes('SECTOR 1-1'));
  assert.ok(enReceipt.includes('The Standard Mill'));
  assert.ok(viReceipt.includes('KHU 1-1'));
  assert.ok(viReceipt.includes('Xưởng Cán Tiêu chuẩn'));
});
