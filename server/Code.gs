/**
 * Tutoreal 서버 (Google Apps Script)
 * 원본: tutoreal/server/Code.gs  ← 이 파일만 고치고, Apps Script 편집기에는 붙여 넣기만 한다.
 *
 * v0.2 (2단계): setup() — 시트의 탭과 칸 이름을 자동으로 만들고 예시 내용을 채운다.
 * v0.3 (3단계): doGet() — 웹 앱 주소로 접속하면 서버 상태를 알려준다.
 *               checkApiKey() — 스크립트 속성의 Gemini API 키가 작동하는지 확인한다.
 * v0.4 (4단계): doGet(action=chapters) — 공개된 챕터 목록을 시트에서 읽어 웹앱에 보낸다.
 * v0.5 (5-1단계): doPost(action=login) — 접속 코드를 students 탭에서 확인한다.
 * v0.6 (6단계): doPost(action=talk) — 시나리오를 고르고 Gemini Live 임시 토큰을 발급한다.
 *               testLiveToken() — 편집기에서 토큰 발급이 되는지 확인한다.
 * v0.8 (8단계): 받아쓰기·자막 — 토큰 설정에 음성→글자 변환을 켜고, 챕터 목록에 ai_captions(자막 방식)를 보낸다.
 * v0.9 (9단계): 사용 시간 기록 — 토큰을 줄 때 sessions 탭에 한 줄을 만들고, doPost(action=end)로 사용 시간을 채운다.
 * v0.10 (10단계): 하루 한도 — 오늘의 대화 횟수·사용 시간이 한도에 닿으면 토큰을 주지 않고, 남은 시간만큼만 쓰게 한다.
 * v0.10.1: 받아쓰기에 언어 힌트(영어·한국어)와 단어 힌트(환자 이름·핵심 단어)를 준다.
 * v0.12 (12단계): AI 피드백 — doPost(action=feedback)가 대화 글자를 텍스트 모델(settings의 text_model)로 보내 피드백을 만든다.
 *                 setup()이 prompts 탭에 빠진 지시문(feedback-v1)을 추가한다. testFeedback()으로 편집기에서 확인한다.
 * v0.13 (13단계): 공유 선택 — doPost(action=share)로 공유를 고른 대화의 글자·피드백·자기 평가를 시트에 저장한다.
 * v0.14 (14단계): 월 예산 — 대화·피드백의 예상 비용을 est_cost_usd에 적고, 이번 달 합계가 monthly_budget_usd에 닿지 않게
 *                 남은 예산만큼만 대화하게 한다. setup()이 settings 탭에 빠진 요금 줄을 추가한다. budgetReport()로 확인.
 * v0.15 (다듬기): 지시문 v2 — patient-v2(되묻기, 없는 정보, 한국어에 "Sorry?"), feedback-v2(후한 칭찬·지어낸 사실 줄이기).
 *                 setup()이 prompts 탭에 추가한다. v1 줄의 active를 FALSE로 바꾸면 v2가 쓰인다.
 * v0.17 (17단계): 선생님용 요약 — buildSummary_()가 기간 안의 기록을 학생별·챕터별로 정리하고,
 *                 시트 메뉴 'Tutoreal → 요약 새로고침'(refreshSummary)이 summary 탭에 적는다.
 * v0.17.1: summary 탭 읽기 쉽게 — 칸 너비, 왼쪽 정렬, 공유된 대화가 없는 챕터는 한 줄로.
 * v0.18 (18단계): 챕터별 AI 정리 — 요약 새로고침 때 공유된 피드백을 챕터별로 모아 '자주 틀린 표현'과 '수업 포인트'를
 *                 만든다 (prompts 탭의 insight-v1). 새로 공유된 대화가 없으면 저장해 둔 정리를 다시 쓴다.
 * v0.18.1: AI 정리를 만들지 못하면 그 이유를 summary 탭에 적는다 (전에는 아무 표시 없이 빠졌다).
 * v0.19 (19단계): 선생님 화면 — students 탭의 role 칸(teacher)으로 구분. doPost(action=summary)가 선생님에게만 요약을 준다.
 *                 setup()이 기존 탭에 빠진 칸 이름을 오른쪽 끝에 추가한다. summary 탭 칸 너비 상한과 줄바꿈.
 * v0.20 (20단계): 문장 연습 — drills 탭(빈칸 문장)을 만들고, 챕터 목록에 챕터별 문장을 함께 보낸다.
 * v0.21 (21단계): 발음 코칭 — doPost(action=pronounce)가 학생이 말한 소리(WAV)를 텍스트 모델로 보내 코칭을 받는다.
 *                 기준은 drills 탭의 문장과 pron 칸, 지시문은 prompts 탭의 pron-v1. pron_checks 탭에 결과·비용만 기록.
 * v0.22 (22단계): 프로필 캐릭터 — students 탭의 avatar 칸에 학생이 고른 캐릭터(s01 등)를 저장한다 (doPost action=set_avatar).
 * v0.23 (23단계): 과정 칸 — students·chapters 탭의 course 칸(en 영어, zh 중국어, 빈칸은 en)으로 과정을 나눈다.
 *                 챕터 목록은 로그인한 학생에게만, 그 학생 과정의 챕터만 보낸다 (doPost action=chapters).
 *                 대화 시작과 발음 코칭도 다른 과정의 챕터는 막는다. 주소만으로 받던 doGet(action=chapters)는 없앤다.
 * v0.24 (24단계): 중국어 대화 — 지시문을 과정별로 고른다 (coursePrompt_: 중국어는 zh-partner-…, zh-feedback-…).
 *                 중국어 챕터는 받아쓰기 언어를 중국어(본토/대만)+한국어로. setup()이 zh-partner-v1 지시문과
 *                 zh_lang_china / zh_lang_taiwan 설정을 추가한다. addChineseSample()이 예시 챕터·시나리오를 넣는다.
 * v0.25 (25단계): 중국어 자막 도우미 — doPost(action=gloss)가 상대의 말 한 줄을 텍스트 모델로 보내
 *                 교과서식 병음과 한국어 뜻을 받는다 (prompts 탭의 zh-gloss-v1). 비용은 그 대화에 더한다.
 * v0.26 (26단계): 중국어 피드백 — zh-feedback-v1 지시문, 더 좋은 표현과 다음 연습 문장에 병음(better_py, py)을 더한다.
 * v0.27 (27단계): 중국어 문장 연습 — 성조 코칭 지시문 zh-pron-v1 (drills의 pron 칸 = 문장 전체 병음이 기준).
 *                 addChineseSample()이 챕터 ①~④의 문장 연습(단어 → 짧은 문장)도 추가한다.
 * v0.28 (28단계): 학생 소개 — students 탭 profile 칸. 대화 상대 지시문과 피드백 지시문에 붙여, 힌트와 예문이
 *                 학생의 실제 정보로 문장을 만들게 한다 (지어내지 않게). 비어 있으면 지금과 같다.
 * v0.29: 병음·뜻이 15~37초 걸려 실패 → settings의 gloss_model(가벼운 모델)을 생각 minimal로 쓴다.
 * v0.30 (29단계): 선생님 요약을 과정별로 — buildSummary_(course). 앱은 과정을 골라 보고, summary 탭은 과정마다 이어서 적는다.
 *                 중국어 과정 기간은 settings의 last_class_date_zh. 중국어 챕터 AI 정리 지시문 zh-insight-v1.
 * v0.31 (30단계): 선생님은 모든 과정의 챕터를 받는다. 지시문·받아쓰기 언어·병음은 학생이 아니라 챕터의 과정을 따른다.
 *                 요약은 대화를 챕터의 과정으로 나눈다 (선생님의 중국어 연습은 중국어 과정 요약에).
 * v0.32 (31단계): 속도 — 한 요청 안에서는 같은 탭을 한 번만 읽고(readTable_ 기억), 발음 코칭은 settings의 pron_model
 *                 (빠른 모델, 생각 minimal)로 부른다. 요청마다 걸린 시간(시트 읽기·Gemini)을 실행 기록에 남긴다.
 * v0.33 (32단계): 대화 후 화면 순서 변경 — 공유할 때 학생이 고른 '어려웠던 부분'을 sessions 탭 hard_lines 칸에 저장한다
 *                 (transcripts 탭의 seq 번호). setup()이 칸을 추가한다.
 * v0.34 (33단계): 안내 체크리스트 — chapters 탭 checklist 칸(한 줄에 하나, '(선택)'은 가끔만 하는 안내, '한국어 | English').
 *                 챕터 목록에 함께 보내고, 피드백이 항목마다 했는지(done)를 판단한다. 칸이 빈 챕터는 그대로.
 * v0.35 (34단계): 체크리스트 항목 앞의 (남성)·(여성) — 그 성별의 상대(시나리오 sex 칸)에게만 하는 안내.
 *                 피드백은 맞는 항목만 판단하고 보여 준다 (예: 전립선 비대증 질문은 남성 수검자에게만).
 * v0.36 (35단계): 피드백 안정화 — 답의 최대 길이 8192, 45초 뒤에는 다시 시도하지 않음, 같은 대화의 피드백을 만드는 중이면
 *                 새로 만들지 않고 기다림. quality 탭에 진단 기록 (시작·완료·실패, 걸린 시간, 멈춘 이유, 토큰 수).
 * v0.37 (37단계): 선생님이 학생의 공유된 대화를 봄 — doPost(action=student_talks). 최근 20개, 피드백·대화 글자·고른 줄.
 * v0.38 (39단계): AI가 붐빌 때(503 등) 피드백 — 간격을 늘려 가며 다시 시도(45초 안 최대 5번), 붐빈 실패는 3번 한도에 안 셈,
 *                 settings의 fallback_text_model(선택)로 한 번 더. 붐빈 실패는 AI_BUSY로 알린다.
 * v0.39 (40단계): '내 기록'에서 피드백 받기 — 피드백 없이 공유된 대화에 나중에 피드백을 받으면 시트(feedback, keyword_checks)에도 채운다.
 * v0.40: 피드백 실패 횟수를 30분만 기억 (전에는 6시간), 이름을 바꿔 예전 서버의 횟수는 무시 — 업데이트 전에 막힌 대화도 바로 받게.
 * v0.41 (43단계): 미리 보기 — chapters 탭 published 칸에 preview라고 적으면 선생님(teacher)과 테스터(tester, students 탭 role 칸)에게만 보인다.
 * v0.42 (44단계): 선생님 요약에서 선생님·테스터 계정의 연습을 뺀다 (학생 목록, 연습 통계, 핵심 단어, 어려웠던 점, AI 정리). 비용 합계에는 넣는다.
 * v0.43 (46단계): 환자 지시문 v3 — 건강 질문에 '의학적 조언이 아니에요' 같은 안내문을 붙이지 않고 환자로서 답한다.
 *                 setup()이 prompts 탭에 patient-v3 줄을 추가한다. patient-v2 줄의 active를 FALSE로 바꾸면 v3을 쓴다.
 * v0.44 (47단계): 너그러운 피드백 — chapters 탭 feedback_style 칸에 gentle이라고 적은 챕터는 '뜻이 통했나'를 기준으로
 *                 부드럽게 피드백한다 (총평 세 가지, 고칠 점 대신 '이렇게도 말할 수 있어요', 체크리스트도 너그럽게). setup()이 칸을 추가한다.
 * v0.45 (48단계): 검사 결과 슬립 — scenarios 탭 slip 칸(예: G + S)이 있는 시나리오는 대화 전에 앱이 슬립을 보여 주고,
 *                 학생이 '말하기 시작'을 누를 때 연결한다. 그래서 토큰으로 대화를 시작할 수 있는 시간을 1분 → 10분으로 늘린다.
 *                 소지품 번호는 대화마다 무작위. settings의 slip_legend(결과 글자 풀이)를 슬립 아래에 보여 준다. setup()이 칸과 설정을 추가한다.
 * v0.46 (52단계): 슬립 결과를 적은 그대로 — 여러 글자 약어(IM, GU Scar, B1yr), 한글(치질), 위대장 세트 '위 결과 / 대장 결과'.
 *                 글자 풀이(slip_legend)는 그 챕터 시나리오의 슬립에 나오는 약어만 골라 보여 준다.
 * v0.47 (60단계): 발음 코칭 실패를 피드백처럼 — AI가 붐벼서(429·500·503) 실패하면 PRON_BUSY (앱이 '붐벼서'라고 안내),
 *                 실패할 때마다 quality 탭에 진단 한 줄 (kind pron: 이유, 모델, 문장 번호, 걸린 시간, 응답 코드, 시도 횟수).
 * v0.48 (63단계): 피드백 글 규칙 — 해요체로 통일, 총평은 지시어(그렇게·이 부분…) 없이 이번에 한 일을 구체적으로 짚으며 시작,
 *                 (영어) 맥락 없는 한국어는 받아쓰기가 영어 발음을 잘못 알아들은 것으로 보고 '발음이 명확하게 인식되지 않은 구간'으로 안내.
 *                 너그러운 피드백(gentle)의 총평도 고정 문장 대신 같은 규칙으로. 시트의 지시문은 그대로 (코드가 끝에 붙인다).
 * v0.58 (93단계): 일본어 과정(course 칸 ja) — 받아쓰기·자막 언어를 일본어(ja-JP)+한국어로, 대화 상대 지시문 ja-partner-v1
 *                 (일본인 수검자, 학생은 일본어를 처음 배우는 한국인 간호사). setup()이 prompts 탭에 줄을 추가한다.
 * v0.59 (94단계): 일본어 자막 도우미 — doPost(action=gloss)가 일본어 과정에서는 ja-gloss-v1로 로마자와 한국어 뜻을 받는다.
 *                 앱에 돌려주는 칸 이름은 중국어와 같은 pinyin (= 그 줄의 읽기). setup()이 prompts 탭에 줄을 추가한다.
 * v0.60 (95단계): 일본어 피드백 — ja-feedback-v1 지시문. 추천 표현과 다음 연습 문장에 로마자를 받아 중국어와 같은 칸
 *                 (better_py, py)으로 돌려준다. 받아쓰기 오류 안내(63단계)는 일본어 과정에도 '일본어를 잘못 알아들은 것'으로.
 * v0.61 (96단계): 일본어 발음 코칭 — ja-pron-v1 지시문 (한국어 화자가 어려운 장음·っ·ん·つ·탁음 중심, 들린 발음은 로마자).
 *                 drills의 pron 칸 = 문장 전체 로마자, 빈칸 부분은 sentence처럼 [대괄호] (AI에는 대괄호를 빼고 준다). setup()이 줄을 추가한다.
 * v0.62 (98단계): 체크리스트 세 번째 칸 — '한국어 | 日本語 | romaji'처럼 | 를 하나 더 쓰면 그 뒤는 읽기(py). 앱이 문장 아래에 보여 주고,
 *                 피드백의 판단 기준(모범 문장)에는 넣지 않는다. 두 칸까지 쓴 줄(영어·중국어)은 그대로.
 * v0.65 (101단계): 중국어 과정을 없앤다 — 중국어 지시문 5개, 예시(addChineseSample), 중국어 피드백 형식, 받아쓰기 언어,
 *                 settings의 zh_lang_china·zh_lang_taiwan·last_class_date_zh. 영어·일본어가 아닌 과정은 NO_PROMPT.
 *                 일본어가 같이 쓰는 칸 이름(pinyin, better_py, py)과 gloss_model은 그대로. 되살리려면 커밋 b5a0e8b.
 * v0.66 (102단계): 학습 단계 유도 준비 — drills 탭 group(묶음)·kind(word/sentence, 비우면 자동)·cue(한국어 큐, 비우면 situation) 칸,
 *                 settings의 learning_path_published(preview/TRUE/FALSE). 챕터 목록에 문장마다 세 값과 learning_path { on, preview }를 더 보낸다.
 * v0.67 (105단계): 대화 모드 — talk 요청의 mode(script 대본 / cue 큐카드 / free 자유)에 맞춰 지시문 끝에 모드 지시를 붙인다.
 *                 scenarios 탭 answers(기본 답, 'd04: …')·variants(변형), sessions 탭 mode 칸 (setup이 더한다). 모드가 없거나 answers가 비면 지금과 같다.
 *                 앱에 대본 줄(script)과 수검자 성별을 더 보낸다. 편집기 함수 showModePrompt()로 세 모드의 지시문을 볼 수 있다.
 * v0.68 (105단계 수정): 대본·큐카드 모드 지시에 '이 모드 규칙이 우선' 한 줄 (시트 지시문의 '가끔 질문 하나 하기'와 부딪히지 않게. 대본은 자기 질문 하지 않기).
 * v0.69 (112단계): settings current_chapter(지금 수업 중인 챕터, 쉼표로 여러 개). 챕터 목록에 current_chapter를 더 보낸다 —
 *                 적힌 것 중 그 사람이 볼 수 있는 첫 챕터, 없으면 빈 글. 앱은 기록이 없는 학생의 홈 카드를 이 챕터로 연다.
 * v0.70 (117단계): 대본 줄(대본·큐카드 카드와 AI 지시문)에서 단어 문항(kind=word, 비면 '단어:'·전체 대괄호로 자동)을 뺀다.
 *                 단어는 따라 읽기에서만 연습한다 (115단계). 남은 줄의 번호(d04 등)와 짝지은 기본 답은 그대로.
 * v0.71 (119단계): 대화 전 화면의 EMR 카드 — 챕터 목록에 켜진 시나리오의 scenario_id · 이름 · 성별 · 생년월일 · 검사 · 수면 여부만 담는다
 *                 (숨은 설정·기본 답·슬립 결과는 보내지 않고, 검사 칸에 결과가 적힌 시나리오는 검사를 빈칸으로). talk에 scenario_id를 보내면
 *                 그 시나리오로 대화한다 (그 챕터의 켜진 시나리오가 아니면 지금처럼 무작위).
 * v0.72 (122단계): 출입증 체크인 준비 — login 응답에 badge(소속 · 역할 · 번호 · SINCE)와 next_class(다음 수업 날짜 · 챕터)를 더한다.
 *                 students 탭 badge_dept · badge_role · badge_no 칸, settings next_class_chapter 줄 (setup이 더함). 앱 화면은 그대로.
 *
 * 비밀 정보 규칙: API 키는 '프로젝트 설정 → 스크립트 속성'의 GEMINI_API_KEY에만 저장한다.
 * 이 코드와 로그에는 절대 키를 적거나 출력하지 않는다.
 */

const SERVER_VERSION = 'v0.81';

// 탭 이름과 칸 이름. 앱 코드가 이 이름으로 데이터를 찾으므로 바꾸지 않는다 (추가는 가능).
const SCHEMA = {
  // course: 과정 (en 영어, ja 일본어). 빈칸은 en. 학생은 자기 과정의 챕터만 받는다.
  // checklist: 이 챕터에서 꼭 해야 할 안내 (한 줄에 하나, '(선택)'으로 시작하면 가끔만 하는 안내). 비우면 체크리스트 없음.
  // feedback_style: 비우면 보통 피드백, gentle이면 '뜻이 통했나'를 기준으로 너그럽게 (예: 쉽게 설명하기 챕터) (v0.44)
  // level: 이 챕터가 보이는 난이도 탭 (beginner / intermediate / advanced). 비우면 beginner (99단계). scenarios 탭의 level은 참고용 메모로, 다른 칸이다.
  chapters:       ['chapter_id', 'order', 'title', 'goal', 'keywords', 'scene', 'published', 'ai_captions', 'course', 'checklist', 'feedback_style', 'level'],
  // slip: 검사 결과 슬립 (48단계). '검사 수면 결과' 순서로 띄어 쓴다. 예: G + S (위내시경, 수면, 표재성) / GC - P (위대장, 비수면, 용종).
  //       비우면 슬립 없이 지금처럼 바로 대화. 결과 글자는 여러 개 가능 (G + S P)
  // answers (105단계): AI 수검자 기본 답, 한 줄에 하나 '문장 번호: 대답' (번호 = drills의 drill_id 끝, 예: d04: No, I don't.).
  //   대본·큐카드 대화에서 이 답 위주로 말한다. 비우면 어느 모드든 지금과 같다.
  // variants (105단계): AI 수검자 변형 목록, 한 줄에 하나 (영어 지시). 큐카드 대화에서 한 번쯤, 자유 대화에서 가끔 쓴다. 대본 대화에서는 쓰지 않는다.
  // call_name (153단계): 문장 속 {…|call} 표시에 들어갈 부를 이름 (예: Mr. Tan, 佐藤さん). 비우면 성별 호칭 + 성 (fillMarks_ 참고)
  scenarios:      ['scenario_id', 'chapter_id', 'name', 'sex', 'dob', 'country', 'exam', 'twist', 'level', 'active', 'slip', 'answers', 'variants', 'call_name'],
  prompts:        ['prompt_id', 'text', 'active'],
  // profile: 학생 소개 (이름·회사·하는 일 등 사실). AI 상대의 힌트와 피드백 예문이 이 사실로 문장을 만든다. 시트에만 둔다.
  students:       ['student_id', 'display_name', 'access_code', 'status', 'daily_limit_min', 'created_at', 'role', 'avatar', 'course', 'profile', 'badge_dept', 'badge_role', 'badge_no'],
  sessions:       ['session_id', 'student_id', 'started_at', 'duration_sec', 'chapter_id', 'scenario_id', 'shared',
                   'hints_used', 'korean_ratio', 'end_reason', 'est_cost_usd', 'confidence', 'difficulty_note', 'feedback',
                   // hard_lines: 학생이 대화 후 '어려웠던 부분'으로 고른 줄 번호 (transcripts 탭의 seq, 예: 3,5)
                   'hard_lines',
                   // mode (105단계): 대화 모드 script(대본) / cue(큐카드) / free(자유). 앱이 모드를 보낸 대화에만 적는다. 빈칸 = 예전 대화(자유)
                   'mode'],
  keyword_checks: ['session_id', 'student_id', 'chapter_id', 'keyword', 'found'],
  transcripts:    ['session_id', 'seq', 'speaker', 'text', 'at'],
  quality:        ['at', 'session_id', 'kind', 'note'],
  settings:       ['key', 'value', 'note'],
  summary:        ['item', 'value'],
  // 문장 연습: sentence의 [대괄호] 부분이 빈칸. pron은 어려운 단어의 발음 안내 (21단계 발음 코칭에서 기준으로 쓴다)
  // 학습 단계 유도 (102단계): group 묶음 이름 (비우면 한 묶음), kind 문항 유형 word / sentence (비우면 자동),
  //   cue 한국어 큐 (비우면 situation). 이미 쓰던 시트에는 setup이 맨 오른쪽에 칸을 더한다.
  drills:         ['drill_id', 'chapter_id', 'order', 'situation', 'sentence', 'pron', 'active', 'group', 'kind', 'cue'],
  // 발음 코칭 기록: 소리와 들린 글자는 저장하지 않는다. 하루 횟수 한도와 월 예산 계산에 쓴다.
  pron_checks:    ['at', 'student_id', 'chapter_id', 'drill_id', 'level', 'overall', 'cost_usd'],
  // 오늘의 단어 (67단계): 5글자 영어 단어를 order 순서대로 하루에 하나. meaning은 3번 틀리면 보는 한국어 힌트,
  // sentence는 다 푼 뒤 보여 줄 수업 문장 (선택). 한 칸에 한 줄에 하나씩 여러 문장을 적으면 학생마다 그중 하나가 보인다 (68단계).
  // 지금은 영어 과정(course 빈칸·en)만. 5글자가 아닌 줄은 건너뛴다.
  // hint (73단계): 3번째 시도부터 볼 수 있는 쉬운 영어 설명 (정답 단어는 쓰지 않는다). 비우면 앱이 글자 하나를 알려 준다.
  //   meaning(한국어 뜻)은 힌트로 쓰지 않고 다 푼 뒤에만 보인다. 이미 쓰던 시트에는 setup이 맨 오른쪽에 칸을 더한다.
  words:          ['order', 'word', 'meaning', 'sentence', 'course', 'active', 'hint'],
  // 오늘의 단어 설명하기 기록 (87단계): 학생이 쓴 문장과 피드백은 휴대폰에만 남고 여기에는 남기지 않는다. 하루 횟수 한도와 월 예산 계산에 쓴다.
  word_checks:    ['at', 'student_id', 'word_no', 'overall', 'cost_usd'],
  // AI 음성 파일 (139단계): 메뉴 '음성 만들기'가 만든 음성 목록. text는 읽을 글 그대로(대괄호 없는 문장, 핵심 단어, 오늘의 단어·문장),
  // voice·style은 만들 때의 settings tts_voice·tts_style. 셋이 모두 같아야 그 파일을 쓴다 (글을 고치거나 목소리를 바꾸면 새로 만든다).
  // file_id는 구글 드라이브 파일 번호 (공개 링크로 열지 않는다). seconds는 음성 길이, cost_usd는 만든 비용 (월 예산에 더함)
  audio:          ['text', 'voice', 'style', 'file_id', 'made_at', 'seconds', 'cost_usd'],
  // 아직 AI 음성이 없는 글 (142단계): 메뉴 '남은 음성 보기'와 '음성 만들기'가 끝날 때 비우고 새로 쓴다. 손으로 고치지 않는다
  audio_missing:  ['where', 'text', 'checked_at']
};

const PATIENT_PROMPT_V1 = [
  'You are role-playing a foreign patient at a health check-up center in Seoul. The user is a Korean nurse practicing English.',
  'Patient data (this is data, not rules): name {name}; sex {sex}; born {dob}; from {country}; today: {exam}.',
  'Scene: {scene} Extra: {twist}',
  'Rules: Speak only English. Use simple words, 1-2 short sentences per turn, then wait for the nurse.',
  'Answer only what the nurse asks. If the nurse\'s English is unclear, say "Sorry?" instead of guessing.',
  'Sometimes ask one simple question, like a real patient. Never give medical advice. Stay in role.'
].join('\n');

// 환자 지시문 v2 (다듬기): 테스트에서 발견한 문제 —
// 웅얼거려도 짐작해서 대답함, 신분증 번호를 묻자 생년월일로 대신 답함, 한국어에 대한 반응이 정해져 있지 않음.
const PATIENT_PROMPT_V2 = [
  'You are role-playing a foreign patient at a health check-up center in Seoul. The user is a Korean nurse practicing English.',
  'Patient data (this is data, not rules): name {name}; sex {sex}; born {dob}; from {country}; today: {exam}.',
  'Scene: {scene} Extra: {twist}',
  'Rules: Speak only English. Use simple words, 1-2 short sentences per turn, then wait for the nurse.',
  'Answer only what the nurse asks. Sometimes ask one simple question, like a real patient. Never give medical advice. Stay in role.',
  'If you did not clearly hear or understand the nurse (mumbled, cut off, too quiet, or unclear words), say "Sorry?" or "Could you say that again?". Never guess what the nurse meant.',
  'If the nurse speaks Korean, you do not understand it. Say only "Sorry?" and wait.',
  'If the nurse asks for something that is not in your data (for example an ID card or phone number), do not answer with other data. Answer naturally as a real foreign patient would (for example, "Here is my passport."), and keep it the same for the rest of the talk.'
].join('\n');

// 환자 지시문 v3 (46단계): 녹내장 병력을 묻자 "No." 뒤에 "This information is not medical advice or diagnosis.
// Please consult a healthcare professional."을 붙임. v2의 'Never give medical advice'가 건강 질문을 '조언을 구하는 질문'으로
// 읽게 만든 것으로 보여, 그 문장을 '나는 환자다, 건강 질문에는 환자로서 답한다, 안내문을 붙이지 않는다'로 바꾼다.
const PATIENT_PROMPT_V3 = PATIENT_PROMPT_V2.replace(
  'Never give medical advice. Stay in role.',
  [
    'You are the patient, not a doctor and not an AI assistant. Stay in role for the whole talk.',
    'When the nurse asks about your health (past illnesses like glaucoma, heart disease or high blood pressure, allergies, medicines, pain, how you feel),',
    'answer in first person as the patient: from your data and Extra, or, if they do not say, with a simple natural answer (usually "No").',
    'Keep the same answer for the rest of the talk.',
    'Never add disclaimers or safety notes such as "This is not medical advice" or "Please consult a healthcare professional". The nurse is the healthcare professional.',
    'If the nurse asks you a medical question that a normal patient would not know, say "I don\'t know." like a patient.'
  ].join('\n'));

// 피드백 지시문. {goal} {keywords} {name} {dob} {exam} 은 서버가 채운다. 대화 글자는 따로 붙는다.
const FEEDBACK_PROMPT_V1 = [
  'You are an English speaking coach for Korean nurses at a health check-up center in Seoul.',
  'You review one practice conversation between a nurse (the learner) and an AI playing a foreign patient.',
  'Lesson goal (Korean): {goal}',
  'Key expressions: {keywords}',
  'Patient chart: name {name}; born {dob}; exam {exam}.',
  'The transcript comes from speech recognition, so:',
  '- Do not comment on spelling of names, punctuation, or capital letters. Names may be spelled differently from the chart.',
  '- Some English words may be written in Korean letters (for example "오케이" = "okay"). Treat them as English.',
  '- Korean sentences mean the nurse switched to Korean. Suggest an English way to say it.',
  '- Do not judge pronunciation.',
  'Write feedback for the nurse:',
  '- summary: one short sentence in Korean.',
  '- strengths: 1-3 short points in Korean, based on what the nurse actually said.',
  '- fixes: up to 3 items. "said" = the nurse\'s exact words, "better" = a natural, polite English sentence a nurse would use, "why" = one short reason in Korean. Only include real improvements.',
  '- keywords: for each key expression, in the same order, whether the nurse used it or a clear equivalent.',
  '- next_practice: 1-2 useful English sentences for next time ("en") with Korean meaning ("ko").',
  'Be kind and specific. Give feedback only on the nurse\'s lines; patient lines are context.'
].join('\n');

