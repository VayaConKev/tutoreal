// 153단계 (서버 v0.80): 문장 속 수검자 표시 {원래 글자|종류} — call · name · surname · spell · dob.
// 대본 카드·AI 기본 답·대화 전 미리 보기·scene은 배정된 수검자로 바꾸고, 문장 연습·음성·발음 채점은 표시만 벗긴 원래 문장.
// scenarios 탭 call_name 칸 (setup이 맨 오른쪽에 더한다). 표시가 없는 글은 글자 하나 바뀌지 않는다.
const { makeWorld, CODE, baseline } = require('./fakesheet.js');
const assert = require('assert');
const BASE = '58236e1';   // 서버 v0.79

const w = makeWorld(CODE); w.run('setup');
const row = (tab, obj) => { const t = w.tabs[tab]; t.push(t[0].map((k) => obj[k] ?? '')); };
const fill = (text, sc, course = 'en') => w.run('fillMarks_', text, sc, course);
const plain = (text) => w.run('plainMarks_', text);

// ① setup: scenarios 탭 맨 오른쪽에 call_name, 기존 칸은 그대로
const old = makeWorld(baseline(BASE)); old.run('setup');
const oldHead = old.tabs.scenarios[0].slice();
const up = makeWorld(CODE); Object.assign(up.tabs, JSON.parse(JSON.stringify(old.tabs)));
up.run('setup'); up.run('setup');
assert.deepEqual(up.tabs.scenarios[0], oldHead.concat(['call_name']), 'call_name은 맨 오른쪽에 한 번만');
console.log('setup: scenarios 탭 맨 오른쪽에 call_name (기존 칸 그대로, 두 번 돌려도 한 번)');

// ② 값: call · name · surname · spell · dob
const kelly = { name: 'Kelly Hsu', sex: 'female', dob: '2003-05-11' };
const lucas = { name: 'Lucas Martin', sex: 'male', dob: '1988-06-14' };
const nikos = { name: 'Nikos Papadopoulos', sex: 'male', dob: '1965-04-23' };
const all = '{Mr. Martin|call} / {Lucas Martin|name} / {Martin|surname} / {M-A-R-T-I-N|spell} / {June 14th, 1988|dob}';
assert.equal(fill(all, kelly), 'Ms. Hsu / Kelly Hsu / Hsu / H-S-U / May 11th, 2003');
assert.equal(fill(all, lucas), 'Mr. Martin / Lucas Martin / Martin / M-A-R-T-I-N / June 14th, 1988');
assert.equal(fill(all, nikos), 'Mr. Papadopoulos / Nikos Papadopoulos / Papadopoulos / P-A-P-A-D-O-P-O-U-L-O-S / April 23rd, 1965');
console.log('값: call · name · surname · spell · dob (Kelly Hsu · Lucas Martin · Nikos Papadopoulos)');

// ③ 영어 서수
const day = (d) => fill('{x|dob}', { name: 'A B', dob: `2000-01-${String(d).padStart(2, '0')}` });
const want = { 1: '1st', 2: '2nd', 3: '3rd', 4: '4th', 11: '11th', 12: '12th', 13: '13th', 21: '21st', 22: '22nd', 23: '23rd', 30: '30th', 31: '31st' };
for (const [d, s] of Object.entries(want)) assert.equal(day(d), `January ${s}, 2000`, d);
console.log('서수: 1st 2nd 3rd 4th 11th 12th 13th 21st 22nd 23rd 30th 31st');

// ④ 성별 빈칸: call은 호칭 없이 전체 이름, 나머지는 그대로
assert.equal(fill(all, { name: 'Alex Kim', sex: '', dob: '1990-02-03' }), 'Alex Kim / Alex Kim / Kim / K-I-M / February 3rd, 1990');
assert.equal(fill('{Mr. Martin|call}', { name: 'Alex Kim', sex: 'other' }), 'Alex Kim', '알 수 없는 성별도 전체 이름');
console.log('성별 빈칸: call은 전체 이름, surname·spell·dob는 그대로');

