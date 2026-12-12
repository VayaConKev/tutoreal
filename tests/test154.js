// 154단계 (서버 v0.81): answers에 번호가 있는 줄만 대본에 — 시나리오마다 맞는 줄로 대본을 짠다.
// answers가 비었거나 맞는 번호가 하나도 없으면(오타 등) 지금처럼 모든 줄. 번호는 drill_id 끝(d04)이라 줄을 켜고 꺼도 밀리지 않는다.
// 챕터 목록의 수검자 EMR에 걸러진 대본 줄(script)을 붙여 대화 전 미리 보기가 그 줄을 쓴다.
const { makeWorld, CODE, baseline } = require('./fakesheet.js');
const assert = require('assert');
const BASE = '2764dee';   // 서버 v0.80

const w = makeWorld(CODE); w.run('setup');
const row = (tab, obj) => { const t = w.tabs[tab]; t.push(t[0].map((k) => obj[k] ?? '')); };
row('students', { student_id: 'T1', display_name: '선생님', access_code: 'teach', status: 'active', role: 'teacher', course: 'en' });
const st = w.tabs.settings; const set = (k, v) => { const r = st.find((x) => x[0] === k); if (r) r[1] = v; else st.push([k, v, '']); };
set('live_model', 'x'); set('monthly_budget_usd', 50); set('daily_connect_limit', 1000); set('default_daily_limit_min', 6000);
const post = (b) => w.run('doPost', { postData: { contents: JSON.stringify(b) } }).body;
const token = (chapter, scenario, mode = 'script') => {
  let setup = null;
  w.fetchHook = (url, p) => { if (url.includes('auth_tokens')) setup = p.bidiGenerateContentSetup; return null; };
  const r = post({ action: 'talk', code: 'teach', chapter_id: chapter, mode, scenario_id: scenario });
  assert(r.ok, JSON.stringify(r));
  return { r, sys: setup.systemInstruction.parts[0].text };
};

// ch04 (시트의 문장 20줄 + 호명 d21(order 0.5, 맨 앞), 단어 2줄 d04·d15)과 154단계 answers 최종안 (인쇄 폴더 build_ch04.py와 같은 글)
row('chapters', { chapter_id: 'ch04', order: 3, title: '검사실 이동 안내', goal: '- 시험', keywords: 'x', scene: 'x', published: true, course: 'en', level: 'intermediate' });
const S = [
  ['생년월일', 'May I have your [date of birth], please?'], ['검사 확인', "You're having a stomach endoscopy with [sedation] today, right?"],
  ['멈추고 확인', "One moment, please. I'll [check]."], ['단어: 소지품', '[belongings]'],
  ['무음', 'Please put your phone on [silent] or airplane mode.'], ['서랍', "We'll keep your phone and [belongings] in this drawer."],
  ['금지', 'Sorry, phones are [not allowed] in the exam room or the recovery room.'], ['먼저 통화', 'If you have an important call, please [finish] it first.'],
  ['다음 수검자', "If your call takes long, we'll do the [next person's] exam first and call you again later."], ['기다리게', 'Please [wait here] a moment.'],
  ['질문 시작', 'I have a few quick questions about your [last tests].'], ['이유', 'It [helps] the doctor today.'],
  ['시기', 'When was your [last endoscopy]?'], ['소견', 'Did the doctor find anything [last time], like polyps, gastritis, or an ulcer?'],
  ['단어: 헬리코박터균', '[H. pylori]'], ['이력', 'Have you ever been [tested or treated] for H. pylori?'],
  ['설명', "It's a [germ] that can live in your stomach."], ['위염·궤양', 'It can cause gastritis or [ulcers].'],
  ['따라오세요', 'Please [follow me] to the exam room.'], ['방', 'Your exam will be in [Room] 3, right over there.'],
  ['호명', '{Ms. Morgan|call}? Please [come with me].']];
