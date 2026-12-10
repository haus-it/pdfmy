// Copyright (c) 2026 Mentor GmbH, Paderborn (https://mentor-group.de) – PDFMy, https://pdfmy.de
// SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0
// Fristenrechner (js/fristen.js): Monatsende, Wochenende, landesweite Feiertage, Bekanntgabe nach der Vier-Tage-Regel, Vorfrist
const test = require('node:test');
const assert = require('node:assert/strict');
const F = require('../js/fristen.js');
const ende = o => F.berechne(o).ende;

test('Monatsfrist endet am Monatsletzten, Samstag → Montag', () => {
  assert.equal(ende({ art: 'berufung', datum: '2026-01-30', land: 'NW' }), '2026-03-02');   // 28.2.2026 ist Samstag
});
test('Wochenfrist endet am gleichen Wochentag', () => {
  assert.equal(ende({ art: 'vu', datum: '2026-11-02', land: 'NW' }), '2026-11-16');
  assert.equal(ende({ art: 'kschg', datum: '2026-11-02', land: 'NW' }), '2026-11-23');
});
test('Feiertag am Ort des Gerichts verschiebt das Fristende', () => {
  assert.equal(ende({ art: 'berufung', datum: '2027-10-01', land: 'NW' }), '2027-11-02');   // Allerheiligen in NRW
  assert.equal(ende({ art: 'berufung', datum: '2027-10-01', land: 'BE' }), '2027-11-01');   // in Berlin kein Feiertag
  assert.equal(ende({ art: 'berufungbegr', datum: '2028-08-31', land: 'NI' }), '2028-11-01');   // Reformationstag in Niedersachsen
  assert.equal(ende({ art: 'berufungbegr', datum: '2028-08-31', land: 'BW' }), '2028-10-31');
});
test('Steuerbescheid: Bekanntgabe am vierten Tag, Frist und Vorfrist', () => {
  const r = F.berechne({ art: 'einspruchao', datum: '2026-11-02', land: 'NW', weg: 'post', vorfrist: 7 });
  assert.equal(r.beginn, '2026-11-06'); assert.equal(r.ende, '2026-12-07'); assert.equal(r.vorfrist, '2026-11-30');
});
test('Bekanntgabe am Sonntag verschiebt sich auf Montag (BFH IX R 68/98)', () => {
  const r = F.berechne({ art: 'einspruchao', datum: '2026-12-30', land: 'NW', weg: 'post' });
  assert.equal(r.beginn, '2027-01-04'); assert.equal(r.ende, '2027-02-04');
});
test('Zustellungsdatum bekannt: keine Vier-Tage-Regel', () => {
  assert.equal(F.berechne({ art: 'einspruchao', datum: '2026-11-02', land: 'NW', weg: 'datum' }).ende, '2026-12-02');
});
test('Vorfrist liegt nie auf Wochenende oder Feiertag, sondern davor', () => {
  const r = F.berechne({ art: 'eigen', n: 3, unit: 'wochen', datum: '2026-11-25', land: 'NW', vorfrist: 7 });   // Ende Mi 16.12., Vorfrist Mi 9.12.
  assert.equal(r.ende, '2026-12-16'); assert.equal(r.vorfrist, '2026-12-09');
  const s = F.berechne({ art: 'eigen', n: 2, unit: 'wochen', datum: '2026-12-21', land: 'NW', vorfrist: 5 });   // Ende Mo 4.1.2027 (Sa 2.1. → Mo), 5 Tage vorher = 30.12.
  assert.equal(s.ende, '2027-01-04'); assert.equal(s.vorfrist, '2026-12-30');
});
test('Feiertage: Buß- und Bettag nur in Sachsen, Frauentag in Berlin', () => {
  assert.equal(F.holidays(2026, 'SN').get('2026-11-18'), 'Buß- und Bettag');
  assert.equal(F.holidays(2026, 'NW').has('2026-11-18'), false);
  assert.equal(F.holidays(2026, 'BE').has('2026-03-08'), true);
  assert.equal(F.holidays(2026, '').get('2026-04-03'), 'Karfreitag');   // Ostern 5.4.2026
});
test('Ungültige Eingaben ergeben null', () => {
  assert.equal(F.berechne({ art: 'berufung', datum: '' }), null);
  assert.equal(F.berechne({ art: 'eigen', n: 0, unit: 'wochen', datum: '2026-11-02' }), null);
});
test('Kalenderdatei enthält Fristablauf und Vorfrist', () => {
  const r = F.berechne({ art: 'einspruchao', datum: '2026-11-02', land: 'NW', weg: 'post', vorfrist: 7 });
  const t = F.ics(r, 'Einspruch Steuerbescheid');
  assert.match(t, /DTSTART;VALUE=DATE:20261207/); assert.match(t, /DTSTART;VALUE=DATE:20261130/); assert.match(t, /FRISTABLAUF/);
});

