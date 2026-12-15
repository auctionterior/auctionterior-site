// 상담 신청서(구글폼) 짧은 링크: /f, /f/insta, /f/youtube, /f/blog …
// 끝 낱말로 폼의 '어떤 경로로 저희 업체를 알게 되셨나요?'를 미리 골라 둡니다.
const FORM='https://docs.google.com/forms/d/e/1FAIpQLSdNcLR4cmPcgTVXzIvE4bZ07s5RRGH8uuEIays5WpwMT12zgg/viewform';
const ENTRY='entry.1501831328';
const FROM={insta:'인스타그램',instagram:'인스타그램',youtube:'유튜브',yt:'유튜브',blog:'네이버 블로그',naver:'네이버 검색',sign:'지역 광고',ad:'지역 광고',friend:'지인 소개'};
export function onRequestGet({params}){
  const k=String((params.k||[])[0]||'').toLowerCase();
  const to=FROM[k]?FORM+'?usp=pp_url&'+ENTRY+'='+encodeURIComponent(FROM[k]):FORM;
  return new Response(null,{status:302,headers:{Location:to,'Cache-Control':'no-store'}});
}
