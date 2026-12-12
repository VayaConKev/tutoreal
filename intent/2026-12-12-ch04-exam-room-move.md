# 검사실 이동 안내 (영어 Intermediate 3장) — 초안

- 날짜: 2026-12-12
- 상태: **초안** — 선생님이 대본을 리뷰하는 중. 시트에 붙여 넣기 전
- 관련 단계: 없음 (시트 내용만, 앱 v1.65 · 서버 v0.79 그대로). 시트 줄 생성기는 저장소 밖 인쇄 폴더에 둔다

## 한 줄 요약

내시경실 간호사가 외국인 수검자를 호명한 뒤 본인·검사를 확인하고, 휴대폰·소지품을 맡기고, 지난 검사를 짧게 물은 다음 검사실로 안내하는 흐름을 영어로 연습한다.

## 왜 만드나

- 다음 주 수업 단원이다. 1장(호명·본인 확인)과 동의서 문진에서 배운 조각을 실제 순서대로 잇는다.
- 지난 검사 이력(시기, 용종·위염 같은 소견, 헬리코박터)은 오늘 검사하는 의사에게 도움이 되는데, 아직 영어로 묻는 연습이 없다.
- 휴대폰을 맡기기 싫어하거나, 신청한 검사가 수검자 생각과 다른 경우처럼 실제로 자주 만나는 돌발 상황을 미리 겪어 보게 한다.

## 누가 쓰나

- 영어 과정 학생: 내시경실 간호사 3명, 영어는 기초. Beginner 1~3장과 Intermediate 동의서 문진을 배웠다.
- 선생님·테스터: `preview`로 먼저 시험한다.

## 범위

**만드는 것**
- chapters 탭 1줄: `ch04`, Intermediate 탭의 3번째(order 3, "3장"), `published` preview
- scenarios 탭 6줄: 돌발 상황 하나씩

**흐름과 체크리스트 (15줄, (선택) 5줄)**

| # | 순서 | 영어 문장 | 출처 |
| --- | --- | --- | --- |
| 1 | 호명 | Mr./Ms. (last name)? | 1장 |
| 2 | 생년월일 | May I have your date of birth, please? | 1장 문장 연습 |
| 3 | 검사·수면 확인 | You're having (today's exam) today, right? | 동의서 문진 |
| 4 | 휴대폰 무음 | Please put your phone on silent or airplane mode. | 새 문장 |
| 5 | 휴대폰·소지품 보관 | We'll keep your phone and belongings in this drawer. | 새 문장 |
| 6 | (선택) 휴대폰 사용 금지·먼저 통화 권하기 | Sorry, phones are not allowed in the exam room or the recovery room. If you have an important call, please finish it first. | 새 문장 |
| 7 | (선택) 통화가 길어질 때 | If your call takes long, we'll do the next person's exam first and call you again later. | 새 문장 |
| 8 | (선택) 3분 넘게 걸린다고 할 때 | Please wait here a moment. | 새 문장 |
| 9 | 지난 검사 질문 시작 | I have a few quick questions about your last tests. It helps the doctor today. | 수업 표현 |
| 10 | 최근 검사 시기 | When was your last endoscopy? | 새 문장 |
| 11 | 지난 검사 소견 | Did the doctor find anything last time, like polyps, gastritis, or an ulcer? | 수업 표현 |
| 12 | 헬리코박터 이력 | Have you ever been tested or treated for H. pylori? | 난이도 문서에서 정한 문장 |
| 13 | (선택) 헬리코박터 설명 | It's a germ that can live in your stomach. It can cause gastritis or ulcers. | 새 문장 |
| 14 | (선택) 멈추고 확인 | One moment, please. I'll check. | 1장·동의서 문진 |
| 15 | 검사실 안내 | Please follow me to the exam room. (Your exam will be in Room (number), right over there.도 괜찮음) | 새 문장 |

**시나리오 돌발 상황**

| 시나리오 | 검사 | 돌발 상황 |
| --- | --- | --- |
| s01 | 수면 위 | 처음 받는 내시경 |
| s02 | 비수면 위 | 지난 검사 날짜를 정확히 기억하지 못함 |
| s03 | 수면 위+대장 | 2년 전 대장 용종을 뗌 |
| s04 | 수면 위 | 헬리코박터를 처음 들어 봄 |
| s05 | 수면 위 | 휴대폰을 맡기기 싫어함 → 통화가 3분 넘게 걸린다고 함 → 기다리게 하면 대화 끝 |
| s06 | 수면 대장만 | 위+대장을 신청했다고 생각함 → 간호사가 멈추고 확인 |

- 수검자 이름은 지어낸 이름이고, 기존 시나리오·핸드아웃 대화문의 이름과 겹치지 않게 했다 (영어권 4명, 유럽 2명).
- 돌발 상황이 다루지 않는 질문에는 scene의 기본 답으로 대답한다: 지난 검사는 2년 전, 가벼운 위염, 헬리코박터 검사·치료 없음.

