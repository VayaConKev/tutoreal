// 147단계 (서버 v0.79): 피드백 글 규칙·너그러운 피드백을 prompts 탭 addon-writing-v1·addon-gentle-v1로.
// 이미 쓰던 시트(서버 v0.78)에 setup을 돌리면 두 줄이 생기고, AI에 가는 피드백 지시문은 v0.78과 글자 하나까지 같다.
// 의도: intent/2026-12-04-feedback-addons-to-sheet.md
const { makeWorld, CODE, baseline } = require('./fakesheet.js');
const assert = require('assert');
const BASE = '17d321d';   // 서버 v0.78

// 지금 쓰는 시트 (v0.78): 영어 보통(체크리스트·성별 표시), 영어 gentle, 일본어 챕터
const old = makeWorld(baseline(BASE)); old.run('setup');
const row = (tabs, tab, obj) => { const t = tabs[tab]; t.push(t[0].map((k) => obj[k] ?? '')); };
const T = old.tabs;
row(T, 'students', { student_id: 'S1', display_name: '학생', access_code: 'stu', status: 'active', course: 'en' });
row(T, 'students', { student_id: 'J1', display_name: '일본어', access_code: 'jstu', status: 'active', course: 'ja', profile: 'Works at the endoscopy room.' });
const CH = T.chapters[0];
T.chapters.find((r) => r[0] === 'ch02')[CH.indexOf('checklist')] = '자세 안내 | Please lie on your left side.\n(남성) 전립선 묻기 | Do you have any prostate problems?\n(선택) 인사';
row(T, 'chapters', { chapter_id: 'ch03', order: 3, title: '결과 설명', goal: '- 쉽게 설명하기', keywords: 'gastritis, polyp', scene: 'x', published: true, course: 'en',
  feedback_style: 'gentle', checklist: '결과 안내 | You have mild gastritis.' });
row(T, 'scenarios', { scenario_id: 'ch03-s01', chapter_id: 'ch03', name: 'Anna Berg', sex: 'female', dob: '1979-01-02', country: 'Sweden', exam: 'stomach endoscopy', level: 1, active: true });
row(T, 'chapters', { chapter_id: 'ja01', order: 1, title: '호명', goal: '- 이름 묻기', keywords: 'お名前', scene: 'x', published: true, course: 'ja' });
row(T, 'scenarios', { scenario_id: 'ja01-s01', chapter_id: 'ja01', name: '田中 由美', sex: 'female', dob: '1985-03-02', country: 'Japan', exam: 'x', level: 1, active: true });
const st = T.settings; const set = (k, v) => { const r = st.find((x) => x[0] === k); if (r) r[1] = v; else st.push([k, v, '']); };
set('text_model', 'gemini-3.8-flash'); set('monthly_budget_usd', 50);
const CASES = [['en-normal', 'S1', 'stu', 'ch02', 'ch02-s01'], ['en-gentle', 'S1', 'stu', 'ch03', 'ch03-s01'], ['ja', 'J1', 'jstu', 'ja01', 'ja01-s01']];
CASES.forEach(([sid, stu, , ch, sc]) => row(T, 'sessions', { session_id: sid, student_id: stu, started_at: new Date(), chapter_id: ch, scenario_id: sc, shared: false }));

const FB = (extra) => JSON.stringify({ summary: 's', strengths: [], fixes: [], keywords: [], next_practice: [], checklist: [], ...extra });
function world(code, tabs) {
  const w = makeWorld(code);
  Object.assign(w.tabs, JSON.parse(JSON.stringify(tabs)));
  // JSON을 거치면 Date가 글자가 되므로 sessions의 started_at만 Date로 되돌린다
  w.tabs.sessions.slice(1).forEach((r) => { r[2] = new Date(r[2]); });
  w.sent = [];
  w.fetchHook = (url, p) => {
    if (!url.includes(':generateContent')) return null;
    w.sent.push(p.systemInstruction.parts[0].text);
    return [200, { candidates: [{ finishReason: 'STOP', content: { parts: [{ text: FB({ romaji_fixes: [] }) }] } }], usageMetadata: { promptTokenCount: 10, candidatesTokenCount: 5 } }];
  };
  w.post = (b) => w.run('doPost', { postData: { contents: JSON.stringify(b) } }).body;
  w.system = (sid, code) => { const n = w.sent.length; w.post({ action: 'feedback', code, session_id: sid, lines: [{ who: 'me', text: 'Hello' }, { who: 'ai', text: 'Hi' }] }); return w.sent[n]; };
  return w;
}

