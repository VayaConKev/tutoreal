// 142단계 (서버 v0.75): audio_missing 탭 — 메뉴 '남은 음성 보기'·'음성 만들기'가 끝날 때 남은 글을 비우고 새로 쓴다
const { makeWorld, CODE } = require('./fakesheet.js');
const assert = require('assert');
const w = makeWorld(CODE);
// setup 전에는 탭이 없어도 오류 없이 넘어간다
assert(/음성이 있는 글/.test(w.run('showMissingAudio')));
w.run('setup');
assert.deepEqual(w.tabs.audio_missing[0], ['where', 'text', 'checked_at']);
console.log('setup: audio_missing 탭 (where · text · checked_at)');
const st = w.tabs.settings; const set = (k, v) => { const r = st.find((x) => x[0] === k); if (r) r[1] = v; else st.push([k, v, '']); };
set('tts_voice', 'en-us-veda'); set('monthly_budget_usd', 15); set('daily_word_start', '2026-10-22');
const rows = () => w.tabs.audio_missing.slice(1).filter((r) => r.join('') !== '');

// ① 남은 음성 보기: 모든 글, 어디 · 글 · 확인한 때
w.run('showMissingAudio');
const all = rows();
assert(all.length > 10);
assert(all.some((r) => r[0] === 'ch01-d02 문장' && r[1] === 'Could you tell me your full name, please?' && r[2] instanceof Date));
console.log('남은 음성 보기: 모든 글 ' + all.length + '줄 (어디 · 글 · 확인한 때)');

// ② 음성 만들기가 끝나면 탭을 새로 쓴다: 일부만 만들어지면 남은 글만, 앞에 쓴 줄은 지워짐
let n = 0;
w.fetchHook = (url) => { if (!url.includes('/interactions')) return null; n++;
  return n <= 5 ? [200, { steps: [{ type: 'model_output', content: [{ type: 'audio', data: Buffer.alloc(100).toString('base64') }] }] }] : [400, {}]; };
w.run('makeAudio');
assert.equal(rows().length, all.length - 5, '만든 5개가 빠지고 남은 글만');
assert.equal(w.tabs.audio_missing.length - 1 >= all.length, true, '예전 줄 자리는 빈칸으로');
console.log('음성 만들기가 끝나면 남은 글만 다시 (만든 5개 빠짐)');

// ③ 다 만들면 '모든 글에 음성이 있어요' 한 줄
w.fetchHook = (url) => (url.includes('/interactions') ? [200, { steps: [{ type: 'model_output', content: [{ type: 'audio', data: Buffer.alloc(100).toString('base64') }] }] }] : null);
w.run('makeAudio');
assert.deepEqual(rows().map((r) => r[0]), ['모든 글에 음성이 있어요']);
// missingAudio(편집기)도 탭을 쓴다
w.tabs.audio.splice(1, 1);
w.run('missingAudio');
assert.equal(rows().length, 1); assert.notEqual(rows()[0][0], '모든 글에 음성이 있어요');
console.log("다 만들면 '모든 글에 음성이 있어요' 한 줄, missingAudio도 탭을 새로 쓴다");
console.log('모든 확인 통과');
