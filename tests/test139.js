// 139단계 (서버 v0.73): AI 음성 파일 — 메뉴 '음성 만들기'가 없는 글만 만들어 드라이브·audio 탭에, 앱 요청 'audio'가 접속 코드 확인 뒤 base64 WAV로
const { makeWorld, CODE } = require('./fakesheet.js');
const assert = require('assert');
const w = makeWorld(CODE); w.run('setup');

// ① setup: audio 탭과 settings tts_* 줄 (두 번 돌려도 하나)
assert.deepEqual(w.tabs.audio[0], ['text', 'voice', 'style', 'file_id', 'made_at', 'seconds', 'cost_usd']);
const st = w.tabs.settings;
const val = (k) => (st.find((r) => r[0] === k) || [])[1];
assert.equal(val('tts_model'), 'gemini-3.8-flash-tts');
assert.equal(val('tts_voice'), '');
assert(String(val('tts_style')).length > 10);
w.run('setup');
assert.equal(st.filter((r) => r[0] === 'tts_voice').length, 1);
console.log('setup: audio 탭, settings tts_model · tts_voice(빈칸) · tts_style · tts 요금');

const set = (k, v) => { const r = st.find((x) => x[0] === k); if (r) r[1] = v; else st.push([k, v, '']); };
const row = (tab, obj) => { const t = w.tabs[tab]; t.push(t[0].map((k) => obj[k] ?? '')); };
row('students', { student_id: 'S1', display_name: '학생', access_code: 'stu', status: 'active', course: 'en' });
set('monthly_budget_usd', 15);
set('daily_word_published', 'TRUE'); set('daily_word_start', '2026-10-22');
// 일본어 챕터·꺼진 챕터·꺼진 문장은 만들지 않는다
row('chapters', { chapter_id: 'ja01', order: 1, title: 'ja', keywords: 'こんにちは', published: true, course: 'ja' });
row('chapters', { chapter_id: 'ch09', order: 9, title: 'off', keywords: 'OFFWORD', published: false, course: 'en' });
row('drills', { drill_id: 'ch01-d99', chapter_id: 'ch01', order: 99, situation: 'x', sentence: 'Inactive [line].', active: false });

// 가짜 WAV: 24kHz 모노 16비트, n초
const wav = (sec) => {
  const n = Math.round(24000 * sec) * 2; const b = Buffer.alloc(44 + n);
  b.write('RIFF', 0); b.writeUInt32LE(36 + n, 4); b.write('WAVE', 8); b.write('fmt ', 12); b.writeUInt32LE(16, 16);
  b.writeUInt16LE(1, 20); b.writeUInt16LE(1, 22); b.writeUInt32LE(24000, 24); b.writeUInt32LE(48000, 28); b.writeUInt16LE(2, 32); b.writeUInt16LE(16, 34);
  b.write('data', 36); b.writeUInt32LE(n, 40); return b.toString('base64');
};
const calls = [];
w.fetchHook = (url, p) => {
  if (!url.includes('/interactions')) return null;
  calls.push(p);
  return [200, { id: 'x', steps: [{ type: 'user_input' }, { type: 'model_output', content: [{ type: 'audio', data: wav(2) }] }] }];
};

// ② 목소리가 비면 만들지 않는다
assert(/tts_voice/.test(w.run('makeAudio')));
assert.equal(calls.length, 0);
console.log('tts_voice가 비면 안내만 하고 만들지 않는다');