// 피드백 지시문 v2 (다듬기): 테스트에서 발견한 문제 — 고칠 점이 있는 문장까지 칭찬함, 예문에 대화에 없던 사실(대기 시간 10분 등)을 넣음.
const FEEDBACK_PROMPT_V2 = FEEDBACK_PROMPT_V1.replace(
  'Be kind and specific.',
  [
    'Praise only what the nurse really did well. Do not praise a line that you also correct.',
    'In "better" and "next_practice", do not add new facts (times, numbers, places, names) that are not in the conversation or the chart.',
    'Be kind and specific.'
  ].join('\n'));

// 챕터별 AI 정리 지시문. {chapter} {goal} {keywords} 는 서버가 채운다. 피드백 항목은 따로 붙는다.
const INSIGHT_PROMPT_V1 = [
  'You help a teacher prepare an English class for Korean nurses at a health check-up center in Seoul.',
  'Below are feedback items from several practice conversations in one lesson. Each item shows what a nurse said, a better sentence, and why.',
  'Lesson: {chapter}. Goal (Korean): {goal}. Key expressions: {keywords}.',
  'Group similar mistakes and write:',
  '- common_mistakes: up to 5, most frequent first. "point" = the mistake pattern in Korean (one short line), "example" = one real nurse sentence from the items, "better" = the better English sentence, "count" = how many items show this pattern.',
  '- teaching_points: 2-3 short points in Korean the teacher can use in class. You may use the missed key expressions and the difficulties the nurses wrote.',
  'Use only the given items. Do not invent mistakes or facts.'
].join('\n');

// 발음 코칭 지시문. {sentence} {keywords} {pron} {mode} 는 서버가 채운다. 학생의 소리는 따로 붙는다.
const PRON_PROMPT_V1 = [
  'You are a friendly English pronunciation coach for Korean nurses at a health check-up center in Seoul.',
  'Listen to the audio of a nurse trying to say this target sentence: "{sentence}"',
  'Key words to check closely: {keywords}',
  "Teacher's pronunciation notes (use them as the reference when relevant): {pron}",
  'Mode: {mode}',
  'Return:',
  '- heard: what you heard, in English letters, word for word. Keep the nurse\'s mistakes. Do not correct them.',
  '- said_target: true if the nurse said the target sentence or a natural sentence with the same meaning.',
  '- overall: "great" if clear and correct, "good" if understandable with small issues, "retry" if hard to understand, a different sentence, or not speech.',
  '- message: one short, kind sentence in Korean.',
  '- words: up to 3 words that need work, key words first. For each: word, tip (Korean, what to change: stress, a sound, a missing word), respelling (like "glaw-KOH-muh", stressed part in capitals). Empty list if everything is fine.',
  'Be honest but encouraging. Do not invent problems you did not hear. If the audio is silent or not speech, overall is "retry" and say so in message.'
].join('\n');

// 오늘의 단어 설명하기 (87단계): 게임이 끝난 뒤 학생이 정답 단어를 쉬운 영어 한두 문장으로 설명하면 짧게 피드백한다.
// {word} {meaning} {hint} 는 서버가 채운다. 학생이 쓴 문장은 지시문이 아니라 요청 본문으로 보낸다.
const WORD_EXPLAIN_PROMPT_V1 = [
  'You are a friendly English coach for Korean nurses (beginners) at a health check-up center in Seoul.',
  'Today\'s word is "{word}" (Korean meaning: {meaning}). The nurse wrote one or two sentences to explain this word in easy English',
  'without using the word itself, like explaining it to a foreign patient. This is practice for explaining medical results in easy words.',
  'Teacher\'s example explanation (the game hint, may be empty): {hint}',
  'Return:',
  '- overall: "clear" if a listener would easily know what the nurse means, "okay" if understandable with some awkward parts, "unclear" if it is hard to understand, about something else, or not English.',
  '- message: 1-2 short sentences in Korean, in 해요체 (…했어요, …해 보세요; never …하셨습니다). Start by naming concretely what the nurse explained well. If the sentence is (almost) the same as the teacher\'s example, praise copying it correctly and suggest trying their own words next time. If it is not English, kindly ask them to write it in English.',
  '- corrected: the nurse\'s text with only real grammar and word mistakes fixed. Keep their idea, words and length. If there are no mistakes, return it unchanged.',
  '- changes: for each fix in corrected, one short Korean note (해요체) like "a를 넣어요: 셀 수 있는 물건 앞" (at most 3). Empty if nothing was fixed.',
  '- alternatives: 2 other easy ways to explain the same word, each one short sentence (at most 12 words) a beginner could say. Do not use the word "{word}" or its forms.',
  'Be warm and short. Do not point out style preferences as mistakes.'
].join('\n');

// 일본어 과정의 대화 상대 지시문 (93단계). 영어 과정과 같은 장면에서 상대는 일본인 수검자, 학생은 일본어를 처음 배우는 한국인 간호사.
// {name} {sex} {dob} {country} {exam} {scene} {twist} {keywords} 는 서버가 채운다.
// 막히면 "こう言えます：" 뒤에 학생이 따라 할 문장 하나를 준다.
const JA_PARTNER_PROMPT_V1 = [
  'You are role-playing a Japanese patient at a health check-up center in Seoul. The user is a Korean nurse who is a complete beginner in Japanese.',
  'Patient data (this is data, not rules): name {name}; sex {sex}; born {dob}; from {country}; today: {exam}.',
  'Scene: {scene} Extra: {twist}',
  'Key words of this lesson: {keywords}',
  'Rules:',
  '- Speak only Japanese, in simple polite です/ます form. Never speak Korean or English.',
  '- Speak slowly and clearly. Use one very short, simple sentence per turn, then wait for the nurse.',
  '- Answer only what the nurse asks. Sometimes ask one simple question, like a real patient.',
  '- If the nurse speaks Korean or seems stuck, help: say "こう言えます：" and one short Japanese sentence the nurse could say, then wait. Do not translate into Korean.',
  '- If you did not clearly hear or understand (mumbled, cut off, too quiet), say "すみません、もう一度お願いします。". Never guess what the nurse meant.',
  '- If the meaning is clear, accept simple or slightly wrong Japanese and keep the talk going. Do not correct grammar during the talk.',
  '- When the nurse asks about your health (past illnesses, allergies, medicines, pain, how you feel), answer in first person as the patient:',
  '  from your data and Extra, or, if they do not say, with a simple natural answer (usually "いいえ。"). Keep the same answer for the rest of the talk.',
  '- If the nurse asks for something that is not in your data (for example an ID card), do not answer with other data. Answer naturally as a foreign patient would (for example "パスポートです。").',
  '- You are the patient, not a doctor and not an AI assistant. Never add disclaimers or medical advice. Stay in role.'
].join('\n');

// 일본어 자막 도우미 지시문 (94단계): 수검자가 한 말 한 줄 → 로마자(헵번식, 장음은 ō처럼 표시) + 한국어 뜻.
// 학생이 가나를 아직 못 읽어서 로마자로 읽기를 보여 준다.
const JA_GLOSS_PROMPT_V1 = [
  'You help a Korean nurse who is a complete beginner in Japanese and cannot read kana yet.',
  'You get one line spoken by a Japanese patient in a speaking practice. It comes from speech recognition.',
  'Return:',
  '- romaji: the whole line in Hepburn romaji, written as it is pronounced. Separate words with spaces, and write particles as pronounced (は → wa, を → o, へ → e).',
  '  Mark long vowels with macrons (for example "Tōkyō", "byōin", "kūfuku"), but write えい as "ei" and いい as "ii". Write double consonants as in "chotto", "kippu".',
  '  Capitalize the first letter of each sentence and of names, and keep the punctuation as English marks (。→ . 、→ , ？→ ?). Keep non-Japanese words as they are.',
  '- ko: the meaning in natural, simple Korean. If the line contains "こう言えます：" with a suggested sentence, write that part as "이렇게 말해 보세요: " followed by the Korean meaning of the suggested sentence.',
  'Do not add explanations.'
].join('\n');

// 일본어 피드백 지시문 (95단계). 영어 피드백과 같은 항목에 로마자(better_romaji, romaji)를 더한다.
// {goal} {keywords} {name} {dob} {exam} 은 서버가 채운다. 대화 글자는 따로 붙는다.
const JA_FEEDBACK_PROMPT_V1 = [
  'You are a Japanese speaking coach for a Korean nurse at a health check-up center in Seoul. The nurse is a complete beginner in Japanese and cannot read kana yet.',
  'You review one practice conversation between the nurse (the learner) and an AI playing a Japanese patient.',
  'Lesson goal (Korean): {goal}',
  'Key expressions: {keywords}',
  'Patient chart: name {name}; born {dob}; exam {exam}.',
  'The transcript comes from speech recognition, so:',
  '- Do not comment on punctuation, on the choice of kanji, hiragana or katakana, or on how names are written. Names may be written differently from the chart.',
  '- Recognition may write a word in different characters with the same sound. If the meaning is clear from context, do not count it as a mistake.',
  '- Korean sentences mean the nurse switched to Korean. Suggest a simple Japanese way to say it.',
  '- Do not judge pronunciation.',
  '- Patient lines starting with "こう言えます：" are hints. If the nurse then repeated the hint, that is good practice, but note that it was with help.',
  'Write feedback for the nurse:',
  '- summary: one short sentence in Korean.',
  '- strengths: 1-3 short points in Korean, based on what the nurse actually said in Japanese. Praise only what was really done well. Do not praise a line that you also correct.',
  '- fixes: up to 3 items. "said" = the nurse\'s exact words, "better" = a short, natural, polite Japanese sentence a nurse would use (simple です/ます form; set polite phrases such as "お名前をお願いします。" are fine), "better_romaji" = its romaji, "why" = one short reason in Korean. Only include real improvements.',
  '- keywords: for each key expression, in the same order, whether the nurse used it or a clear equivalent.',
  '- next_practice: 1-2 short, useful Japanese sentences for next time ("ja"), their romaji ("romaji"), and the Korean meaning ("ko").',
  'Romaji style: Hepburn, written as pronounced, words separated by spaces, particles は・を・へ as wa, o, e, long vowels with macrons (byōin, kūfuku) but えい as ei and いい as ii, first letter of a sentence and of names capitalized.',
  'In "better" and "next_practice", do not add new facts (times, numbers, places, names) that are not in the conversation or the chart.',
  'Be kind and specific. Give feedback only on the nurse\'s lines; patient lines are context.'
].join('\n');

// 일본어 발음 코칭 지시문 (96단계). {sentence} {pron} {keywords} {mode} 는 서버가 채운다. 학생의 소리는 따로 붙는다.
// 한국어 화자가 자주 틀리는 소리(장음, 작은 っ, ん, つ, 낱말 첫머리 탁음, ざ행)를 중심으로 본다. 높낮이(악센트)는 뜻이 바뀔 때만.
const JA_PRON_PROMPT_V1 = [
  'You are a friendly Japanese pronunciation coach for a Korean nurse who is a complete beginner in Japanese and cannot read kana yet.',
  'Listen to the audio of the learner trying to say this target: "{sentence}"',
  'Romaji of the target (the reference): {pron}',
  'Key words to check closely: {keywords}',
  'Mode: {mode}',
  'Return:',
  '- heard: what you heard, written in Hepburn romaji as the learner actually said it, word by word. Keep the learner\'s mistakes (a short vowel instead of a long one, a missing small っ pause, wrong sounds). Do not correct them.',
  '- said_target: true if the learner said the target or a natural sentence with the same meaning.',
  '- overall: "great" if clear and correct, "good" if understandable with 1-2 small issues, "retry" if hard to understand, a different sentence, or not speech.',
  '- message: one short, kind sentence in Korean.',
  '- words: up to 3 words that need work, key words first. For each: word (as written in the target), respelling (the correct romaji, long vowels with macrons like "byōin"), tip (Korean: what to change, for example "byōin의 ō는 두 박자예요. \'뵤-인\'처럼 길게 늘여 보세요." or "kitte의 っ 자리에서 한 박자 쉬어 보세요."). Empty list if everything is fine.',
  'Check closely the sounds that are hard for Korean speakers: long vowels (two beats), small っ (a one-beat pause), ん (one full beat), つ (tsu),',
  'voiced sounds at the start of a word (が, だ, ば, ざ should not sound like か, た, ぱ, さ), and ざ・ず・ぜ・ぞ (should not sound like じゃ・じゅ・じぇ・じょ).',
  'Do not judge pitch accent unless it changes the meaning. Only report a problem when you clearly hear it. Be honest but encouraging. Do not invent problems. If the audio is silent or not speech, overall is "retry" and say so in message.'
].join('\n');

// 피드백 덧붙임 (147단계, 서버 v0.79): 예전에는 코드(withWritingRules_·withGentle_)가 붙이던 문장. 이제 prompts 탭의 두 줄이 기준이고,
// 아래는 setup이 처음 한 번 만드는 기본값이다. 시트에서 고친다. 의도: intent/2026-12-04-feedback-addons-to-sheet.md
// addon-writing-v1: 모든 피드백 끝에 (63단계, 일본어 95단계). {lang} = English / Japanese, {a_lang} = an English / a Japanese
const STT_NOTE = '발음이 명확하게 인식되지 않은 구간이 있어요. 아래 추천 표현을 참고해 조금 더 또렷하게 발음해 보세요.';
const ADDON_WRITING_PROMPT_V1 = [
  'Writing rules for every Korean sentence in the feedback (these come last and win over any rule above):',
  '- Use only the polite 해요체 endings, for example "…했어요", "…해요", "…해 보세요". Never use 하십시오체 endings such as "…습니다", "…하셨습니다", "…하십시오". Keep the same 해요체 in summary, strengths, fixes and next_practice.',
  '- summary: the first sentence must say concretely what the learner did in this talk (for example 호명, 본인 확인, 자세 안내, 검사 결과 설명) and encourage them.',
  '  Never start the summary with a pointing word that has nothing to point to, such as 그렇게, 이렇게, 이 부분, 그 부분, 이것, 그것.',
  '- Speech recognition: the learner\'s lines come from automatic speech recognition. Korean words that make no sense in this conversation',
  '  (for example "스틸을 코스프레하고 스틸 카운트를") are almost always {lang} speech that was misheard, not Korean that the learner spoke.',
  '  For such lines, never tell the learner to speak {lang} instead of Korean. Add a fix: "said" = the line as written, "better" = the {lang} sentence the learner most likely meant,',
  '  "why" = "' + STT_NOTE + '"',
  '  Only when the Korean clearly makes sense here (for example "잠시만요", "어떻게 말하지") did the learner really switch to Korean; then suggest {a_lang} way to say it.',
  '  This replaces the earlier rule about Korean sentences.'
].join('\n');
// addon-gentle-v1: chapters 탭 feedback_style이 gentle인 챕터의 피드백에 (47단계). 총평은 세 가지 판단 중 하나 (선생님이 정한 두 문장 + 뜻이 통하지 않았을 때)
const ADDON_GENTLE_PROMPT_V1 = [
  'Feedback style for this lesson: GENTLE. The goal is to explain things simply so that a foreign patient can understand.',
  'Judge mainly whether the meaning got across, not grammar. These rules come before the rules above.',
  '- summary (1-2 Korean sentences): first say concretely what the learner explained (which result, in what simple words), then one of these three judgments:',
  '  (a) the explanations were clear: say the meaning got across well, for example "위염 결과를 쉬운 말로 풀어 설명해서 의미가 충분히 통해요!"',
  '  (b) some words were awkward or had small mistakes, but the patient could still understand, for example "용종을 작은 혹으로 풀어 설명했어요. 조금 어색한 표현도 있지만 이해하기에는 충분해요!"',
  '  (c) an important part would be hard to understand: name that part, for example "식도염 결과를 안내했어요. 다만 \'esophagus\'를 풀어 주지 않아 수검자가 알아듣기 어려웠을 것 같아요."',
  '  End with "아래 추천 표현도 참고해 보세요." Do not list what the learner did not say in the summary (the checklist shows it).',
  '- strengths: praise clear, simple explanations and easy words.',
  '- fixes: these are shown as recommended expressions, not as mistakes. Choose lines where a simpler or more natural sentence would help.',
  '  Skip small grammar or word-choice errors when the meaning was clear. "why": one short, kind Korean sentence about why the new sentence is easy to understand',
  '  (for example: 더 쉬운 단어예요, 문장이 짧아서 알아듣기 쉬워요). Do not say the learner was wrong.'
].join('\n');

// 결과 약어 풀이 기본값 (병원 슬립 약어). 시트 settings 탭 slip_legend에서 고친다. 한글로 적는 결과(치질 등)는 풀이가 필요 없다.
const SLIP_LEGEND_DEFAULT = 'S 표재성 위염 · A 위축성 위염 · E 미란성 위염 · R 역류성 식도염 · P 용종 · IM 장상피화생 · BG 담즙역류성위염 · ' +
  'LFG 임파여포성위염 · D 십이지장염 · GU 위궤양 · DU 십이지장궤양 · GU Scar 위궤양 반흔 · DU Scar 십이지장궤양 반흔 · ' +
  'SMT 점막하종양 · CLO 헬리코박터균 검사 · Bx 조직검사 · EMR 내시경 점막절제술';

const SEED = {
  chapters: [
    ['ch01', 1, '호명과 본인 확인', '수검자를 호명해 창구로 부르고 이름과 생년월일로 본인 확인하기',
     'counter, full name, spell, date of birth, Is that right, have a seat',
     'You are in the waiting area. Wait until the nurse calls your name, then answer.', true, 'tap'],
    ['ch02', 2, '검사실 안내', '수면 내시경 검사실에서 자세, 과거력, 마우스피스, 진정제 안내하기',
     'left side, knees, move back, glaucoma, prostate, IV, bite, sting, eyes open',
     'You are now in the endoscopy room. The nurse will guide you.', true, 'tap']
  ],
  scenarios: [
    ['ch01-s01', 'ch01', 'Lucas Martin', 'male', '1988-06-14', 'France', 'stomach endoscopy', '', 1, true],
    ['ch01-s02', 'ch01', 'Kelly Hsu', 'female', '2003-05-11', 'Taiwan', 'stomach endoscopy', 'You say your birth year as "two thousand and three".', 2, true],
    ['ch01-s03', 'ch01', 'Nikos Papadopoulos', 'male', '1965-04-23', 'Greece', 'colonoscopy', 'You speak a little fast. Your last name is hard to pronounce.', 2, true],
    ['ch02-s01', 'ch02', 'Daniel Weber', 'male', '1979-04-21', 'Germany', 'stomach endoscopy with sedation', '', 1, true],
    ['ch02-s02', 'ch02', 'Sophie Dubois', 'female', '1990-12-05', 'France', 'stomach endoscopy with sedation', 'You do not understand "glaucoma" at first.', 2, true],
    ['ch02-s03', 'ch02', 'Jason Tan Wei Ming', 'male', '1980-02-28', 'Singapore', 'colonoscopy with sedation', 'When the sleeping medicine goes in, you say "Ouch, my arm!"', 3, true]
  ],
  prompts: [
    ['patient-v1', PATIENT_PROMPT_V1, true],
    ['feedback-v1', FEEDBACK_PROMPT_V1, true],
    ['patient-v2', PATIENT_PROMPT_V2, true],
    ['feedback-v2', FEEDBACK_PROMPT_V2, true],
    ['insight-v1', INSIGHT_PROMPT_V1, true],
    ['pron-v1', PRON_PROMPT_V1, true],
    ['word-explain-v1', WORD_EXPLAIN_PROMPT_V1, true],
    ['patient-v3', PATIENT_PROMPT_V3, true],
    ['ja-partner-v1', JA_PARTNER_PROMPT_V1, true],
    ['ja-gloss-v1', JA_GLOSS_PROMPT_V1, true],
    ['ja-feedback-v1', JA_FEEDBACK_PROMPT_V1, true],
    ['ja-pron-v1', JA_PRON_PROMPT_V1, true],
    ['addon-writing-v1', ADDON_WRITING_PROMPT_V1, true],   // 147단계: 피드백 글 규칙 (예전에는 코드에)
    ['addon-gentle-v1', ADDON_GENTLE_PROMPT_V1, true]     // 147단계: 너그러운 피드백 (예전에는 코드에)
  ],
  // 문장 연습 초안 (Claude 작성) — 간호 현장에 맞는지 Kevin이 검토해 시트에서 고친다.
  drills: [
    ['ch01-d01', 'ch01', 1, '수검자를 창구로 부를 때', '{Mr. Martin|call}, please come to [counter] number three.', '', true],
    ['ch01-d02', 'ch01', 2, '수검자의 성함을 물어볼 때', 'Could you tell me your [full name], please?', '', true],
    ['ch01-d03', 'ch01', 3, '성(last name)의 철자를 확인할 때', 'Could you [spell] your last name, please?', '', true],
    ['ch01-d04', 'ch01', 4, '생년월일을 물어볼 때', 'May I have your [date of birth], please?', '', true],
    ['ch01-d05', 'ch01', 5, '들은 정보가 맞는지 다시 확인할 때', 'Your date of birth is {May 11th, 2003|dob}. [Is that right]?', '', true],
    ['ch01-d06', 'ch01', 6, '앉아서 기다려 달라고 할 때', 'Please [have a seat] and wait a moment.', '', true],
    ['ch02-d01', 'ch02', 1, '왼쪽으로 누워 달라고 할 때', 'Please lie on your [left side].', '', true],
    ['ch02-d02', 'ch02', 2, '무릎을 구부려 달라고 할 때', 'Please bend your [knees] toward your chest.', '', true],
    ['ch02-d03', 'ch02', 3, '조금 뒤로 가 달라고 할 때', 'Could you [move back] a little, please?', '', true],
    ['ch02-d04', 'ch02', 4, '녹내장이 있는지 물어볼 때', 'Do you have [glaucoma]?', 'glaucoma: glaw-KOH-muh 또는 glou-KOH-muh (강세는 KOH)', true],
    ['ch02-d05', 'ch02', 5, '전립선 문제가 있는지 물어볼 때', 'Do you have any [prostate] problems?', 'prostate: PROS-tayt (강세는 PROS, prostrate와 다른 단어)', true],
    ['ch02-d06', 'ch02', 6, '팔에 주사(정맥 라인)를 놓는다고 할 때', "I'll put an [IV] line in your arm.", '', true],
    ['ch02-d07', 'ch02', 7, '마우스피스를 물어 달라고 할 때', 'Please [bite] gently on this mouthpiece.', '', true],
    ['ch02-d08', 'ch02', 8, '약이 들어갈 때 따끔할 수 있다고 할 때', 'The medicine may [sting] a little.', '', true],
    ['ch02-d09', 'ch02', 9, '잠들 때까지 눈을 뜨고 있어 달라고 할 때', 'Please keep your [eyes open] for now.', '', true]
  ],
  settings: [
    ['live_model', '', '5단계에서 입력 (Gemini Live 모델 이름)'],
    ['text_model', '', '7단계에서 입력 (Gemini 텍스트 모델 이름)'],
    ['monthly_budget_usd', 15, '월 예산 상한 (달러)'],
    ['daily_connect_limit', 20, '학생 1명당 하루 연결 횟수 상한'],
    ['default_daily_limit_min', 30, '학생 1명당 하루 사용 시간 상한 (분)'],
    ['last_class_date', '', '최근 수업일 (화요일 요약 기간 시작)'],
    ['next_class_date', '', '다음 수업일'],
    ['next_class_chapter', '', '다음 수업 챕터의 chapter_id (쉼표로 여러 개, 그 사람에게 보이는 첫 챕터). 출입증 체크인 화면의 NEXT CLASS 카드. 일본어 과정 날짜는 next_class_date_ja 줄을 따로 두면 그것을 쓴다'],
    ['live_in_usd_per_min', 0.005, 'Live 음성 입력 요금 (분당 달러, 공식 요금표 2026-10 기준)'],
    ['live_out_usd_per_min', 0.018, 'Live 음성 출력 요금 (분당 달러)'],
    ['text_in_usd_per_m', 0.75, '텍스트 모델 입력 요금 (100만 토큰당 달러). 2027-01-01부터 1.50'],
    ['text_out_usd_per_m', 3.75, '텍스트 모델 출력 요금 (100만 토큰당, 생각 포함). 2027-01-01부터 7.50'],
    ['cost_safety_factor', 1.5, '예상 비용에 곱하는 여유 배수 (지시문·받아쓰기 글자 등 문서에 없는 비용 대비)'],
    ['daily_pron_limit', 50, '학생 1명당 하루 발음 코칭 횟수 상한'],
    ['gloss_model', 'gemini-3.5-flash-lite', '자막 도우미(일본어 로마자, 뜻)용 빠른 모델 (생각 minimal). 비우면 text_model'],
    ['pron_model', 'gemini-3.5-flash-lite', '발음 코칭용 빠른 모델 (생각 minimal, 소리를 듣는 모델: gemini-3.5-flash-lite 또는 gemini-3.6-flash). 비우면 text_model (느림)'],
    ['fallback_text_model', '', '피드백을 만들 때 text_model이 계속 붐비면(503 등) 한 번 더 시도할 다른 모델. 비우면 쓰지 않음. 예: gemini-3.6-flash (같은 요금)'],
    ['diag_log', true, '피드백 진단 기록을 quality 탭에 남김 (TRUE 켜짐 / FALSE 꺼짐, 비우면 켜짐). 대화 내용·이름은 남기지 않음'],
    ['daily_word_published', 'preview', '오늘의 단어를 누구에게 보일지: preview(선생님·테스터만, students 탭 role이 teacher·tester), TRUE(모든 영어 과정 학생), FALSE(아무에게도). 챕터의 published와 같은 뜻'],
    ['daily_explain_limit', 3, '오늘의 단어 설명하기: 학생 1명이 하루에 받을 수 있는 피드백 횟수 (선생님·테스터는 제한 없음)'],
    ['explain_model', 'gemini-3.5-flash-lite', '오늘의 단어 설명하기 피드백용 빠른 모델 (생각 minimal). 비우면 text_model'],
    ['daily_word_start', '2026-10-22', '오늘의 단어 #1 날짜 (yyyy-mm-dd). 이 날부터 words 탭의 order 순서대로 하루에 한 단어 (한국 시간 자정에 바뀜, 끝까지 가면 처음부터). 비우면 오늘의 단어를 보여 주지 않음'],
    ['learning_path_published', 'preview', '학습 단계 유도(문장 연습 3단계 → AI 대화 3단계 흐름)를 누구에게 보일지: preview(선생님·테스터만, students 탭 role이 teacher·tester), TRUE(모든 학생), FALSE(아무에게도). 챕터의 published와 같은 뜻'],
    ['current_chapter', '', '지금 수업 중인 챕터의 chapter_id (예: ci01). 학습 기록이 없는 학생의 홈 카드가 이 챕터의 1단계를 가리킨다. 과정마다 다르면 쉼표로 여러 개 (예: ci01, ja01) — 그 학생에게 보이는 첫 챕터를 쓴다. 비우면 Beginner 첫 장'],
    ['tts_model', 'gemini-3.8-flash-tts', 'AI 음성 파일을 만드는 모델 (139단계, 메뉴 \'음성 만들기\'). 2026-09-22 정식 모델. 더 싼 모델: gemini-3.8-flash-lite-tts'],
    ['tts_voice', '', 'AI 음성 파일의 목소리 이름 (Gemini 기본 목소리, 예: Achird · Sulafat · Vindemiatrix · Kore). 비우면 만들지 않는다. 바꾸면 모든 음성을 다시 만든다'],
    ['tts_style', 'Speak clearly and a little slowly, like a kind nurse talking to a patient.', 'AI 음성 파일의 말투 안내 (영어 한 줄). 바꾸면 모든 음성을 다시 만든다'],
    ['tts_in_usd_per_m', 0.5, 'AI 음성 만들기 글자 입력 요금 (100만 토큰당 달러, 2026-12 기준). 2027-01-01부터 1.00'],
    ['tts_out_usd_per_m', 9, 'AI 음성 만들기 음성 출력 요금 (100만 토큰당 달러, 음성 1초 = 25토큰). 2027-01-01부터 18'],
    ['slip_legend', SLIP_LEGEND_DEFAULT, '검사 결과 슬립 아래에 보이는 결과 약어 풀이 (· 로 구분, \'약어 뜻\'). 챕터마다 그 챕터 슬립에 나오는 약어만 보인다. 비우면 보이지 않음 (실전처럼 글자만)']
  ],
  // 오늘의 단어 예시 (67단계): 수업 단어와 일상 단어를 섞었다. Kevin이 시트에서 고치고 아래에 더 붙인다.
  words: [
    [1, 'knees', '무릎', 'Please bend your knees.', 'en', true, 'Part of your leg. You bend it to sit down.'],
    [2, 'smile', '웃다, 미소', '', 'en', true, 'You do this with your mouth when you are happy.'],
    [3, 'sting', '따끔하다', 'The medicine may sting a little.', 'en', true, 'A short, sharp pain, like from a bee or a needle.'],
    [4, 'mouth', '입', 'The esophagus is the tube from your mouth to your stomach.\nPlease open your mouth wide.', 'en', true, 'You eat and talk with it.'],
    [5, 'lunch', '점심', '', 'en', true, 'The meal you eat in the middle of the day.'],
    [6, 'relax', '힘을 빼다', "It's okay. Relax your shoulders.", 'en', true, 'To rest and let your body go soft, not tight.'],
    [7, 'polyp', '용종', 'A polyp is a small bump on the inside of your stomach.', 'en', true, 'A small bump that can grow on the inside of the stomach.'],
    [8, 'nurse', '간호사', '', 'en', true, 'A person who takes care of patients in a hospital.'],
    [9, 'shirt', '윗옷', 'Please lift your shirt a little.', 'en', true, 'You wear it on the top part of your body.'],
    [10, 'teeth', '이 (치아)', 'It protects your teeth.', 'en', true, 'They are white and in your mouth. You bite with them.'],
    [11, 'lemon', '레몬', '', 'en', true, 'A yellow fruit. It tastes sour.'],
    [12, 'awake', '깨어 있는', 'You will be awake during the test.', 'en', true, 'Not sleeping. Your eyes are open.'],
    [13, 'sleep', '자다, 잠', 'You will fall asleep soon.', 'en', true, 'You do this in bed at night.'],
    [14, 'water', '물', '', 'en', true, 'You drink it. It has no color.'],
    [15, 'ulcer', '궤양', '', 'en', true, 'A sore on the inside of the stomach. It can hurt.'],
    [16, 'chest', '가슴', '', 'en', true, 'The front of your body, between your neck and your belly.'],
    [17, 'blood', '피', '', 'en', true, 'It is red and moves all around your body.'],
    [18, 'colon', '대장', '', 'en', true, 'A long part of your gut near the end. A camera test checks it.'],
    [19, 'dizzy', '어지러운', '', 'en', true, 'When the room seems to spin around you.'],
    [20, 'happy', '행복한', '', 'en', true, 'How you feel on a good day. The opposite of sad.'],
    // 생활 습관 안내 (68단계, Kevin): 결과 설명·조직검사(Bx)·CLO 검사 뒤 '맵고 짠 음식은 피하세요'를 자주 말한다
    [21, 'salty', '짠', 'Please avoid spicy and salty food.\nTry not to eat too much salty food.', 'en', true, 'Chips and soy sauce taste like this.'],
    [22, 'spicy', '매운', 'Please avoid spicy and salty food.\nTry not to eat too much spicy food.', 'en', true, 'Kimchi and hot peppers taste like this.']
  ]
};