// ⑤ call_name: 그대로 쓰고, surname·spell도 call_name에서 (호칭·さん 뗀 부분)
const tan = { name: 'Jason Tan Wei Ming', sex: 'male', dob: '1980-02-28', call_name: 'Mr. Tan' };
assert.equal(fill(all, tan), 'Mr. Tan / Jason Tan Wei Ming / Tan / T-A-N / February 28th, 1980');
for (const [cn, sur] of [['Ms Lee', 'Lee'], ['Mrs. Park', 'Park'], ['Miss Novak', 'Novak'], ['Dr. Kim', 'Dr. Kim'], ['Kim', 'Kim']]) {
  assert.equal(fill('{x|call}|{x|surname}', { name: 'A B', sex: 'female', call_name: cn }), `${cn}|${sur}`, cn);
}
console.log('call_name: 그대로 call, 호칭(Mr./Ms./Mrs./Miss)을 뗀 부분이 surname·spell ("Mr. Tan" → Tan · T-A-N)');

// ⑥ 일본어 과정: call_name이 비면 성(첫 단어) + さん, surname 첫 단어, dob 2003年5月11日
const sato = { name: 'Sato Misaki', sex: 'female', dob: '2003-05-11' };
const ja = '{田中さん|call}、[こちらへどうぞ]。/{Tanaka|surname}/{T|spell}/{x|dob}/{x|name}';
assert.equal(fill(ja, sato, 'ja'), 'Satoさん、[こちらへどうぞ]。/Sato/S-A-T-O/2003年5月11日/Sato Misaki');
assert.equal(fill(ja, { ...sato, sex: '' }, 'ja'), 'Satoさん、[こちらへどうぞ]。/Sato/S-A-T-O/2003年5月11日/Sato Misaki', '성별 빈칸도 성 + さん');
assert.equal(fill(ja, { ...sato, call_name: '佐藤さん' }, 'ja'), '佐藤さん、[こちらへどうぞ]。/佐藤/佐-藤/2003年5月11日/Sato Misaki');
console.log('일본어: 성 + さん (call_name 있으면 그대로, さん 뗀 부분이 성), 2003年5月11日');

// ⑦ 표시가 없는 글·생년월일이 아닌 날짜는 그대로, 한 문장에 표시 여러 개, 모르는 종류, 값이 없을 때
const noMark = 'Your last endoscopy was on March 3rd, 2024. Is that right, Mr. Martin?';
assert.equal(fill(noMark, kelly), noMark, '표시 없는 이름·날짜는 그대로');
assert.equal(plain(noMark), noMark);
assert.equal(fill('{Mr. Martin|call}, your date of birth is {May 11th, 2003|dob}, and your last test was March 3rd, 2024.', lucas),
  'Mr. Martin, your date of birth is June 14th, 1988, and your last test was March 3rd, 2024.', '표시 두 개 + 가운데 글자 그대로');
assert.equal(fill('A {Mr. Martin|call} B {May 11th, 2003|dob} C', kelly), 'A Ms. Hsu B May 11th, 2003 C');
assert.equal(fill('{abc|foo} {Mr. Martin|CALL} { Mr. X | call }', kelly), 'abc Ms. Hsu Ms. Hsu', '모르는 종류는 원래 글자, 종류는 대소문자·공백 무시');
assert.equal(fill('{May 11th, 2003|dob} / {Mr. Martin|call}', { name: '', sex: 'male', dob: '' }), 'May 11th, 2003 / Mr. Martin', '값이 없으면 원래 글자');
assert.equal(fill('{Mr. Martin|call}', null), 'Mr. Martin', '수검자가 없으면 표시만 벗김');
assert.equal(plain('{Mr. Martin|call}, please [come over] here. {May 11th, 2003|dob}'), 'Mr. Martin, please [come over] here. May 11th, 2003');
assert.equal(plain('{prompt} {name} [x]'), '{prompt} {name} [x]', '| 없는 중괄호(지시문 자리표시)는 그대로');
console.log('표시 없는 글·다른 날짜 그대로, 한 문장에 표시 둘, 모르는 종류·빈 값은 원래 글자');

// ⑧ 날짜로 읽힌 생년월일도 하루 밀리지 않는다 (시트 시간대 Asia/Seoul의 자정 = UTC 전날 15시)
const asDate = new Date('2003-05-11T00:00:00+09:00');
assert.equal(asDate.getUTCDate(), 10, '전제: UTC로는 하루 전');
assert.equal(fill('{x|dob}', { name: 'Kelly Hsu', dob: asDate }), 'May 11th, 2003');
assert.equal(fill('{x|dob}', { name: 'Sato Misaki', dob: asDate }, 'ja'), '2003年5月11日');
assert.equal(fill('{x|dob}', { name: 'A B', dob: '1999-12-31' }), 'December 31st, 1999', '글자 칸도 그대로');
console.log('날짜 형식으로 읽힌 생년월일도 하루 밀리지 않음');