// ③ 만들기: 영어 공개 챕터의 문장(대괄호 뺌)·핵심 단어, 오늘의 단어·문장. 일본어·꺼진 챕터·꺼진 문장은 없음
set('tts_voice', 'Achird');
const msg = w.run('makeAudio');
const texts = w.tabs.audio.slice(1).map((r) => r[0]);
assert(texts.includes('Could you tell me your full name, please?'), '대괄호를 뺀 문장');
assert(texts.includes('full name') && texts.includes('knees'), '핵심 단어');
assert(texts.includes('smile') && texts.includes('Please open your mouth wide.'), '오늘의 단어와 여러 줄 문장');
assert(!texts.some((t) => /こんにちは|OFFWORD|Inactive/.test(t)), '일본어·꺼진 챕터·꺼진 문장은 만들지 않는다');
assert.equal(new Set(texts).size, texts.length, '같은 글은 한 번만');
assert.equal(calls.length, texts.length);
assert(/^음성 \d+개를 만들었어요/.test(msg), msg);
// 요청 모양: interactions, 목소리·말투·모델
assert.equal(calls[0].model, 'gemini-3.8-flash-tts');
assert.deepEqual(calls[0].generation_config.speech_config, [{ voice: 'Achird' }]);
assert.equal(calls[0].input[0].content[0].annotations[0].type, 'speech_metadata');
assert.deepEqual(calls[0].response_format, { type: 'audio' });
// 파일·탭: 드라이브 폴더 하나(번호는 스크립트 속성에), 줄마다 file_id·길이·비용
assert.equal(Object.keys(w.drive.folders).length, 1);
assert.equal(w.props.AUDIO_FOLDER_ID, Object.keys(w.drive.folders)[0]);
const H = w.tabs.audio[0]; const first = w.tabs.audio[1];
assert(w.drive.files[first[H.indexOf('file_id')]], 'file_id가 드라이브 파일');
assert.equal(first[H.indexOf('seconds')], 2);
const cost = first[H.indexOf('cost_usd')];
assert(cost > 0 && cost < 0.001, '2초 음성 하나는 0.001달러보다 적다: ' + cost);
console.log('만들기: 영어 공개 챕터 문장·핵심 단어·오늘의 단어 ' + texts.length + '개, interactions 요청(목소리·말투), 드라이브 파일 + audio 탭(길이·비용)');

// ④ 다시 누르면 아무것도 만들지 않는다. 문장을 고치면 그 글만, 목소리를 바꾸면 전부 다시
const n0 = calls.length;
assert(/새로 만든 것 없음/.test(w.run('makeAudio')));
assert.equal(calls.length, n0);
const dr = w.tabs.drills.find((r) => r[0] === 'ch01-d06'); dr[w.tabs.drills[0].indexOf('sentence')] = 'Please [have a seat] over there.';
w.run('makeAudio');
assert.equal(calls.length, n0 + 1);
assert.equal(calls[calls.length - 1].input[0].content[0].text, 'Please have a seat over there.');
console.log('다시 누르면 없는 글만: 그대로면 0개, 문장 하나를 고치면 그 문장만');

// ⑤ 월 예산에 들어간다 (budgetReport의 monthSpent_)
const spent = w.run('monthSpent_', w.run('rates_'));
const sum = w.tabs.audio.slice(1).reduce((a, r) => a + Number(r[H.indexOf('cost_usd')]), 0);
assert(Math.abs(spent - sum) < 1e-9, '이번 달 비용 = 음성 비용 합 (대화 없음)');
console.log('만든 비용은 이번 달 예산 계산에 들어간다');

// ⑥ 앱 요청 'audio': 맞는 코드만, 있는 글은 base64 WAV, 없는 글은 null, 최대 6개, 공백 차이는 같은 글
const post = (b) => w.run('doPost', { postData: { contents: JSON.stringify(b) } }).body;
assert.equal(post({ action: 'audio', code: 'nope', texts: ['knees'] }).error, 'INVALID_CODE');
assert.equal(post({ action: 'audio', code: 'stu', texts: 'knees' }).error, 'BAD_REQUEST');
const r = post({ action: 'audio', code: 'stu', texts: ['  Could you tell me   your full name, please? ', 'Not made yet.', 'knees'] });
assert(r.ok);
assert.equal(Buffer.from(r.audio['Could you tell me your full name, please?'], 'base64').toString('ascii', 0, 4), 'RIFF');
assert.equal(r.audio['Not made yet.'], null);
assert(r.audio.knees);
const many = post({ action: 'audio', code: 'stu', texts: ['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h'] });
assert.equal(Object.keys(many.audio).length, 6, '한 번에 6개까지');
console.log("앱 요청 'audio': 맞는 코드만, 있는 글은 WAV(base64), 없는 글은 null, 한 번에 6개까지");

