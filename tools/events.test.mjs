// run: node tools/events.test.mjs — checks how the year plan and the bulletin schedule become calendar days
import assert from 'node:assert';
import fs from 'node:fs';
const js = fs.readFileSync(new URL('../v2.js', import.meta.url), 'utf8');
const src = js.slice(js.indexOf('  function iso(d)'), js.indexOf('  function loadEvents()')).replace(/  function nyToday.*\n/, '');
const { mergeEvents, lastWednesday, plus, eventsOn } = new Function(src + 'return { mergeEvents: mergeEvents, lastWednesday: lastWednesday, plus: plus, eventsOn: eventsOn };')();
const days = mergeEvents(
  [{ date: '2027-01-10', title: '공동의회' }, { date: '2027-07-30', end: '2027-08-01', title: '수련회' }],
  { date: '2026-12-27', schedule: [{ when: '12/31(목)', what: '새해첫예배(11PM)' }, { when: '1/10(주일)', what: '정기공동의회/당회' }] });
const titles = s => (days[s] || []).map(e => e.title);
assert.deepEqual(titles('2026-12-31'), ['새해첫예배(11PM)']);
assert.deepEqual(titles('2027-01-10'), ['공동의회', '당회']); // same event is not listed twice
assert.deepEqual(['2027-07-30', '2027-07-31', '2027-08-01', '2027-08-02'].map(s => titles(s).length), [1, 1, 1, 0]);
assert(lastWednesday('2027-01-27') && !lastWednesday('2027-01-20') && lastWednesday('2026-12-30') && !lastWednesday('2027-01-28'));
assert.equal(eventsOn({}, '2027-01-27')[0].title, '수요찬양예배');
assert.equal(eventsOn({ '2027-01-27': [{ title: '쉼', instead: true }] }, '2027-01-27').length, 1);
let m = '2027-01', n = 0; while (m !== '2028-01') { m = plus(m + '-15', 30).slice(0, 7); n++; } assert.equal(n, 12); // month buttons never skip a month
JSON.parse(fs.readFileSync(new URL('../events.json', import.meta.url), 'utf8')).forEach(e => assert(/^\d{4}-\d\d-\d\d$/.test(e.date) && e.title));
console.log('ok');