**이번에는 안 만드는 것**
- 문장 연습(drills) 줄 — 이번에는 AI 대화만
- Beginner 판 (돌발 상황 없이 흐름만)
- 수검자 그림
- 앱·서버 코드 변경

## 지켜야 할 조건

- 내용은 시트에만 둔다. 코드는 바꾸지 않는다.
- 시트 칸 이름은 바꾸지 않는다. 새 칸도 만들지 않는다.
- 같은 안내는 레벨이 달라도 같은 문장을 쓴다 (이미 배운 문장을 그대로 가져온다).
- 의학 내용과 병원 절차는 병원 규칙을 따르고, 모르면 선생님께 묻는다.
- 공개 저장소: 이 문서에는 사람 이름, 접속 코드, 시트 주소를 쓰지 않는다.

## 결정

| 정한 것 | 이유 | 버리거나 미룬 다른 안 |
| --- | --- | --- |
| 챕터 번호 `ch04` | `ch03`·`ch03b`는 결과 설명이 이미 쓰고 있다. 앱의 장 번호는 번호 글자가 아니라 order로 정해진다 | `ch03` (겹침) |
| Intermediate 3장 (선생님 결정) | 길이(15줄)는 Beginner 2장과 비슷하지만, 조각을 잇고 돌발 상황에 대응하는 단원이다. 수검자가 날짜·소견 같은 정보를 말해서 듣기 부담이 동의서 문진과 같다 | Beginner 4장 (돌발 상황을 줄여야 함) |
| 호명·생년월일·검사 확인·멈추기는 이미 배운 문장 | 같은 안내는 레벨마다 다른 문장을 쓰지 않는다 | 새로 지은 문장 |
| 헬리코박터 이력은 "Have you ever been tested or treated for H. pylori?" | 동의서 문진 Advanced용으로 이미 정해 둔 문장 | "Have you ever had an H. pylori test?" |
| 휴대폰은 무음(또는 비행기 모드) 뒤 소지품과 함께 회복실 서랍에 보관, 키 없음 | 병원 방식 (선생님 답) | 휴대폰을 지니고 들어감 |
| 선생님이 쓰던 "mute … / turn it into airplane mode"를 "put your phone on silent or airplane mode"로 | 휴대폰에는 이 표현이 더 흔하고, turn into는 '변신'이라는 뜻이 섞인다 | 원래 문장 그대로 |
| 휴대폰 거절 대응은 병원에서 하는 말 그대로 세 줄 (먼저 통화 권유 → 길어지면 다음 수검자 먼저 → 3분 넘으면 기다리게 함) | 실제 대응 순서 (선생님 답) | 반입 불가 한 줄만 |
| s05는 긴 통화로 대화가 끝나는 B안 (선생님 결정) | 세 줄을 모두 연습한다. 그 뒤 체크리스트가 피드백에서 ✗로 나오는 것은 받아들임 | A안: 짧은 통화 뒤 흐름을 이어 감 |
| "헬리코박터가 뭐예요?"는 scene에 넣어 모든 시나리오에서 나올 수 있게 | 국적과 관계없이 자주 묻는다 (선생님 답). 시나리오별 변형(variants) 칸은 기본 답(answers)을 채운 시나리오에서만 쓰여서 이번에는 못 쓴다 | variants 칸 |
| 헬리코박터 설명은 "It's a germ that can live in your stomach. It can cause gastritis or ulcers." | 병원에서 하는 말("위 안에서 위염을 일으키는 균")과 같다고 선생님이 확인 | — |
| 검사실 안내는 두 말을 모두 인정 | 간호사마다 "앞의 X번 방에서 검사합니다" 또는 "검사실로 안내할게요, 따라오세요"로 다르다 | 한 문장만 |

## 성공 기준

- [ ] 시트에 붙인 뒤 선생님 코드로 Intermediate 탭에 '3장 검사실 이동 안내 [미리 보기]'가 보이고, 학생 코드로는 안 보인다
- [ ] 챕터 화면에 목표 3줄, 핵심 단어 9개, 체크리스트 15줄이 보인다
- [ ] 시나리오 6개의 돌발 상황이 대화에서 한 번씩 나온다 (s05는 "OK."로 끝나고, s06은 간호사가 멈추고 확인한다)
- [ ] 피드백이 체크리스트를 항목마다 ✓/✗로 판단한다
- [ ] 수업에서 학생들이 흐름 전체를 끝까지 해 본다. 그 뒤 `published`를 TRUE로 연다

## 열린 질문 · 다음에 할 것

- 선생님 대본 리뷰 → 고칠 점 반영 → 초안 표시 떼기
- 문장 연습(drills) 줄을 만들지
- 학생용 핸드아웃 대화문과 앱 체크리스트의 문장 맞추기
- 3분 넘는 통화 상황은 앱(s05)과 함께 수업 역할극에서도 다룰지
