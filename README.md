# SKY-knitting-pattern
뜨개 도안 트래커 - 설정 가이드

Supabase(인증 + 파일 저장 + 데이터베이스)를 사용하는 정적 웹앱입니다. 파일을 그대로 열어서 쓰거나 Vercel/Netlify/GitHub Pages 같은 곳에 올려서 쓸 수 있어요.

1. Supabase 프로젝트 만들기





https://supabase.com 에서 무료 계정을 만들고 새 프로젝트를 생성하세요.



프로젝트가 만들어지면 왼쪽 메뉴 SQL Editor를 열고, supabase-schema.sql 파일 내용을 그대로 붙여넣어 실행하세요.





patterns 테이블, RLS 보안 정책, pattern-pdfs 스토리지 버킷과 정책이 한 번에 만들어집니다.



왼쪽 메뉴 Authentication > Providers에서 Email이 켜져 있는지 확인하세요 (기본값 켜짐).





빠른 테스트를 원하면 Authentication > Settings에서 "Confirm email"을 꺼두면 가입 즉시 로그인할 수 있어요. (실제 운영 시에는 다시 켜는 것을 추천)

2. 앱에 프로젝트 정보 연결하기





Supabase 대시보드 Project Settings > API로 이동하세요.



Project URL과 anon public 키를 복사하세요.



config.js 파일을 열어 아래 두 값을 붙여넣으세요.

const SUPABASE_URL = '여기에 Project URL';
const SUPABASE_ANON_KEY = '여기에 anon public 키';



3. 실행하기





index.html을 더블클릭해서 브라우저로 열면 바로 사용할 수 있어요.



모바일에서 쓰려면 4개 파일(index.html, style.css, config.js, app.js)을 Netlify/Vercel/GitHub Pages 등에 올린 뒤 그 주소로 접속하세요.



기능





이메일/비밀번호 회원가입·로그인 (Supabase Auth)



도안 PDF 등록 / 교체 / 삭제, 이름 수정



상태 3단계 토글: 등록완료 / 뜨개중 / 뜨개완료



'뜨개중' 상태에서는 총 단수 입력, 현재 단수 카운터(+/−), 진행률 바 표시



모바일 반응형 레이아웃 (최대 480px 폭 중앙 정렬, 터치 친화적 버튼)



알아두면 좋은 점





사용자별로 본인 도안만 볼 수 있도록 Row Level Security(RLS)가 적용되어 있습니다.



PDF는 비공개(private) 버킷에 저장되고, 볼 때마다 1시간짜리 임시 링크(signed URL)를 발급해 안전하게 엽니다.



무료 Supabase 프로젝트는 일정 기간 미사용 시 자동 일시정지될 수 있어요(대시보드에서 재개 가능).



다음에 추가하면 좋을 것들





비밀번호 재설정, 소셜 로그인



PDF 미리보기(썸네일)



단별 메모/체크리스트

