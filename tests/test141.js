// 141단계 (서버 v0.74): missingAudio — 지금 목소리로 아직 음성이 없는 글을 '어디 · 글'로 실행 기록에
const { makeWorld, CODE } = require('./fakesheet.js');
const assert = require('assert');
const w = makeWorld(CODE); w.run('setup');
const st = w.tabs.settings; const set = (k, v) => { const r = st.find((x) => x[0] === k); if (r) r[1] = v; else st.push([k, v, '']); };
set('tts_voice', 'en-us-veda'); set('monthly_budget_usd', 15); set('daily_word_start', '2026-10-22');
const logs = () => { const t = w.stats.logs.join('\n'); w.stats.logs.length = 0; return t; };

// ① 아무것도 없을 때: 모든 글이 빠짐, 어디서 나온 글인지 함께
w.run('missingAudio'); let t = logs();
assert(/음성이 있는 글 0개 \/ 모두 (\d+)개 \(목소리 en-us-veda\)/.test(t), t);
const total = Number(t.match(/모두 (\d+)개/)[1]);
assert(t.includes('- ch01-d02 문장 · Could you tell me your full name, please?'), '문장은 drill_id와 대괄호 뺀 문장');
assert(t.includes('- ch01 핵심 단어 · counter'), '핵심 단어는 챕터');
assert(t.includes('- 오늘의 단어 2번 · smile') && t.includes('- 오늘의 단어 4번 문장 · Please open your mouth wide.'), '오늘의 단어와 문장');
assert(t.includes('- ch02 핵심 단어 · knees') && !t.includes('오늘의 단어 1번 · knees'), '같은 글은 처음 나온 곳 한 번만');
console.log('아무것도 없으면 모든 글을 어디 · 글로 (' + total + '개)');

// ② 몇 개 만든 뒤: 만든 글은 빠지고 남은 것만. 다른 목소리로 만든 것은 없는 것으로
const row = (o) => { const H = w.tabs.audio[0]; w.tabs.audio.push(H.map((k) => o[k] ?? '')); };
const style = st.find((x) => x[0] === 'tts_style')[1];
row({ text: 'counter', voice: 'en-us-veda', style, file_id: 'f1' });
row({ text: 'Could you tell me your full name, please?', voice: 'en-us-veda', style, file_id: 'f2' });
row({ text: 'smile', voice: 'Kore', style, file_id: 'f3' });
w.run('missingAudio'); t = logs();
assert(t.includes('음성이 있는 글 2개 / 모두 ' + total + '개'), t.split('\n')[0]);
assert(!t.includes('· counter\n') && !t.includes('full name, please?'), '만든 글은 빠진다');
assert(t.includes('- 오늘의 단어 2번 · smile'), '다른 목소리로 만든 글은 없는 것으로');
console.log('만든 글은 빠지고, 다른 목소리로 만든 글은 남은 것으로');

// ③ '음성 만들기'가 만드는 글 수 = missingAudio의 남은 수 (같은 목록)
let n = 0;
w.fetchHook = (url) => { if (!url.includes('/interactions')) return null; n++; return [200, { steps: [{ type: 'model_output', content: [{ type: 'audio', data: Buffer.alloc(100).toString('base64') }] }] }]; };
w.run('makeAudio');
assert.equal(n, total - 2);
w.run('missingAudio'); t = logs();
assert(/모든 글에 음성이 있어요/.test(t), t);
console.log("'음성 만들기'는 missingAudio에 나온 글만 만들고, 끝나면 '모든 글에 음성이 있어요'");
console.log('모든 확인 통과');