// ── 시트로 확인: 챕터 목록 · 대화 입장권 · 발음 채점 · 음성 목록 ──
row('students', { student_id: 'T1', display_name: '선생님', access_code: 'teach', status: 'active', role: 'teacher', course: 'en' });
row('chapters', { chapter_id: 'ch88', order: 88, title: '호명', goal: '- 시험', keywords: 'come over', published: true, course: 'en',
  scene: 'When the nurse calls your name (for example "{Mr. Martin|call}?"), come over.' });
row('chapters', { chapter_id: 'ja88', order: 88, title: '호명', goal: '- 시험', keywords: 'x', published: true, course: 'ja', scene: 'Wait for "{田中さん|call}".' });
row('scenarios', { scenario_id: 'ch88-s01', chapter_id: 'ch88', name: 'Lucas Martin', sex: 'male', dob: '1988-06-14', country: 'France', exam: 'stomach endoscopy', level: 1, active: true, answers: 'd01: Yes, that\'s me.\nd02: June 14th, 1988.\nd03: OK.\nd04: Yes.' });   // 154단계: 대본은 answers에 번호가 있는 줄만
row('scenarios', { scenario_id: 'ch88-s02', chapter_id: 'ch88', name: 'Kelly Hsu', sex: 'female', dob: '2003-05-11', country: 'Taiwan', exam: 'stomach endoscopy', level: 1, active: true, answers: 'd01: Yes, that\'s me.\nd02: May 11th, 2003.\nd03: OK.\nd04: Yes.' });
row('scenarios', { scenario_id: 'ja88-s01', chapter_id: 'ja88', name: 'Sato Misaki', sex: 'female', dob: '2003-05-11', country: 'Japan', exam: 'x', level: 1, active: true, answers: 'd01: はい。' });
const D = (id, ch, order, sentence, o) => row('drills', { drill_id: id, chapter_id: ch, order, situation: '상황', sentence, active: true, ...o });
D('ch88-d01', 'ch88', 1, '{Mr. Martin|call}, please [come over] here.', { pron: 'come over: kum OH-ver' });
D('ch88-d02', 'ch88', 2, 'Your date of birth is [{May 11th, 2003|dob}]. Is that right?');
D('ch88-d03', 'ch88', 3, '{[Mr. Martin]|call}? Please [have a seat].');
D('ch88-d04', 'ch88', 4, 'Your last endoscopy was on [March 3rd, 2024], right?');
D('ch88-d05', 'ch88', 5, '[{Martin|surname}]', { situation: '단어: 성' });
D('ja88-d01', 'ja88', 1, '{田中さん|call}、[こちらへどうぞ]。', { pron: '{Tanaka-san|call}, [kochira e dōzo].' });
const st = w.tabs.settings; const set = (k, v) => { const r = st.find((x) => x[0] === k); if (r) r[1] = v; else st.push([k, v, '']); };
set('live_model', 'x'); set('text_model', 'x'); set('monthly_budget_usd', 50); set('daily_connect_limit', 1000); set('default_daily_limit_min', 6000);
const post = (b) => w.run('doPost', { postData: { contents: JSON.stringify(b) } }).body;

// ⑨ 챕터 목록: 문장 연습은 표시만 벗긴 원래 문장(대괄호 그대로), 수검자마다 바뀐 문장(lines, 대괄호 뺀 글)
const chs = post({ action: 'chapters', code: 'teach' }).chapters;
const c88 = chs.find((c) => c.chapter_id === 'ch88');
assert.deepEqual(c88.drills.map((d) => d.sentence), [
  'Mr. Martin, please [come over] here.', 'Your date of birth is [May 11th, 2003]. Is that right?', '[Mr. Martin]? Please [have a seat].',
  'Your last endoscopy was on [March 3rd, 2024], right?', '[Martin]']);
