// 143단계 (서버 v0.76): 앱 요청 'audio' — 드라이브 읽기가 한 번 실패하면 0.5초 쉬고 한 번 더 읽는다. 두 번 다 안 되면 null + 실행 기록
const { makeWorld, CODE } = require('./fakesheet.js');
const assert = require('assert');
const w = makeWorld(CODE); w.run('setup');
const st = w.tabs.settings;
const val = (k) => (st.find((r) => r[0] === k) || [])[1];
const set = (k, v) => { const r = st.find((x) => x[0] === k); if (r) r[1] = v; else st.push([k, v, '']); };
const row = (tab, obj) => { const t = w.tabs[tab]; t.push(t[0].map((k) => obj[k] ?? '')); };
row('students', { student_id: 'S1', display_name: '학생', access_code: 'stu', status: 'active', course: 'en' });
set('tts_voice', 'en-us-veda');
const bytes = [82, 73, 70, 70, 1, 2, 3];   // 'RIFF…'
const file = { blob: { getBytes: () => bytes } };
row('audio', { text: 'knees', voice: 'en-us-veda', style: val('tts_style'), file_id: 'fileA' });
row('audio', { text: 'belly', voice: 'en-us-veda', style: val('tts_style'), file_id: 'fileB' });
// 드라이브 읽기: 정해 둔 횟수만큼 실패한다. 가짜 getFileById는 성공할 때 칸을 두 번 본다(확인 + 꺼내기) → 실패 1, 성공 2로 센다
let reads = 0; let failFirst = 0;
Object.defineProperty(w.drive.files, 'fileA', { configurable: true, enumerable: true, get() { reads++; return reads <= failFirst ? undefined : file; } });
const sleeps = [];
w.onSleep = (ms) => sleeps.push(ms);
const post = (b) => w.run('doPost', { postData: { contents: JSON.stringify(b) } }).body;
const errs = () => w.stats.logs.filter((l) => l.startsWith('ERR 음성 파일을 읽지 못함'));

// ① 처음 한 번 실패 → 0.5초 쉬고 다시 읽어 음성을 준다 (오류 기록 없음)
failFirst = 1;
let r = post({ action: 'audio', code: 'stu', texts: ['knees'] });
assert(r.ok);
assert.equal(Buffer.from(r.audio.knees, 'base64').toString('ascii', 0, 4), 'RIFF');
assert.equal(reads, 1 + 2, '실패 한 번 + 성공 한 번');
assert.deepEqual(sleeps, [500]);
assert.equal(errs().length, 0);
console.log('드라이브 첫 읽기 실패 → 0.5초 쉬고 다시 읽어 음성을 준다');

// ② 처음부터 잘 읽히면 쉬지 않는다
reads = 0; failFirst = 0; sleeps.length = 0;
r = post({ action: 'audio', code: 'stu', texts: ['knees'] });
assert(r.audio.knees);
assert.equal(reads, 2, '성공 한 번');
assert.equal(sleeps.length, 0);
console.log('잘 읽히면 한 번만 읽고 쉬지 않는다');

// ③ 두 번 다 실패 → null + 글마다 실행 기록. 드라이브에 파일이 없는 belly도 두 번 시도
reads = 0; failFirst = 2; sleeps.length = 0;
r = post({ action: 'audio', code: 'stu', texts: ['knees', 'belly', 'Not made yet.'] });
assert(r.ok);
assert.equal(r.audio.knees, null);
assert.equal(r.audio.belly, null);
assert.equal(r.audio['Not made yet.'], null);
assert.equal(reads, 2, 'knees는 두 번까지만 읽는다');
assert.deepEqual(sleeps, [500, 500], '읽기 실패한 글마다 한 번씩 쉰다 (음성이 없는 글은 쉬지 않음)');
assert.equal(errs().length, 2);
assert.equal(r.voice, 'en-us-veda');
console.log('두 번 다 실패하면 null + 실행 기록 (음성이 없는 글은 드라이브를 읽지 않음)');
console.log('모든 확인 통과');