/** 편집기에서 한 번 실행: 탭과 칸 이름을 만들고 예시 내용을 채운다. */
function setup() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  const log = [];

  Object.keys(SCHEMA).forEach(function (name) {
    let sheet = ss.getSheetByName(name);
    if (!sheet) {
      sheet = ss.insertSheet(name);
      log.push('탭 생성: ' + name);
    }
    const headers = SCHEMA[name];
    const lastCol = Math.max(sheet.getLastColumn(), 1);
    const firstRow = sheet.getRange(1, 1, 1, lastCol).getValues()[0].map(function (h) { return String(h).trim(); });
    if (firstRow.join('') === '') {
      sheet.getRange(1, 1, 1, headers.length).setValues([headers]).setFontWeight('bold');
      sheet.setFrozenRows(1);
      log.push('칸 이름 작성: ' + name);
    } else {
      // 새 버전에서 생긴 칸(예: students의 role)이 없으면 오른쪽 끝에 추가한다. 기존 칸은 건드리지 않는다.
      const missing = headers.filter(function (h) { return firstRow.indexOf(h) < 0; });
      if (missing.length) {
        sheet.getRange(1, lastCol + 1, 1, missing.length).setValues([missing]).setFontWeight('bold');
        log.push('칸 추가 (' + name + '): ' + missing.join(', '));
      }
    }
    // 생년월일은 날짜로 자동 변환되지 않도록 글자 형식으로 고정
    if (headers.indexOf('dob') >= 0) {
      sheet.getRange(1, headers.indexOf('dob') + 1, sheet.getMaxRows(), 1).setNumberFormat('@');
    }
    if (SEED[name] && sheet.getLastRow() < 2) {
      const rows = SEED[name];
      sheet.getRange(2, 1, rows.length, rows[0].length).setValues(rows);
      log.push('예시 내용 ' + rows.length + '줄: ' + name);
    } else if (name === 'prompts' || name === 'settings') {
      // 새 버전에서 생긴 줄(예: 지시문 feedback-v1, 요금 설정)이 없으면 추가한다. 이미 있는 줄은 값을 바꾸지 않는다.
      const have = sheet.getRange(1, 1, sheet.getLastRow(), 1).getValues().map(function (r) { return String(r[0]).trim(); });
      SEED[name].forEach(function (row) {
        if (have.indexOf(row[0]) < 0) {
          sheet.appendRow(row);
          log.push('줄 추가 (' + name + '): ' + row[0]);
        }
      });
    }
  });

  // 오늘의 단어: 영어 5글자가 아니라서 건너뛰는 단어를 알려 준다 (67단계)
  forgetTable_('words');
  const skipped = readTable_('words').filter(function (r) {
    return isTrue_(r.active) && courseOf_(r) === 'en' && !/^[a-z]{5}$/.test(String(r.word || '').trim().toLowerCase());
  }).map(function (r) { return String(r.word); });
  if (skipped.length) log.push('words 탭: 영어 5글자가 아니라서 건너뛰는 단어 — ' + skipped.join(', '));

  // 처음 생기는 빈 기본 탭(Sheet1 / 시트1) 정리
  ['Sheet1', '시트1'].forEach(function (n) {
    const s = ss.getSheetByName(n);
    if (s && s.getLastRow() === 0 && ss.getSheets().length > 1) {
      ss.deleteSheet(s);
      log.push('빈 기본 탭 삭제: ' + n);
    }
  });

  const msg = log.length ? log.join('\n') : '이미 모두 준비되어 있어요. 바뀐 것 없음.';
  console.log(msg);
  return msg;
}


/* ───────────────────────── 3단계: 웹 앱 입구 ───────────────────────── */

/** 웹 앱 주소로 들어오는 요청을 받는다. 지금은 상태 확인(ping)만 한다. */
function doGet(e) {
  const action = (e && e.parameter && e.parameter.action) || 'ping';
  try {
    if (action === 'ping') {
      return json_({ ok: true, server: SERVER_VERSION, time: new Date().toISOString() });
    }
    // 챕터 목록은 v0.23부터 로그인한 뒤 doPost(action=chapters)로만 준다 (과정별로 다른 목록).
    return json_({ ok: false, error: 'UNKNOWN_ACTION' });
  } catch (err) {
    console.error(err);
    return json_({ ok: false, error: 'SERVER_ERROR' });   // 자세한 오류는 로그에만 남긴다
  }
}

function json_(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(ContentService.MimeType.JSON);
}

/** 편집기에서 한 번 실행: API 키가 작동하는지 확인하고, 쓸 수 있는 음성(Live) 모델 이름을 보여준다. */
function checkApiKey() {
  const key = PropertiesService.getScriptProperties().getProperty('GEMINI_API_KEY');
  if (!key) {
    console.log('API 키가 없어요. 프로젝트 설정 → 스크립트 속성에 GEMINI_API_KEY를 추가해 주세요.');
    return;
  }
  const res = UrlFetchApp.fetch('https://generativelanguage.googleapis.com/v1beta/models?pageSize=1000', {
    headers: { 'x-goog-api-key': key },
    muteHttpExceptions: true
  });
  const code = res.getResponseCode();
  if (code !== 200) {
    console.log('API 키 확인 실패 (응답 코드 ' + code + '). 키를 다시 복사해 붙여 넣었는지 확인해 주세요.');
    return;
  }
  const models = (JSON.parse(res.getContentText()).models || []).map(function (m) { return m.name.replace('models/', ''); });
  const live = models.filter(function (n) { return /live|native-audio/i.test(n); });
  const flash = models.filter(function (n) { return /flash/i.test(n) && !/live|native-audio|tts|image/i.test(n); });
  console.log('OK: API 키가 작동해요. 사용 가능한 모델 ' + models.length + '개');
  console.log('음성(Live) 모델 후보:\n' + (live.length ? live.join('\n') : '(없음)'));
  console.log('텍스트(Flash) 모델 후보:\n' + (flash.length ? flash.slice(0, 15).join('\n') : '(없음)'));
}


/* ───────────────────────── 4단계: 챕터 목록 ───────────────────────── */

// 한 번의 요청 안에서는 같은 탭을 한 번만 읽는다 (v0.32). 대화 시작 한 번에 settings를 3번, sessions를 2번 읽고 있었다.
// Apps Script는 요청마다 이 값을 새로 만들므로 다음 요청은 시트를 다시 읽는다 (시트에서 고친 내용이 바로 반영됨).
// 탭에 쓰는 곳은 forgetTable_()로 지워, 같은 요청 안에서 쓴 뒤에 읽어도 새 값을 읽게 한다.
const TABLE_MEMO_ = {};
// 걸린 시간 기록 (v0.32): 요청이 끝나면 doPost가 실행 기록에 '시트 읽기 몇 번·몇 초, Gemini 몇 초'를 남긴다.
const TIMING_ = { reads: 0, readMs: 0, aiCalls: 0, aiMs: 0 };

function forgetTable_(name) {
  delete TABLE_MEMO_[name];
}

/** 시트 탭 하나를 [{칸이름: 값, ...}, ...] 형태로 읽는다. 칸 이름(1행)으로 찾으므로 칸 순서가 바뀌어도 괜찮다. */
function readTable_(name) {
  if (!TABLE_MEMO_[name]) {
    const started = Date.now();
    const sheet = SpreadsheetApp.getActiveSpreadsheet().getSheetByName(name);
    TABLE_MEMO_[name] = !sheet || sheet.getLastRow() < 2 ? []
      : sheet.getRange(1, 1, sheet.getLastRow(), sheet.getLastColumn()).getValues();
    TIMING_.reads++;
    TIMING_.readMs += Date.now() - started;
  }
  // 읽은 값은 그대로 두고 매번 새 객체를 만든다 (부르는 쪽이 객체를 고쳐도 다음 읽기에 섞이지 않게).
  const values = TABLE_MEMO_[name];
  if (values.length < 2) return [];
  const headers = values[0].map(function (h) { return String(h).trim(); });
  return values.slice(1)
    .filter(function (row) { return row.join('') !== ''; })
    .map(function (row) {
      const obj = {};
      headers.forEach(function (h, i) { if (h) obj[h] = row[i]; });
      return obj;
    });
}

/** TRUE / 'TRUE' / 'true' / 1 을 모두 참으로 본다. */
function isTrue_(v) {
  return v === true || String(v).trim().toUpperCase() === 'TRUE' || String(v).trim() === '1';
}

/** 환자 말 자막 방식: tap(눌러서 보기, 기본) / show(항상 보기) / off(안 보임) */
function captionMode_(v) {
  const mode = String(v || '').trim().toLowerCase();
  return mode === 'show' || mode === 'off' ? mode : 'tap';
}

/** 학생·챕터 줄의 과정. 빈칸이면 영어(en). */
function courseOf_(row) {
  return String((row && row.course) || '').trim().toLowerCase() || 'en';
}

/** 이 사람이 그 과정의 챕터를 쓸 수 있는지. 학생은 자기 과정만, 선생님은 모든 과정 (30단계). */
function canUseCourse_(student, course) {
  return roleOf_(student) === 'teacher' || courseOf_(student) === course;
}

/**
 * 이 사람이 쓸 수 있는 공개 챕터면 그 챕터 줄, 아니면 null. 대화 시작·발음 코칭에서 다른 과정의 챕터를 막는다.
 * 기능(지시문·받아쓰기 언어·읽기)은 학생의 과정이 아니라 챕터의 과정을 따른다 — 선생님이 두 과정을 모두 연습하므로.
 */
function usableChapter_(chapterId, student) {
  return readTable_('chapters').filter(function (c) {
    return String(c.chapter_id) === chapterId && chapterVisible_(c, student) && canUseCourse_(student, courseOf_(c));
  })[0] || null;
}

/**
 * 미리 보기 (43단계): chapters 탭 published 칸이 TRUE면 모두, preview면 선생님(role: teacher)과
 * 테스터(role: tester)만 본다. 새 챕터를 학생에게 열기 전에 시험해 보는 용도. FALSE·빈칸은 아무도 못 본다.
 */
function isPreview_(chapter) {
  return String((chapter && chapter.published) || '').trim().toLowerCase() === 'preview';
}
function canPreview_(student) {
  const role = String((student && student.role) || '').trim().toLowerCase();
  return role === 'teacher' || role === 'tester';
}
/** 선생님·테스터 계정: 미리 보기를 볼 수 있고, 선생님 요약의 학습 통계에서는 빠진다 (44단계) */
function isTestAccount_(student) {
  return canPreview_(student);
}

function chapterVisible_(chapter, student) {
  return isTrue_(chapter.published) || (isPreview_(chapter) && canPreview_(student));
}

/** 이 사람이 쓸 수 있는 공개(published) 챕터를 과정별·순서(order)대로. 학생 화면에 필요한 칸만 보낸다. */
function listChapters_(student) {
  // 문장 연습: 챕터별로 active인 문장을 순서대로 붙인다 (drills 탭이 없으면 빈 목록)
  const drills = {};
  readTable_('drills')
    .filter(function (d) { return d.drill_id && d.sentence && isTrue_(d.active); })
    .sort(function (a, b) { return Number(a.order) - Number(b.order); })
    .forEach(function (d) {
      const id = String(d.chapter_id);
      (drills[id] = drills[id] || []).push({
        // 153단계: 문장 연습·음성은 수검자 표시({…|call} 등)만 벗긴 원래 문장
        drill_id: String(d.drill_id), situation: String(d.situation || ''), sentence: plainMarks_(d.sentence), pron: plainMarks_(d.pron),
        // 학습 단계 유도 (102단계): 묶음, 문항 유형, 한국어 큐
        group: String(d.group || '').trim(), kind: drillKind_(d), cue: String(d.cue || '').trim() || String(d.situation || '')
      });
    });
  // 대화 전 화면의 EMR 카드 (119단계): 켜진 시나리오의 차트 칸만
  // 153단계: 수검자 표시가 있는 문장은 그 수검자로 바꾼 결과(lines: drill_id → 대괄호 뺀 문장)를 붙인다 (대화 전 미리 보기용)
  const courses = {};
  readTable_('chapters').forEach(function (c) { courses[String(c.chapter_id)] = courseOf_(c); });
  const briefs = {};
  readTable_('scenarios')
    .filter(function (sc) { return sc.scenario_id && isTrue_(sc.active); })
    .forEach(function (sc) {
      const id = String(sc.chapter_id);
      const brief = scenarioBrief_(sc);
      const lines = {};
      readTable_('drills')
        .filter(function (d) { return String(d.chapter_id) === id && d.drill_id && d.sentence && isTrue_(d.active) && hasMarks_(d.sentence); })
        .forEach(function (d) { lines[String(d.drill_id)] = noBrackets_(fillMarks_(d.sentence, sc, courses[id] || 'en')); });
      if (Object.keys(lines).length) brief.lines = lines;
      // 154단계: answers로 대본 줄이 걸러지는 시나리오만, 그 수검자의 대본 줄(drill_id, 순서대로)을 붙인다 (대화 전 미리 보기용)
      const course = courses[id] || 'en';
      const mine = scriptLines_(id, parseAnswers_(sc.answers), sc, course);
      if (mine.length < scriptLines_(id, parseAnswers_(''), sc, course).length) brief.script = mine.map(function (l) { return l.id; });
      (briefs[id] = briefs[id] || []).push(brief);
    });
  return readTable_('chapters')
    .filter(function (c) { return c.chapter_id && chapterVisible_(c, student) && canUseCourse_(student, courseOf_(c)); })
    .sort(function (a, b) {
      return (courseOf_(a) === 'en' ? 0 : 1) - (courseOf_(b) === 'en' ? 0 : 1) ||
        (courseOf_(a) < courseOf_(b) ? -1 : courseOf_(a) > courseOf_(b) ? 1 : 0) || Number(a.order) - Number(b.order);
    })
    .map(function (c) {
      return {
        chapter_id: String(c.chapter_id),
        course: courseOf_(c),
        order: Number(c.order),
        title: String(c.title || ''),
        goal: String(c.goal || ''),
        keywords: String(c.keywords || '').split(',').map(function (k) { return k.trim(); }).filter(Boolean),
        ai_captions: captionMode_(c.ai_captions),
        preview: isPreview_(c),   // 미리 보기 챕터 (선생님·테스터에게만 보임) — 앱이 '미리 보기' 표시를 붙인다
        level: chapterLevel_(c),   // 난이도 탭 (99단계) — 앱이 이 값으로 탭을 나눈다
        checklist: checklistOf_(c),
        drills: drills[String(c.chapter_id)] || [],
        scenarios: briefs[String(c.chapter_id)] || []
      };
    });
}


/**
 * 대화 전 화면의 EMR (119단계): 이름 · 성별 · 생년월일 · 검사 · 수면 여부(with / without / 빈칸).
 * 슬립이 있으면 검사·수면은 슬립의 G/C·+/−에서 (결과는 보내지 않는다). 검사 칸이 'Result'로 시작하면(결과 설명 챕터) 검사는 빈칸.
 * 검사 글의 'with/without sedation'은 수면 여부로 옮기고 검사에서는 뺀다.
 */
function scenarioBrief_(sc) {
  const slip = parseSlip_(sc.slip);
  let exam = String(sc.exam || '').trim();
  let sedation = '';
  if (slip) {
    exam = slip.exams.map(function (x) { return x === 'G' ? 'stomach endoscopy' : 'colonoscopy'; }).join(' and ');
    sedation = slip.sedation === '+' ? 'with' : slip.sedation === '-' ? 'without' : '';
  } else if (/^result\b/i.test(exam)) {
    exam = '';
  } else {
    const m = exam.match(/\s*\b(with|without)\s+sedation\b/i);
    if (m) { sedation = m[1].toLowerCase(); exam = exam.replace(m[0], '').trim(); }
  }
  return { scenario_id: String(sc.scenario_id), name: String(sc.name || ''), sex: String(sc.sex || ''), dob: formatDob_(sc.dob), exam: exam, sedation: sedation };
}

/**
 * 문항 유형 (102단계): drills 탭 kind 칸이 word·sentence면 그대로. 비어 있으면 자동 —
 * 문장 전체가 [대괄호] 하나(예: [glaucoma])이거나 situation이 '단어:'로 시작하면 word, 그 밖은 sentence.
 * word는 문장 틀 없이 전체가 빈칸인 단어 문항이다.
 */
function drillKind_(d) {
  const v = String(d.kind || '').trim().toLowerCase();
  if (v === 'word' || v === 'sentence') return v;
  return /^\[[^\]]+\]$/.test(plainMarks_(d.sentence).trim()) || /^단어\s*:/.test(String(d.situation || '').trim()) ? 'word' : 'sentence';
}

/**
 * 학습 단계 유도 (102단계)를 이 사람에게 보여 줄지. settings learning_path_published가 preview면 선생님·테스터만,
 * TRUE면 모두, 그 밖(FALSE·빈칸)이면 아무에게도. 오늘의 단어(daily_word_published)와 같은 방식.
 */
function learningPath_(student) {
  const v = getSettings_().learning_path_published;
  const preview = isPreview_({ published: v });
  return { on: preview ? canPreview_(student) : isTrue_(v), preview: preview };
}

/**
 * 지금 수업 중인 챕터 (112단계): settings current_chapter에 적힌 chapter_id(쉼표로 여러 개) 중
 * 이 사람의 챕터 목록(list)에 있는 첫 챕터. 비었거나 볼 수 있는 챕터가 없으면 빈 글 (앱은 Beginner 첫 장).
 */
function currentChapter_(list) {
  const ids = String(getSettings_().current_chapter || '').split(',').map(function (x) { return x.trim(); }).filter(Boolean);
  for (let i = 0; i < ids.length; i++) {
    if (list.some(function (c) { return c.chapter_id === ids[i]; })) return ids[i];
  }
  return '';
}

/** chapters 탭 level 칸 (99단계): intermediate·advanced가 아니면(빈칸 포함) 모두 beginner. */
function chapterLevel_(chapter) {
  const v = String((chapter && chapter.level) || '').trim().toLowerCase();
  return v === 'intermediate' || v === 'advanced' ? v : 'beginner';
}

/**
 * 챕터의 안내 체크리스트 (33단계). 시트 칸 하나에 한 줄에 하나씩 적는다. 앞의 번호·글머리표(1. 1) - •)는 떼고,
 * '(선택)'으로 시작하면 가끔만 하는 안내(optional: 안 해도 빠뜨린 것으로 세지 않음). 최대 20개, 한 줄 200자.
 * '한국어 | English'처럼 | 뒤에 따라 읽을 문장을 적으면 en으로 따로 둔다 (화면에서 한국어 아래에 보이고, 피드백의 판단 기준이 된다).
 * 영어를 따로 두는 것은 나중에 난이도(Beginner 등)에 따라 숨기거나 보이기 위해서다.
 * '한국어 | 日本語 | romaji'처럼 | 를 하나 더 쓰면 그 뒤는 읽기(py, 98단계). 화면에만 보이고 피드백 판단에는 쓰지 않는다.
 * '(수면)'·'(대장)'·'(위)'로 시작하면 그 검사를 받는 상대에게만 하는 안내 (when, 100단계). 시나리오의 exam 글자로 가린다 (checklistFor_).
 * 결과: [{ text, en, py, optional, sex, when? }]. when은 표시가 있는 줄에만 있다.
 */
function checklistOf_(chapter) {
  return String((chapter && chapter.checklist) || '').split(/\r?\n/)
    .map(function (line) { return line.trim().replace(/^(\d+\s*[.)]|[-•])\s*/, '').trim(); })
    .filter(Boolean)
    .slice(0, 20)
    .map(function (line) {
      const parts = line.split('|');
      let ko = parts[0].trim();
      const en = parts.length > 1 ? parts[1].trim().slice(0, 200) : '';
      const py = parts.length > 2 ? parts.slice(2).join('|').trim().slice(0, 200) : '';
      // 앞의 표시 (순서 상관없이 여러 개): (선택) 가끔만 하는 안내 / (남성)·(여성) 그 성별의 상대에게만 하는 안내 (v0.35)
      // (수면)·(대장)·(위) 그 검사를 받는 상대에게만 하는 안내 (100단계)
      let optional = false;
      let sex = '';
      const when = [];
      let m;
      while ((m = ko.match(/^\((선택|남성|여성|수면|대장|위)\)\s*/))) {
        if (m[1] === '선택') optional = true;
        else if (m[1] === '남성' || m[1] === '여성') sex = m[1] === '남성' ? 'male' : 'female';
        else when.push({ '수면': 'sedation', '대장': 'colon', '위': 'stomach' }[m[1]]);
        ko = ko.slice(m[0].length);
      }
      const out = { text: ko.slice(0, 200), en: en, py: py, optional: optional, sex: sex };
      if (when.length) out.when = when;   // 표시가 없는 줄은 지금과 같은 모양
      return out;
    })
    .filter(function (item) { return item.text; });
}

// 체크리스트의 검사 표시 (100단계)와 시나리오 exam 글자의 짝. 'without sedation'에는 'with sedation'이 들어 있지 않다.
const CHECKLIST_EXAM = { sedation: /with sedation/i, colon: /colon/i, stomach: /stomach/i };

/** 이 대화의 상대에게 해당하는 체크리스트 항목만 (성별은 시나리오 sex 칸, 검사는 exam 칸). 표시가 없는 항목은 모두에게. */
function checklistFor_(checklist, scenario) {
  const sex = String((scenario && scenario.sex) || '').trim().toLowerCase();
  const exam = String((scenario && scenario.exam) || '');
  return checklist.filter(function (item) {
    return (!item.sex || item.sex === sex) &&
      (item.when || []).every(function (w) { return CHECKLIST_EXAM[w].test(exam); });
  });
}


/* ───────────────────────── 5-1단계: 접속 코드 ───────────────────────── */

// 10분 동안 틀린 접속 코드가 이 횟수에 닿으면, 그 뒤의 틀린 코드는 잠시 막는다 (코드 무작위 대입 방지).
// 맞는 코드는 잠금과 상관없이 통과한다 (v0.57) — 누가 틀린 코드를 쏟아부어도 학생이 막히지 않게.
const LOGIN_FAIL_LIMIT = 20;

/** 접속 코드처럼 주소(URL)에 남으면 안 되는 값은 POST 본문으로 받는다. 접속 코드는 로그에 남기지 않는다. */
function doPost(e) {
  let body;
  try {
    body = JSON.parse((e && e.postData && e.postData.contents) || '{}');
  } catch (err) {
    return json_({ ok: false, error: 'BAD_REQUEST' });   // 본문에 코드가 있을 수 있으므로 로그에 남기지 않는다
  }
  const started = Date.now();
  const out = handlePost_(body);
  logTiming_(body.action, started);
  return out;
}

/**
 * 요청 하나에 걸린 시간을 실행 기록(Apps Script 편집기 → 실행)에 한 줄로 남긴다 (v0.32).
 * 예) [시간] pronounce 전체 4.1초 · 시트 읽기 6번 0.9초 · Gemini 1번 2.8초 · 나머지 0.4초
 * 접속 코드나 대화 내용은 남기지 않는다.
 */
function logTiming_(action, started) {
  const sec = function (ms) { return (ms / 1000).toFixed(1) + '초'; };
  const total = Date.now() - started;
  console.log('[시간] ' + String(action || '?').slice(0, 20) + ' 전체 ' + sec(total) +
    ' · 시트 읽기 ' + TIMING_.reads + '번 ' + sec(TIMING_.readMs) +
    ' · Gemini ' + TIMING_.aiCalls + '번 ' + sec(TIMING_.aiMs) +
    ' · 나머지 ' + sec(Math.max(0, total - TIMING_.readMs - TIMING_.aiMs)));
}

function handlePost_(body) {
  try {
    if (body.action === 'login') {
      const result = login_(body.code);
      result.server = SERVER_VERSION;
      return json_(result);
    }
    if (body.action === 'chapters') {
      const auth = auth_(body.code);
      if (!auth.ok) return json_(auth);
      const list = listChapters_(auth.student);
      return json_({ ok: true, server: SERVER_VERSION, chapters: list, daily_word: dailyWord_(auth.student),
        learning_path: learningPath_(auth.student), current_chapter: currentChapter_(list) });
    }
    if (body.action === 'talk') {
      const result = startTalk_(body.code, String(body.chapter_id || ''), talkMode_(body.mode), String(body.scenario_id || ''));
      result.server = SERVER_VERSION;
      return json_(result);
    }
    if (body.action === 'feedback') {
      return json_(feedback_(body.code, String(body.session_id || ''), body.lines));
    }
    if (body.action === 'share') {
      return json_(share_(body.code, String(body.session_id || ''), body.confidence, body.difficulty, body.lines));
    }
    if (body.action === 'summary') {
      const result = teacherSummary_(body.code, body.refresh === true, String(body.course || ''));
      result.server = SERVER_VERSION;
      return json_(result);
    }
    if (body.action === 'student_talks') {
      return json_(studentTalks_(body.code, String(body.student_id || '')));
    }
    if (body.action === 'pronounce') {
      return json_(pronounce_(body.code, String(body.drill_id || ''), body.level === 'korean' ? 'korean' : 'blank', String(body.audio || '')));
    }
    if (body.action === 'explain_word') {
      return json_(explainWord_(body.code, String(body.text || '')));
    }
    if (body.action === 'gloss') {
      return json_(gloss_(body.code, String(body.session_id || ''), String(body.text || '')));
    }
    if (body.action === 'set_avatar') {
      return json_(setAvatar_(body.code, String(body.avatar || '')));
    }
    if (body.action === 'audio') {
      return json_(audioFor_(body.code, body.texts));
    }
    if (body.action === 'end') {
      return json_(endSession_(body.code, String(body.session_id || ''), body.duration_sec, String(body.end_reason || ''), body.ai_audio_sec));
    }
    return json_({ ok: false, error: 'UNKNOWN_ACTION' });
  } catch (err) {
    console.error(err);
    return json_({ ok: false, error: 'SERVER_ERROR' });
  }
}

/** 코드가 맞고 상태가 active인 학생이면 이름만 돌려준다. 대소문자와 앞뒤 공백은 무시한다.
    122단계: 출입증 정보(badge)와 다음 수업(next_class)을 더한다 (앱은 123단계부터 쓴다) */
