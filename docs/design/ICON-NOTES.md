# Tutoreal 앱 아이콘 (최종: T 필라멘트, 하루 5분)

## 파일
- img/icon.svg: 원본(마스터). 정사각형, 모서리 처리 없음. 수정은 이 파일에서.
- img/icon-180.png: 아이폰 홈 화면 (apple-touch-icon)
- img/icon-192.png, img/icon-512.png: 안드로이드, 설치용 (manifest)
- img/favicon.svg: 브라우저 탭 아이콘 (모서리 둥근 버전)

## 규칙
- 바탕은 꽉 찬 정사각형, 투명 영역 없음. 아이폰과 안드로이드가 모서리를 직접 둥글게 자른다.
- 그림은 가운데 지름 80% 원(마스커블 안전 영역) 안에 들어가 있다. 그래서 512px 하나를 "any"와 "maskable" 둘 다로 써도 된다.

## 색
- 바탕 #15336E (남색)
- 빛줄기 #F5B83D (금색), 12시와 1시 빛줄기 #FF6A3D (다홍)
- T #FFF4E0 (크림)

## manifest의 icons
"icons": [
  { "src": "img/icon-192.png", "sizes": "192x192", "type": "image/png", "purpose": "any" },
  { "src": "img/icon-512.png", "sizes": "512x512", "type": "image/png", "purpose": "any" },
  { "src": "img/icon-512.png", "sizes": "512x512", "type": "image/png", "purpose": "maskable" }
]