assert.equal(c88.drills[4].kind, 'word', '대괄호 안 표시만 있는 줄도 단어 문항');
assert(!JSON.stringify(chs).includes('|call}') && !JSON.stringify(chs).includes('|dob}'), '앱으로 표시를 보내지 않는다');
const brief = Object.fromEntries(c88.scenarios.map((s) => [s.scenario_id, s]));
assert.deepEqual(brief['ch88-s02'].lines, {
  'ch88-d01': 'Ms. Hsu, please come over here.', 'ch88-d02': 'Your date of birth is May 11th, 2003. Is that right?',
  'ch88-d03': 'Ms. Hsu? Please have a seat.', 'ch88-d05': 'Hsu' });
assert.equal(brief['ch88-s01'].lines['ch88-d01'], 'Mr. Martin, please come over here.');
const j88 = chs.find((c) => c.chapter_id === 'ja88');
assert.equal(j88.drills[0].pron, 'Tanaka-san, [kochira e dōzo].', 'pron도 표시만 벗김');
assert.deepEqual(j88.scenarios[0].lines, { 'ja88-d01': 'Satoさん、こちらへどうぞ。' });
const ch01 = chs.find((c) => c.chapter_id === 'ch01');
assert(ch01.scenarios.every((s) => !('lines' in s)) || ch01.scenarios.every((s) => s.lines['ch01-d01']), '표시 없는 챕터는 lines 없음');
console.log('챕터 목록: 문장 연습은 원래 문장(빈칸 그대로), 수검자마다 바뀐 문장(lines) — 대괄호 안팎 표시 모두');

// ⑩ 대화 입장권: 대본 카드·AI 기본 답·scene이 배정된 수검자로, 표시 없는 날짜는 그대로
const token = (chapter, scenario, mode = 'script') => {
  let setup = null;
  w.fetchHook = (url, p) => { if (url.includes('auth_tokens')) setup = p.bidiGenerateContentSetup; return null; };
  const r = post({ action: 'talk', code: 'teach', chapter_id: chapter, mode, scenario_id: scenario });
  assert(r.ok, JSON.stringify(r));
  return { r, sys: setup.systemInstruction.parts[0].text };
};
const k = token('ch88', 'ch88-s02');
assert.equal(k.r.scenario_id, 'ch88-s02');
assert.deepEqual(k.r.script.map((l) => l.nurse), [
  'Ms. Hsu, please come over here.', 'Your date of birth is May 11th, 2003. Is that right?', 'Ms. Hsu? Please have a seat.',
  'Your last endoscopy was on March 3rd, 2024, right?']);
assert(k.sys.includes('- Nurse: "Ms. Hsu, please come over here." → You: "Yes, that\'s me."'), 'AI 기본 답도 바뀐 대사');
assert(k.sys.includes('(for example "Ms. Hsu?")') && !k.sys.includes('Martin') && !k.sys.includes('|call}'), 'scene도 이 수검자');
const l = token('ch88', 'ch88-s01');
assert.equal(l.r.script[1].nurse, 'Your date of birth is June 14th, 1988. Is that right?');
const s = token('ja88', 'ja88-s01');
assert.equal(s.r.script[0].nurse, 'Satoさん、こちらへどうぞ。');
assert(s.sys.includes('Wait for "Satoさん".'));
const free = token('ch88', 'ch88-s02', 'free');
assert(free.sys.includes('(for example "Ms. Hsu?")'), '자유 모드 scene도');
console.log('대화 입장권: 대본 카드·AI 기본 답·scene이 배정된 수검자 (영어·일본어), 표시 없는 날짜는 그대로');

// ⑪ 발음 채점: 표시만 벗긴 원래 문장, 빈칸 단어에 { 없음
let pronSys = '';
w.fetchHook = (url, p) => { if (url.includes(':generateContent')) pronSys = p.systemInstruction.parts[0].text; return null; };
const wav = Buffer.alloc(64).toString('base64');
for (const [id, sentence, keys] of [['ch88-d02', 'Your date of birth is May 11th, 2003. Is that right?', 'May 11th, 2003'], ['ch88-d03', 'Mr. Martin? Please have a seat.', 'Mr. Martin, have a seat']]) {
  pronSys = '';
  const r = post({ action: 'pronounce', code: 'teach', drill_id: id, audio: wav, level: 'blank' });
  assert(r.ok, JSON.stringify(r));
  assert(pronSys.includes(`target sentence: "${sentence}"`), id + ' 문장');
  assert(pronSys.includes(`Key words to check closely: ${keys}\n`), id + ' 빈칸 단어');
  assert(!pronSys.includes('|call') && !pronSys.includes('|dob'), id);
}
console.log('발음 채점: 표시만 벗긴 원래 문장과 빈칸 단어');