test('Sozial- und Arbeitsrecht, Mahnbescheid (app-v388)', () => {
  const F = require('../js/fristen.js');
  const w = F.berechne({ art: 'sggwiderspruch', datum: '2026-12-10', land: 'NW', weg: 'post' });
  assert.equal(w.beginn, '2026-12-14'); assert.equal(w.ende, '2027-01-14'); assert.match(w.schritte[0], /§ 37 Abs. 2 SGB X/);
  assert.equal(F.berechne({ art: 'sggklage', datum: '2026-12-10', land: 'NW', weg: 'post' }).ende, '2027-01-14');
  assert.equal(F.berechne({ art: 'mahnbescheid', datum: '2026-12-10', land: 'NW' }).ende, '2026-12-24');
  assert.equal(F.berechne({ art: 'arbgberufung', datum: '2026-12-10', land: 'NW' }).ende, '2027-01-11');   // 10.1.2027 ist ein Sonntag
  assert.ok(F.artenFuer('NW').some(a => a.grp === 'Sozialrecht'));
});

test('Schweiz: Kanton wählbar, kantonale Feiertage verschieben das Fristende (app-v388)', () => {
  assert.equal(F.KANTONE.length, 26);
  assert.equal(F.staat('CH-ZH'), 'CH'); assert.equal(F.staat('BE'), 'DE'); assert.equal(F.staat('CH-BE'), 'CH');
  assert.ok(F.artenFuer('CH-ZH').some(a => a.id === 'ch_berufung'));
  assert.ok(!F.artenFuer('CH-ZH').some(a => a.id === 'berufung'));
  // 16.3.2027 + 10 Tage = Karfreitag 26.3.2027
  assert.equal(ende({ art: 'ch_summarisch', datum: '2027-03-16', land: 'CH' }), '2027-03-26');      // ohne Kanton: nur gemeinsame Feiertage
  assert.equal(ende({ art: 'ch_summarisch', datum: '2027-03-16', land: 'CH-ZH' }), '2027-03-30');   // Karfreitag, Wochenende, Ostermontag
  assert.equal(ende({ art: 'ch_summarisch', datum: '2027-03-16', land: 'CH-VS' }), '2027-03-26');   // Wallis: kein Karfreitag
  assert.equal(ende({ art: 'ch_summarisch', datum: '2027-03-16', land: 'CH-TI' }), '2027-03-26');   // Tessin: kein Karfreitag
  assert.equal(F.holidays(2026, 'CH').size, 4);
  assert.equal(F.holidays(2026, 'CH-ZH').get('2026-01-02'), 'Berchtoldstag');
  assert.equal(F.holidays(2026, 'CH-ZH').get('2026-12-26'), 'Stephanstag');
  assert.equal(F.holidays(2026, 'CH-GE').get('2026-09-10'), 'Genfer Bettag');
  assert.equal(F.holidays(2026, 'CH-GE').get('2026-12-26'), undefined);
  assert.equal(F.holidays(2026, 'CH-VD').get('2026-09-21'), 'Bettagsmontag');
  assert.equal(F.holidays(2026, 'CH-GL').get('2026-04-02'), 'Näfelser Fahrt');
  assert.equal(F.holidays(2026, 'CH-NE').get('2026-03-01'), 'Jahrestag der Ausrufung der Republik');
  assert.equal(F.holidays(2026, 'CH-LU').get('2026-06-04'), 'Fronleichnam');
  assert.equal(F.holidays(2026, 'CH-ZH').get('2026-06-04'), undefined);
  assert.equal(F.holidays(2026, 'BE').get('2026-03-08'), 'Internationaler Frauentag');   // Berlin bleibt Berlin
  assert.match(F.berechne({ art: 'ch_berufung', datum: '2026-10-01', land: 'CH-ZH' }).hinweise.join(' '), /Kantons Zürich/);
  assert.match(F.berechne({ art: 'ch_berufung', datum: '2026-10-01', land: 'CH' }).hinweise.join(' '), /in allen Kantonen/);
});
test('Schweiz: Fristenstillstand (Art. 145 ZPO) gilt auch mit Kanton (app-v388)', () => {
  const r = F.berechne({ art: 'ch_berufung', datum: '2026-07-10', land: 'CH-BE' });
  assert.equal(r.ende, '2026-09-10');
  assert.ok(r.schritte.some(s => /Fristenstillstand/.test(s)));
  assert.equal(r.ende, F.berechne({ art: 'ch_berufung', datum: '2026-07-10', land: 'CH' }).ende);
});