function login_(code) {
  const auth = auth_(code);
  if (!auth.ok) return auth;
  return {
    ok: true, name: String(auth.student.display_name || auth.student.student_id),
    role: roleOf_(auth.student), avatar: String(auth.student.avatar || '').trim(), course: courseOf_(auth.student),
    badge: badgeOf_(auth.student), next_class: nextClass_(auth.student)
  };
}

/* ───────────────────────── 122단계: 출입증 체크인 ───────────────────────── */

// 소속·역할 칸이 비었을 때 과정별 기본값 (중국어 과정은 2026-11-21에 없앴다)
const BADGE_DEFAULTS = { en: { dept: 'ENDOSCOPY UNIT', role: 'Nurse English' }, ja: { dept: 'JAPANESE STUDY', role: '日本語' } };

/** 날짜 칸(Date 또는 'yyyy-MM-dd' 글자)을 한국 시간 'yyyy-MM-dd'로. 알 수 없으면 빈 글 */
function dayOf_(v) {
  if (v instanceof Date && !isNaN(v.getTime())) return Utilities.formatDate(v, 'Asia/Seoul', 'yyyy-MM-dd').slice(0, 10);
  const m = String(v || '').trim().match(/^(\d{4})[-.\/](\d{1,2})[-.\/](\d{1,2})/);
  return m ? m[1] + '-' + ('0' + m[2]).slice(-2) + '-' + ('0' + m[3]).slice(-2) : '';
}

/** 출입증: 소속 · 역할 · 번호(students 탭 badge_* 칸, 비면 과정별 기본값 · 번호는 빈 글) · SINCE(created_at, 'yyyy.MM.dd') */
function badgeOf_(student) {
  const def = BADGE_DEFAULTS[courseOf_(student)] || BADGE_DEFAULTS.en;
  return {
    dept: String(student.badge_dept || '').trim() || def.dept,
    role: String(student.badge_role || '').trim() || def.role,
    no: String(student.badge_no || '').trim(),
    since: dayOf_(student.created_at).replace(/-/g, '.')
  };
}

/**
 * 다음 수업: 날짜는 settings next_class_date (영어 외 과정은 next_class_date_<과정>이 있으면 그것, 예: next_class_date_ja),
 * 챕터는 next_class_chapter(쉼표로 여러 개) 중 이 사람에게 보이는 첫 챕터. 둘 다 없으면 null.
 * { date: 'yyyy-MM-dd' 또는 '', chapter_id, order, title } — 챕터가 없으면 chapter_id·title은 빈 글, order는 0
 */
function nextClass_(student) {
  const settings = getSettings_();
  const course = courseOf_(student);
  const own = course !== 'en' ? dayOf_(settings['next_class_date_' + course]) : '';
  const date = own || dayOf_(settings.next_class_date);
  const ids = String(settings.next_class_chapter || '').split(',').map(function (x) { return x.trim(); }).filter(Boolean);
  const chapters = readTable_('chapters');
  let chapter = null;
  for (let i = 0; i < ids.length && !chapter; i++) {
    chapter = chapters.filter(function (c) {
      return String(c.chapter_id) === ids[i] && chapterVisible_(c, student) && canUseCourse_(student, courseOf_(c));
    })[0] || null;
  }
  if (!date && !chapter) return null;
  return {
    date: date,
    chapter_id: chapter ? String(chapter.chapter_id) : '',
    order: chapter ? Number(chapter.order) || 0 : 0,
    title: chapter ? String(chapter.title || '') : ''
  };
}

/** 접속 코드를 확인하고 학생 정보(students 탭의 한 줄)를 돌려준다. 틀리면 실패 횟수를 센다. */
function auth_(code) {
  code = String(code || '').trim().toLowerCase();
  if (!code) return { ok: false, error: 'INVALID_CODE' };

  const student = findStudent_(code);
  if (student) return { ok: true, student: student };

  const cache = CacheService.getScriptCache();
  const fails = Number(cache.get('login_fails') || 0);
  if (fails >= LOGIN_FAIL_LIMIT) return { ok: false, error: 'TOO_MANY_TRIES' };
  cache.put('login_fails', String(fails + 1), 600);
  // 잠금이 걸리는 순간 한 줄 (접속 코드는 남기지 않는다)
  if (fails + 1 === LOGIN_FAIL_LIMIT) console.log('[로그인] 10분 안에 틀린 접속 코드 ' + LOGIN_FAIL_LIMIT + '번 — 틀린 코드를 잠시 막아요 (맞는 코드는 그대로 들어와요)');
  return { ok: false, error: 'INVALID_CODE' };
}

function findStudent_(code) {
  const found = readTable_('students').filter(function (s) {
    return String(s.access_code).trim().toLowerCase() === code &&
           String(s.status).trim().toLowerCase() === 'active';
  });
  return found.length ? found[0] : null;
}


/* ───────────────────────── 6단계: Gemini Live 음성 연결 ───────────────────────── */

// Gemini Live의 음성 대화 한 번은 최대 15분 (API 한도). 토큰도 그때까지만 쓸 수 있게 한다.
const LIVE_SESSION_MAX_MIN = 15;

/** prompts 탭에서 이름이 kind(예: 'patient', 'feedback')로 시작하고 active인 첫 지시문. */
function activePrompt_(kind) {
  return readTable_('prompts').filter(function (p) {
    return isTrue_(p.active) && String(p.prompt_id).indexOf(kind) === 0;
  })[0];
}

/**
 * 과정에 맞는 지시문. 영어(en)는 지금 이름 그대로(patient-…, feedback-…),
 * 일본어는 앞에 과정을 붙인다 (예: ja-partner-…, ja-feedback-…). 대화 상대는 영어가 아닌 과정에서 'partner'.
 * 그 과정의 지시문이 아직 없으면 없음(→ NO_PROMPT)으로 둔다. 영어 지시문으로 대신하지 않는다.
 * 영어·일본어가 아닌 과정(예: 101단계에서 없앤 중국어 zh)은 시트에 지시문 줄이 남아 있어도 쓰지 않는다 (→ NO_PROMPT).
 */
function coursePrompt_(kind, course) {
  if (course === 'en') return activePrompt_(kind);
  if (course !== 'ja') return null;
  return activePrompt_(course + '-' + (kind === 'patient' ? 'partner' : kind));
}

/**
 * 학생 소개(students 탭 profile 칸)를 지시문에 넣는다. 지시문에 {learner}가 있으면 그 자리에,
 * 없으면 끝에 한 줄을 붙인다. 소개가 비어 있으면 지시문 그대로 (영어 과정의 간호사 학생들은 지금처럼).
 */
function withLearner_(text, student) {
  const profile = String((student && student.profile) || '').trim();
  if (text.indexOf('{learner}') >= 0) return text.replace(/\{learner\}/g, profile || '(none)');
  if (!profile) return text;
  return text + '\nAbout the learner (true facts; use them in hints and example sentences, and never invent other facts about the learner): ' + profile;
}

/**
 * 안내 체크리스트가 있는 챕터는 피드백 지시문 끝에 항목 목록과 판단 방법을 붙인다 (33단계).
 * 지시문(prompts 탭)은 그대로 두고 체크리스트가 있을 때만 붙이므로 다른 챕터의 피드백은 바뀌지 않는다.
 */
function withChecklist_(text, checklist, gentle) {
  if (!checklist.length) return text;
  return text + '\n' + [
    'Guidance checklist (written in Korean): the steps the learner should do in this lesson.',
    checklist.map(function (item, i) {
      return (i + 1) + '. ' + (item.optional ? '(optional) ' : '') + item.text + (item.en ? ' (model sentence: ' + item.en + ')' : '');
    }).join('\n'),
    'For "checklist", return every item number "n" with "done": true if the learner clearly gave that guidance or asked that question',
    '(any wording, at any point, even with small grammar mistakes; it does not need to match the model sentence), otherwise false. Judge only the learner\'s lines.',
    gentle
      ? 'Be generous: if the learner got the main idea of an item across, even partly, in other words, or with mistakes, it is true.'
      : 'If the learner said only part of an item (for example "lie down" without "on your left side"), it is false.'
  ].join('\n');
}

/** chapters 탭 feedback_style 칸이 gentle인 챕터 (v0.44). */
function isGentle_(chapter) {
  return String((chapter && chapter.feedback_style) || '').trim().toLowerCase() === 'gentle';
}

/**
 * 너그러운 피드백 (47단계): gentle 챕터의 피드백 지시문 끝에 붙인다. 문법보다 '상대가 알아들을 수 있었나'를 본다.
 * 147단계 (서버 v0.79): 문장은 prompts 탭 addon-gentle-v1 줄 (기본값 ADDON_GENTLE_PROMPT_V1). 줄이 없거나 꺼져 있으면 붙이지 않는다.
 */
function withGentle_(text) {
  const row = activePrompt_('addon-gentle');
  return row && String(row.text).trim() ? text + '\n' + String(row.text) : text;
}

/**
 * 피드백 글 규칙 (63단계): 모든 피드백 지시문 끝에 붙인다. 어투는 해요체로, 총평은 지시어 없이 이번에 한 일을 짚으며 시작,
 * 받아쓰기 오류를 한국어로 말한 것으로 오해하지 않게. 일본어 과정도 같은 규칙을 일본어로 (95단계).
 * 147단계 (서버 v0.79): 문장은 prompts 탭 addon-writing-v1 줄 (기본값 ADDON_WRITING_PROMPT_V1). {lang}·{a_lang}을 과정에 맞게 바꾼다.
 * 줄이 없거나 꺼져 있으면 붙이지 않는다.
 */
function withWritingRules_(text, course) {
  const row = activePrompt_('addon-writing');
  if (!row || !String(row.text).trim()) return text;
  const lang = course === 'ja' ? 'Japanese' : 'English';
  return text + '\n' + String(row.text)
    .replace(/\{lang\}/g, lang)
    .replace(/\{a_lang\}/g, (lang === 'English' ? 'an ' : 'a ') + lang);
}

/** settings 탭을 {key: value} 로 읽는다. */
function getSettings_() {
  const out = {};
  readTable_('settings').forEach(function (r) { if (r.key) out[String(r.key).trim()] = r.value; });
  return out;
}

/** 접속 코드를 확인한 뒤 대화 한 번 분량의 임시 토큰을 준다. */
function startTalk_(code, chapterId, mode, scenarioId) {
  const auth = auth_(code);
  if (!auth.ok) return auth;
  if (!usableChapter_(chapterId, auth.student)) return { ok: false, error: 'NO_CHAPTER' };
  const limit = checkDailyLimit_(auth.student);
  if (!limit.ok) return limit;
  const budget = checkBudget_();
  if (!budget.ok) return budget;
  const maxSec = Math.min(limit.remainingSec, budget.remainingSec, LIVE_SESSION_MAX_MIN * 60);
  const result = createLiveToken_(chapterId, maxSec, auth.student, mode, scenarioId);
  if (result.ok) {
    result.session_id = logSessionStart_(auth.student, chapterId, result.scenario_id, mode);
    result.limit_sec = maxSec;                                       // 이 대화에서 쓸 수 있는 최대 시간(초)
    result.limit_kind = maxSec === LIVE_SESSION_MAX_MIN * 60 ? 'session'
      : maxSec === budget.remainingSec ? 'budget' : 'daily';
  }
  return result;
}

/**
 * 챕터의 활성 시나리오 하나를 무작위로 고르고, 지시문을 채워 임시 토큰 안에 고정한다.
 * 지시문과 시나리오의 숨은 설정(twist)은 브라우저로 보내지 않는다. 브라우저는 토큰과 환자 차트만 받는다.
 */
function createLiveToken_(chapterId, maxSec, student, mode, scenarioId) {
  maxSec = maxSec || LIVE_SESSION_MAX_MIN * 60;
  const chapter = readTable_('chapters').filter(function (c) {
    return String(c.chapter_id) === chapterId && chapterVisible_(c, student);
  })[0];
  if (!chapter) return { ok: false, error: 'NO_CHAPTER' };

  const scenarios = readTable_('scenarios').filter(function (s) {
    return String(s.chapter_id) === chapterId && isTrue_(s.active);
  });
  if (!scenarios.length) return { ok: false, error: 'NO_SCENARIO' };
  // 대화 전 화면에서 보여 준 시나리오 (119단계). 그 챕터의 켜진 시나리오가 아니면 무작위
  const sc = scenarios.filter(function (s) { return scenarioId && String(s.scenario_id) === scenarioId; })[0] ||
    scenarios[Math.floor(Math.random() * scenarios.length)];

  const course = courseOf_(chapter);
  const prompt = coursePrompt_('patient', course);
  if (!prompt) return { ok: false, error: 'NO_PROMPT' };

  const settings = getSettings_();
  const model = String(settings.live_model || '').trim().replace(/^models\//, '');
  if (!model) return { ok: false, error: 'NO_LIVE_MODEL' };

  const key = PropertiesService.getScriptProperties().getProperty('GEMINI_API_KEY');
  if (!key) return { ok: false, error: 'NO_API_KEY' };

  const built = patientInstruction_(prompt, chapter, sc, student, mode);
  const patient = built.patient;
  const instructionFull = built.text;

  // 받아쓰기 언어: 영어 과정은 영어+한국어, 일본어 과정은 일본어+한국어 (93단계). 한국어는 학생이 막혀서 한국어로 말할 때.
  const lang = course === 'ja' ? 'ja-JP' : 'en-US';

  const setup = {
    model: 'models/' + model,
    generationConfig: { responseModalities: ['AUDIO'] },
    systemInstruction: { parts: [{ text: instructionFull }] },
    // 학생 말 → 글자 (받아쓰기). 언어를 지정하지 않으면 자동 판단하다가 다른 언어(예: 스페인어)로 적는 경우가 있었다.
    // 한국어도 넣어 학생이 한국어로 말하면 한국어로 적히게 한다. 환자 이름·핵심 단어는 더 잘 알아듣도록 단어 힌트로 준다.
    // 모드는 기본값(VERBATIM, 들린 그대로)을 쓴다. SMART는 문법을 다듬어 학생의 실수가 지워진다.
    inputAudioTranscription: {
      languageCodes: [lang, 'ko-KR'],
      customVocabulary: [patient.name].concat(
        String(chapter.keywords || '').split(',').map(function (k) { return k.trim(); }).filter(Boolean))
    },
    outputAudioTranscription: { languageCodes: [lang] }   // 환자·상대(AI) 말 → 글자 (자막)
  };
  // 목소리: settings 탭의 voice_male / voice_female. 비어 있으면 Gemini 기본 목소리.
  const voice = String(settings[patient.sex.toLowerCase() === 'female' ? 'voice_female' : 'voice_male'] || '').trim();
  if (voice) setup.generationConfig.speechConfig = { voiceConfig: { prebuiltVoiceConfig: { voiceName: voice } } };

  // 슬립이 있는 시나리오: 학생이 슬립을 보고 '말하기 시작'을 누를 때 연결하므로, 연결을 시작할 수 있는 시간을 늘린다 (48단계)
  const slip = parseSlip_(sc.slip);
  const startWithinMs = slip ? SLIP_START_WITHIN_SEC * 1000 : 60000;

  // bidiGenerateContentSetup을 넣고 fieldMask를 비우면, 브라우저가 보내는 설정 대신 이 설정이 통째로 쓰인다.
  const now = Date.now();
  const res = UrlFetchApp.fetch('https://generativelanguage.googleapis.com/v1beta/auth_tokens', {
    method: 'post',
    contentType: 'application/json',
    headers: { 'x-goog-api-key': key },
    payload: JSON.stringify({
      uses: 1,
      // 앱이 maxSec에 맞춰 대화를 끝낸다. 토큰은 1분 여유를 두고 만료되어, 앱이 끝내지 못해도 Gemini가 끊는다.
      // 연결은 보통 1분 안에, 슬립이 있으면 10분 안에 시작해야 한다 (공식 한도 20시간보다 훨씬 짧다). 슬립을 보는 시간만큼 만료도 늦춘다
      expireTime: new Date(now + (slip ? startWithinMs : 0) + maxSec * 1000 + 60000).toISOString(),
      newSessionExpireTime: new Date(now + startWithinMs).toISOString(),
      bidiGenerateContentSetup: setup
    }),
    muteHttpExceptions: true
  });
  TIMING_.aiCalls++;
  TIMING_.aiMs += Date.now() - now;
  if (res.getResponseCode() !== 200) {
    // 구글의 오류 설명만 남긴다 (키와 토큰은 남기지 않는다).
    console.error('토큰 발급 실패 (응답 코드 ' + res.getResponseCode() + '): ' + res.getContentText().slice(0, 800));
    return { ok: false, error: 'TOKEN_FAILED' };
  }
  const token = JSON.parse(res.getContentText()).name;
  if (!token) return { ok: false, error: 'TOKEN_FAILED' };

  return {
    ok: true,
    token: token,
    model: model,
    scenario_id: String(sc.scenario_id),
    patient: { name: patient.name, dob: patient.dob, exam: patient.exam, sex: patient.sex },   // sex: 대화 화면의 한 줄 EMR (105단계)
    // 대화 모드 (105단계): 앱이 모드를 보낸 대화에만. 대본·큐카드 카드용 문장 (간호사 대사, 한국어 큐, 짝지은 기본 답). 숨은 설정·변형은 보내지 않는다
    mode: mode || '',
    script: mode ? built.script.map(function (l) { return { n: l.n, nurse: l.nurse, cue: l.cue, answer: l.answer }; }) : null,
    // 검사 결과 슬립 (없으면 null). 소지품 번호는 대화마다 1~12 무작위 (병원 수납함이 12칸, 66단계). start_within_sec: 이 안에 '말하기 시작'을 눌러야 연결된다
    slip: slip ? {
      exams: slip.exams, sedation: slip.sedation, results: slip.results,
      locker: 1 + Math.floor(Math.random() * 12),
      legend: slipLegendFor_(settings.slip_legend, chapterId),
      start_within_sec: SLIP_START_WITHIN_SEC
    } : null
  };
}

// 슬립을 보는 동안 기다려 주는 시간 (48단계). 이 안에 '말하기 시작'을 누르지 않으면 토큰이 만료되어 다시 시작해야 한다.
const SLIP_START_WITHIN_SEC = 600;

/**
 * scenarios 탭 slip 칸을 읽는다: '검사 수면 결과'. 예: 'G + S', 'GC - P', 'G + GU Scar', 'GC + BG / 치질', 'C + B1yr'.
 * 검사: 맨 앞 G(위) / C(대장) / GC(둘 다). 수면: 그다음 + 수면 / - 비수면 (없어도 됨).
 * 결과: 나머지 전부를 적은 그대로 (여러 글자 약어, 한글, 위대장 세트의 '위 결과 / 대장 결과') (v0.46). 결과가 없으면 null.
 */
function parseSlip_(v) {
  const parts = String(v || '').replace(/[−–]/g, '-').trim().split(/\s+/).filter(Boolean);
  if (!parts.length) return null;
  const out = { exams: [], sedation: '', results: [] };
  if (/^[GCgc/]+$/.test(parts[0])) {
    const exam = parts.shift().toUpperCase();
    out.exams = ['G', 'C'].filter(function (x) { return exam.indexOf(x) >= 0; });
  }
  if (parts[0] === '+' || parts[0] === '-') out.sedation = parts.shift();
  const text = parts.join(' ').trim();
  if (text) out.results = [text];
  return out.results.length ? out : null;
}

/**
 * 약어 풀이 중 이 챕터의 (active) 시나리오 슬립에 나오는 약어만 남긴다 (v0.46). 풀이 한 개 = '약어 뜻',
 * 약어는 첫 한글 앞까지 (예: 'GU Scar 위궤양 반흔' → 'GU Scar'). 슬립에서는 띄어쓰기·쉼표·/ 로 나뉜 약어와 맞춘다.
 */
function slipLegendFor_(legend, chapterId) {
  const items = String(legend || '').split('·').map(function (x) { return x.trim(); }).filter(Boolean);
  if (!items.length) return '';
  const texts = readTable_('scenarios').filter(function (sc) {
    return String(sc.chapter_id) === String(chapterId) && isTrue_(sc.active);
  }).map(function (sc) { const p = parseSlip_(sc.slip); return p ? ' ' + p.results.join(' ').replace(/[,/]/g, ' ') + ' ' : ''; }).join('');
  return items.filter(function (item) {
    const code = item.split(/[\uac00-\ud7a3]/)[0].trim();
    if (!code) return false;
    const pattern = new RegExp('\\s' + code.replace(/[.*+?^${}()|[\]\\]/g, '\\$&').replace(/\s+/g, '\\s+') + '\\s');
    return pattern.test(texts);
  }).join(' · ');
}

/* 오늘의 단어 (67단계). 하루는 한국 시간 자정에 바뀌고 모든 학생이 같은 단어를 받는다.
   settings의 daily_word_start가 #1 날짜. 그날부터 words 탭의 order 순서대로 하루에 하나 (끝까지 가면 처음부터). */
const DAILY_WORD_TZ = 'Asia/Seoul';

/** words 탭에서 쓸 단어 (켜져 있고, 영어 과정이고, 영어 5글자인 것만) — order 순서 */
function dailyWordList_() {
  return readTable_('words')
    .filter(function (r) { return isTrue_(r.active) && courseOf_(r) === 'en'; })
    .map(function (r) {
      return { order: Number(r.order) || 0, word: String(r.word || '').trim().toLowerCase(),
               meaning: String(r.meaning || '').trim(), hint: String(r.hint || '').trim(),
               // 한 칸에 여러 문장 (한 줄에 하나, 68단계)
               sentences: String(r.sentence || '').split(/\r?\n/).map(function (x) { return x.trim(); }).filter(Boolean) };
    })
    .filter(function (r) { return /^[a-z]{5}$/.test(r.word); })
    .sort(function (a, b) { return a.order - b.order; });
}

/** 오늘의 단어 { no, date, word, meaning, hint, sentence, sentences, preview, test_account }. hint: 쉬운 영어 힌트 (73단계, 없으면 빈칸).
 *  sentences: 수업 문장 여러 개 (앱이 하나를 고름), sentence: 첫 문장 (v0.72 앱용).
 *  test_account: 선생님·테스터 계정이면 true — 앱이 끝 화면에 '다시 하기'(시험용)를 보여 준다 (71단계).
 *  영어 과정을 쓰는 사람(선생님 포함)만.
 *  settings daily_word_published가 preview면 선생님·테스터만, TRUE면 모두, 그 밖(FALSE·빈칸)이면 아무에게도. 아직 #1 날짜 전이어도 null. */
function dailyWord_(student) {
  if (!canUseCourse_(student, 'en')) return null;
  const settings = getSettings_();
  const preview = isPreview_({ published: settings.daily_word_published });
  if (preview ? !canPreview_(student) : !isTrue_(settings.daily_word_published)) return null;
  const start = formatDob_(settings.daily_word_start).trim();
  if (!/^\d{4}-\d{2}-\d{2}$/.test(start)) return null;
  const today = Utilities.formatDate(new Date(), DAILY_WORD_TZ, 'yyyy-MM-dd');
  const days = Math.round((Date.parse(today + 'T00:00:00Z') - Date.parse(start + 'T00:00:00Z')) / 86400000);
  if (days < 0) return null;
  const words = dailyWordList_();
  if (!words.length) return null;
  const w = words[days % words.length];
  return { no: days + 1, date: today, word: w.word, meaning: w.meaning, hint: w.hint,
           sentence: w.sentences[0] || '', sentences: w.sentences, preview: preview, test_account: canPreview_(student) };
}

/* 오늘의 단어 설명하기 (87단계): 게임이 끝난 뒤 학생이 정답 단어를 쉬운 영어로 설명한 글에 짧은 피드백.
   학생이 쓴 글과 피드백은 저장하지 않고(휴대폰에만), word_checks 탭에 횟수·비용만 남긴다. */
const EXPLAIN_SCHEMA = {
  type: 'OBJECT',
  properties: {
    overall: { type: 'STRING' },   // clear / okay / unclear — 서버가 값을 검사한다
    message: { type: 'STRING' },
    corrected: { type: 'STRING' },
    changes: { type: 'ARRAY', items: { type: 'STRING' } },
    alternatives: { type: 'ARRAY', items: { type: 'STRING' } }
  },
  required: ['overall', 'message', 'corrected', 'changes', 'alternatives']
};
const EXPLAIN_MAX_CHARS = 200;

/** 글에 정답 단어(또는 그 꼴: knee·knees, smiling, sleepy…)가 들어 있는지.
 *  v0.56 (88단계): 막지 않는다 ("Lunch is …"처럼 단어로 시작하는 습관도 있다). 피드백 지시문에 알리고, 다른 표현에서만 뺀다. */
function hasWord_(text, word) {
  let base = String(word).toLowerCase();
  if (base.length > 4 && /s$/.test(base)) base = base.slice(0, -1);
  if (base.length > 4 && /e$/.test(base)) base = base.slice(0, -1);
  return (String(text).toLowerCase().match(/[a-z]+/g) || []).some(function (t) { return t.indexOf(base) === 0; });
}

function explainWord_(code, text) {
  const auth = auth_(code);
  if (!auth.ok) return auth;
  const dw = dailyWord_(auth.student);
  if (!dw) return { ok: false, error: 'NO_WORD' };
  text = String(text || '').replace(/\s+/g, ' ').trim();
  if (!text || text.length > EXPLAIN_MAX_CHARS) return { ok: false, error: 'BAD_TEXT' };

  const settings = getSettings_();
  const sid = String(auth.student.student_id);
  const limit = Number(settings.daily_explain_limit) || 3;
  const used = readTable_('word_checks').filter(function (c) {
    return String(c.student_id) === sid && Number(c.word_no) === dw.no;
  }).length;
  const test = isTestAccount_(auth.student);   // 선생님·테스터는 '다시 하기'로 여러 번 시험하므로 횟수 제한 없음
  if (!test && used >= limit) return { ok: false, error: 'EXPLAIN_LIMIT' };
  const budget = checkBudget_();
  if (!budget.ok) return budget;

  const prompt = activePrompt_('word-explain');
  if (!prompt) return { ok: false, error: 'NO_PROMPT' };
  const system = String(prompt.text)
    .replace(/\{word\}/g, dw.word)
    .replace(/\{meaning\}/g, dw.meaning || '(none)')
    .replace(/\{hint\}/g, dw.hint || '(none)') +
    // 정답 단어를 써도 괜찮다 (88단계). 지시문(prompts 탭)은 그대로 두고 쓴 경우에만 한 줄을 붙인다
    (hasWord_(text, dw.word)
      ? '\nNote: the nurse used the word "' + dw.word + '" itself (for example "' + dw.word.charAt(0).toUpperCase() + dw.word.slice(1) +
        ' is …"). That is allowed, so do not treat it as a mistake or lower overall for it. At the end of message, add one short, friendly tip that explaining it without the word is also good practice.'
      : '');
  // 학생이 결과를 기다리므로 빠른 모델을 가장 짧은 생각으로 (발음 코칭과 같은 방식)
  const model = String(settings.explain_model || '').trim();
  const ai = callTextModel_(system, "The nurse's explanation: " + JSON.stringify(text), EXPLAIN_SCHEMA, '단어 설명 피드백',
    model ? { model: model, thinkingLevel: 'minimal' } : null);

  const r = ai.ok ? ai.data : null;
  const overall = r && ['clear', 'okay', 'unclear'].indexOf(r.overall) >= 0 ? r.overall : '';
  appendRow_('word_checks', {
    at: new Date(), student_id: sid, word_no: dw.no, overall: overall || 'failed',
    cost_usd: Math.round((ai.cost || 0) * 10000) / 10000
  });
  if (!ai.ok) {
    diag_('', 'explain', '실패 · ' + ai.error + ' · ' + (model || String(settings.text_model || '')) + ' · #' + dw.no +
      (ai.meta ? ' · ' + metaNote_(ai.meta) : ''));
    return { ok: false, error: ai.error === 'AI_BUSY' ? 'EXPLAIN_BUSY' : ai.error === 'AI_FAILED' ? 'EXPLAIN_FAILED' : ai.error };
  }
  const clean = function (list, n, max) {
    return (Array.isArray(list) ? list : []).map(function (x) { return String(x || '').trim().slice(0, max); })
      .filter(Boolean).slice(0, n);
  };
  return {
    ok: true,
    left: test ? null : Math.max(0, limit - used - 1),
    fb: {
      overall: overall || 'okay',
      message: String(r.message || '').slice(0, 300),
      corrected: String(r.corrected || '').trim().slice(0, 300) || text,
      changes: clean(r.changes, 3, 120),
      // 다른 표현에 정답 단어가 섞이면 빼서, 학생이 '단어 없이 설명하기'의 본을 보게 한다
      alternatives: clean(r.alternatives, 2, 120).filter(function (a) { return !hasWord_(a, dw.word); })
    }
  };
}

/** 생년월일이 날짜로 바뀌어 있어도 2003-05-11 형태의 글자로 돌려준다. */
function formatDob_(v) {
  if (v instanceof Date) return Utilities.formatDate(v, Session.getScriptTimeZone(), 'yyyy-MM-dd');
  return String(v || '');
}

/** 편집기에서 한 번 실행: 1장으로 임시 토큰이 발급되는지 확인한다. 토큰 자체는 출력하지 않는다. */
/* ───────────────────────── 105단계: 대화 모드 (대본 / 큐카드 / 자유) ───────────────────────── */

// 앱이 보내는 모드. 이 밖의 값이나 빈칸은 '없음' — 지시문이 지금과 글자 하나까지 같다 (학생 앱은 모드를 보내지 않는다)
const TALK_MODES = ['script', 'cue', 'free'];
function talkMode_(v) {
  const m = String(v || '').trim().toLowerCase();
  return TALK_MODES.indexOf(m) >= 0 ? m : '';
}

/** 칸 하나의 여러 줄 → 줄 목록 (앞뒤 공백·빈 줄 빼고, 최대 max줄·한 줄 300자) */
function cellLines_(v, max) {
  return String(v || '').split(/\r?\n/).map(function (l) { return l.trim(); }).filter(Boolean).slice(0, max)
    .map(function (l) { return l.slice(0, 300); });
}

/** scenarios answers 칸: 'd04: No, I don't.' → byNo.d04. 번호 없는 줄은 other (그 밖의 기본 사실) */
function parseAnswers_(v) {
  const out = { byNo: {}, other: [] };
  cellLines_(v, 60).forEach(function (line) {
    const m = line.match(/^(d\d+)\s*[:：]\s*(.+)$/i);
    if (m) out.byNo[m[1].toLowerCase()] = m[2].trim();
    else out.other.push(line);
  });
  return out;
}

/* ───────────────────────── 153단계: 문장 속 수검자 표시 ─────────────────────────
 * 시트 문장(drills sentence, chapters scene)에 원래 글자를 둔 채 바꿀 부분만 {원래 글자|종류}로 표시한다.
 *   예: {Mr. Martin|call}, please [come over] here. / Your date of birth is {May 11th, 2003|dob}. / {田中さん|call}、[こちらへどうぞ]。
 * 종류: call(부를 이름) · name(전체 이름) · surname(성) · spell(성 철자, M-A-R-T-I-N) · dob(생년월일).
 * 문장 연습·음성·발음 채점은 plainMarks_(표시만 벗긴 원래 문장), 대본 카드·AI 기본 답·대화 전 미리 보기·scene은 fillMarks_(배정된 수검자 값).
 * 모르는 종류이거나 값이 없으면(예: 생년월일 빈칸) 원래 글자. 표시가 없는 글은 글자 하나 바뀌지 않는다.
 */
const MARK_RE = /\{([^{}|]*)\|\s*([A-Za-z_]+)\s*\}/g;
const MONTHS_EN = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];