const noOf = (i) => `d${String(i + 1).padStart(2, '0')}`;
S.forEach(([sit, sen], i) => row('drills', { drill_id: `ch04-${noOf(i)}`, chapter_id: 'ch04', order: i === 20 ? 0.5 : i + 1, situation: sit, sentence: sen, active: true }));
const ORDER = ['d21'].concat(S.slice(0, 20).map((x, i) => noOf(i)));   // 대본 순서 = order 칸 (d21이 0.5라 맨 앞)
const byOrder = (a) => ORDER.filter((n) => n in a);
const COMMON = { d05: 'Sure, one second.', d06: 'OK, thank you.', d11: 'Sure.', d12: 'OK.' };
const ANS = {
  'ch04-s01': { d21: "Yes, that's me.", d01: 'September 21st, 1996.', d02: "Yes, that's right.", ...COMMON, d13: 'Actually, this is my first endoscopy.',
    d16: 'No, never. What is H. pylori?', d17: 'Oh, I see.', d18: 'OK, I understand.', d19: 'OK, thank you.' },
  'ch04-s02': { d21: "Yes, that's me.", d01: 'The 8th of March, 1971.', d02: 'No, without sedation.', d03: 'OK.', ...COMMON,
    d13: "Maybe two or three years ago? I don't remember exactly.", d14: 'Just a little gastritis.', d16: 'No, never.', d20: 'OK. Room 3. Thank you.' },
  'ch04-s03': { d21: "Yes, that's me. Good morning.", d01: 'The 2nd of November, 1964.', d02: 'Yes, and a colonoscopy too.', d03: 'OK.', ...COMMON,
    d13: 'Two years ago.', d14: 'Yes, they found a polyp in my colon and took it out.', d16: 'No, never.', d19: 'OK, thank you.' },
  'ch04-s04': { d21: "Yes, that's me.", d01: 'The 27th of May, 1983.', d02: "Yes, that's right.", ...COMMON, d13: 'About two years ago.', d14: 'Just a little gastritis.',
    d16: "H. pylori? Sorry, I've never heard of it.", d17: 'Oh, I see.', d18: 'OK, I understand.', d20: 'OK. Room 3. Thank you.' },
  'ch04-s05': { d21: "Oh, yes. That's me.", d01: 'The 16th of January, 1990.', d02: "Yes, that's right.", ...COMMON,
    d06: "Can I keep my phone with me? I'm waiting for an important call.", d07: 'Oh, I see.', d08: 'It might take more than three minutes.',
    d09: "OK, that's fine.", d10: 'OK.', d11: "Sure. I'm done with my call now.", d13: 'About two years ago.', d14: 'Just a little gastritis.',
    d16: 'No, never.', d19: 'OK, thank you.' },
  'ch04-s06': { d21: "Yes, that's me.", d01: 'August 30th, 1977.', d02: 'Stomach and colon, right? I booked both.', d03: 'OK.', ...COMMON,
    d13: 'About two years ago.', d14: 'Just a little gastritis.', d16: 'No, never.', d20: 'OK. Room 3. Thank you.' }
};
const cell = (a) => byOrder(a).map((n) => `${n}: ${a[n]}`).join('\n');   // 대본 순서대로 (d21 먼저)
const WHO = { 'ch04-s01': ['Rachel Morgan', 'female', 'Ms. Morgan'], 'ch04-s02': ['Henrik Larsen', 'male', 'Mr. Larsen'], 'ch04-s03': ['James Whitaker', 'male', 'Mr. Whitaker'],
  'ch04-s04': ['Ines Ferreira', 'female', 'Ms. Ferreira'], 'ch04-s05': ['Connor Walsh', 'male', 'Mr. Walsh'], 'ch04-s06': ['Natalie Brooks', 'female', 'Ms. Brooks'] };
Object.entries(ANS).forEach(([id, a]) => row('scenarios', { scenario_id: id, chapter_id: 'ch04', name: WHO[id][0], sex: WHO[id][1], dob: '1990-01-02',
  country: 'x', exam: 'stomach endoscopy with sedation', level: 1, active: true, answers: cell(a) }));