// ⑦ 목소리를 바꾸면 예전 파일은 쓰지 않는다 (앱은 휴대폰 목소리로), 만들기를 누르면 전부 새로
set('tts_voice', 'Sulafat');
assert.equal(post({ action: 'audio', code: 'stu', texts: ['knees'] }).audio.knees, null);
const before = calls.length;
w.run('makeAudio');
assert.equal(calls.length - before, texts.length, '목소리를 바꾸면 모두 다시');
assert(post({ action: 'audio', code: 'stu', texts: ['knees'] }).audio.knees);
console.log('목소리를 바꾸면 예전 파일은 안 쓰고, 다시 만들면 모두 새 목소리');

// ⑧ 실패: 응답 코드 오류는 건너뛰고 다음에 다시, 예산이 모자라면 만들지 않는다
w.fetchHook = (url) => (url.includes('/interactions') ? [400, { error: { message: 'bad' } }] : null);
const dr2 = w.tabs.drills.find((x) => x[0] === 'ch01-d01'); dr2[w.tabs.drills[0].indexOf('sentence')] = 'Mr. Martin, please come to [counter] number four.';
const failMsg = w.run('makeAudio'); assert(/만들지 못한 글 1개/.test(failMsg), failMsg);
set('monthly_budget_usd', 0);
const budgetMsg = w.run('makeAudio'); assert(/예산이 모자라/.test(budgetMsg), budgetMsg);
console.log('만들기 실패는 건너뛰고 안내, 예산이 모자라면 만들지 않는다');

// ⑨ 처음부터 3번 연달아 실패하면 멈춘다 (모델·목소리 이름이 틀렸을 때). testAudio는 폴더에 시험 파일 하나, audio 탭은 그대로
set('monthly_budget_usd', 15); set('tts_voice', 'Wrong');
const n1 = calls.length; let tries = 0;
w.fetchHook = (url) => (url.includes('/interactions') ? (tries++, [400, { error: { message: 'bad voice' } }]) : null);
const stopMsg = w.run('makeAudio');
assert(/처음 3개를 연달아 만들지 못해 멈췄어요/.test(stopMsg), stopMsg);
assert.equal(tries, 3, '3번에서 멈춘다');
const rowsBefore = w.tabs.audio.length; const filesBefore = Object.keys(w.drive.files).length;
w.fetchHook = (url) => (url.includes('/interactions') ? [200, { steps: [{ type: 'model_output', content: [{ type: 'audio', data: wav(3) }] }] }] : null);
w.run('testAudio');
assert.equal(w.tabs.audio.length, rowsBefore, 'testAudio는 audio 탭에 적지 않는다');
assert.equal(Object.keys(w.drive.files).length, filesBefore + 1, '시험 파일 하나');
console.log('처음 3번 연달아 실패하면 멈추고, testAudio는 시험 파일만 만든다');

// ⑩ findVoice: tts_voice에 적은 말이 들어간 목소리를 목록(여러 쪽)에서 찾아 실행 기록에
set('tts_voice', 'Veda');
w.fetchHook = (url) => {
  if (!url.includes('/v1beta/voices')) return null;
  return url.includes('pageToken') ? [200, { voices: [{ name: 'voices/veda-friendly', displayName: 'Veda', style: 'Friendly' }] }]
    : [200, { voices: [{ name: 'voices/kore', displayName: 'Kore' }], nextPageToken: 'p2' }];
};
w.stats.logs.length = 0;
w.run('findVoice');
const log = w.stats.logs.join('\n');
assert(/목소리 1개/.test(log) && log.includes('voices/veda-friendly') && !log.includes('voices/kore'), log);
console.log('findVoice: 이름이 들어간 목소리만, 다음 쪽까지 찾아 실행 기록에');
console.log('모든 확인 통과');