// ① 이미 쓰던 시트에 setup: 두 줄이 생기고, 두 번 돌려도 한 번만
const now = world(CODE, T);
const before = now.tabs.prompts.length;
now.run('setup'); now.run('setup');
const added = now.tabs.prompts.slice(before).map((r) => r[0]);
assert.deepEqual(added, ['addon-writing-v1', 'addon-gentle-v1']);
assert(now.tabs.prompts.find((r) => r[0] === 'addon-writing-v1')[2] === true);
console.log('setup: prompts 탭에 addon-writing-v1 · addon-gentle-v1 (두 번 돌려도 한 번만)');

// ② AI에 가는 피드백 지시문이 v0.78과 글자 하나까지 같다
const was = world(baseline(BASE), T);
const nowSent = {};
CASES.forEach(([sid, , code]) => {
  const a = was.system(sid, code); const b = now.system(sid, code); nowSent[sid] = b;
  assert(a && b, sid);
  assert.equal(b, a, sid + ': v0.78과 같아야 함');
});
assert(nowSent['en-normal'].includes('Writing rules') && !nowSent['en-normal'].includes('GENTLE'));
assert(nowSent['en-normal'].includes('Guidance checklist') && nowSent.ja.includes('About the learner'), '체크리스트·학생 소개도 들어간 글로 비교');
assert(nowSent['en-gentle'].indexOf('GENTLE') < nowSent['en-gentle'].indexOf('Writing rules'), 'gentle 다음에 글 규칙');
assert(nowSent.ja.includes('suggest a Japanese way') && nowSent['en-normal'].includes('suggest an English way'));
console.log('피드백 지시문: 영어 보통(체크리스트) · 영어 gentle · 일본어(학생 소개) 모두 v0.78과 글자 하나까지 같다');

// ③ 줄을 끄면 그 규칙이 빠지고, 시트 문장을 고치면 고친 문장이 간다
const P = now.tabs.prompts; const prow = (id) => P.find((r) => r[0] === id);
const fresh = (sid) => { delete now.cache['fb_' + sid]; delete now.cache['fbt_' + sid]; };
prow('addon-writing-v1')[2] = false; fresh('en-normal');
let text = now.system('en-normal', 'stu');
assert(!text.includes('Writing rules') && !text.includes('{lang}'));
assert.equal(text, nowSent['en-normal'].split('\nWriting rules')[0], '글 규칙만 빠지고 나머지는 그대로');
prow('addon-writing-v1')[2] = true;
prow('addon-gentle-v1')[1] = 'Feedback style for this lesson: GENTLE. (고친 문장)'; fresh('en-gentle');
text = now.system('en-gentle', 'stu');
assert(text.includes('\nFeedback style for this lesson: GENTLE. (고친 문장)\nWriting rules'));
prow('addon-writing-v1')[1] = 'Use {lang} and {a_lang}.'; fresh('ja');
text = now.system('ja', 'jstu');
assert(text.endsWith('\nUse Japanese and a Japanese.'));
console.log('줄을 끄면 그 규칙만 빠지고, 시트에서 고친 문장이 간다 ({lang}·{a_lang}도 바뀜)');

// ④ showFeedbackPrompt(): 보통·gentle 지시문 전체를 실행 기록에 (AI 안 부름)
const calls = now.stats.fetches.length; const logs = now.stats.logs.length;
now.run('showFeedbackPrompt');
assert.equal(now.stats.fetches.length, calls, 'AI를 부르지 않음');
const shown = now.stats.logs.slice(logs);
assert.equal(shown.length, 2);
assert(/^===== ch0\d · 보통 피드백 · 시나리오 /.test(shown[0]) && shown[0].includes('Use English and an English.'));
assert(/^===== ch03 · 너그러운 피드백\(gentle\)/.test(shown[1]) && shown[1].includes('(고친 문장)'));
console.log('showFeedbackPrompt(): 보통 · gentle 챕터의 피드백 지시문 전체를 실행 기록에 (비용 없음)');
console.log('모든 확인 통과');