const fs = require('fs');   // 시트에 붙일 answers 글 (week8 인쇄 폴더 확인용)
if (process.env.DUMP_ANSWERS) fs.writeFileSync(process.env.DUMP_ANSWERS, JSON.stringify(Object.fromEntries(Object.entries(ANS).map(([k, a]) => [k, cell(a)])), null, 1));

// ① 대본 카드 · AI 기본 답 목록: answers에 있는 줄만, 줄마다 정확히 짝지어져 순서대로
const nurseOf = Object.fromEntries(S.map(([, sen], i) => [noOf(i), sen.replace(/\[([^\]]+)\]/g, '$1')]));
for (const [id, a] of Object.entries(ANS)) {
  const want = byOrder(a);
  const nurse = (n) => (n === 'd21' ? `${WHO[id][2]}? Please come with me.` : nurseOf[n]);   // 호명은 153단계 표시로 이 수검자 이름
  for (const mode of ['script', 'cue']) {
    const { r, sys } = token('ch04', id, mode);
    assert.deepEqual(r.script.map((l) => l.n), want, `${id} ${mode} 대본 줄`);
    assert.equal(r.script[0].n, 'd21', `${id}: 호명이 맨 앞`);
    r.script.forEach((l) => { assert.equal(l.answer, a[l.n], `${id} ${l.n} 답`); assert.equal(l.nurse, nurse(l.n), `${id} ${l.n} 대사`); });
    const pairs = sys.split('\n').filter((x) => x.startsWith('- Nurse: '));
    assert.deepEqual(pairs, want.map((n) => `- Nurse: "${nurse(n)}" → You: "${a[n]}"`), `${id} ${mode} AI 기본 답`);
  }
  assert(!want.includes('d04') && !want.includes('d15'), '단어 줄은 대본에 없다');
}
console.log('대본 카드·AI 기본 답: answers에 있는 줄만, 줄마다 같은 짝 (대본·큐카드, 시나리오 6개)');

// ② ch04 모든 시나리오에 공통 줄, 시나리오에 맞는 줄만
const scripts = Object.fromEntries(Object.keys(ANS).map((id) => [id, token('ch04', id).r.script.map((l) => l.n)]));
for (const [id, ns] of Object.entries(scripts)) {
  for (const n of ['d21', 'd01', 'd02', 'd05', 'd06', 'd11', 'd12', 'd13', 'd16']) assert(ns.includes(n), `${id}에 ${n}`);
  assert.equal(ns.includes('d19') + ns.includes('d20'), 1, `${id}: 검사실 안내는 둘 중 하나`);
}
assert.deepEqual(Object.keys(scripts).filter((id) => scripts[id].includes('d07')), ['ch04-s05'], '휴대폰 금지·통화 대응은 s05만');
assert.deepEqual(Object.keys(scripts).filter((id) => scripts[id].includes('d03')), ['ch04-s02', 'ch04-s03', 'ch04-s06'], '멈추고 확인은 검사 정보가 다른 수검자만');
assert.deepEqual(Object.keys(scripts).filter((id) => scripts[id].includes('d17')), ['ch04-s01', 'ch04-s04'], '헬리코박터 설명은 묻는 수검자만');
assert(!scripts['ch04-s01'].includes('d14'), '처음 받는 수검자에게 지난 검사 소견 질문 없음');
assert.deepEqual(Object.values(scripts).map((x) => x.length), [12, 12, 12, 13, 15, 12]);
console.log('ch04: 호명 d21이 맨 앞, 공통 줄(d21·d01·d02·d05·d06·d11·d12·d13·d16)은 모두, 휴대폰 줄은 s05만, 헬리코박터 설명은 묻는 수검자만, 검사실 안내는 하나씩');

