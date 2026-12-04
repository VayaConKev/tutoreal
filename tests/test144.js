// 144단계 (서버 v0.77): 피드백 요청에 이번 달 예산 확인 — 예상 비용이 예산 이상이면 MONTHLY_BUDGET (AI를 부르지 않음).
// 저장된 피드백은 그대로, 선생님 코드도 막힘, 막힌 요청은 실패 횟수에 세지 않음. 의도: intent/2026-12-04-feedback-budget.md
const { makeWorld, CODE } = require('./fakesheet.js');
const assert = require('assert');
const FB = JSON.stringify({ summary: 's', strengths: [], fixes: [], keywords: [], next_practice: [] });
const OK = [200, { candidates: [{ finishReason: 'STOP', content: { parts: [{ text: FB }] } }], usageMetadata: { promptTokenCount: 100, candidatesTokenCount: 50 } }];

const w = makeWorld(CODE); w.run('setup');
const add = (o) => { const t = w.tabs.students; t.push(t[0].map((k) => o[k] ?? '')); };
add({ student_id: 'N1', display_name: '학생', access_code: 'nurse', status: 'active', course: 'en' });
add({ student_id: 'T1', display_name: '선생님', access_code: 'tch', status: 'active', course: '', role: 'teacher' });
const s = w.tabs.settings; const set = (k, v) => { const r = s.find((x) => x[0] === k); if (r) r[1] = v; else s.push([k, v, '']); };
set('text_model', 'gemini-3.8-flash'); set('live_model', 'x'); set('monthly_budget_usd', 50); set('daily_connect_limit', 100);
w.fetchHook = (url) => (url.includes(':generateContent') ? OK : null);
const post = (b) => w.run('doPost', { postData: { contents: JSON.stringify(b) } }).body;
const ai = () => w.stats.fetches.filter((f) => f.url.includes(':generateContent')).length;
const fb = (code, sid) => post({ action: 'feedback', code, session_id: sid, lines: [{ who: 'me', text: 'Hello' }] });
// 대화 하나를 시작하고 바로 끝낸다 (0초라 대화 비용 0 → 이번 달 비용은 아래 발음 코칭 비용 + 피드백 비용만)
const talk = (code) => { const sid = post({ action: 'talk', code, chapter_id: 'ch02' }).session_id; assert(sid); post({ action: 'end', code, session_id: sid, duration_sec: 60, end_reason: 'user' }); return sid; };
const sidA = talk('nurse'); const sidB = talk('nurse'); const sidT = talk('tch');
const pc = w.tabs.pron_checks; pc.push(pc[0].map((k) => ({ at: new Date(), student_id: 'N1', cost_usd: 1 })[k] ?? ''));
const spent = () => w.run('monthSpent_', w.run('rates_'));
assert(Math.abs(spent() - 1) < 1e-9, '이번 달 비용 = 발음 코칭 1달러');

// ① 예산이 남았으면 지금처럼 피드백을 만든다 (1센트만 남아도)
set('monthly_budget_usd', spent() + 0.01);
let n = ai();
let r = fb('nurse', sidA);
assert(r.ok && r.feedback.summary === 's');
assert.equal(ai(), n + 1);
console.log('예산이 남았으면(1센트라도) 지금처럼 피드백을 만든다');

// ② 딱 예산이면 막는다: MONTHLY_BUDGET, AI를 부르지 않고, 실패 횟수에 세지 않는다
set('monthly_budget_usd', spent());
n = ai();
r = fb('nurse', sidB);
assert.deepEqual(r, { ok: false, error: 'MONTHLY_BUDGET' });
assert.equal(ai(), n, 'AI를 부르지 않음');
assert.equal(w.cache['fbt_' + sidB], undefined, '실패 횟수에 세지 않음');
assert.equal(w.cache['fbr_' + sidB], undefined, '만드는 중 표시를 남기지 않음');
console.log('딱 예산이면 MONTHLY_BUDGET — AI를 부르지 않고 실패 횟수에 세지 않는다');

// ③ 예산을 넘었으면 막는다
set('monthly_budget_usd', 0.5);
assert.equal(fb('nurse', sidB).error, 'MONTHLY_BUDGET');
assert.equal(ai(), n);
console.log('예산을 넘었으면 MONTHLY_BUDGET');

// ④ 저장된 피드백(①에서 만든 것)은 예산을 넘어도 그대로 준다 (비용 없음)
r = fb('nurse', sidA);
assert(r.ok && r.feedback.summary === 's');
assert.equal(ai(), n);
console.log('저장된 피드백은 예산을 넘어도 그대로 (AI를 부르지 않음)');

// ⑤ 선생님 코드도 막힌다
assert.equal(fb('tch', sidT).error, 'MONTHLY_BUDGET');
assert.equal(ai(), n);
console.log('선생님 코드도 막힌다');

// ⑥ 예산을 올리면 바로 풀린다 (막혔던 대화도 피드백을 받는다)
set('monthly_budget_usd', 50);
assert(fb('nurse', sidB).ok);
assert.equal(ai(), n + 1);
console.log('예산을 올리면 바로 풀린다');
console.log('모든 확인 통과');
