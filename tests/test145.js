// 145단계 (서버 v0.78): 대화 시간 하한선 — 앱이 보낸 시간이 '흐른 시간 − 연결 대기(60초, 슬립 600초) − 30초'보다 짧으면
// 하한선으로 적고 AI 말 시간은 전체로, 실행 기록에 한 줄. 의도: intent/2026-12-04-talk-time-floor.md
const { makeWorld, CODE } = require('./fakesheet.js');
const assert = require('assert');
const realNow = Date.now; let fake = 0; Date.now = () => realNow() + fake;

function world() {
  const w = makeWorld(CODE); w.run('setup');
  const s = w.tabs.settings; w.set = (k, v) => { const r = s.find((x) => x[0] === k); if (r) r[1] = v; else s.push([k, v, '']); };
  w.set('live_model', 'x'); w.set('monthly_budget_usd', 50); w.set('daily_connect_limit', 1000); w.set('default_daily_limit_min', 300);
  const st = w.tabs.students; st.push(st[0].map((k) => ({ student_id: 'S1', display_name: '학생', access_code: 'stu', status: 'active', course: 'en' })[k] ?? ''));
  const SH = w.tabs.scenarios[0];
  w.slip = (v) => w.tabs.scenarios.forEach((r) => { if (r[1] === 'ch02') r[SH.indexOf('slip')] = v; });
  w.slip('');
  w.post = (b) => w.run('doPost', { postData: { contents: JSON.stringify(b) } }).body;
  // 대화 하나: 시작 → elapsed초 흐름 → 앱이 sent초·AI ai초라고 보냄. 적힌 줄을 돌려준다
  w.talk = (elapsed, sent, ai) => {
    fake = 0;
    const t = w.post({ action: 'talk', code: 'stu', chapter_id: 'ch02' });
    assert(t.ok, JSON.stringify(t));
    fake = elapsed * 1000;
    assert(w.post({ action: 'end', code: 'stu', session_id: t.session_id, duration_sec: sent, end_reason: 'user', ai_audio_sec: ai }).ok);
    const H = w.tabs.sessions[0];
    const row = w.tabs.sessions.find((r) => r[0] === t.session_id);
    return { sec: row[H.indexOf('duration_sec')], cost: row[H.indexOf('est_cost_usd')], id: t.session_id, limit: t.limit_sec };
  };
  w.cost = (sec, ai) => w.run('liveCost_', sec, ai);
  w.fixes = () => w.stats.logs.filter((l) => l.startsWith('[시간 보정]'));
  return w;
}
const near = (a, b) => Math.abs(a - b) < 0.00006;   // 시트에는 소수 넷째 자리까지 적는다 (addCost_)

// ① 정상 대화: 2분 대화(흐름 125초), 앱 120초 · AI 50초 → 그대로
let w = world();
let r = w.talk(125, 120, 50);
assert.equal(r.sec, 120);
assert(near(r.cost, w.cost(120, 50)), '비용도 앱이 보낸 AI 말 시간으로');
assert.equal(w.fixes().length, 0);
console.log('정상 대화는 앱 값 그대로 (시간·비용), 실행 기록 없음');

// ② 0초를 보냄 (5분 흐름, 슬립 없음) → 300 − 60 − 30 = 210초, AI 말도 210초, 실행 기록 한 줄
r = w.talk(300, 0, 0);
assert.equal(r.sec, 210);
assert(near(r.cost, w.cost(210, 210)), 'AI 말 시간은 전체로 (최악)');
assert.deepEqual(w.fixes(), ['[시간 보정] ' + r.id + ' · 앱 0초 → 210초']);
assert(!w.fixes()[0].includes('stu'), '접속 코드를 남기지 않음');
console.log('0초를 보내면 하한선(흐른 시간 − 60초 − 30초)으로, AI 말 시간은 전체로, 실행 기록에 한 줄');

// ③ 하한선보다 조금 짧게 보냄 (5분 흐름, 앱 100초 · AI 80초) → 210초, AI도 210초
r = w.talk(300, 100, 80);
assert.equal(r.sec, 210);
assert(near(r.cost, w.cost(210, 210)));
console.log('하한선보다 짧으면 하한선으로');

// ④ 슬립 시나리오: 9분 흐름(슬립을 읽느라 대기)에 0초 → 540 − 600 − 30 < 0 → 0초 그대로
w.slip('G + S');
r = w.talk(540, 0, 0);
assert.equal(r.sec, 0);
// 슬립 시나리오도 12분 흐름에 0초면 720 − 600 − 30 = 90초
r = w.talk(720, 0, 0);
assert.equal(r.sec, 90);
w.slip('');
console.log('슬립 시나리오는 연결 대기 600초 (9분 흐름 → 0초, 12분 흐름 → 90초)');

// ⑤ 연결이 안 된 짧은 대화: 20초 흐름, 0초 → 0초 그대로
const before = w.fixes().length;
r = w.talk(20, 0, 0);
assert.equal(r.sec, 0);
assert.equal(w.fixes().length, before);
console.log('연결이 안 된 짧은 대화는 0초 그대로');

// ⑥ 아주 늦게 온 끝 기록: 2시간 흐름 → 앱 값이 커도 작아도 15분
assert.equal(w.talk(7200, 7000, 100).sec, 900);
assert.equal(w.talk(7200, 0, 0).sec, 900);
console.log('아주 늦은 끝 기록은 15분으로 (앱 값과 상관없이)');

// ⑦ 길게 보낸 값은 지금처럼 흐른 시간으로 자른다 (3분 흐름에 앱 600초 → 180초)
assert.equal(w.talk(180, 600, 600).sec, 180);
console.log('길게 보낸 값은 지금처럼 흐른 시간으로 자른다');

// ⑧ 하루 시간 한도가 고친 시간으로 센다: 하루 10분, 0초로 보낸 5분 대화 → 남은 시간 600 − 210 = 390초
w = world();
w.set('default_daily_limit_min', 10);
w.talk(300, 0, 0);
fake = 0;
const next = w.post({ action: 'talk', code: 'stu', chapter_id: 'ch02' });
assert(next.ok);
assert.equal(next.limit_kind, 'daily');
assert(next.limit_sec <= 390 && next.limit_sec >= 385, '남은 시간 ' + next.limit_sec);
console.log('하루 시간 한도가 고친 시간으로 센다 (남은 ' + next.limit_sec + '초)');
console.log('모든 확인 통과');