// ③ 안전장치: answers가 비었거나 번호가 하나도 맞지 않으면 모든 줄 (번호 없는 줄만 있어도)
const allNs = ORDER.filter((n) => !/^\[[^\]]+\]$/.test(S[Number(n.slice(1)) - 1][1]));
for (const [id, answers] of [['ch04-x1', ''], ['ch04-x2', 'x01: OK.\nd99: OK.\nD 05: typo'], ['ch04-x3', 'I have no allergies.'], ['ch04-x4', 'd04: belongings\nd15: word lines only']]) {
  row('scenarios', { scenario_id: id, chapter_id: 'ch04', name: 'Pat X', sex: 'male', dob: '1980-01-01', country: 'x', exam: 'x', level: 1, active: true, answers });
  assert.deepEqual(token('ch04', id).r.script.map((l) => l.n), allNs, id + ' → 모든 줄');
}
assert.equal(allNs.length, 19);
// 번호는 drill_id 끝: 줄을 끄면 그 줄만 빠지고 다른 줄의 짝은 그대로
const d03 = w.tabs.drills.find((r) => r[0] === 'ch04-d03'); d03[w.tabs.drills[0].indexOf('active')] = false;
const s02 = token('ch04', 'ch04-s02').r.script;
assert.deepEqual(s02.map((l) => l.n), ['d21', 'd01', 'd02', 'd05', 'd06', 'd11', 'd12', 'd13', 'd14', 'd16', 'd20']);
assert.equal(s02.find((l) => l.n === 'd05').answer, 'Sure, one second.', '끈 줄 뒤의 짝이 밀리지 않는다');
d03[w.tabs.drills[0].indexOf('active')] = true;
console.log('안전장치: answers가 비었거나 번호 오타·단어 줄 번호뿐이면 모든 19줄, 줄을 꺼도 짝이 밀리지 않음 (번호 = drill_id 끝)');

// ④ 챕터 목록: 걸러지는 수검자만 script(drill_id 순서), 아니면 없음. 153단계 표시가 걸러진 앞 3줄에 있으면 미리 보기에 둘 다 반영
row('chapters', { chapter_id: 'ch99', order: 99, title: '시험', goal: '- 시험', keywords: 'x', scene: 'x', published: true, course: 'en' });
[['ch99-d01', 1, 'Could you [spell] your last name?'], ['ch99-d02', 2, '{Mr. Martin|call}, please [come over] here.'], ['ch99-d03', 3, 'Is this your [passport]?'],
 ['ch99-d04', 4, 'Your date of birth is {May 11th, 2003|dob}. [Is that right]?'], ['ch99-d05', 5, 'Please [have a seat].'], ['ch99-d06', 6, 'Thank you.']]
  .forEach(([id, order, sentence]) => row('drills', { drill_id: id, chapter_id: 'ch99', order, situation: 's', sentence, active: true }));
row('scenarios', { scenario_id: 'ch99-s01', chapter_id: 'ch99', name: 'Nikos Papadopoulos', sex: 'male', dob: '1965-04-23', country: 'x', exam: 'x', level: 1, active: true,
  answers: 'd02: Yes.\nd04: Yes, that is right.\nd05: OK.\nd06: Bye.' });
row('scenarios', { scenario_id: 'ch99-s02', chapter_id: 'ch99', name: 'Kelly Hsu', sex: 'female', dob: '2003-05-11', country: 'x', exam: 'x', level: 1, active: true,
  answers: 'd01: H-S-U.\nd02: Yes.\nd03: Yes.\nd04: Yes.\nd05: OK.\nd06: Bye.' });
const chs = post({ action: 'chapters', code: 'teach' }).chapters;
const c99 = chs.find((c) => c.chapter_id === 'ch99');
const b = Object.fromEntries(c99.scenarios.map((x) => [x.scenario_id, x]));
assert.deepEqual(b['ch99-s01'].script, ['ch99-d02', 'ch99-d04', 'ch99-d05', 'ch99-d06']);
assert(!('script' in b['ch99-s02']), '모든 줄에 답이 있으면 script 없음');
// 앱의 미리 보기와 같은 계산 (js/app.js renderTalkBrief): 단어 아닌 문장 중 script에 있는 것, 앞 3줄, lines가 있으면 그 글
const preview = (ch, p) => ch.drills.filter((d) => d.kind !== 'word' && (!p.script || p.script.includes(d.drill_id))).slice(0, 3)
  .map((d) => (p.lines || {})[d.drill_id] || d.sentence.replace(/\[([^\]]+)\]/g, '$1'));