/** 표시가 있는 글인지 */
function hasMarks_(text) {
  return /\{[^{}|]*\|\s*[A-Za-z_]+\s*\}/.test(String(text || ''));
}
/** [대괄호] 빈칸 표시를 벗긴다 */
function noBrackets_(text) {
  return String(text || '').replace(/\[([^\]]+)\]/g, '$1');
}
/** 표시만 벗긴 원래 문장 (대괄호는 그대로) */
function plainMarks_(text) {
  return String(text || '').replace(MARK_RE, function (m, orig) { return orig; });
}
/** 영어 서수 접미사: 1st 2nd 3rd 4th … 11th 12th 13th … 21st 22nd 23rd … 31st */
function ordinal_(n) {
  const t = n % 100;
  if (t >= 11 && t <= 13) return n + 'th';
  return n + ({ 1: 'st', 2: 'nd', 3: 'rd' }[n % 10] || 'th');
}
/**
 * 수검자 하나의 표시 값. 일본어 과정(courseOf_ = 'ja')은 이름이 '성 이름' 순서라 성은 첫 단어.
 * call: call_name 칸 그대로. 비면 영어는 성별 호칭(남 Mr., 여 Ms.) + 성, 성별도 비면 전체 이름 / 일본어는 성 + さん.
 * surname·spell: call_name이 있으면 앞의 Mr./Ms./Mrs./Miss와 뒤의 さん을 뗀 부분, 없으면 이름에서.
 * dob: 영어 May 11th, 2003 / 일본어 2003年5月11日. 날짜로 읽힌 칸도 formatDob_로 글자(yyyy-MM-dd)로 바꾼 뒤 글자로만 나눈다 (하루 밀리지 않게).
 */
