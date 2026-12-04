// 146단계 (T1, 서버 v0.78 그대로): 시험이 없던 한도 4개를 지금 규칙대로 고정한다
// ① 하루 대화 횟수 ② 하루 사용 시간(+ 대화 최대 시간 limit_sec·limit_kind) ③ 발음 코칭 하루 횟수 ④ 일본어 자막 도우미 대화당 줄 수
const { makeWorld, CODE } = require('./fakesheet.js');
const assert = require('assert');

function world() {
  const w = makeWorld(CODE); w.run('setup');
  const s = w.tabs.settings; w.set = (k, v) => { const r = s.find((x) => x[0] === k); if (r) r[1] = v; else s.push([k, v, '']); };
  w.set('live_model', 'x'); w.set('text_model', 'y'); w.set('monthly_budget_usd', 50); w.set('daily_connect_limit', 1000); w.set('default_daily_limit_min', 6000);
  w.row = (tab, obj) => { const t = w.tabs[tab]; t.push(t[0].map((k) => obj[k] ?? '')); };
  w.row('students', { student_id: 'S1', display_name: '학생', access_code: 'stu', status: 'active', course: 'en' });
  w.row('students', { student_id: 'S2', display_name: '동료', access_code: 'stu2', status: 'active', course: 'en' });
  w.post = (b) => w.run('doPost', { postData: { contents: JSON.stringify(b) } }).body;
  w.talk = (code = 'stu', ch = 'ch02') => w.post({ action: 'talk', code, chapter_id: ch });
  w.count = (part) => w.stats.fetches.filter((f) => f.url.includes(part)).length;
  // sessions 탭의 한 줄 고치기
  w.setSession = (sid, k, v) => { const H = w.tabs.sessions[0]; w.tabs.sessions.find((r) => r[0] === sid)[H.indexOf(k)] = v; };
  return w;
}
const DAY = 86400000;

/* ① 하루 대화 횟수 (checkDailyLimit_, settings daily_connect_limit) */
let w = world();
w.set('daily_connect_limit', 2);
const a1 = w.talk(); const a2 = w.talk();
assert(a1.ok && a2.ok);
let tokens = w.count('auth_tokens');
assert.equal(w.talk().error, 'DAILY_CONNECT_LIMIT');
assert.equal(w.count('auth_tokens'), tokens, '막히면 입장권을 만들지 않는다');
assert(w.talk('stu2').ok, '다른 학생은 따로 센다');
w.setSession(a1.session_id, 'started_at', new Date(Date.now() - DAY));
assert(w.talk().ok, '어제 시작한 대화는 세지 않는다');
console.log('하루 대화 횟수: 한도만큼 시작, 그다음 DAILY_CONNECT_LIMIT(입장권 없음), 학생마다 따로, 어제는 안 셈');

/* ② 하루 사용 시간 (students daily_limit_min → settings default_daily_limit_min, 남은 시간 < 1분이면 막음) */
w = world();
w.set('default_daily_limit_min', 10);
let t = w.talk(); w.setSession(t.session_id, 'duration_sec', 540);
let r = w.talk();
assert(r.ok, '남은 시간이 딱 1분이면 시작');
assert.equal(r.limit_sec, 60); assert.equal(r.limit_kind, 'daily');
w.setSession(r.session_id, 'duration_sec', 1);
tokens = w.count('auth_tokens');
assert.equal(w.talk().error, 'DAILY_TIME_LIMIT', '남은 시간 59초면 막는다');
assert.equal(w.count('auth_tokens'), tokens);
console.log('하루 사용 시간: 남은 60초면 시작(limit_sec 60 · daily), 59초면 DAILY_TIME_LIMIT(입장권 없음)');

// 끝 기록이 없는 대화는 흐른 시간(최대 15분)으로 센다: 20분 전에 시작해 끝 기록 없음 → 900초
w = world();
w.set('default_daily_limit_min', 10);
t = w.talk(); w.setSession(t.session_id, 'started_at', new Date(Date.now() - 20 * 60000));
assert.equal(w.talk().error, 'DAILY_TIME_LIMIT', '15분을 쓴 것으로 세어 10분 한도를 넘음');
// students 탭의 daily_limit_min이 settings 기본값보다 먼저: 20분이면 남은 300초
const SH = w.tabs.students[0]; w.tabs.students.find((x) => x[0] === 'S1')[SH.indexOf('daily_limit_min')] = 20;
r = w.talk();
assert(r.ok);
assert(r.limit_sec <= 300 && r.limit_sec >= 295, 'limit_sec ' + r.limit_sec);
assert.equal(r.limit_kind, 'daily');
console.log('끝 기록 없는 대화는 흐른 시간(최대 15분)으로, 학생별 daily_limit_min이 기본값보다 먼저');