assert.deepEqual(preview(c99, b['ch99-s01']), ['Mr. Papadopoulos, please come over here.', 'Your date of birth is April 23rd, 1965. Is that right?', 'Please have a seat.']);
assert.deepEqual(preview(c99, b['ch99-s02']), ['Could you spell your last name?', 'Ms. Hsu, please come over here.', 'Is this your passport?']);
const n1 = token('ch99', 'ch99-s01').r.script;
assert.deepEqual(preview(c99, b['ch99-s01']), n1.slice(0, 3).map((l) => l.nurse), '미리 보기 = 대본 카드 앞 3줄');
const c04 = chs.find((c) => c.chapter_id === 'ch04');
for (const p of c04.scenarios.filter((x) => ANS[x.scenario_id])) {
  assert.deepEqual(p.script, byOrder(ANS[p.scenario_id]).map((n) => `ch04-${n}`), p.scenario_id);
  assert.deepEqual(preview(c04, p), token('ch04', p.scenario_id).r.script.slice(0, 3).map((l) => l.nurse), p.scenario_id + ' 미리 보기');
}
console.log('챕터 목록: 걸러지는 수검자만 script, 미리 보기 = 대본 카드 앞 3줄 ({…|call}·{…|dob} 둘 다 반영)');

// ⑤ 모든 줄에 답이 있는 시트(1장)는 v0.80과 같다 — 챕터 목록·대화 지시문·대본
const was = makeWorld(baseline(BASE)); const now = makeWorld(CODE);
[was, now].forEach((x) => {
  x.run('setup');
  const r = (tab, obj) => { const t = x.tabs[tab]; t.push(t[0].map((kk) => obj[kk] ?? '')); };
  r('students', { student_id: 'T1', display_name: '선생님', access_code: 'teach', status: 'active', role: 'teacher', course: 'en' });
  const H = x.tabs.scenarios[0];
  x.tabs.scenarios.filter((rr) => /^ch01-s0[12]$/.test(rr[0])).forEach((rr) => { rr[H.indexOf('answers')] = 'd01: Yes.\nd02: Name.\nd03: Spell.\nd04: Date.\nd05: Right.\nd06: Thanks.'; });
  const SS = x.tabs.settings; const sv = (kk, v) => { const f = SS.find((y) => y[0] === kk); if (f) f[1] = v; else SS.push([kk, v, '']); };
  sv('live_model', 'x'); sv('monthly_budget_usd', 50); sv('daily_connect_limit', 1000); sv('default_daily_limit_min', 6000);
});
const call = (x, body) => x.run('doPost', { postData: { contents: JSON.stringify(body) } }).body;
const strip = (o) => JSON.parse(JSON.stringify(o, (k, v) => (k === 'server' || k === 'version' ? undefined : v)));
assert.deepEqual(strip(call(now, { action: 'chapters', code: 'teach' }).chapters), strip(call(was, { action: 'chapters', code: 'teach' }).chapters));
for (const sid of ['ch01-s01', 'ch01-s02', 'ch01-s03']) for (const mode of ['script', 'cue', 'free']) {
  const sys = (x) => { let s2 = null; x.fetchHook = (url, p) => { if (url.includes('auth_tokens')) s2 = p.bidiGenerateContentSetup; return null; };
    const r = call(x, { action: 'talk', code: 'teach', chapter_id: 'ch01', mode, scenario_id: sid }); assert(r.ok); return [s2.systemInstruction.parts[0].text, r.script]; };
  assert.deepEqual(sys(now), sys(was), `${sid} ${mode}`);
}
console.log('모든 줄에 답이 있거나 answers가 빈 시나리오(1장): 챕터 목록·대화 지시문·대본이 v0.80과 같다');
console.log('모든 확인 통과');
