// 서버(Apps Script)와 주고받는 일만 담당한다.
import { SERVER_URL } from './config.js';

async function send(url, init, timeoutMs) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    // credentials: 'omit' — 구글 로그인 정보(쿠키)를 보내지 않는다. 보내면 Apps Script가 요청을 처리하지 못할 수 있다.
    const res = await fetch(url, { credentials: 'omit', ...init, signal: controller.signal });
    if (!res.ok) throw new Error('HTTP_' + res.status);
    const data = await res.json();
    if (!data.ok) throw new Error(data.error || 'SERVER_ERROR');
    return data;
  } catch (err) {
    if (err.name === 'AbortError') throw new Error('TIMEOUT');
    throw err;
  } finally {
    clearTimeout(timer);
  }
}

// 접속 코드처럼 주소(URL)에 남으면 안 되는 값은 본문(POST)으로 보낸다.
// text/plain으로 보내야 브라우저가 사전 확인(CORS preflight) 없이 Apps Script로 보낼 수 있다.
// keepalive: 화면을 닫는 중이어도 요청을 끝까지 보낸다.
async function postServer(action, body = {}, timeoutMs = 15000, keepalive = false) {
  return send(SERVER_URL, {
    method: 'POST',
    headers: { 'Content-Type': 'text/plain;charset=utf-8' },
    body: JSON.stringify({ action, ...body }),
    keepalive
  }, timeoutMs);
}

// 챕터 목록은 접속 코드로만 받는다. 서버가 그 학생 과정(영어/일본어)의 챕터만 준다.
export async function getChapters(code) {
  const data = await postServer('chapters', { code });
  // daily_word: 오늘의 단어 (67단계) { no, date, word, meaning, hint, sentence, sentences, preview, test_account } 또는 null (학생에게 숨긴 동안은 선생님·테스터만)
  // learning_path: 학습 단계 유도(102단계)를 이 사람에게 보여 줄지 { on, preview }. 예전 서버는 없음 → 꺼짐
  return { chapters: data.chapters || [], server: data.server, dailyWord: data.daily_word || null,
    learningPath: data.learning_path || { on: false, preview: false },
    // current_chapter (112단계): 지금 수업 중인 챕터 (settings). 기록이 없는 학생의 홈 카드가 이 챕터로. 예전 서버는 없음 → ''
    currentChapter: String(data.current_chapter || '') };
}

export async function login(code) {
  const data = await postServer('login', { code });
  // badge · nextClass (서버 v0.72, 122단계): 출입증 체크인 화면용. 예전 서버는 없음 → null
  return { name: data.name, role: data.role || 'student', avatar: data.avatar || '', course: data.course || 'en', server: data.server,
    badge: data.badge || null, nextClass: data.next_class || null };
}

// mode (105단계): 대화 모드 script(대본) / cue(큐카드) / free(자유). 비우면 보내지 않는다 — 서버가 지금과 똑같이 대화를 만든다.
// 모드를 보낸 대화는 script(대본 줄: n, nurse, cue, answer)를 받는다. patient.sex는 한 줄 EMR용
// scenario_id (119단계): 대화 전 화면에서 보여 준 수검자. 비우면 서버가 무작위로 고른다
export async function startTalk(code, chapterId, mode = '', scenarioId = '') {
  const data = await postServer('talk', { code, chapter_id: chapterId, ...(mode ? { mode } : {}), ...(scenarioId ? { scenario_id: scenarioId } : {}) });
  return {
    token: data.token, model: data.model, patient: data.patient, sessionId: data.session_id, scenarioId: data.scenario_id, server: data.server,
    limitSec: data.limit_sec, limitKind: data.limit_kind, slip: data.slip || null,
    mode: data.mode || '', script: Array.isArray(data.script) ? data.script : null
  };
}