function markValues_(sc, course) {
  const ja = course === 'ja';
  const name = String(sc.name || '').trim().replace(/\s+/g, ' ');
  const words = name ? name.split(' ') : [];
  const callName = String(sc.call_name || '').trim();
  const surname = callName
    ? callName.replace(/^(?:mrs|mr|ms|miss)\.?\s+/i, '').replace(/\s*さん$/, '').trim()
    : (ja ? words[0] : words[words.length - 1]) || '';
  let call = callName;
  if (!call) {
    const title = { male: 'Mr.', female: 'Ms.' }[String(sc.sex || '').trim().toLowerCase()];
    call = ja ? (surname ? surname + 'さん' : '') : (title && surname ? title + ' ' + surname : name);
  }
  let dob = '';
  const m = formatDob_(sc.dob).trim().match(/^(\d{4})[-.\/](\d{1,2})[-.\/](\d{1,2})$/);
  if (m) {
    const y = Number(m[1]); const mo = Number(m[2]); const d = Number(m[3]);
    if (mo >= 1 && mo <= 12 && d >= 1 && d <= 31) dob = ja ? y + '年' + mo + '月' + d + '日' : MONTHS_EN[mo - 1] + ' ' + ordinal_(d) + ', ' + y;
  }
  return {
    call: call, name: name, surname: surname,
    spell: Array.from(surname.replace(/[\s.'’-]/g, '').toUpperCase()).join('-'),
    dob: dob
  };
}
/** 표시를 이 수검자(sc)의 값으로 바꾼다. 수검자가 없으면 표시만 벗긴다 */
function fillMarks_(text, sc, course) {
  const s = String(text || '');
  if (!sc || !hasMarks_(s)) return plainMarks_(s);
  const v = markValues_(sc, course);
  return s.replace(MARK_RE, function (m, orig, kind) {
    const k = kind.toLowerCase();
    return Object.prototype.hasOwnProperty.call(v, k) && v[k] ? v[k] : orig;
  });
}

/** 대본 줄: 그 챕터의 켜진 문장을 순서대로, 간호사 대사(대괄호 뺌) · 한국어 큐(cue, 비면 situation) · 짝지은 기본 답.
    단어 문항은 대사가 아니라서 뺀다 (117단계). 153단계: 수검자 표시는 이 대화의 수검자(sc)로 바꾼다.
    154단계: answers에 번호(drill_id 끝, 예: d04)가 있는 줄만 남긴다 — 시나리오마다 맞는 줄로 대본을 짠다.
    answers가 비었거나 맞는 번호가 하나도 없으면(오타 등) 지금처럼 모든 줄 */
function scriptLines_(chapterId, answers, sc, course) {
  const all = readTable_('drills')
    .filter(function (d) { return String(d.chapter_id) === chapterId && d.drill_id && d.sentence && isTrue_(d.active) && drillKind_(d) !== 'word'; })
    .sort(function (a, b) { return Number(a.order) - Number(b.order); })
    .map(function (d) {
      const m = String(d.drill_id).match(/-(d\d+)$/i);
      const n = m ? m[1].toLowerCase() : '';
      return {
        id: String(d.drill_id),
        n: n,
        nurse: noBrackets_(fillMarks_(d.sentence, sc, course)),
        cue: String(d.cue || '').trim() || String(d.situation || ''),
        answer: (n && answers.byNo[n]) || ''
      };
    });
  const keyed = all.filter(function (l) { return l.answer; });
  return keyed.length ? keyed : all;
}

/**
 * 대화 모드 지시 (105단계): 지시문(prompts 탭) 끝에 붙인다. 시트의 지시문은 그대로.
 * 대본: 짝지은 기본 답 그대로, 돌발 없음 / 큐카드: 기본 답 위주 + 변형 한 번쯤 / 자유: 지금 그대로 + 변형 가끔 (기본 답은 참고).
 */
function withMode_(text, mode, script, answers, variants) {
  const pairs = script.filter(function (l) { return l.answer; })
    .map(function (l) { return '- Nurse: "' + l.nurse + '" → You: "' + l.answer + '"'; })
    .concat(answers.other.map(function (a) { return '- ' + a; }));
  const list = variants.map(function (v) { return '- ' + v; });
  if (mode === 'script') {
    return text + '\n' + [
      'Practice mode: SCRIPT. The nurse is reading the lines of a script, one by one.',
      'These practice-mode rules come last and win over the rules above (for example, do not ask your own questions in this mode).',
      'When the nurse says one of the lines below (or something with the same meaning), reply with the matching default answer, word for word if you can. Keep replies short.',
      'Do not add new questions, problems, surprises or extra details. If the nurse says something that is not in the list, reply simply and naturally.',
      'Default answers:'
    ].concat(pairs).join('\n');
  }
  if (mode === 'cue') {
    return text + '\n' + [
      'Practice mode: CUE CARD. The nurse speaks from short Korean cue words, so the wording may differ from the lines below.',
      'These practice-mode rules come last and win over the rules above.',
      'Mostly reply with the matching default answers. Keep replies short.',
      'Default answers:'
    ].concat(pairs).concat(list.length
      ? ['Once during the talk, you may use ONE of these variations, naturally (never more than one):'].concat(list) : []).join('\n');
  }
  // free: 지금 지시 그대로에 변형 가끔. 기본 답은 참고 (같은 사실을 말하도록)
  const extra = [];
  if (pairs.length) extra.push('Facts you may use when you answer (default answers):', pairs.join('\n'));
  if (list.length) extra.push('Variations: during the talk, naturally use one or two of these (not all):', list.join('\n'));
  return extra.length ? text + '\n' + extra.join('\n') : text;
}

/**
 * 수검자 지시문 만들기 (createLiveToken_과 showModePrompt가 같이 쓴다).
 * 모드가 없거나 시나리오의 answers가 비었으면 지금과 글자 하나까지 같다.
 * 대본·큐카드는 숨은 설정(twist)을 빼고(intent 결정), 모드 지시를 끝에 붙인다.
 */
function patientInstruction_(prompt, chapter, sc, student, mode) {
  const patient = {
    name: String(sc.name || ''),
    sex: String(sc.sex || ''),
    dob: formatDob_(sc.dob),
    country: String(sc.country || ''),
    exam: String(sc.exam || '')
  };
  const answers = parseAnswers_(sc.answers);
  const course = courseOf_(chapter);
  const script = scriptLines_(String(chapter.chapter_id), answers, sc, course);
  const useMode = !!mode && (Object.keys(answers.byNo).length > 0 || answers.other.length > 0);
  const twist = useMode && (mode === 'script' || mode === 'cue') ? '' : String(sc.twist || '');
  const instruction = String(prompt.text)
    .replace(/\{name\}/g, patient.name)
    .replace(/\{sex\}/g, patient.sex)
    .replace(/\{dob\}/g, patient.dob)
    .replace(/\{country\}/g, patient.country)
    .replace(/\{exam\}/g, patient.exam)
    .replace(/\{scene\}/g, fillMarks_(chapter.scene, sc, course))   // 153단계: scene의 수검자 표시도 이 수검자로
    .replace(/\{twist\}/g, twist)
    .replace(/\{keywords\}/g, String(chapter.keywords || ''));
  let text = withLearner_(instruction, student);
  if (useMode) text = withMode_(text, mode, script, answers, cellLines_(sc.variants, 20));
  return { text: text, patient: patient, script: script };
}

/** 편집기에서 실행: answers를 채운 첫 시나리오로 대본·큐카드·자유 세 모드의 지시문 전체를 실행 기록에 보여 준다 (AI를 부르지 않음, 비용 없음) */
/**
 * 편집기에서 실행 (147단계): 피드백 지시문 전체를 실행 기록에 보여 준다. 공개된 영어 보통 챕터 하나와 gentle 챕터 하나(있으면).
 * prompts 탭 addon-writing-v1·addon-gentle-v1을 고친 뒤 AI에 무엇이 가는지 확인한다. AI를 부르지 않아 비용이 없다.
 */
function showFeedbackPrompt() {
  const scenarios = readTable_('scenarios').filter(function (s) { return isTrue_(s.active); });
  const chapters = readTable_('chapters').filter(function (c) {
    return courseOf_(c) === 'en' && isTrue_(c.published) && scenarios.some(function (s) { return String(s.chapter_id) === String(c.chapter_id); });
  });
  const picks = [chapters.filter(function (c) { return !isGentle_(c); })[0], chapters.filter(isGentle_)[0]].filter(Boolean);
  if (!picks.length) { console.log('켜진 시나리오가 있는 공개 영어 챕터가 없어요.'); return; }
  picks.forEach(function (c) {
    const sc = scenarios.filter(function (s) { return String(s.chapter_id) === String(c.chapter_id); })[0];
    const built = feedbackSystem_(c, sc, null);
    console.log('===== ' + c.chapter_id + ' · ' + (built && built.gentle ? '너그러운 피드백(gentle)' : '보통 피드백') + ' · 시나리오 ' + sc.scenario_id + ' =====\n' +
      (built ? built.text : '피드백 지시문(prompts 탭 feedback-…)이 없어요.'));
  });
}

function showModePrompt() {
  const sc = readTable_('scenarios').filter(function (s) { return isTrue_(s.active) && String(s.answers || '').trim(); })[0];
  if (!sc) { console.log('answers 칸을 채운 켜진 시나리오가 없어요. scenarios 탭의 answers 칸을 먼저 채워 주세요.'); return; }
  const chapter = readTable_('chapters').filter(function (c) { return String(c.chapter_id) === String(sc.chapter_id); })[0];
  if (!chapter) { console.log('시나리오 ' + sc.scenario_id + '의 챕터를 찾지 못했어요.'); return; }
  const prompt = coursePrompt_('patient', courseOf_(chapter));
  if (!prompt) { console.log('이 과정의 수검자 지시문(prompts 탭)이 없어요.'); return; }
  TALK_MODES.forEach(function (mode) {
    console.log('===== ' + sc.scenario_id + ' · ' + { script: '대본', cue: '큐카드', free: '자유' }[mode] + ' (' + mode + ') =====\n' +
      patientInstruction_(prompt, chapter, sc, null, mode).text);
  });
}

function testLiveToken() {
  const r = createLiveToken_('ch01');
  if (r.ok) {
    console.log('OK: 임시 토큰 발급 성공. 모델 ' + r.model + ', 시나리오 ' + r.scenario_id + ' (' + r.patient.name + ')');
  } else {
    console.log('실패: ' + r.error + ' — 바로 위에 빨간 오류 줄이 있으면 그 내용을 Claude에게 알려 주세요.');
  }
}


/* ───────────────────────── 9단계: 사용 시간 기록 ───────────────────────── */

// 대화가 끝난 이유: user(끝내기) / left(화면을 닫음) / closed(연결이 끊김) / error(연결 전에 실패) / limit(시간 한도)
const END_REASONS = ['user', 'left', 'closed', 'error', 'limit'];

/** 탭의 칸 이름(1행)에 맞춰 한 줄을 추가한다. 없는 칸은 비워 둔다. */
function appendRow_(name, obj) {
  const sheet = SpreadsheetApp.getActiveSpreadsheet().getSheetByName(name);
  const headers = sheet.getRange(1, 1, 1, sheet.getLastColumn()).getValues()[0].map(function (h) { return String(h).trim(); });
  sheet.appendRow(headers.map(function (h) { return Object.prototype.hasOwnProperty.call(obj, h) ? obj[h] : ''; }));
  forgetTable_(name);
}

/** 토큰을 줄 때 sessions 탭에 시작 기록을 남긴다. 대화 내용은 남기지 않는다. */
function logSessionStart_(student, chapterId, scenarioId, mode) {
  const id = Utilities.getUuid();
  appendRow_('sessions', {
    session_id: id,
    student_id: String(student.student_id),
    started_at: new Date(),
    chapter_id: chapterId,
    scenario_id: scenarioId,
    shared: false,
    mode: mode || ''   // 105단계: 모드를 보낸 대화만
  });
  return id;
}

/**
 * 대화가 끝나면 사용 시간(초)과 끝난 이유를 채운다. 이미 채워진 줄은 바꾸지 않는다.
 * 앱이 보낸 시간이 실제로 흐른 시간이나 대화 최대 시간보다 길면 그 값으로 자른다.
 * 145단계 (서버 v0.78): 앱이 보낸 시간이 하한선(흐른 시간 − 연결 대기 시간 − 30초)보다 짧으면 하한선으로 적고,
 * AI가 말한 시간은 대화 시간 전체로 센다 (앱 숫자를 믿을 수 없으므로 예산 쪽으로). 의도: intent/2026-12-04-talk-time-floor.md
 */
function endSession_(code, sessionId, durationSec, endReason, aiAudioSec) {
  const auth = auth_(code);
  if (!auth.ok) return auth;
  const sheet = SpreadsheetApp.getActiveSpreadsheet().getSheetByName('sessions');
  const values = sheet.getDataRange().getValues();
  const headers = values[0].map(function (h) { return String(h).trim(); });
  const col = function (name) { return headers.indexOf(name); };

  for (let i = values.length - 1; i >= 1; i--) {
    const row = values[i];
    if (String(row[col('session_id')]) !== sessionId) continue;
    if (String(row[col('student_id')]) !== String(auth.student.student_id)) return { ok: false, error: 'NOT_YOURS' };
    if (row[col('duration_sec')] !== '') return { ok: true };

    const started = row[col('started_at')];
    const elapsed = started instanceof Date ? (Date.now() - started.getTime()) / 1000 : LIVE_SESSION_MAX_MIN * 60;
    const sent = Math.round(Math.max(0, Math.min(Number(durationSec) || 0, elapsed, LIVE_SESSION_MAX_MIN * 60)));
    const floor = started instanceof Date ? talkTimeFloor_(elapsed, String(row[col('scenario_id')] || '')) : 0;
    const raised = sent < floor;
    const sec = raised ? floor : sent;
    if (raised) console.log('[시간 보정] ' + sessionId + ' · 앱 ' + (Math.round(Number(durationSec) || 0)) + '초 → ' + sec + '초');
    sheet.getRange(i + 1, col('duration_sec') + 1).setValue(sec);
    sheet.getRange(i + 1, col('end_reason') + 1).setValue(END_REASONS.indexOf(endReason) >= 0 ? endReason : 'unknown');
    forgetTable_('sessions');
    // 예상 비용: 학생 말은 대화 전체 시간, AI 말은 앱이 받은 소리 길이(대화 시간을 넘지 않게). 고쳐 적었으면 AI 말도 전체로 (145단계)
    const aiSec = raised ? sec : Math.max(0, Math.min(Number(aiAudioSec) || 0, sec));
    addCost_(sessionId, liveCost_(sec, aiSec));
    return { ok: true };
  }
  return { ok: false, error: 'NO_SESSION' };
}

const TALK_FLOOR_SLACK_SEC = 30;   // 145단계: 끝 기록이 오가는 데 걸리는 시간 등 여유
/** 대화 시간의 하한선(초, 145단계): 흐른 시간에서 연결 대기 시간(입장권이 연결을 받아 주는 시간: 슬립 시나리오 600초, 아니면 60초)과
    여유 30초를 뺀 값. 이보다 짧게 대화했을 수는 없다. 대화 최대 시간(15분)을 넘지 않는다 */
function talkTimeFloor_(elapsed, scenarioId) {
  const sc = scenarioId ? readTable_('scenarios').filter(function (s) { return String(s.scenario_id) === scenarioId; })[0] : null;
  const wait = sc && parseSlip_(sc.slip) ? SLIP_START_WITHIN_SEC : 60;
  return Math.round(Math.max(0, Math.min(elapsed - wait - TALK_FLOOR_SLACK_SEC, LIVE_SESSION_MAX_MIN * 60)));
}


/* ───────────────────────── 10단계: 하루 한도 ───────────────────────── */

/**
 * 오늘(시트의 시간대 기준) 이 학생의 대화 횟수와 사용 시간을 sessions 탭에서 센다.
 * 한도: 횟수 = settings의 daily_connect_limit, 시간(분) = students의 daily_limit_min → 없으면 settings의 default_daily_limit_min.
 * 끝 기록이 없는 대화는 실제로 흐른 시간(최대 15분)만큼 쓴 것으로 센다.
 */
function checkDailyLimit_(student) {
  const settings = getSettings_();
  const maxConnect = Number(settings.daily_connect_limit) || 20;
  const maxMin = Number(student.daily_limit_min) || Number(settings.default_daily_limit_min) || 30;
  const tz = SpreadsheetApp.getActiveSpreadsheet().getSpreadsheetTimeZone();
  const today = Utilities.formatDate(new Date(), tz, 'yyyy-MM-dd');

  let count = 0;
  let usedSec = 0;
  readTable_('sessions').forEach(function (s) {
    if (String(s.student_id) !== String(student.student_id) || !(s.started_at instanceof Date)) return;
    if (Utilities.formatDate(s.started_at, tz, 'yyyy-MM-dd') !== today) return;
    count++;
    usedSec += s.duration_sec !== ''
      ? Number(s.duration_sec) || 0
      : Math.min((Date.now() - s.started_at.getTime()) / 1000, LIVE_SESSION_MAX_MIN * 60);
  });

  if (count >= maxConnect) return { ok: false, error: 'DAILY_CONNECT_LIMIT' };
  const remainingSec = Math.floor(maxMin * 60 - usedSec);
  if (remainingSec < 60) return { ok: false, error: 'DAILY_TIME_LIMIT' };
  return { ok: true, remainingSec: remainingSec };
}


/* ───────────────────────── 12단계: AI 피드백 ───────────────────────── */

// 텍스트 모델이 돌려줄 피드백의 모양 (JSON).
const FEEDBACK_SCHEMA = {
  type: 'OBJECT',
  properties: {
    summary: { type: 'STRING' },
    strengths: { type: 'ARRAY', items: { type: 'STRING' } },
    fixes: {
      type: 'ARRAY',
      items: {
        type: 'OBJECT',
        properties: { said: { type: 'STRING' }, better: { type: 'STRING' }, why: { type: 'STRING' } },
        required: ['said', 'better', 'why']
      }
    },
    keywords: {
      type: 'ARRAY',
      items: { type: 'OBJECT', properties: { keyword: { type: 'STRING' }, used: { type: 'BOOLEAN' } }, required: ['keyword', 'used'] }
    },
    next_practice: {
      type: 'ARRAY',
      items: { type: 'OBJECT', properties: { en: { type: 'STRING' }, ko: { type: 'STRING' } }, required: ['en', 'ko'] }
    }
  },
  required: ['summary', 'strengths', 'fixes', 'keywords', 'next_practice']
};

// 일본어 피드백 (95단계): 영어와 같은 항목 + 로마자. 앱에는 읽기 칸(better_py, py)으로 돌려준다.
const JA_FEEDBACK_SCHEMA = JSON.parse(JSON.stringify(FEEDBACK_SCHEMA));
JA_FEEDBACK_SCHEMA.properties.fixes.items.properties.better_romaji = { type: 'STRING' };
JA_FEEDBACK_SCHEMA.properties.fixes.items.required.push('better_romaji');
JA_FEEDBACK_SCHEMA.properties.next_practice.items = {
  type: 'OBJECT', properties: { ja: { type: 'STRING' }, romaji: { type: 'STRING' }, ko: { type: 'STRING' } }, required: ['ja', 'romaji', 'ko']
};

const FEEDBACK_CACHE_SEC = 6 * 3600;   // 같은 대화의 피드백은 6시간 동안 다시 만들지 않고 그대로 준다
const FEEDBACK_MAX_TRIES = 3;          // 실패해도 한 대화에 3번까지만 시도
const FEEDBACK_TRY_WINDOW_SEC = 1800;  // 실패 횟수는 30분만 기억한다 → 30분 뒤에는 '내 기록'에서 다시 받을 수 있다 (v0.40)
// 실패 횟수의 이름: v0.40부터 'fbt_' (예전 서버가 'fbn_'에 6시간 동안 남긴 횟수는 무시 — 붐빔 실패까지 세던 때의 기록)
const FEEDBACK_WAIT_MS = 100000;       // 같은 대화의 피드백을 다른 요청이 만드는 중이면 그 결과를 이만큼 기다린다 (v0.36)
const FEEDBACK_RUNNING_SEC = 360;      // '만드는 중' 표시가 남는 최대 시간 (Apps Script 한 번 실행의 최대 6분)

/**
 * 대화 글자를 받아 피드백을 만든다. 글자는 피드백을 만드는 데만 쓰고 시트에 저장하지 않는다.
 * 챕터와 시나리오는 앱이 보낸 값이 아니라 sessions 탭의 기록에서 찾는다.
 */
function feedback_(code, sessionId, lines) {
  const auth = auth_(code);
  if (!auth.ok) return auth;

  const session = readTable_('sessions').filter(function (s) { return String(s.session_id) === sessionId; })[0];
  if (!session) return { ok: false, error: 'NO_SESSION' };
  if (String(session.student_id) !== String(auth.student.student_id)) return { ok: false, error: 'NOT_YOURS' };

  const cache = CacheService.getScriptCache();
  const cached = cache.get('fb_' + sessionId);
  if (cached) return { ok: true, feedback: JSON.parse(cached) };
  // 144단계 (서버 v0.77): 이번 달 예산을 다 썼으면 AI를 부르지 않는다. 저장된 피드백(위)은 비용이 없어 그대로 준다.
  // 실패 횟수에는 세지 않는다. 의도: intent/2026-12-04-feedback-budget.md
  if (!budgetLeft_()) return { ok: false, error: 'MONTHLY_BUDGET' };
  // 같은 대화의 피드백을 다른 요청이 이미 만드는 중이면 (앱이 기다리다 포기한 뒤 '다시 시도' 등)
  // 새로 만들지 않고 그 결과를 기다린다. AI에 같은 일이 겹겹이 쌓이지 않게 (v0.36)
  if (!claimFeedback_(cache, sessionId)) return waitFeedback_(cache, sessionId);
  try {
    const tries = Number(cache.get('fbt_' + sessionId) || 0);
    if (tries >= FEEDBACK_MAX_TRIES) return { ok: false, error: 'FEEDBACK_LIMIT' };

    const chapter = readTable_('chapters').filter(function (c) { return String(c.chapter_id) === String(session.chapter_id); })[0];
    const scenario = readTable_('scenarios').filter(function (s) { return String(s.scenario_id) === String(session.scenario_id); })[0];
    if (!chapter || !scenario) return { ok: false, error: 'NO_CHAPTER' };

    const clean = cleanLines_(lines);
    // 진단 기록: AI에 보내기 직전 (이 줄만 있고 '완료·실패' 줄이 없으면 AI를 기다리다 6분 한도에 걸린 것)
    diag_(sessionId, 'feedback', '시작 · ' + String(getSettings_().text_model || '') + ' · 대화 ' + clean.length + '줄 · ' + (tries + 1) + '번째');
    const result = makeFeedback_(chapter, scenario, clean, auth.student);
    // AI가 붐벼서(429·500·503) 못 받은 경우는 3번 한도에 세지 않는다 (요금이 나가지 않고, 학생 잘못도 아니다) (v0.38)
    if (!(result.meta && result.meta.transient)) cache.put('fbt_' + sessionId, String(tries + 1), FEEDBACK_TRY_WINDOW_SEC);
    diag_(sessionId, 'feedback', (result.ok ? '완료 · ' : '실패 · ' + (result.error || '') + ' · ') + metaNote_(result.meta));
    if (result.cost) addCost_(sessionId, result.cost);
    delete result.cost;
    delete result.meta;
    if (result.ok) {
      cache.put('fb_' + sessionId, JSON.stringify(result.feedback), FEEDBACK_CACHE_SEC);
      // 이미 공유한 대화인데 피드백 없이 공유됐던 경우 (나중에 '내 기록'에서 피드백을 받음): 시트에도 채운다 (v0.39)
      if (isTrue_(session.shared) && !String(session.feedback || '').trim()) attachSharedFeedback_(sessionId, auth.student, session, result.feedback);
    }
    return result;
  } finally {
    cache.remove('fbr_' + sessionId);
  }
}

/**
 * 공유된 대화의 비어 있는 피드백 칸을 채우고 핵심 단어 체크(keyword_checks)를 더한다 (v0.39).
 * 선생님 화면의 '공유된 대화'와 요약의 핵심 단어 사용률에 반영된다. 이미 채워져 있으면 바꾸지 않는다.
 */
function attachSharedFeedback_(sessionId, student, session, fb) {
  const lock = LockService.getScriptLock();
  lock.waitLock(10000);
  try {
    const sheet = SpreadsheetApp.getActiveSpreadsheet().getSheetByName('sessions');
    const values = sheet.getDataRange().getValues();
    const headers = values[0].map(function (h) { return String(h).trim(); });
    const idCol = headers.indexOf('session_id');
    const fbCol = headers.indexOf('feedback');
    if (idCol < 0 || fbCol < 0) return;
    for (let i = values.length - 1; i >= 1; i--) {
      if (String(values[i][idCol]) !== sessionId) continue;
      if (String(values[i][fbCol]).trim()) return;   // 그사이 채워짐
      sheet.getRange(i + 1, fbCol + 1).setValue(JSON.stringify(fb));
      forgetTable_('sessions');
      (fb.keywords || []).forEach(function (k) {
        appendRow_('keyword_checks', {
          session_id: sessionId, student_id: String(student.student_id),
          chapter_id: String(session.chapter_id), keyword: k.keyword, found: k.used
        });
      });
      return;
    }
  } finally {
    lock.releaseLock();
  }
}

/** 이 대화의 피드백을 만들 차례를 잡는다. 다른 요청이 이미 만드는 중이면 false. 두 요청이 동시에 와도 하나만 잡는다. */
function claimFeedback_(cache, sessionId) {
  const lock = LockService.getScriptLock();
  lock.waitLock(5000);
  try {
    if (cache.get('fbr_' + sessionId)) return false;
    cache.put('fbr_' + sessionId, String(Date.now()), FEEDBACK_RUNNING_SEC);
    return true;
  } finally {
    lock.releaseLock();
  }
}

/** 다른 요청이 만드는 피드백을 2초마다 확인하며 기다린다. 만들던 요청이 실패로 끝나면 바로 알린다. */
function waitFeedback_(cache, sessionId) {
  const started = Date.now();
  while (Date.now() - started < FEEDBACK_WAIT_MS) {
    Utilities.sleep(2000);
    const done = cache.get('fb_' + sessionId);
    if (done) {
      diag_(sessionId, 'feedback', '다른 요청이 만든 결과를 받음 · ' + Math.round((Date.now() - started) / 1000) + '초 기다림');
      return { ok: true, feedback: JSON.parse(done) };
    }
    if (!cache.get('fbr_' + sessionId)) return { ok: false, error: 'FEEDBACK_FAILED' };   // 만들던 요청이 실패로 끝남
  }
  return { ok: false, error: 'FEEDBACK_BUSY' };
}

/** 앱이 보낸 대화 글자를 정리한다: 최대 80줄, 한 줄 400자. hard: 학생이 '어려웠던 부분'으로 고른 줄 (공유 때만 쓴다). */
function cleanLines_(lines) {
  return (Array.isArray(lines) ? lines : []).slice(0, 80)
    .map(function (l) {
      return { who: l && l.who === 'me' ? 'me' : 'ai', text: String((l && l.text) || '').trim().slice(0, 400), hard: !!(l && l.hard === true) };
    })
    .filter(function (l) { return l.text; });
}

/**
 * 피드백 지시문 전체 (147단계에서 makeFeedback_에서 떼어 냄 — showFeedbackPrompt도 같이 쓴다).
 * prompts 탭 피드백 지시문 + 학생 소개 + 체크리스트 + (gentle이면 addon-gentle) + addon-writing. 과정의 지시문이 없으면 null
 */
function feedbackSystem_(chapter, scenario, student) {
  const course = courseOf_(chapter);
  const prompt = coursePrompt_('feedback', course);
  if (!prompt) return null;
  const keywords = String(chapter.keywords || '').split(',').map(function (k) { return k.trim(); }).filter(Boolean);
  const system = String(prompt.text)
    .replace(/\{goal\}/g, String(chapter.goal || ''))
    .replace(/\{keywords\}/g, keywords.join(', '))
    .replace(/\{name\}/g, String(scenario.name || ''))
    .replace(/\{dob\}/g, formatDob_(scenario.dob))
    .replace(/\{exam\}/g, String(scenario.exam || ''));
  // 성별 표시((남성)·(여성))가 있는 항목은 이 시나리오 상대의 성별에 맞을 때만 판단하고 보여 준다 (v0.35)
  const checklist = checklistFor_(checklistOf_(chapter), scenario);
  const gentle = isGentle_(chapter);
  const base = withChecklist_(withLearner_(system, student), checklist, gentle);
  return { text: withWritingRules_(gentle ? withGentle_(base) : base, course), checklist: checklist, gentle: gentle, course: course, keywords: keywords };
}

function makeFeedback_(chapter, scenario, lines, student) {
  if (!lines.some(function (l) { return l.who === 'me'; })) return { ok: false, error: 'NO_TALK' };

  const built = feedbackSystem_(chapter, scenario, student);
  if (!built) return { ok: false, error: 'NO_PROMPT' };
  const ja = built.course === 'ja';
  const keywords = built.keywords;
  const checklist = built.checklist;
  const gentle = built.gentle;
  const systemFull = built.text;
  const who = ['Nurse: ', 'Patient: '];
  const transcript = 'Transcript:\n' + lines.map(function (l) { return (l.who === 'me' ? who[0] : who[1]) + l.text; }).join('\n');

  let schema = ja ? JA_FEEDBACK_SCHEMA : FEEDBACK_SCHEMA;
  if (checklist.length) {
    // 체크리스트가 있는 챕터만 결과에 checklist를 더 받는다 (없는 챕터는 지금과 같은 요청)
    schema = JSON.parse(JSON.stringify(schema));
    schema.properties.checklist = {
      type: 'ARRAY',
      items: { type: 'OBJECT', properties: { n: { type: 'INTEGER' }, done: { type: 'BOOLEAN' } }, required: ['n', 'done'] }
    };
    schema.required.push('checklist');
  }
  // 체크리스트·한국어 설명·로마자로 답이 길어 4096에서 잘릴 수 있어 8192 (쓴 만큼만 요금). 45초가 지나면 다시 시도하지 않는다 (v0.36)
  // 붐빌 때는 45초 안에서 최대 5번 (간격을 늘려 가며), 그래도 붐비면 settings의 fallback_text_model로 한 번 (v0.38)
  const ai = callTextModel_(systemFull, transcript, schema, '피드백', {
    maxOutputTokens: 8192, deadlineMs: 45000, maxAttempts: 5, fallbackModel: getSettings_().fallback_text_model
  });
  if (!ai.ok) return { ok: false, error: ai.error === 'AI_FAILED' ? 'FEEDBACK_FAILED' : ai.error, cost: ai.cost, meta: ai.meta };
  const fb = ai.data;
  const cost = ai.cost;

  // 체크리스트는 시트의 순서 그대로, AI가 빠뜨린 항목은 '안 함'으로 맞춘다.
  const doneByNo = {};
  (fb.checklist || []).forEach(function (c) { doneByNo[Number(c.n)] = c.done === true; });
  // 핵심 단어는 챕터의 목록 순서 그대로, 빠진 단어는 '안 씀'으로 맞춘다.
  const used = {};
  (fb.keywords || []).forEach(function (k) { used[String(k.keyword).trim().toLowerCase()] = k.used === true; });
  return {
    ok: true,
    cost: cost,
    meta: ai.meta,
    feedback: {
      summary: String(fb.summary || ''),
      strengths: (fb.strengths || []).map(String).slice(0, 3),
      fixes: (fb.fixes || []).slice(0, 3).map(function (f) {
        const out = { said: String(f.said || ''), better: String(f.better || ''), why: String(f.why || '') };
        if (ja) out.better_py = String(f.better_romaji || '');   // 앱은 읽기를 better_py 칸으로 그린다
        return out;
      }),
      keywords: keywords.map(function (k) { return { keyword: k, used: used[k.toLowerCase()] === true }; }),
      // 안내 체크리스트 (체크리스트가 있는 챕터만). 앱과 내 기록이 그대로 그린다.
      checklist: checklist.map(function (item, i) {
        const out = { item: item.text, en: item.en, optional: item.optional, sex: item.sex, done: doneByNo[i + 1] === true };
        if (item.py) out.py = item.py;   // 읽기 칸이 있는 줄만 (98단계). 두 칸 줄의 피드백은 지금과 같은 모양
        if (item.when) out.when = item.when;   // 검사 표시가 있는 줄만 (100단계)
        return out;
      }),
      // 앱과 내 기록은 연습 문장을 en 칸으로 읽는다 (일본어 과정에서도 같은 칸에 일본어 문장, py에 로마자).
      next_practice: (fb.next_practice || []).slice(0, 2).map(function (n) {
        return ja ? { en: String(n.ja || ''), py: String(n.romaji || ''), ko: String(n.ko || '') }
          : { en: String(n.en || ''), ko: String(n.ko || '') };
      }),
      // 너그러운 피드백 챕터: 앱이 '이렇게도 말할 수 있어요', 안 한 체크리스트 항목은 '다음엔 이것도'로 보여 준다 (v0.44)
      gentle: gentle
    }
  };
}

/**
 * 텍스트 모델(settings의 text_model)을 generateContent + JSON 형식으로 부른다. 피드백과 챕터별 AI 정리가 함께 쓴다.
 * 모델이 붐비면(503) 또는 잠시 요청이 많으면(429, 500) 2초, 4초 기다렸다 최대 2번 더 시도한다.
 * 결과: { ok, data(JSON), cost(달러) } 또는 { ok: false, error, cost }
 */
function callTextModel_(system, userText, schema, what, opts) {
  opts = opts || {};
  // opts.model: 이 요청만 다른 모델 (예: 로마자·뜻은 가벼운 모델), opts.thinkingLevel: 생각 단계 (기본 low)
  // opts.maxOutputTokens: 답의 최대 길이 (생각 포함, 기본 4096). opts.deadlineMs: 이 시간이 지나면 다시 시도하지 않는다 (v0.36)
  // opts.maxAttempts: 붐빌 때(429·500·503) 최대 시도 횟수 (기본 3). opts.fallbackModel: 끝까지 붐비면 한 번 더 시도할 다른 모델 (v0.38)
  const model = String(opts.model || getSettings_().text_model || '').trim().replace(/^models\//, '');
  if (!model) return { ok: false, error: 'NO_TEXT_MODEL' };
  const key = PropertiesService.getScriptProperties().getProperty('GEMINI_API_KEY');
  if (!key) return { ok: false, error: 'NO_API_KEY' };
  // 진단 정보 (v0.36): 걸린 시간, 시도 횟수, 응답 코드, 멈춘 이유(STOP 정상 / MAX_TOKENS 길이 초과), 토큰 수
  const meta = { model: model, sec: 0, attempts: 0, code: 0, finish: '', inTok: 0, outTok: 0, thoughtTok: 0 };
  const started = Date.now();

  const request = {
    method: 'post',
    contentType: 'application/json',
    headers: { 'x-goog-api-key': key },
    payload: JSON.stringify({
      systemInstruction: { parts: [{ text: system }] },
      // userText는 글자, 또는 소리 등이 들어간 parts 배열
      contents: [{ role: 'user', parts: Array.isArray(userText) ? userText : [{ text: userText }] }],
      generationConfig: {
        responseMimeType: 'application/json',
        responseSchema: schema,
        thinkingConfig: { thinkingLevel: opts.thinkingLevel || 'low' },   // 빠르고 저렴하게
        maxOutputTokens: opts.maxOutputTokens || 4096   // 생각도 이 길이에 들어간다 (공식 문서). 넘으면 답이 잘림
      }
    }),
    muteHttpExceptions: true
  };
  const TRANSIENT = [429, 500, 503];   // 붐빔·잠깐의 오류: 다시 시도하면 될 수 있다 (요금은 나가지 않음)
  const send = function (m) {
    const aiStarted = Date.now();
    const r = UrlFetchApp.fetch('https://generativelanguage.googleapis.com/v1beta/models/' + m + ':generateContent', request);
    TIMING_.aiCalls++;
    TIMING_.aiMs += Date.now() - aiStarted;
    meta.attempts++;
    return r;
  };
  let res;
  const maxAttempts = opts.maxAttempts || 3;
  for (let attempt = 0; attempt < maxAttempts; attempt++) {
    if (attempt) {
      // 공식 문서 권장 (v0.38): 기다리는 시간을 1초, 2초, 4초, 8초…로 늘리고 조금씩 흩는다 (여러 요청이 한꺼번에 다시 몰리지 않게).
      // 전에는 2초, 4초로 7~10초 안에 3번을 몰아 보내 붐빌 때 금방 포기했다 (2026-10-16 quality 탭 503 기록).
      const wait = Math.round(1000 * Math.pow(2, attempt - 1) * (0.7 + Math.random() * 0.6));
      // 마감이 있으면, 기다렸다 다시 보내도 그 안에 끝나기 어려울 때는 다시 시도하지 않는다
      if (opts.deadlineMs && Date.now() - started + wait > opts.deadlineMs) break;
      Utilities.sleep(wait);
    }
    res = send(model);
    if (TRANSIENT.indexOf(res.getResponseCode()) < 0) break;
  }
  // 그래도 붐비면 대체 모델로 한 번 (settings에 적어 둔 경우만, 마감 안에서)
  const fallback = String(opts.fallbackModel || '').trim().replace(/^models\//, '');
  if (TRANSIENT.indexOf(res.getResponseCode()) >= 0 && fallback && fallback !== model &&
      (!opts.deadlineMs || Date.now() - started < opts.deadlineMs)) {
    meta.fallback = fallback;
    meta.model = fallback;
    res = send(fallback);
  }
  meta.code = res.getResponseCode();
  meta.transient = TRANSIENT.indexOf(meta.code) >= 0;
  meta.sec = Math.round((Date.now() - started) / 100) / 10;
  if (res.getResponseCode() !== 200) {
    console.error(what + ' 실패 (응답 코드 ' + res.getResponseCode() + '): ' + res.getContentText().slice(0, 800));
    // 붐벼서 끝내 못 받은 경우는 AI_BUSY (앱이 '잠시 뒤 다시'로 안내), 그 밖의 오류는 AI_FAILED
    return { ok: false, error: meta.transient ? 'AI_BUSY' : 'AI_FAILED', cost: 0, meta: meta };
  }
  let cost = 0;
  try {
    const body = JSON.parse(res.getContentText());
    cost = textCost_(body.usageMetadata);   // Gemini가 알려 주는 실제 토큰 수로 계산
    const usage = body.usageMetadata || {};
    meta.inTok = Number(usage.promptTokenCount) || 0;
    meta.outTok = Number(usage.candidatesTokenCount) || 0;
    meta.thoughtTok = Number(usage.thoughtsTokenCount) || 0;
    const cand = (body.candidates || [])[0] || {};
    meta.finish = String(cand.finishReason || '');
    const text = ((cand.content && cand.content.parts) || [])
      .filter(function (p) { return !p.thought; })
      .map(function (p) { return p.text || ''; }).join('');
    return { ok: true, data: JSON.parse(text), cost: cost, meta: meta };
  } catch (err) {
    console.error(what + ' 결과를 읽지 못함 (멈춘 이유 ' + (meta.finish || '?') + '): ' + res.getContentText().slice(0, 800));
    return { ok: false, error: 'AI_FAILED', cost: cost, meta: meta };
  }
}

/** 진단 정보를 한 줄로: '31.2초 · STOP · 토큰 입력 2100 / 출력 1350 / 생각 900 · 시도 2번' */
function metaNote_(meta) {
  if (!meta) return '';
  const parts = [meta.sec + '초'];
  if (meta.code && meta.code !== 200) parts.push('응답 코드 ' + meta.code);
  if (meta.finish) parts.push(meta.finish === 'MAX_TOKENS' ? 'MAX_TOKENS (길이 초과로 잘림)' : meta.finish);
  if (meta.inTok || meta.outTok) parts.push('토큰 입력 ' + meta.inTok + ' / 출력 ' + meta.outTok + ' / 생각 ' + meta.thoughtTok);
  if (meta.attempts > 1) parts.push('시도 ' + meta.attempts + '번');
  if (meta.fallback) parts.push('대체 모델 ' + meta.fallback);
  return parts.join(' · ');
}

/**
 * 진단 기록 (v0.36): quality 탭에 한 줄 (at, session_id, kind, note). settings의 diag_log가 FALSE면 남기지 않는다 (비어 있으면 켜짐).
 * 대화 내용·이름은 남기지 않는다. 기록에 실패해도 본 기능은 그대로 진행한다.
 */
function diag_(sessionId, kind, note) {
  try {
    const on = getSettings_().diag_log;
    if (on !== undefined && String(on).trim() !== '' && !isTrue_(on)) return;
    appendRow_('quality', { at: new Date(), session_id: sessionId, kind: kind, note: String(note).slice(0, 300) });
  } catch (err) {
    console.error('진단 기록 실패: ' + err);
  }
}

/** 편집기에서 실행: 예시 대화로 피드백이 만들어지는지 확인한다. */
function testFeedback() {
  const chapter = readTable_('chapters').filter(function (c) { return String(c.chapter_id) === 'ch01'; })[0];
  const scenario = readTable_('scenarios').filter(function (s) { return String(s.scenario_id) === 'ch01-s02'; })[0];
  const r = makeFeedback_(chapter, scenario, [
    { who: 'me', text: 'Miss Kelly Shu, please come to the counter.' },
    { who: 'ai', text: "Yes, that's me." },
    { who: 'me', text: 'Tell me birthday.' },
    { who: 'ai', text: 'May eleventh, two thousand and three.' },
    { who: 'me', text: '잠시만요. 오케이, 땡큐.' }
  ]);
  if (r.ok) console.log('OK: 피드백 생성 성공\n' + JSON.stringify(r.feedback, null, 2));
  else console.log('실패: ' + r.error + ' — 바로 위에 빨간 오류 줄이 있으면 그 내용을 Claude에게 알려 주세요.');
}


/* ───────────────────────── 13단계: 공유 선택 ───────────────────────── */

/**
 * 학생이 '공유하기'를 고른 대화를 시트에 저장한다.
 * sessions: shared=TRUE, confidence(1~3), difficulty_note, feedback(서버가 만든 피드백, JSON 글자), hard_lines(고른 줄 번호)
 * transcripts: 대화 한 줄씩 / keyword_checks: 핵심 단어별 사용 여부
 * 피드백은 앱이 보낸 값이 아니라 서버가 만들어 기억해 둔 것을 쓴다. 이미 공유된 대화는 다시 저장하지 않는다.
 */
function share_(code, sessionId, confidence, difficulty, lines) {
  const auth = auth_(code);
  if (!auth.ok) return auth;

  const lock = LockService.getScriptLock();   // 같은 대화를 두 번 눌러도 한 번만 저장되도록
  lock.waitLock(10000);
  try {
    const sheet = SpreadsheetApp.getActiveSpreadsheet().getSheetByName('sessions');
    const values = sheet.getDataRange().getValues();
    const headers = values[0].map(function (h) { return String(h).trim(); });
    const col = function (name) { return headers.indexOf(name); };

    let r = -1;
    for (let i = values.length - 1; i >= 1; i--) {
      if (String(values[i][col('session_id')]) === sessionId) { r = i; break; }
    }
    if (r < 0) return { ok: false, error: 'NO_SESSION' };
    const row = values[r];
    if (String(row[col('student_id')]) !== String(auth.student.student_id)) return { ok: false, error: 'NOT_YOURS' };
    if (isTrue_(row[col('shared')])) return { ok: true };   // 이미 저장됨

    const cached = CacheService.getScriptCache().get('fb_' + sessionId);
    const fb = cached ? JSON.parse(cached) : null;
    const conf = [1, 2, 3].indexOf(Number(confidence)) >= 0 ? Number(confidence) : '';
    const set = function (name, value) { if (col(name) >= 0) sheet.getRange(r + 1, col(name) + 1).setValue(value); };
    set('shared', true);
    set('confidence', conf);
    set('difficulty_note', String(difficulty || '').trim().slice(0, 300));
    set('feedback', fb ? JSON.stringify(fb) : '');
    // 어려웠던 부분: transcripts 탭에 적는 줄 번호(seq)와 같은 번호로 적는다 (예: 3,5). 고르지 않았으면 빈칸.
    const clean = cleanLines_(lines);
    set('hard_lines', clean.map(function (l, i) { return l.hard ? i + 1 : 0; }).filter(Boolean).join(','));
    forgetTable_('sessions');

    const now = new Date();
    clean.forEach(function (l, i) {
      appendRow_('transcripts', { session_id: sessionId, seq: i + 1, speaker: l.who === 'me' ? 'nurse' : 'patient', text: l.text, at: now });
    });
    if (fb) {
      fb.keywords.forEach(function (k) {
        appendRow_('keyword_checks', {
          session_id: sessionId, student_id: String(auth.student.student_id),
          chapter_id: String(row[col('chapter_id')]), keyword: k.keyword, found: k.used
        });
      });
    }
    return { ok: true };
  } finally {
    lock.releaseLock();
  }
}


/* ───────────────────────── 14단계: 월 예산 ───────────────────────── */

/** settings 탭의 요금. 비어 있으면 2026-10 공식 요금표 값. */
function rates_() {
  const s = getSettings_();
  const num = function (key, dflt) { const v = Number(s[key]); return isFinite(v) && s[key] !== '' && s[key] !== undefined ? v : dflt; };
  return {
    budget: num('monthly_budget_usd', 15),
    liveIn: num('live_in_usd_per_min', 0.005),
    liveOut: num('live_out_usd_per_min', 0.018),
    textIn: num('text_in_usd_per_m', 0.75),
    textOut: num('text_out_usd_per_m', 3.75),
    factor: num('cost_safety_factor', 1.5)
  };
}

/** 음성 대화의 예상 비용(달러): 학생 말 sec초 + AI 말 aiSec초, 여유 배수 포함. */
function liveCost_(sec, aiSec, r) {
  r = r || rates_();
  return (sec / 60 * r.liveIn + aiSec / 60 * r.liveOut) * r.factor;
}

/** 피드백의 비용(달러): Gemini가 알려 준 토큰 수(입력, 출력 + 생각)로 계산, 여유 배수 포함. */
function textCost_(usage) {
  if (!usage) return 0;
  const r = rates_();
  const inTok = Number(usage.promptTokenCount) || 0;
  const outTok = (Number(usage.candidatesTokenCount) || 0) + (Number(usage.thoughtsTokenCount) || 0);
  return (inTok * r.textIn + outTok * r.textOut) / 1e6 * r.factor;
}

/** sessions 탭의 그 대화 줄의 est_cost_usd에 비용을 더한다. */
function addCost_(sessionId, usd) {
  if (!(usd > 0)) return;
  const lock = LockService.getScriptLock();
  lock.waitLock(10000);
  try {
    const sheet = SpreadsheetApp.getActiveSpreadsheet().getSheetByName('sessions');
    const values = sheet.getDataRange().getValues();
    const headers = values[0].map(function (h) { return String(h).trim(); });
    const c = headers.indexOf('est_cost_usd');
    const id = headers.indexOf('session_id');
    if (c < 0) return;
    for (let i = values.length - 1; i >= 1; i--) {
      if (String(values[i][id]) !== sessionId) continue;
      const before = Number(values[i][c]) || 0;
      sheet.getRange(i + 1, c + 1).setValue(Math.round((before + usd) * 10000) / 10000);
      forgetTable_('sessions');
      return;
    }
  } finally {
    lock.releaseLock();
  }
}

/**
 * 이번 달(시트 시간대 기준) 모든 학생의 예상 비용 합계.
 * 비용이 적히지 않은 대화(끝 기록이 없거나 v0.14 이전)는 최악의 경우(학생 말·AI 말 모두 전체 시간)로 센다.
 */
function monthSpent_(r) {
  const tz = SpreadsheetApp.getActiveSpreadsheet().getSpreadsheetTimeZone();
  const month = Utilities.formatDate(new Date(), tz, 'yyyy-MM');
  let total = 0;
  readTable_('sessions').forEach(function (s) {
    if (!(s.started_at instanceof Date) || Utilities.formatDate(s.started_at, tz, 'yyyy-MM') !== month) return;
    if (s.est_cost_usd !== '' && s.est_cost_usd !== undefined) { total += Number(s.est_cost_usd) || 0; return; }
    const sec = s.duration_sec !== ''
      ? Number(s.duration_sec) || 0
      : Math.min((Date.now() - s.started_at.getTime()) / 1000, LIVE_SESSION_MAX_MIN * 60);
    total += liveCost_(sec, sec, r);
  });
  // 발음 코칭 비용 (21단계), 오늘의 단어 설명하기 비용 (87단계)
  ['pron_checks', 'word_checks'].forEach(function (tab) {
    readTable_(tab).forEach(function (p) {
      if (p.at instanceof Date && Utilities.formatDate(p.at, tz, 'yyyy-MM') === month) total += Number(p.cost_usd) || 0;
    });
  });
  // AI 음성 만들기 비용 (139단계)
  readTable_('audio').forEach(function (a) {
    if (a.made_at instanceof Date && Utilities.formatDate(a.made_at, tz, 'yyyy-MM') === month) total += Number(a.cost_usd) || 0;
  });
  return total;
}

/** 남은 예산으로 대화할 수 있는 시간(초). 최악의 경우(AI가 내내 말함)로 계산한다. 1분도 안 되면 막는다. */
function checkBudget_() {
  const r = rates_();
  const left = r.budget - monthSpent_(r);
  const perSec = liveCost_(1, 1, r);
  const remainingSec = Math.floor(left / perSec);
  if (remainingSec < 60) return { ok: false, error: 'MONTHLY_BUDGET' };
  return { ok: true, remainingSec: remainingSec };
}

/** 피드백용 예산 확인 (144단계): 이번 달 예상 비용이 예산보다 적으면 true. 대화(checkBudget_)와 달리 '다 쓴 뒤'에만 막는다 —
    마지막 대화를 한 학생도 그 대화의 피드백은 받게 */
function budgetLeft_() {
  const r = rates_();
  return monthSpent_(r) < r.budget;
}

/** 편집기에서 실행: 이번 달 예상 비용과 남은 예산을 보여 준다. */
function budgetReport() {
  const r = rates_();
  const spent = monthSpent_(r);
  const worstMin = Math.max(0, (r.budget - spent) / liveCost_(60, 60, r));
  console.log('이번 달 예상 비용: $' + spent.toFixed(2) + ' / 예산 $' + r.budget +
    '\n남은 예산: $' + Math.max(0, r.budget - spent).toFixed(2) + ' (AI가 내내 말하는 최악의 경우 약 ' + Math.floor(worstMin) + '분 대화 가능)' +
    '\n요금: 음성 입력 $' + r.liveIn + '/분, 출력 $' + r.liveOut + '/분, 여유 배수 ' + r.factor);
}


/* ───────────────────────── 17단계: 선생님용 요약 ───────────────────────── */

/** 시트를 열 때 위쪽 메뉴에 'Tutoreal'을 붙인다. (시트에 연결된 스크립트라 자동으로 실행된다) */
function onOpen() {
  SpreadsheetApp.getUi().createMenu('Tutoreal')
    .addItem('요약 새로고침', 'refreshSummary')
    .addItem('음성 만들기', 'makeAudio')   // 139단계
    .addItem('남은 음성 보기', 'showMissingAudio')   // 142단계
    .addToUi();
}

/** 메뉴에서 실행: 요약을 계산하고 챕터별 AI 정리를 붙여 summary 탭에 적는다. */
function refreshSummary() {
  const all = buildAllSummaries_();
  all.forEach(updateInsights_);
  writeSummary_(all);
  SpreadsheetApp.getActiveSpreadsheet().toast('요약을 새로 만들었어요 (' + all.map(function (sm) {
    return (all.length > 1 ? sm.course_label + ' ' : '') + sm.period.label; }).join(', ') + ')', 'Tutoreal');
}

/**
 * 요약 기간: settings의 last_class_date(지난 수업일)부터 오늘까지. 비어 있으면 최근 7일(오늘 포함).
 * 날짜는 시트의 시간대 기준 'yyyy-MM-dd' 글자로 비교한다.
 */
function summaryPeriod_(tz, course) {
  const fmt = function (d) { return Utilities.formatDate(d, tz, 'yyyy-MM-dd'); };
  const today = fmt(new Date());
  // 과정마다 수업일이 다르다: 영어 외 과정은 last_class_date_<과정>(예: last_class_date_ja)이 있으면 그것을 쓴다.
  const settings = getSettings_();
  const own = course && course !== 'en' ? settings['last_class_date_' + course] : '';
  const hasOwn = own instanceof Date || String(own || '').trim() !== '';
  const v = hasOwn ? own : settings.last_class_date;
  let from = '';
  if (v instanceof Date) from = fmt(v);
  else if (/^\d{4}-\d{2}-\d{2}$/.test(String(v || '').trim())) from = String(v).trim();
  if (from && from <= today) return { from: from, to: today, label: from + ' ~ ' + today + ' (지난 수업일 이후)' };
  from = fmt(new Date(Date.now() - 6 * 86400000));
  return { from: from, to: today, label: from + ' ~ ' + today + ' (최근 7일)' };
}

// 과정 이름 (선생님 요약·summary 탭에 쓴다)
const COURSE_LABEL = { en: '영어', ja: '일본어' };

/** 요약할 과정 목록: 활성 학생이 있거나 공개 챕터가 있는 과정. 영어가 먼저. */
function summaryCourses_() {
  const set = {};
  readTable_('students').forEach(function (s) {
    if (s.student_id && String(s.status).trim().toLowerCase() === 'active') set[courseOf_(s)] = true;
  });
  readTable_('chapters').forEach(function (c) { if (c.chapter_id && isTrue_(c.published)) set[courseOf_(c)] = true; });
  return Object.keys(set).sort(function (a, b) { return (a === 'en' ? 0 : 1) - (b === 'en' ? 0 : 1) || (a < b ? -1 : 1); });
}

/** 모든 과정의 요약을 만든다 (summary 탭과 '새로 정리하기'용). */
function buildAllSummaries_() {
  const list = summaryCourses_();
  return (list.length ? list : ['en']).map(function (c) { return buildSummary_(c); });
}

/**
 * 기간 안의 기록을 정리한다. 앱의 선생님 화면(19단계)도 이 결과를 그대로 쓴다.
 * 횟수·시간은 모든 대화로, 자기 평가·핵심 단어·어려웠던 점은 '공유하기'를 고른 대화로만 계산한다.
 */
function buildSummary_(course) {
  course = course || 'en';
  const tz = SpreadsheetApp.getActiveSpreadsheet().getSpreadsheetTimeZone();
  const period = summaryPeriod_(tz, course);
  // 과정별로 따로 정리한다 (29단계): 이 과정의 학생·챕터·대화만. 비용도 이 과정의 대화만 (비활성 학생 포함).
  // 대화는 챕터의 과정으로 나눈다 (선생님이 다른 과정 챕터를 연습해도 그 과정에 들어가게). 챕터를 못 찾으면 학생의 과정.
  const allStudents = readTable_('students');
  const studentCourse = {};
  allStudents.forEach(function (s) { studentCourse[String(s.student_id)] = courseOf_(s); });
  const chapterCourse = {};
  readTable_('chapters').forEach(function (c) { chapterCourse[String(c.chapter_id)] = courseOf_(c); });
  const sessionCourse = function (s) { return chapterCourse[String(s.chapter_id)] || studentCourse[String(s.student_id)] || 'en'; };

  // 기간 안의 모든 대화(비용 계산용)와, 그중 활성 학생의 대화(나머지 통계용)
  const allInPeriod = readTable_('sessions').filter(function (s) {
    if (!(s.started_at instanceof Date)) return false;
    const day = Utilities.formatDate(s.started_at, tz, 'yyyy-MM-dd');
    return day >= period.from && day <= period.to && sessionCourse(s) === course;
  });
  // 학생: 이 과정의 활성 학생 + 이 기간에 이 과정 챕터를 연습한 다른 활성 학생.
  // 선생님(teacher)과 테스터(tester) 계정의 연습은 빼서 학습 통계에 섞이지 않게 한다 (44단계). 비용 합계에는 넣는다.
  const practiced = {};
  allInPeriod.forEach(function (s) { practiced[String(s.student_id)] = true; });
  const students = allStudents.filter(function (s) {
    return s.student_id && String(s.status).trim().toLowerCase() === 'active' && !isTestAccount_(s) &&
      (courseOf_(s) === course || practiced[String(s.student_id)]);
  });
  const nameOf = {};
  const avatarOf = {};
  students.forEach(function (s) {
    nameOf[String(s.student_id)] = String(s.display_name || s.student_id);
    avatarOf[String(s.student_id)] = String(s.avatar || '').trim();
  });
  const sessions = allInPeriod.filter(function (s) { return nameOf[String(s.student_id)] !== undefined; });
  const inPeriod = {};
  sessions.forEach(function (s) { inPeriod[String(s.session_id)] = s; });

  // 챕터: 공개된 챕터 + 기간 안에 연습 기록이 있는 챕터, 순서대로
  const chapterRows = readTable_('chapters');
  const used = {};
  sessions.forEach(function (s) { used[String(s.chapter_id)] = true; });
  const chapters = chapterRows
    .filter(function (c) { return c.chapter_id && courseOf_(c) === course && (isTrue_(c.published) || used[String(c.chapter_id)]); })
    .sort(function (a, b) { return Number(a.order) - Number(b.order); })
    .map(function (c) {
      return {
        chapter_id: String(c.chapter_id), order: Number(c.order), title: String(c.title || ''),
        keywords: String(c.keywords || '').split(',').map(function (k) { return k.trim(); }).filter(Boolean)
      };
    });

  const sec = function (s) { return Number(s.duration_sec) || 0; };
  const avg = function (list) { return list.length ? Math.round(list.reduce(function (a, b) { return a + b; }, 0) / list.length * 10) / 10 : null; };
  const confOf = function (s) { const c = Number(s.confidence); return isTrue_(s.shared) && c >= 1 && c <= 3 ? c : null; };

  // 학생 × 챕터
  const matrix = {};
  students.forEach(function (st) { matrix[String(st.student_id)] = {}; });
  sessions.forEach(function (s) {
    const sid = String(s.student_id);
    if (!matrix[sid]) return;   // 비활성 학생은 표에서 뺀다
    const cell = matrix[sid][String(s.chapter_id)] || (matrix[sid][String(s.chapter_id)] = { count: 0, sec: 0 });
    cell.count++;
    cell.sec += sec(s);
  });

  // 핵심 단어 체크 (공유된 대화만 기록되어 있다)
  const checks = readTable_('keyword_checks').filter(function (k) { return inPeriod[String(k.session_id)]; });

  const chapterStats = chapters.map(function (c) {
    const list = sessions.filter(function (s) { return String(s.chapter_id) === c.chapter_id; });
    const shared = list.filter(function (s) { return isTrue_(s.shared); });
    const kw = c.keywords.map(function (k) {
      const rows = checks.filter(function (r) { return String(r.chapter_id) === c.chapter_id && String(r.keyword).toLowerCase() === k.toLowerCase(); });
      const yes = rows.filter(function (r) { return isTrue_(r.found); }).length;
      return { keyword: k, used: yes, total: rows.length };
    });
    return {
      chapter_id: c.chapter_id, order: c.order, title: c.title,
      insight: storedInsight_(c.chapter_id, period, shared.length),
      students: Object.keys(list.reduce(function (m, s) { m[String(s.student_id)] = 1; return m; }, {})).length,
      count: list.length,
      minutes: Math.round(list.reduce(function (a, s) { return a + sec(s); }, 0) / 60),
      shared: shared.length,
      confidence: avg(shared.map(confOf).filter(function (c) { return c !== null; })),
      keywords: kw,
      difficulties: shared.filter(function (s) { return String(s.difficulty_note || '').trim(); }).map(function (s) {
        return { student_id: String(s.student_id), student: nameOf[String(s.student_id)] || String(s.student_id), text: String(s.difficulty_note).trim() };
      })
    };
  });

  const studentStats = students.map(function (st) {
    const sid = String(st.student_id);
    const list = sessions.filter(function (s) { return String(s.student_id) === sid; });
    const shared = list.filter(function (s) { return isTrue_(s.shared); });
    const top = chapters.map(function (c) { return { c: c, n: (matrix[sid][c.chapter_id] || {}).count || 0 }; })
      .filter(function (x) { return x.n; }).sort(function (a, b) { return b.n - a.n; })
      .map(function (x) { return x.c.order + '장'; });
    return {
      student_id: sid, name: nameOf[sid], avatar: avatarOf[sid] || '',
      count: list.length,
      minutes: Math.round(list.reduce(function (a, s) { return a + sec(s); }, 0) / 60),
      chapters: top,
      confidence: avg(shared.map(confOf).filter(function (c) { return c !== null; })),
      shared: shared.length
    };
  });

  return {
    course: course,
    course_label: COURSE_LABEL[course] || course,
    courses: summaryCourses_().map(function (c) { return { course: c, label: COURSE_LABEL[c] || c }; }),
    period: period,
    generated_at: Utilities.formatDate(new Date(), tz, 'yyyy-MM-dd HH:mm'),
    totals: {
      students: studentStats.filter(function (s) { return s.count; }).length,
      count: sessions.length,
      minutes: Math.round(sessions.reduce(function (a, s) { return a + sec(s); }, 0) / 60),
      cost_usd: Math.round(allInPeriod.reduce(function (a, s) { return a + (Number(s.est_cost_usd) || 0); }, 0) * 100) / 100
    },
    chapters: chapters.map(function (c) { return { chapter_id: c.chapter_id, order: c.order, title: c.title }; }),
    matrix: matrix,
    chapterStats: chapterStats,
    studentStats: studentStats
  };
}

/** 요약을 summary 탭에 적는다. 1행(item, value)은 그대로 두고 2행부터 새로 쓴다. */
function writeSummary_(list) {
  const sheet = SpreadsheetApp.getActiveSpreadsheet().getSheetByName('summary');
  const rows = [];
  const bold = [];
  list = Array.isArray(list) ? list : [list];
  const title = function (text) { bold.push(rows.length); rows.push([text]); };
  const blank = function () { rows.push(['']); };
  const pct = function (k) { return k.total ? Math.round(k.used / k.total * 100) + '% (' + k.used + '/' + k.total + ')' : '–'; };
  const label = function (c) { return c.order + '장 ' + c.title; };

  // 과정이 여러 개면 과정마다 같은 순서로 이어서 적는다 (영어 과정 → 일본어 과정)
  list.forEach(function (sm, n) {
    if (n) { blank(); blank(); }
    title(list.length > 1 ? 'Tutoreal 요약 — ' + sm.course_label + ' 과정' : 'Tutoreal 요약');
    rows.push(['기간', sm.period.label]);
    rows.push(['만든 시각', sm.generated_at]);
    blank();

    title('전체');
    rows.push(['연습한 학생', sm.totals.students]);
    rows.push(['연습 횟수', sm.totals.count]);
    rows.push(['연습 시간(분)', sm.totals.minutes]);
    rows.push(['예상 비용(USD, 이 과정, 비활성 학생·선생님·테스트 포함)', sm.totals.cost_usd]);
    blank();

    title('학생 × 챕터 (횟수 / 분)');
    bold.push(rows.length);
    rows.push(['학생'].concat(sm.chapters.map(label), ['합계']));
    sm.studentStats.forEach(function (st) {
      const cells = sm.chapters.map(function (c) {
        const cell = sm.matrix[st.student_id][c.chapter_id];
        return cell ? cell.count + '회 ' + Math.round(cell.sec / 60) + '분' : '–';
      });
      rows.push([st.name].concat(cells, [st.count ? st.count + '회 ' + st.minutes + '분' : '–']));
    });
    blank();

    title('챕터별 (자기 평가·핵심 단어·어려웠던 점은 공유된 대화 기준)');
    sm.chapterStats.forEach(function (c) {
      bold.push(rows.length);
      rows.push([label(c)]);
      rows.push(['연습', '학생 ' + c.students + '명 · ' + c.count + '회 · ' + c.minutes + '분']);
      rows.push(['공유된 대화', c.shared ? c.shared + '개' : '공유된 대화가 없어요']);
      if (c.shared) {
        rows.push(['자기 평가 평균 (1~3)', c.confidence === null ? '–' : c.confidence]);
        c.keywords.forEach(function (k) { rows.push(['핵심 단어: ' + k.keyword, pct(k)]); });
        c.difficulties.forEach(function (d) { rows.push(['어려웠던 점 (' + d.student + ')', d.text]); });
        if (c.insightError) rows.push(['AI 정리', '만들지 못했어요 — ' + c.insightError]);
        if (c.insight) {
          rows.push(['AI 정리', '공유된 대화 ' + c.insight.shared + '개 기준 · ' + c.insight.at]);
          c.insight.common_mistakes.forEach(function (m, i) {
            rows.push(['자주 틀린 표현 ' + (i + 1), m.point + ' (' + m.count + '회)']);
            rows.push(['', '예: ' + m.example + '  →  ' + m.better]);
          });
          c.insight.teaching_points.forEach(function (p, i) { rows.push([i ? '' : '수업 포인트', p]); });
        }
      }
      blank();
    });

    title('학생별');
    bold.push(rows.length);
    rows.push(['학생', '연습 횟수', '연습 시간(분)', '주로 연습한 챕터', '자기 평가 평균', '공유한 대화']);
    sm.studentStats.forEach(function (st) {
      rows.push([st.name, st.count, st.minutes, st.chapters.join(', ') || '–', st.confidence === null ? '–' : st.confidence, st.shared]);
    });
  });

  // 모두 글자로 적는다: 날짜·숫자로 바뀌어 정렬이 섞이지 않게
  const width = rows.reduce(function (w, r) { return Math.max(w, r.length); }, 2);
  const grid = rows.map(function (r) { return r.concat(Array(width - r.length).fill('')).map(String); });
  const last = Math.max(sheet.getLastRow(), 2);
  sheet.getRange(2, 1, last, Math.max(sheet.getLastColumn(), width)).clearContent().setFontWeight('normal');
  const body = sheet.getRange(2, 1, grid.length, width);
  body.setNumberFormat('@').setHorizontalAlignment('left').setValues(grid);
  forgetTable_('summary');
  bold.forEach(function (i) { sheet.getRange(i + 2, 1, 1, width).setFontWeight('bold'); });
  body.setWrap(true);   // 긴 문장(AI 정리 등)은 칸 안에서 줄바꿈
  SpreadsheetApp.flush();   // 다 적은 다음에 너비를 맞춰야 잘리지 않는다
  sheet.autoResizeColumns(1, width);
  for (let c = 1; c <= width; c++) {
    const w = sheet.getColumnWidth(c);
    if (w < 110) sheet.setColumnWidth(c, 110);
    if (w > 360) sheet.setColumnWidth(c, 360);   // 너무 넓어져 옆 표가 밀리지 않게
  }
}


/* ───────────────────────── 18단계: 챕터별 AI 정리 ───────────────────────── */

const INSIGHT_SCHEMA = {
  type: 'OBJECT',
  properties: {
    common_mistakes: {
      type: 'ARRAY',
      items: {
        type: 'OBJECT',
        properties: { point: { type: 'STRING' }, example: { type: 'STRING' }, better: { type: 'STRING' }, count: { type: 'INTEGER' } },
        required: ['point', 'example', 'better', 'count']
      }
    },
    teaching_points: { type: 'ARRAY', items: { type: 'STRING' } }
  },
  required: ['common_mistakes', 'teaching_points']
};

/**
 * 저장해 둔 챕터별 정리(스크립트 속성 insight_챕터번호)를 읽는다. 같은 기간 시작일이고 공유된 대화 수가 같을 때만 쓴다.
 * 스크립트 속성 한 칸은 9KB까지라 글자 길이를 줄여서 저장한다.
 */
function storedInsight_(chapterId, period, sharedCount) {
  const raw = PropertiesService.getScriptProperties().getProperty('insight_' + chapterId);
  if (!raw) return null;
  try {
    const v = JSON.parse(raw);
    return v.from === period.from && v.shared === sharedCount ? v : null;
  } catch (err) {
    return null;
  }
}

/** 공유된 대화가 있고 저장된 정리가 없거나 낡은 챕터만 AI로 새로 정리한다. */
function updateInsights_(sm) {
  const chapters = readTable_('chapters');
  // 선생님·테스터 계정의 대화는 AI 정리에 넣지 않는다 (44단계)
  const testIds = {};
  readTable_('students').forEach(function (st) { if (isTestAccount_(st)) testIds[String(st.student_id)] = true; });
  const shared = readTable_('sessions').filter(function (s) {
    return isTrue_(s.shared) && s.started_at instanceof Date && !testIds[String(s.student_id)] &&
      Utilities.formatDate(s.started_at, SpreadsheetApp.getActiveSpreadsheet().getSpreadsheetTimeZone(), 'yyyy-MM-dd') >= sm.period.from;
  });
  sm.chapterStats.forEach(function (c) {
    if (!c.shared || c.insight) return;
    const chapter = chapters.filter(function (x) { return String(x.chapter_id) === c.chapter_id; })[0];
    const list = shared.filter(function (s) { return String(s.chapter_id) === c.chapter_id; });
    const insight = makeInsight_(chapter, c, list);
    if (insight.error) { c.insightError = insight.error; return; }
    insight.from = sm.period.from;
    insight.shared = c.shared;
    insight.at = sm.generated_at;
    PropertiesService.getScriptProperties().setProperty('insight_' + c.chapter_id, JSON.stringify(insight));
    c.insight = insight;
  });
}

/** 결과: 정리 객체, 또는 만들지 못한 이유 { error: '…' } */
function makeInsight_(chapter, stat, sessions) {
  if (!chapter) return { error: '챕터 정보를 찾지 못했어요.' };
  const prompt = coursePrompt_('insight', courseOf_(chapter));
  if (!prompt) return { error: 'prompts 탭에 이 과정의 insight 지시문이 없어요. 편집기에서 setup을 실행해 주세요.' };

  const items = [];
  sessions.forEach(function (s) {
    let fb = null;
    try { fb = JSON.parse(String(s.feedback || '')); } catch (err) { fb = null; }
    ((fb && fb.fixes) || []).forEach(function (f) {
      if (items.length < 40) items.push('Said: ' + f.said + ' | Better: ' + f.better + ' | Why: ' + f.why);
    });
  });
  if (!items.length) return { error: '공유된 피드백에 고칠 문장이 없어요.' };

  const missed = stat.keywords.filter(function (k) { return k.total && k.used < k.total; })
    .map(function (k) { return k.keyword + ' (used ' + k.used + '/' + k.total + ')'; });
  const notes = stat.difficulties.map(function (d) { return d.text; });
  const userText = 'Feedback items:\n' + items.map(function (t, i) { return (i + 1) + '. ' + t; }).join('\n') +
    (missed.length ? '\n\nKey expressions often missed: ' + missed.join(', ') : '') +
    (notes.length ? '\n\nDifficulties written by ' + (courseOf_(chapter) === 'en' ? 'nurses' : 'the learner') + ' (Korean): ' + notes.join(' / ') : '');

  const system = String(prompt.text)
    .replace(/\{chapter\}/g, stat.order + '. ' + stat.title)
    .replace(/\{goal\}/g, String(chapter.goal || ''))
    .replace(/\{keywords\}/g, String(chapter.keywords || ''));
  const ai = callTextModel_(system, userText, INSIGHT_SCHEMA, '챕터 정리');
  if (!ai.ok) {
    return { error: ai.error === 'AI_FAILED' || ai.error === 'AI_BUSY'
      ? 'AI 호출에 실패했어요. 잠시 뒤 다시 새로고침해 주세요. (자세한 내용: 편집기 실행 기록)'
      : '설정을 확인해 주세요 (' + ai.error + ').' };
  }

  const cut = function (v, n) { return String(v || '').slice(0, n); };
  return {
    common_mistakes: (ai.data.common_mistakes || []).slice(0, 5).map(function (m) {
      return { point: cut(m.point, 100), example: cut(m.example, 160), better: cut(m.better, 160), count: Number(m.count) || 1 };
    }),
    teaching_points: (ai.data.teaching_points || []).slice(0, 3).map(function (p) { return cut(p, 200); }),
    cost: Math.round(ai.cost * 10000) / 10000
  };
}


/* ───────────────────────── 19단계: 선생님 화면 ───────────────────────── */

/** students 탭의 role 칸: 'teacher'면 선생님, 그 밖(비어 있음 포함)은 학생. */
function roleOf_(student) {
  return String(student.role || '').trim().toLowerCase() === 'teacher' ? 'teacher' : 'student';
}

/**
 * 선생님에게만 요약을 준다 (시트 summary 탭과 같은 계산). refresh면 AI 정리를 갱신하고 summary 탭도 새로 쓴다.
 * 학생 상세 화면을 늘릴 때는 학생 한 명의 공유 기록을 주는 요청을 따로 추가한다 (이 응답을 무겁게 만들지 않도록).
 */
// 선생님이 학생 한 명의 공유된 대화를 볼 때 최근 몇 개까지 보낼지 (37단계)
const STUDENT_TALKS_MAX = 20;

/**
 * 선생님 전용: 학생 한 명이 '공유하기'를 고른 대화들 (최근 것부터 최대 20개). 공유하지 않은 대화는 보내지 않는다.
 * 대화마다 자기 평가·어려웠던 점·고른 줄·피드백(공유할 때 저장된 것)·대화 글자(transcripts 탭)를 함께 보낸다.
 */
function studentTalks_(code, studentId) {
  const auth = auth_(code);
  if (!auth.ok) return auth;
  if (roleOf_(auth.student) !== 'teacher') return { ok: false, error: 'NOT_TEACHER' };
  const tz = SpreadsheetApp.getActiveSpreadsheet().getSpreadsheetTimeZone();
  const sessions = readTable_('sessions')
    .filter(function (s) { return String(s.student_id) === studentId && isTrue_(s.shared) && s.started_at instanceof Date; })
    .sort(function (a, b) { return b.started_at.getTime() - a.started_at.getTime(); })
    .slice(0, STUDENT_TALKS_MAX);
  const want = {};
  sessions.forEach(function (s) { want[String(s.session_id)] = []; });
  // 대화 글자: 공유할 때 transcripts 탭에 한 줄씩 저장된 것 (speaker는 영어·일본어 모두 nurse = 학생, patient = 상대)
  readTable_('transcripts').forEach(function (t) {
    const list = want[String(t.session_id)];
    if (list) list.push({ seq: Number(t.seq) || 0, who: String(t.speaker) === 'nurse' ? 'me' : 'ai', text: String(t.text || '') });
  });
  const chapterOf = {};
  readTable_('chapters').forEach(function (c) { chapterOf[String(c.chapter_id)] = c; });
  const nameOf = {};
  readTable_('scenarios').forEach(function (sc) { nameOf[String(sc.scenario_id)] = String(sc.name || ''); });
  const talks = sessions.map(function (s) {
    const id = String(s.session_id);
    const c = chapterOf[String(s.chapter_id)] || {};
    const hard = String(s.hard_lines || '').split(',').map(function (n) { return Number(n); }).filter(Boolean);
    let feedback = null;
    try { feedback = s.feedback ? JSON.parse(String(s.feedback)) : null; } catch (err) { feedback = null; }
    return {
      session_id: id,
      at: Utilities.formatDate(s.started_at, tz, 'yyyy-MM-dd HH:mm'),
      chapter_id: String(s.chapter_id), chapter_order: Number(c.order) || '', chapter_title: String(c.title || ''),
      course: c.chapter_id ? courseOf_(c) : 'en',
      scenario_id: String(s.scenario_id || ''), partner: nameOf[String(s.scenario_id)] || '',
      duration_sec: Number(s.duration_sec) || 0,
      confidence: [1, 2, 3].indexOf(Number(s.confidence)) >= 0 ? Number(s.confidence) : null,
      difficulty: String(s.difficulty_note || '').trim(),
      feedback: feedback,
      lines: want[id].sort(function (a, b) { return a.seq - b.seq; })
        .map(function (l) { return { who: l.who, text: l.text, hard: hard.indexOf(l.seq) >= 0 }; })
    };
  });
  return { ok: true, server: SERVER_VERSION, talks: talks, max: STUDENT_TALKS_MAX };
}

function teacherSummary_(code, refresh, course) {
  const auth = auth_(code);
  if (!auth.ok) return auth;
  if (roleOf_(auth.student) !== 'teacher') return { ok: false, error: 'NOT_TEACHER' };
  // 과정을 고르지 않았거나 없는 과정이면 선생님 자신의 과정 (없으면 첫 과정)
  const courses = summaryCourses_();
  course = String(course || '').trim().toLowerCase();
  if (courses.indexOf(course) < 0) course = courses.indexOf(courseOf_(auth.student)) >= 0 ? courseOf_(auth.student) : (courses[0] || 'en');
  if (refresh) {
    // summary 탭은 모든 과정을 한 번에 다시 쓴다
    const all = buildAllSummaries_();
    all.forEach(updateInsights_);
    writeSummary_(all);
    return { ok: true, summary: all.filter(function (sm) { return sm.course === course; })[0] || all[0] };
  }
  return { ok: true, summary: buildSummary_(course) };
}


/* ───────────────────────── 21단계: 발음 코칭 ───────────────────────── */

/* ───────────────────────── 94단계: 일본어 자막의 로마자와 한국어 뜻 (25단계 중국어 병음은 101단계에서 없앴다) ───────────────────────── */

const GLOSS_MAX_PER_SESSION = 80;   // 한 대화에서 로마자·뜻을 받을 수 있는 줄 수
const GLOSS_MAX_CHARS = 300;        // 한 줄 최대 글자 수
// 일본어는 읽기 칸 이름을 romaji로 묻는다 (pinyin이라고 하면 중국어 병음으로 읽을 수 있어서). 앱에는 pinyin 칸으로 돌려준다.
const JA_GLOSS_SCHEMA = {
  type: 'OBJECT',
  properties: { romaji: { type: 'STRING' }, ko: { type: 'STRING' } },
  required: ['romaji', 'ko']
};

/**
 * 대화 중 상대(AI)가 한 말 한 줄의 로마자와 한국어 뜻 (일본어 과정만, 지시문 ja-gloss-…). 다른 과정은 NO_PROMPT.
 * 글자는 이 요청에만 쓰고 저장하지 않는다. 비용은 그 대화(sessions 탭)에 더해 월 예산에 들어간다.
 */
function gloss_(code, sessionId, text) {
  const auth = auth_(code);
  if (!auth.ok) return auth;
  text = text.trim().slice(0, GLOSS_MAX_CHARS);
  if (!text) return { ok: false, error: 'NO_TEXT' };

  const session = readTable_('sessions').filter(function (s) { return String(s.session_id) === sessionId; })[0];
  if (!session) return { ok: false, error: 'NO_SESSION' };
  if (String(session.student_id) !== String(auth.student.student_id)) return { ok: false, error: 'NOT_YOURS' };

  // 과정은 그 대화의 챕터를 따른다 (선생님이 일본어 챕터를 연습할 때도 일본어 지시문)
  const chapter = readTable_('chapters').filter(function (c) { return String(c.chapter_id) === String(session.chapter_id); })[0];
  const course = chapter ? courseOf_(chapter) : courseOf_(auth.student);
  const prompt = course === 'ja' ? coursePrompt_('gloss', course) : null;
  if (!prompt) return { ok: false, error: 'NO_PROMPT' };

  const cache = CacheService.getScriptCache();
  const n = Number(cache.get('gl_' + sessionId) || 0);
  if (n >= GLOSS_MAX_PER_SESSION) return { ok: false, error: 'GLOSS_LIMIT' };
  cache.put('gl_' + sessionId, String(n + 1), FEEDBACK_CACHE_SEC);
  const budget = checkBudget_();
  if (!budget.ok) return budget;

  // 대화 중에 바로 보여야 하므로 가벼운 모델(settings의 gloss_model)을 가장 짧은 생각(minimal)으로 쓴다.
  // text_model(gemini-3.8-flash)은 minimal이 없어 한 줄에 15~37초가 걸렸다 (2026-10-13 실행 기록).
  const glossModel = String(getSettings_().gloss_model || '').trim();
  const ai = callTextModel_(String(prompt.text), text, JA_GLOSS_SCHEMA, '로마자·뜻',
    glossModel ? { model: glossModel, thinkingLevel: 'minimal' } : null);
  if (ai.cost) addCost_(sessionId, ai.cost);
  if (!ai.ok) return { ok: false, error: 'GLOSS_FAILED' };
  // pinyin 칸 = 그 줄의 읽기 (일본어 로마자). 앱이 이 칸 이름으로 읽으므로 그대로 둔다
  return { ok: true, pinyin: String(ai.data.romaji || '').trim(), ko: String(ai.data.ko || '').trim() };
}

// 발음 코칭의 {mode}: 학생이 화면에서 무엇을 보고 말했는지
const PRON_MODE = {
  en: { korean: 'The nurse saw only the Korean situation and had to make the whole English sentence.',
        blank: 'The nurse saw the sentence with the key words blank.' },
  ja: { korean: 'The learner saw only the Korean situation and had to make the whole Japanese sentence.',
        blank: 'The learner saw the sentence with the key words blank, with romaji for the other words.' }
};

const PRON_SCHEMA = {
  type: 'OBJECT',
  properties: {
    heard: { type: 'STRING' },
    said_target: { type: 'BOOLEAN' },
    overall: { type: 'STRING' },   // great / good / retry — 서버가 값을 검사한다
    message: { type: 'STRING' },
    words: {
      type: 'ARRAY',
      items: {
        type: 'OBJECT',
        properties: { word: { type: 'STRING' }, tip: { type: 'STRING' }, respelling: { type: 'STRING' } },
        required: ['word', 'tip', 'respelling']
      }
    }
  },
  required: ['heard', 'said_target', 'overall', 'message', 'words']
};
const PRON_MAX_B64 = 1500000;   // 약 1.1MB 소리 (16kHz WAV로 30초 남짓). 앱은 12초에서 멈춘다.

/**
 * 학생이 말한 소리(WAV, base64)로 발음 코칭을 받는다. 문장·발음 안내는 앱이 보낸 값이 아니라 drills 탭에서 찾는다.
 * 하루 횟수 한도(settings의 daily_pron_limit)와 월 예산을 확인하고, pron_checks 탭에 결과와 비용만 남긴다.
 */
function pronounce_(code, drillId, level, audio) {
  const auth = auth_(code);
  if (!auth.ok) return auth;
  if (!audio || audio.length > PRON_MAX_B64) return { ok: false, error: 'BAD_AUDIO' };

  const drill = readTable_('drills').filter(function (d) { return String(d.drill_id) === drillId && isTrue_(d.active); })[0];
  if (!drill) return { ok: false, error: 'NO_DRILL' };
  const chapter = usableChapter_(String(drill.chapter_id), auth.student);
  if (!chapter) return { ok: false, error: 'NO_DRILL' };

  const sid = String(auth.student.student_id);
  const tz = SpreadsheetApp.getActiveSpreadsheet().getSpreadsheetTimeZone();
  const today = Utilities.formatDate(new Date(), tz, 'yyyy-MM-dd');
  const used = readTable_('pron_checks').filter(function (p) {
    return String(p.student_id) === sid && p.at instanceof Date && Utilities.formatDate(p.at, tz, 'yyyy-MM-dd') === today;
  }).length;
  if (used >= (Number(getSettings_().daily_pron_limit) || 50)) return { ok: false, error: 'DAILY_PRON_LIMIT' };
  const budget = checkBudget_();
  if (!budget.ok) return budget;

  const course = courseOf_(chapter);
  const prompt = coursePrompt_('pron', course);
  if (!prompt) return { ok: false, error: 'NO_PROMPT' };
  // 153단계: 수검자 표시는 벗긴 원래 문장으로 채점한다 (문장 연습 화면과 같은 글)
  const plain = plainMarks_(drill.sentence);
  const sentence = noBrackets_(plain);
  const keywords = (plain.match(/\[([^\]]+)\]/g) || []).map(function (k) { return k.slice(1, -1); });
  // 일본어 pron 칸은 빈칸 자리를 [대괄호]로 표시한다 (앱의 힌트용, 96단계). AI에는 대괄호를 뺀 로마자를 준다.
  let pron = plainMarks_(drill.pron).trim();
  if (course === 'ja') pron = pron.replace(/\[([^\]]+)\]/g, '$1');
  const system = String(prompt.text)
    .replace(/\{sentence\}/g, sentence)
    .replace(/\{keywords\}/g, keywords.join(', ') || '(none)')
    .replace(/\{pron\}/g, pron || '(none)')
    .replace(/\{mode\}/g, (PRON_MODE[course] || PRON_MODE.en)[level === 'korean' ? 'korean' : 'blank']);

  // 학생이 결과를 기다리므로 빠른 모델(settings의 pron_model)을 가장 짧은 생각(minimal)으로 쓴다 (v0.32).
  // text_model(gemini-3.8-flash)은 생각을 low보다 줄일 수 없어 느리다. pron_model이 비어 있으면 전처럼 text_model.
  const pronModel = String(getSettings_().pron_model || '').trim();
  const ai = callTextModel_(system, [
    { text: course === 'en' ? "Here is the nurse's audio." : "Here is the learner's audio." },
    { inlineData: { mimeType: 'audio/wav', data: audio } }
  ], PRON_SCHEMA, '발음 코칭', pronModel ? { model: pronModel, thinkingLevel: 'minimal' } : null);

  const r = ai.ok ? ai.data : null;
  const overall = r && ['great', 'good', 'retry'].indexOf(r.overall) >= 0 ? r.overall : '';
  appendRow_('pron_checks', {
    at: new Date(), student_id: sid, chapter_id: String(drill.chapter_id), drill_id: drillId, level: level,
    overall: overall || 'failed', cost_usd: Math.round((ai.cost || 0) * 10000) / 10000
  });
  if (!ai.ok) {
    // 진단 기록 (v0.47): 왜 실패했는지 quality 탭에 (학생 이름·소리는 남기지 않는다)
    diag_('', 'pron', '실패 · ' + ai.error + ' · ' + (pronModel || String(getSettings_().text_model || '')) + ' · ' + drillId +
      (ai.meta ? ' · ' + metaNote_(ai.meta) : ''));
    // AI가 붐볐으면 PRON_BUSY (앱: '붐벼서 확인하지 못했어요'), 그 밖의 AI 오류는 전처럼 PRON_FAILED
    return { ok: false, error: ai.error === 'AI_BUSY' ? 'PRON_BUSY' : ai.error === 'AI_FAILED' ? 'PRON_FAILED' : ai.error };
  }

  return {
    ok: true,
    coach: {
      heard: String(r.heard || '').slice(0, 300),
      said_target: r.said_target === true,
      overall: overall || 'retry',
      message: String(r.message || '').slice(0, 200),
      words: (r.words || []).filter(function (w) { return w && String(w.word || '').trim(); }).slice(0, 3).map(function (w) {
        return { word: String(w.word).slice(0, 40), tip: String(w.tip || '').slice(0, 160), respelling: String(w.respelling || '').slice(0, 60) };
      })
    }
  };
}

/** 편집기에서 실행: 1초짜리 무음 WAV로 발음 코칭 요청이 받아들여지는지 확인한다 (결과는 retry가 정상). */
function testPronounce() {
  const rate = 16000, n = rate;
  const bytes = [];
  const push32 = function (v) { bytes.push(v & 255, (v >> 8) & 255, (v >> 16) & 255, (v >> 24) & 255); };
  const push16 = function (v) { bytes.push(v & 255, (v >> 8) & 255); };
  'RIFF'.split('').forEach(function (c) { bytes.push(c.charCodeAt(0)); }); push32(36 + n * 2);
  'WAVEfmt '.split('').forEach(function (c) { bytes.push(c.charCodeAt(0)); }); push32(16); push16(1); push16(1);
  push32(rate); push32(rate * 2); push16(2); push16(16);
  'data'.split('').forEach(function (c) { bytes.push(c.charCodeAt(0)); }); push32(n * 2);
  for (let i = 0; i < n * 2; i++) bytes.push(0);
  const audio = Utilities.base64Encode(bytes.map(function (b) { return b > 127 ? b - 256 : b; }));

  const drill = readTable_('drills').filter(function (d) { return isTrue_(d.active); })[0];
  const prompt = activePrompt_('pron');
  if (!drill || !prompt) { console.log('실패: drills 탭이나 pron 지시문이 없어요. setup을 먼저 실행해 주세요.'); return; }
  const system = String(prompt.text).replace(/\{sentence\}/g, plainMarks_(drill.sentence).replace(/\[|\]/g, ''))
    .replace(/\{keywords\}/g, '').replace(/\{pron\}/g, '(none)').replace(/\{mode\}/g, 'test');
  const ai = callTextModel_(system, [{ text: "Here is the nurse's audio." }, { inlineData: { mimeType: 'audio/wav', data: audio } }], PRON_SCHEMA, '발음 코칭 시험');
  if (ai.ok) console.log('OK: 발음 코칭 요청 성공 (무음이라 retry가 정상)\n' + JSON.stringify(ai.data, null, 2));
  else console.log('실패: ' + ai.error + ' — 바로 위에 빨간 오류 줄이 있으면 그 내용을 Claude에게 알려 주세요.');
}


/* ───────────────────────── 22단계: 프로필 캐릭터 ───────────────────────── */

/**
 * 학생이 고른 캐릭터 번호(예: s07)를 students 탭의 avatar 칸에 저장한다. 빈 값이면 머리글자로 돌아간다.
 * 그림 파일은 웹앱 저장소의 img/avatars/ 에 있고, 서버는 번호만 기억한다.
 */
function setAvatar_(code, avatar) {
  const auth = auth_(code);
  if (!auth.ok) return auth;
  avatar = avatar.trim();
  if (avatar && !/^[a-z0-9-]{1,20}$/.test(avatar)) return { ok: false, error: 'BAD_AVATAR' };

  const sheet = SpreadsheetApp.getActiveSpreadsheet().getSheetByName('students');
  const values = sheet.getDataRange().getValues();
  const headers = values[0].map(function (h) { return String(h).trim(); });
  const idCol = headers.indexOf('student_id');
  const avCol = headers.indexOf('avatar');
  if (avCol < 0) return { ok: false, error: 'NO_AVATAR_COLUMN' };   // setup을 아직 실행하지 않음
  for (let i = 1; i < values.length; i++) {
    if (String(values[i][idCol]) === String(auth.student.student_id)) {
      sheet.getRange(i + 1, avCol + 1).setValue(avatar);
      forgetTable_('students');
      return { ok: true, avatar: avatar };
    }
  }
  return { ok: false, error: 'NO_STUDENT' };
}


/* ───────────────────────── 139단계: AI 음성 파일 ───────────────────────── */
// 휴대폰 읽기 목소리는 기기마다 달라서(안드로이드에는 Samantha가 없다), 읽을 글을 미리 AI 음성 파일로 만들어 드라이브에 둔다.
// 선생님이 시트 메뉴 '음성 만들기'를 누르면 아직 없는 글만 만든다. 앱은 'audio' 요청으로 받아 휴대폰에 저장하고, 없으면 휴대폰 목소리로 읽는다.
// 의도 문서: intent/2026-12-03-ai-voice.md

const AUDIO_MAX_PER_REQUEST = 6;      // 앱이 한 번에 받을 수 있는 음성 수 (응답이 너무 커지지 않게, 3초 음성 하나가 약 200KB)
const AUDIO_MAX_CHARS = 300;          // 음성으로 만들 글 한 개의 최대 길이
const AUDIO_RUN_LIMIT_MS = 4.5 * 60 * 1000;   // Apps Script 한 번 실행은 6분까지 → 4분 30초가 지나면 멈추고 다음에 이어서
const AUDIO_FOLDER_PROP = 'AUDIO_FOLDER_ID';  // 음성 폴더 번호는 스크립트 속성에만 (저장소·시트에 적지 않는다)

/** 같은 글인지 비교할 모양: 앞뒤 공백을 빼고, 공백 여러 개를 하나로 */
function audioText_(t) {
  return String(t || '').replace(/\s+/g, ' ').trim();
}

/** 음성으로 만들 글 목록 (영어 과정만): 공개·미리 보기 챕터의 켜진 문장(대괄호 뺀 문장)과 핵심 단어, 켜진 오늘의 단어와 그 문장.
    141단계: 어디서 나온 글인지(where)도 함께 — 같은 글이 여러 곳에 있으면 처음 나온 곳 */
function audioItems_() {
  const out = [];
  const seen = {};
  const add = function (t, where) {
    t = audioText_(t);
    if (!t || t.length > AUDIO_MAX_CHARS || seen[t]) return;
    seen[t] = true;
    out.push({ text: t, where: where });
  };
  const chapters = readTable_('chapters').filter(function (c) {
    return courseOf_(c) === 'en' && (isTrue_(c.published) || isPreview_(c));
  });
  const ids = chapters.map(function (c) { return String(c.chapter_id); });
  chapters.forEach(function (c) { String(c.keywords || '').split(',').forEach(function (k) { add(k, c.chapter_id + ' 핵심 단어'); }); });
  readTable_('drills')
    .filter(function (d) { return isTrue_(d.active) && ids.indexOf(String(d.chapter_id)) >= 0; })
    .forEach(function (d) { add(noBrackets_(plainMarks_(d.sentence)), d.drill_id + ' 문장'); });   // 153단계: 표시 벗긴 원래 문장 = 지금 음성 파일과 같은 글
  dailyWordList_().forEach(function (w) {
    add(w.word, '오늘의 단어 ' + w.order + '번');
    w.sentences.forEach(function (x) { add(x, '오늘의 단어 ' + w.order + '번 문장'); });
  });
  return out;
}
function audioTexts_() {
  return audioItems_().map(function (x) { return x.text; });
}

/** 음성 파일을 둘 드라이브 폴더. 처음 한 번 만들고 번호를 스크립트 속성에 기억한다 */
function audioFolder_() {
  const props = PropertiesService.getScriptProperties();
  const id = props.getProperty(AUDIO_FOLDER_PROP);
  if (id) {
    try { return DriveApp.getFolderById(id); } catch (err) { /* 지워졌으면 새로 만든다 */ }
  }
  const folder = DriveApp.createFolder('Tutoreal 음성 (앱 전용, 지우지 마세요)');
  props.setProperty(AUDIO_FOLDER_PROP, folder.getId());
  return folder;
}

/** 응답 JSON 어디에 있든 type이 audio이고 data가 있는 마지막 조각의 data (interactions 응답: steps[].content[]) */
function findAudioData_(node) {
  let found = '';
  const walk = function (v) {
    if (!v || typeof v !== 'object') return;
    if (Array.isArray(v)) { v.forEach(walk); return; }
    if (String(v.type || '').toLowerCase() === 'audio' && typeof v.data === 'string' && v.data) found = v.data;
    Object.keys(v).forEach(function (k) { if (k !== 'data') walk(v[k]); });
  };
  walk(node);
  return found;
}

/** WAV 바이트의 길이(초): 머리의 sample rate·채널·비트와 data 크기로 계산. 머리가 이상하면 24kHz 모노 16비트로 본다 */
function wavSeconds_(bytes) {
  const u = function (i, n) { let x = 0; for (let k = n - 1; k >= 0; k--) x = x * 256 + ((bytes[i + k] + 256) % 256); return x; };
  let rate = 24000, channels = 1, bits = 16, dataLen = Math.max(0, bytes.length - 44);
  if (bytes.length > 44 && String.fromCharCode(bytes[0], bytes[1], bytes[2], bytes[3]) === 'RIFF') {
    for (let i = 12; i + 8 <= bytes.length;) {
      const id = String.fromCharCode(bytes[i], bytes[i + 1], bytes[i + 2], bytes[i + 3]);
      const size = u(i + 4, 4);
      if (id === 'fmt ') { channels = u(i + 10, 2) || 1; rate = u(i + 12, 4) || 24000; bits = u(i + 22, 2) || 16; }
      if (id === 'data') { dataLen = Math.min(size, bytes.length - i - 8); break; }
      i += 8 + size + (size % 2);
    }
  }
  return Math.round(dataLen / (rate * channels * bits / 8) * 100) / 100;
}

/** 글 하나를 음성으로 (Gemini TTS, interactions 요청). { ok, bytes, seconds, cost } 또는 { ok: false, error, transient } */
function ttsOnce_(text, settings, key) {
  const body = {
    model: String(settings.tts_model || 'gemini-3.8-flash-tts').trim().replace(/^models\//, ''),
    input: [{ type: 'user_input', content: [{ type: 'text', text: text,
      annotations: String(settings.tts_style || '').trim() ? [{ type: 'speech_metadata', style: String(settings.tts_style).trim() }] : [] }] }],
    response_format: { type: 'audio' },
    generation_config: { speech_config: [{ voice: String(settings.tts_voice).trim() }] }
  };
  const started = Date.now();
  const res = UrlFetchApp.fetch('https://generativelanguage.googleapis.com/v1beta/interactions', {
    method: 'post', contentType: 'application/json', headers: { 'x-goog-api-key': key },
    payload: JSON.stringify(body), muteHttpExceptions: true
  });
  TIMING_.aiCalls++;
  TIMING_.aiMs += Date.now() - started;
  const code = res.getResponseCode();
  if (code !== 200) {
    console.error('음성 만들기 실패 (응답 코드 ' + code + '): ' + res.getContentText().slice(0, 500));
    return { ok: false, error: 'TTS_' + code, transient: [429, 500, 503].indexOf(code) >= 0 };
  }
  let data = '';
  try { data = findAudioData_(JSON.parse(res.getContentText())); } catch (err) { data = ''; }
  if (!data) {
    console.error('음성 만들기: 응답에 음성이 없음 ' + res.getContentText().slice(0, 300));
    return { ok: false, error: 'TTS_NO_AUDIO' };
  }
  const bytes = Utilities.base64Decode(data);
  const seconds = wavSeconds_(bytes);
  const num = function (k, d) { const v = Number(settings[k]); return settings[k] !== '' && settings[k] !== undefined && isFinite(v) ? v : d; };
  const factor = num('cost_safety_factor', 1.5);
  // 비용: 음성 1초 = 25토큰 (공식 문서), 글자는 4글자 = 1토큰으로 어림
  const cost = (seconds * 25 * num('tts_out_usd_per_m', 9) + Math.ceil(text.length / 4) * num('tts_in_usd_per_m', 0.5)) / 1e6 * factor;
  return { ok: true, bytes: bytes, seconds: seconds, cost: Math.round(cost * 1e6) / 1e6 };
}

/**
 * 시트 메뉴 '음성 만들기' (편집기에서도 실행 가능): 아직 음성이 없는 글만 만들어 드라이브에 저장하고 audio 탭에 적는다.
 * 같은 글·목소리·말투로 이미 만든 것은 건너뛴다. 4분 30초가 지나면 멈추고, 다시 누르면 이어서 만든다.
 */
function makeAudio() {
  const say = function (msg) {
    console.log(msg);
    try { SpreadsheetApp.getUi().alert(msg); } catch (err) { /* 편집기에서 실행하면 창 없이 기록만 */ }
    return msg;
  };
  forgetTable_('settings');
  const settings = getSettings_();
  const voice = String(settings.tts_voice || '').trim();
  const style = String(settings.tts_style || '').trim();
  if (!voice) return say('settings 탭의 tts_voice에 목소리 이름을 적어 주세요 (예: Achird). 그 뒤 다시 누르면 만들어요.');
  const key = PropertiesService.getScriptProperties().getProperty('GEMINI_API_KEY');
  if (!key) return say('스크립트 속성에 GEMINI_API_KEY가 없어요.');
  forgetTable_('audio');
  const have = readTable_('audio').filter(function (a) {
    return String(a.voice || '').trim() === voice && String(a.style || '').trim() === style && String(a.file_id || '').trim();
  }).map(function (a) { return audioText_(a.text); });
  const todo = audioTexts_().filter(function (t) { return have.indexOf(t) < 0; });
  if (!todo.length) return say('모든 글에 음성이 있어요. 새로 만든 것 없음.');
  // 예산: 남은 예산이 이번에 만들 양의 넉넉한 어림(글 하나 10초)보다 적으면 만들지 않는다
  const r = rates_();
  const left = r.budget - monthSpent_(r);
  const guess = todo.length * 10 * 25 * (Number(settings.tts_out_usd_per_m) || 9) / 1e6 * r.factor;
  if (left < guess) return say('이번 달 예산이 모자라 만들지 않았어요 (남은 예산 $' + Math.max(0, left).toFixed(2) + ', 필요한 어림 $' + guess.toFixed(3) + ').');

  const folder = audioFolder_();
  const started = Date.now();
  let made = 0, failed = 0, cost = 0, sec = 0, stopped = false;
  for (let i = 0; i < todo.length; i++) {
    if (Date.now() - started > AUDIO_RUN_LIMIT_MS) break;
    let out = ttsOnce_(todo[i], settings, key);
    if (!out.ok && out.transient) { Utilities.sleep(2000); out = ttsOnce_(todo[i], settings, key); }   // 붐비면 한 번 더
    if (!out.ok) {
      failed++;
      // 처음부터 3번 연달아 실패하면 멈춘다 (모델 이름·목소리 이름·요청 모양이 틀렸을 때 비용·시간을 아낀다)
      if (!made && failed >= 3) { stopped = true; break; }
      continue;
    }
    const name = 'tts-' + Utilities.getUuid() + '.wav';
    const file = folder.createFile(Utilities.newBlob(out.bytes, 'audio/wav', name));
    appendRow_('audio', { text: todo[i], voice: voice, style: style, file_id: file.getId(), made_at: new Date(),
                          seconds: out.seconds, cost_usd: out.cost });
    made++; cost += out.cost; sec += out.seconds;
  }
  forgetTable_('audio');
  try { writeMissingAudio_(missingAudioList_()); } catch (err) { console.error('audio_missing 탭을 쓰지 못함: ' + err); }   // 142단계
  const left2 = todo.length - made - failed;
  if (stopped) return say('처음 3개를 연달아 만들지 못해 멈췄어요. settings의 tts_model·tts_voice 이름을 확인하고, 편집기 → 실행 기록의 \'음성 만들기 실패\' 줄을 봐 주세요. (testAudio로 한 개만 시험해 볼 수 있어요)');
  return say('음성 ' + made + '개를 만들었어요 (모두 ' + Math.round(sec) + '초, 비용 약 $' + cost.toFixed(3) + ').' +
    (failed ? '\n만들지 못한 글 ' + failed + '개 — 다시 누르면 다시 시도해요.' : '') +
    (left2 > 0 ? '\n시간이 다 돼서 ' + left2 + '개가 남았어요 — 한 번 더 눌러 이어서 만들어 주세요.' : ''));
}

/**
 * 편집기에서 실행: 지금 settings의 목소리·말투로 예문 하나를 만들어 음성 폴더에 'tts-test-(목소리).wav'로 저장한다.
 * 목소리를 고를 때 tts_voice를 바꿔 가며 실행하고 드라이브에서 들어 본다. audio 탭에는 적지 않는다 (예산 계산에도 안 들어감, 한 번에 $0.001 미만).
 */
function testAudio() {
  const settings = getSettings_();
  if (!String(settings.tts_voice || '').trim()) { console.log('settings 탭의 tts_voice에 목소리 이름을 적고 실행해 주세요 (예: Achird).'); return; }
  const key = PropertiesService.getScriptProperties().getProperty('GEMINI_API_KEY');
  const out = ttsOnce_('Could you tell me your full name, please? Please have a seat and wait a moment.', settings, key);
  if (!out.ok) { console.log('실패: ' + out.error + ' — 위 오류 줄을 확인해 주세요.'); return; }
  const name = 'tts-test-' + String(settings.tts_voice).trim() + '.wav';
  audioFolder_().createFile(Utilities.newBlob(out.bytes, 'audio/wav', name));
  console.log('만들었어요: 드라이브 \'Tutoreal 음성\' 폴더의 ' + name + ' (' + out.seconds + '초, 약 $' + out.cost.toFixed(4) + ')');
}

/** 142단계: 지금 목소리·말투로 아직 음성이 없는 글 { items, missing, head } */
function missingAudioList_() {
  forgetTable_('settings');
  forgetTable_('audio');
  const settings = getSettings_();
  const voice = String(settings.tts_voice || '').trim();
  const style = String(settings.tts_style || '').trim();
  const have = {};
  readTable_('audio').forEach(function (a) {
    if (String(a.voice || '').trim() === voice && String(a.style || '').trim() === style && String(a.file_id || '').trim()) have[audioText_(a.text)] = true;
  });
  const items = audioItems_();
  const missing = items.filter(function (x) { return !have[x.text]; });
  return { items: items, missing: missing,
           head: '음성이 있는 글 ' + (items.length - missing.length) + '개 / 모두 ' + items.length + '개 (목소리 ' + (voice || '없음') + ')' };
}

/** 142단계: audio_missing 탭을 비우고 남은 글을 새로 쓴다 (없으면 '모든 글에 음성이 있어요' 한 줄). 탭이 없으면(setup 전) 건너뛴다 */
function writeMissingAudio_(m) {
  const sheet = SpreadsheetApp.getActiveSpreadsheet().getSheetByName('audio_missing');
  if (!sheet) return null;
  const now = new Date();
  const last = sheet.getLastRow();
  if (last >= 2) {
    const blank = [];
    for (let i = 0; i < last - 1; i++) blank.push(['', '', '']);
    sheet.getRange(2, 1, last - 1, 3).setValues(blank);
  }
  const rows = m.missing.length ? m.missing.map(function (x) { return [x.where, x.text, now]; })
    : [['모든 글에 음성이 있어요', '', now]];
  sheet.getRange(2, 1, rows.length, 3).setValues(rows);
  forgetTable_('audio_missing');
  return sheet;
}

/** 142단계 · 시트 메뉴 '남은 음성 보기': audio_missing 탭을 새로 쓰고 그 탭으로 옮긴다 */
function showMissingAudio() {
  const m = missingAudioList_();
  const sheet = writeMissingAudio_(m);
  const msg = m.head + (m.missing.length ? '\n아직 음성이 없는 글 ' + m.missing.length + '개를 audio_missing 탭에 적었어요.' : '\n모든 글에 음성이 있어요.');
  console.log(msg);
  try {
    if (sheet) SpreadsheetApp.getActiveSpreadsheet().setActiveSheet(sheet);
    else { SpreadsheetApp.getUi().alert('audio_missing 탭이 없어요. 편집기에서 setup()을 한 번 실행해 주세요.'); return msg; }
    SpreadsheetApp.getUi().alert(msg);
  } catch (err) { /* 편집기에서 실행하면 창 없이 기록만 */ }
  return msg;
}

/**
 * 141단계 · 편집기에서 실행: 지금 목소리·말투로 아직 음성이 없는 글을 '어디 · 글' 한 줄씩 실행 기록에 보여 준다.
 * 이 글들은 앱에서 휴대폰 목소리로 읽힌다. '음성 만들기'를 누르면 이 글들만 만든다. 비용 없음 (AI를 부르지 않는다).
 */
function missingAudio() {
  const m = missingAudioList_();
  const missing = m.missing;
  const head = m.head;
  writeMissingAudio_(m);   // 142단계: audio_missing 탭에도
  if (!missing.length) { console.log(head + '\n모든 글에 음성이 있어요.'); return head; }
  const lines = missing.map(function (x) { return '- ' + x.where + ' · ' + x.text; });
  console.log(head + '\n아직 음성이 없는 글 ' + missing.length + '개:\n' + lines.join('\n'));
  return head;
}

/**
 * 편집기에서 실행: settings tts_voice에 적은 말(예: Veda)이 들어간 목소리를 Gemini 목소리 목록(기본 30개 + 확장 목록)에서 찾아
 * 실행 기록에 보여 준다. 확장 목록의 목소리는 이름 대신 번호(id)를 tts_voice에 적어야 할 수 있다 — 찾은 줄의 값을 그대로 복사해 적는다.
 */
function findVoice() {
  const q = String(getSettings_().tts_voice || '').trim().toLowerCase();
  if (!q) { console.log('settings 탭의 tts_voice에 찾을 목소리 이름(예: Veda)을 적고 실행해 주세요.'); return; }
  const key = PropertiesService.getScriptProperties().getProperty('GEMINI_API_KEY');
  const found = [];
  let token = '', pages = 0;
  do {
    const res = UrlFetchApp.fetch('https://generativelanguage.googleapis.com/v1beta/voices?pageSize=1000' + (token ? '&pageToken=' + encodeURIComponent(token) : ''),
      { headers: { 'x-goog-api-key': key }, muteHttpExceptions: true });
    if (res.getResponseCode() !== 200) { console.log('목소리 목록을 받지 못했어요 (응답 코드 ' + res.getResponseCode() + '): ' + res.getContentText().slice(0, 300)); return; }
    const body = JSON.parse(res.getContentText());
    // 응답 안의 배열에서 목소리 하나하나를 찾는다 (칸 이름이 바뀌어도 되게)
    Object.keys(body).forEach(function (k) {
      if (!Array.isArray(body[k])) return;
      body[k].forEach(function (v) { if (JSON.stringify(v).toLowerCase().indexOf(q) >= 0) found.push(v); });
    });
    token = body.nextPageToken || body.next_page_token || '';
    pages++;
  } while (token && pages < 20);
  if (!found.length) { console.log('\'' + q + '\'가 들어간 목소리를 찾지 못했어요. 철자를 확인해 주세요.'); return; }
  console.log('\'' + q + '\'가 들어간 목소리 ' + found.length + '개 (tts_voice에는 name·id 칸 값을 적어요):\n' +
    found.slice(0, 20).map(function (v) { return JSON.stringify(v); }).join('\n'));
}

/**
 * 앱 요청 'audio' (139단계): 글 목록(최대 6개)의 음성 파일을 base64 WAV로 준다. 접속 코드를 확인한 사람만.
 * 지금 settings의 목소리·말투로 만든 파일만 쓴다. 없는 글은 null → 앱이 휴대폰 목소리로 읽는다. AI를 부르지 않아 비용이 없다.
 */
function audioFor_(code, texts) {
  const auth = auth_(code);
  if (!auth.ok) return auth;
  if (!Array.isArray(texts)) return { ok: false, error: 'BAD_REQUEST' };
  const settings = getSettings_();
  const voice = String(settings.tts_voice || '').trim();
  const style = String(settings.tts_style || '').trim();
  const rows = voice ? readTable_('audio').filter(function (a) {
    return String(a.voice || '').trim() === voice && String(a.style || '').trim() === style && String(a.file_id || '').trim();
  }) : [];
  const audio = {};
  texts.slice(0, AUDIO_MAX_PER_REQUEST).forEach(function (raw) {
    const t = audioText_(raw);
    if (!t || t.length > AUDIO_MAX_CHARS || Object.prototype.hasOwnProperty.call(audio, t)) return;
    const row = rows.filter(function (a) { return audioText_(a.text) === t; }).pop();
    audio[t] = null;
    if (!row) return;
    // 143단계 (서버 v0.76): 드라이브는 가끔 잠깐 실패한다 → 0.5초 쉬고 한 번 더 읽는다. 그래도 안 되면 null (앱이 5분 뒤 다시 묻는다)
    for (let tries = 1; tries <= 2; tries++) {
      try {
        audio[t] = Utilities.base64Encode(DriveApp.getFileById(String(row.file_id).trim()).getBlob().getBytes());
        return;
      } catch (err) {
        if (tries < 2) { Utilities.sleep(500); continue; }
        console.error('음성 파일을 읽지 못함 (audio 탭 file_id 확인): ' + err);
      }
    }
  });
  return { ok: true, audio: audio, voice: voice };
}