// 대화 최대 시간 = 남은 하루 시간 · 남은 예산 · 15분 중 가장 짧은 값, 이유도 함께
w = world();
r = w.talk();
assert.equal(r.limit_sec, 900); assert.equal(r.limit_kind, 'session');
w = world();
w.set('monthly_budget_usd', 0.1);   // 남은 예산으로 약 173초 (AI가 내내 말하는 최악)
r = w.talk();
assert.equal(r.limit_kind, 'budget');
assert.equal(r.limit_sec, Math.floor(0.1 / w.run('liveCost_', 1, 1)));
console.log('대화 최대 시간: 15분(session) / 예산(budget) / 하루 시간(daily) 중 가장 짧은 값');

/* ③ 발음 코칭 하루 횟수 (settings daily_pron_limit, pron_checks 탭의 오늘 줄) */
w = world();
w.set('daily_pron_limit', 2);
const pron = (code = 'stu') => w.post({ action: 'pronounce', code, drill_id: 'ch02-d01', level: 'blank', audio: 'UklGRg==' });
const pc = (sid, at) => w.row('pron_checks', { at, student_id: sid, chapter_id: 'ch02', drill_id: 'ch02-d01', level: 'blank', overall: 'good', cost_usd: 0 });
pc('S1', new Date(Date.now() - DAY));   // 어제
pc('S2', new Date());                   // 다른 학생
assert(pron().ok, '어제 줄과 다른 학생 줄은 세지 않는다');
let ai = w.count(':generateContent');
w.fetchHook = (url) => (url.includes(':generateContent') ? [400, { error: 'bad' }] : null);
assert.notEqual(pron().ok, true);   // AI 실패
w.fetchHook = null;
assert.equal(w.count(':generateContent'), ai + 1);
ai = w.count(':generateContent');
assert.equal(pron().error, 'DAILY_PRON_LIMIT', '성공 1 + 실패 1 = 한도 2 (AI가 실패한 것도 센다)');
assert.equal(w.count(':generateContent'), ai, '막히면 AI를 부르지 않는다');
assert(pron('stu2').ok, '다른 학생은 따로 (오늘 1줄)');
console.log('발음 코칭: 오늘 줄만, 학생마다, AI 실패도 한 번으로 세고, 한도면 DAILY_PRON_LIMIT(AI 안 부름)');

/* ④ 일본어 자막 도우미 (GLOSS_MAX_PER_SESSION 80줄, 대화마다 따로) */
w = world();
w.row('students', { student_id: 'J1', display_name: '일본어', access_code: 'jstu', status: 'active', course: 'ja' });
w.row('chapters', { chapter_id: 'ja01', order: 1, title: '호명', goal: '- 이름', keywords: 'お名前', scene: 'x', published: true, ai_captions: 'show', course: 'ja' });
w.row('scenarios', { scenario_id: 'ja01-s01', chapter_id: 'ja01', name: '田中 由美', sex: 'female', dob: '1985-03-02', country: 'Japan', exam: 'x', level: 1, active: true });
w.fetchHook = (url) => (url.includes(':generateContent')
  ? [200, { candidates: [{ content: { parts: [{ text: JSON.stringify({ romaji: 'Hai.', ko: '네.' }) }] } }], usageMetadata: { promptTokenCount: 10, candidatesTokenCount: 5 } }]
  : null);
const js1 = w.talk('jstu', 'ja01').session_id; const js2 = w.talk('jstu', 'ja01').session_id;
assert(js1 && js2);
const gloss = (sid, code = 'jstu') => w.post({ action: 'gloss', code, session_id: sid, text: 'はい。' });
assert(gloss(js1).ok);
assert.equal(w.cache['gl_' + js1], '1', '한 줄 받으면 1');
w.cache['gl_' + js1] = '79';   // 79줄 받은 대화 (80번 실제로 부르는 대신)
assert(gloss(js1).ok, '80번째 줄은 받는다');
ai = w.count(':generateContent');
assert.equal(gloss(js1).error, 'GLOSS_LIMIT', '81번째는 막는다');
assert.equal(w.count(':generateContent'), ai, '막히면 AI를 부르지 않는다');
assert(gloss(js2).ok, '다른 대화는 따로 센다');
// 예산 때문에 막혀도 한 줄로 센다 (지금 규칙: 횟수를 먼저 늘리고 예산을 본다)
w.set('monthly_budget_usd', 0);
assert.equal(gloss(js2).error, 'MONTHLY_BUDGET');
assert.equal(w.cache['gl_' + js2], '2');
// 영어 대화는 자막 도우미가 없다: NO_PROMPT, 횟수를 늘리지 않는다
w.set('monthly_budget_usd', 50);
const en = w.talk('stu').session_id;
assert.equal(gloss(en, 'stu').error, 'NO_PROMPT');
assert.equal(w.cache['gl_' + en], undefined);
console.log('자막 도우미: 대화당 80줄까지, 81번째 GLOSS_LIMIT(AI 안 부름), 대화마다 따로, 예산에 막혀도 한 줄로 셈, 영어는 NO_PROMPT');
console.log('모든 확인 통과');