// 대화 글자로 AI 피드백을 받는다. 수업 중처럼 붐빌 때는 1분을 넘기기도 해서 2분까지 기다린다 (v0.39, 전에는 60초).
export async function getFeedback(code, sessionId, lines) {
  const data = await postServer('feedback', { code, session_id: sessionId, lines }, 120000);
  return data.feedback;
}

// '공유하기'를 고른 대화의 글자와 자기 평가를 시트에 저장한다. 피드백은 서버가 기억해 둔 것을 쓴다.
export async function shareTalk(code, sessionId, confidence, difficulty, lines) {
  await postServer('share', { code, session_id: sessionId, confidence, difficulty, lines }, 30000);
}

// 선생님 요약 (선생님 코드만). refresh면 AI 정리를 새로 만들고 시트 summary 탭도 새로 쓴다 — 오래 걸릴 수 있다.
// course: 볼 과정 (en/ja). 비우면 선생님 자신의 과정. 새로 정리하기는 모든 과정의 summary 탭을 다시 쓴다.
export async function getSummary(code, refresh = false, course = '') {
  const data = await postServer('summary', { code, refresh, course }, refresh ? 180000 : 30000);
  return data.summary;
}

// 선생님 전용: 학생 한 명의 공유된 대화 (최근 20개). 피드백과 대화 글자가 함께 온다.
export async function getStudentTalks(code, studentId) {
  const data = await postServer('student_talks', { code, student_id: studentId }, 30000);
  return data.talks || [];
}

// 발음 코칭: 녹음한 소리(WAV base64)를 보내 코칭을 받는다. 문장은 서버가 시트에서 찾는다.
export async function checkPronunciation(code, drillId, level, audio) {
  const data = await postServer('pronounce', { code, drill_id: drillId, level, audio }, 60000);
  return data.coach;
}

// 오늘의 단어 설명하기 (87단계): 학생이 쓴 설명 한두 문장에 짧은 피드백. 서버는 글을 저장하지 않는다.
// left: 오늘 더 받을 수 있는 횟수 (선생님·테스터는 null = 제한 없음)
export async function explainWord(code, text) {
  const data = await postServer('explain_word', { code, text }, 45000);
  return { fb: data.fb, left: data.left ?? null };
}

// 일본어 과정: 상대가 한 말 한 줄의 로마자와 한국어 뜻. 서버 칸 이름은 pinyin(= 그 줄의 읽기). 대화 중에 줄마다 부른다.
export async function getGloss(code, sessionId, text) {
  const data = await postServer('gloss', { code, session_id: sessionId, text }, 30000);
  return { pinyin: data.pinyin || '', ko: data.ko || '' };
}

// 내가 고른 캐릭터 번호(예: s07)를 저장한다. 빈 값이면 머리글자로 돌아간다.
export async function setAvatar(code, avatar) {
  await postServer('set_avatar', { code, avatar });
}

// AI 음성 파일 (140단계, 서버 v0.73): 글 목록(6개까지)의 음성을 base64 WAV로. 없는 글은 null. voice: 지금 목소리 (바뀌면 휴대폰에 저장한 음성을 지운다)
// 예전 서버는 UNKNOWN_ACTION → 부르는 쪽이 이번 접속 동안 끈다
export async function getAudio(code, texts) {
  const data = await postServer('audio', { code, texts }, 30000);
  return { audio: data.audio || {}, voice: String(data.voice || '') };
}

// 대화가 끝났음을 알린다 (사용 시간 기록). 답은 기다리지 않는다.
// v0.9의 sendBeacon은 구글 로그인 정보(쿠키)를 함께 보내 기록이 남지 않았다 → 다른 요청과 같은 방식 + keepalive.
// aiAudioSec: 앱이 받은 AI 목소리 길이(초) — 예상 비용 계산에 쓴다.
export function endTalk(code, sessionId, durationSec, endReason, aiAudioSec) {
  postServer('end', { code, session_id: sessionId, duration_sec: durationSec, end_reason: endReason, ai_audio_sec: aiAudioSec }, 15000, true)
    .catch((err) => console.warn('사용 시간 기록 실패', err));
}