// ⑫ 음성 목록: 표시를 붙여도 글자가 붙이기 전과 같다 (지금 음성 파일 그대로)
const texts = w.run('audioTexts_');
for (const t of ['Mr. Martin, please come over here.', 'Your date of birth is May 11th, 2003. Is that right?', 'Mr. Martin? Please have a seat.', 'Martin']) assert(texts.includes(t), t);
assert(!texts.some((t) => /\|[a-z]+\}/.test(t)));
const seedSentence = (wld) => wld.tabs.drills.filter((r) => /^ch01-d0[15]$/.test(r[0])).map((r) => w.run('plainMarks_', r[4]));
const oldSeed = makeWorld(baseline(BASE)); oldSeed.run('setup');
const newSeed = makeWorld(CODE); newSeed.run('setup');
assert.deepEqual(seedSentence(newSeed), oldSeed.tabs.drills.filter((r) => /^ch01-d0[15]$/.test(r[0])).map((r) => r[4]), 'SEED 표시를 벗기면 v0.79 문장과 같다');
assert(newSeed.tabs.drills.find((r) => r[0] === 'ch01-d01')[4].startsWith('{Mr. Martin|call}'));
console.log('음성 목록: 표시를 벗긴 글 = 예전 문장 (SEED ch01-d01·d05도)');

// ⑬ 표시가 없는 시트: 챕터 목록과 AI 지시문이 v0.79와 글자 하나까지 같다
const was = makeWorld(baseline(BASE)); const now = makeWorld(CODE);
[was, now].forEach((x) => {
  x.run('setup');
  const r = (tab, obj) => { const t = x.tabs[tab]; t.push(t[0].map((kk) => obj[kk] ?? '')); };
  r('students', { student_id: 'T1', display_name: '선생님', access_code: 'teach', status: 'active', role: 'teacher', course: 'en' });
  x.tabs.scenarios.filter((rr) => rr[0] === 'ch01-s01').forEach((rr) => { rr[x.tabs.scenarios[0].indexOf('answers')] = 'd01: Yes.\nd02: Lucas Martin.\nd03: M-A-R-T-I-N.\nd04: June.\nd05: Yes.\nd06: OK.'; });   // 154단계: 모든 줄에 답 (v0.79와 같은 대본)
  x.tabs.drills.forEach((rr) => { rr[4] = x === now ? plain(rr[4]) : rr[4]; });   // 새 서버도 표시 없는 문장으로
  const S = x.tabs.settings; const sv = (kk, v) => { const f = S.find((y) => y[0] === kk); if (f) f[1] = v; else S.push([kk, v, '']); };
  sv('live_model', 'x'); sv('monthly_budget_usd', 50); sv('daily_connect_limit', 1000); sv('default_daily_limit_min', 6000);
});
const same = (x, b) => x.run('doPost', { postData: { contents: JSON.stringify(b) } }).body;
const strip = (o) => JSON.parse(JSON.stringify(o, (kk, v) => (kk === 'server' || kk === 'version' ? undefined : v)));
assert.deepEqual(strip(same(now, { action: 'chapters', code: 'teach' }).chapters), strip(same(was, { action: 'chapters', code: 'teach' }).chapters));
for (const mode of ['script', 'cue', 'free']) {
  const sys = (x) => { let st2 = null; x.fetchHook = (url, p) => { if (url.includes('auth_tokens')) st2 = p.bidiGenerateContentSetup; return null; };
    const r = same(x, { action: 'talk', code: 'teach', chapter_id: 'ch01', mode, scenario_id: 'ch01-s01' }); assert(r.ok); return [st2.systemInstruction.parts[0].text, r.script]; };
  assert.deepEqual(sys(now), sys(was), mode);
}
console.log('표시 없는 시트: 챕터 목록·대화 지시문·대본이 v0.79와 같다');
console.log('모든 확인 통과');
