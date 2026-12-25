# 종이접기 스튜디오 (Paper_art)

단계별로 따라 접고, 자유롭게도 접어 보는 종이접기 시뮬레이션입니다. 완성한 작품은 3D로 살아나 아이별 '종이 마을'에 모입니다. 설치할 것 없이 `index.html`을 열면 되며
PC, 태블릿, 모바일 브라우저에서 터치·마우스로 쓸 수 있습니다.

- 실행: `index.html`을 브라우저로 열거나, 웹 서버(예: GitHub Pages)에 올려 주소로 접속합니다.
- 홈 화면에 설치(PWA): 웹 주소(https)로 접속했을 때만 가능합니다. `manifest.webmanifest`, `sw.js`, `icons/`가 그 준비 파일입니다.
- 작품 구현 현황: `구현_미구현_목록.md`
- 파일 구성: `index.html`(접기 엔진·화면), `extras.js`(아이 정보·무늬 색종이·효과음·목소리), `paper3d.js`(작품별 3D 모형), `village.js`(3D 마을), `stage3d.js`(접는 화면의 휘는 3D 종이), `models2.js`(2026-12 추가 작품 20개), `play.js`(비행기 날리기·개구리 뜀뛰기·딱지치기), `three.global.js`(three.js r187, MIT)
- 기록: 아이마다 `origami_v2_아이` 이름으로 기기에 따로 저장합니다. 새 작품을 추가하면 `village.js`의 `ZONES`에도 id를 넣어 자리를 정해 주세요.
