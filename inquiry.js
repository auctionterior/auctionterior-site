// 상담 신청 버튼 → 구글폼. 인스타·유튜브·블로그 링크(?from=)로 들어오면 '알게 된 경로'를 미리 골라 둡니다.
(()=>{
  const FORM='https://docs.google.com/forms/d/e/1FAIpQLSdNcLR4cmPcgTVXzIvE4bZ07s5RRGH8uuEIays5WpwMT12zgg/viewform';
  const ENTRY='entry.1501831328'; // '어떤 경로로 저희 업체를 알게 되셨나요?'
  const FROM={insta:'인스타그램',instagram:'인스타그램',youtube:'유튜브',yt:'유튜브',blog:'네이버 블로그',naver:'네이버 검색',sign:'지역 광고',ad:'지역 광고',friend:'지인 소개'};
  let k=(new URLSearchParams(location.search).get('from')||'').toLowerCase();
  try{if(FROM[k])sessionStorage.setItem('iq-from',k);else k=sessionStorage.getItem('iq-from')||''}catch{}
  const a=document.getElementById('iq-form-link');
  if(a&&FROM[k])a.href=FORM+'?usp=pp_url&'+ENTRY+'='+encodeURIComponent(FROM[k]);
})();
