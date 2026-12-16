/**
 * 옥션테리어하우징 고객 문의 관리 (구글 시트 + Apps Script)
 * 설치: 구글 시트 > 확장 프로그램 > Apps Script 에 이 파일 내용을 통째로 붙여넣기 → 저장
 *       → 시트를 새로고침하면 위쪽 메뉴에 '문의관리'가 생깁니다 → '처음 설정하기'
 * 비밀값(SECRET)과 알림 이메일은 코드가 아니라 '스크립트 속성'에 저장됩니다.
 * 흐름: 문의 → 1차 전화(부재 시 문자 3번까지) → 사전진단서 → 2차 전화·미팅 확정 → 자료① → 자료② → 전날 안내 → 미팅
 */
const SHEET = '문의목록';
const STATS = '월별통계';
const COLS = ['접수번호','접수일시','등급','등급근거','유효문의','상태','성함','연락처','공간','시공범위','평수','지역','단지·현장명','예산','희망시기','알게된경로','문의내용',
  '1차전화','사전진단서','2차전화','자료1','자료2','전날안내','첫연락일시','마지막연락일','미팅일','후속미팅일',
  '예산메모','중요한곳','제일걱정','안해도되는것','약속내용','약속기한',
  '견적발송일','견적금액(만원)','계약금액(만원)','보류·종료사유','다시가능조건','재접촉예정일','재접촉횟수','재접촉결과','연락기록','진단서답변','메모','후속알림','개인정보동의','접수페이지',
  '이메일','연락가능시간','현장상태','소유형태','선호스타일','입주·완료일','현장방문가능','타업체상담','참고자료','AI분석초안','미팅판단표','미팅녹음','미팅요약','현장진단표','실측도면'];
const STATUS = ['미팅 전','미팅 예정','미팅 완료','견적발송','계약','보류','종료'];
const LISTS = {
  '유효문의': ['판단대기','예','아니오'],
  '1차전화': ['안 함','부재중 1','부재중 2','부재중 3','통화 완료','번호 오류'],
  '사전진단서': ['안 보냄','보냄','다시 보냄','작성 완료','통화로 대신'],
  '2차전화': ['안 함','완료'],
  '자료1': ['안 보냄','보냄','생략'],
  '자료2': ['안 보냄','보냄','생략'],
  '전날안내': ['안 함','완료'],
  '보류·종료사유': ['','시기가 아직','집 계약(매매·임대) 전','예산 준비 중','가족·동업자 결정 전','일정 안 맞음','가격·예산 차이','다른 업체 계약','연락 끊김','진단서 안 씀','미팅 불참','우리 일과 안 맞음(정중히 거절)','기타'],
  '재접촉결과': ['','연락 안 됨','통화·관심 있음','통화·아직 보류','재상담 예약','계약','종료'],
};
const DATES = ['견적발송일','재접촉예정일','마지막연락일','미팅일','후속미팅일','약속기한'];
const READONLY = ['접수번호','접수일시','등급근거','첫연락일시','연락기록','진단서답변','후속알림','개인정보동의','접수페이지','AI분석초안','미팅판단표','미팅녹음','미팅요약','현장진단표','실측도면'];
const SITE_DEFAULT = 'https://auctionterior.co.kr';
// 대표님 구글폼 '옥션테리어하우징 인테리어 상담 신청서' (편집 주소의 /d/ 뒤 값)
const FORM_DEFAULT = '1x4L7idS2o_VdZfL53WeWBCUqEcvRZwaeWzFdpsCpIMQ';
const C = Object.fromEntries(COLS.map((n, i) => [n, i + 1]));
const TZ = 'Asia/Seoul';

function onOpen() {
  SpreadsheetApp.getUi().createMenu('문의관리')
    .addItem('처음 설정하기', 'setup')
    .addItem('상담 신청서(구글폼) 새로 만들기', 'makeForm')
    .addItem('상담 신청서 링크 보기', 'showFormLinks')
    .addItem('다른 구글폼 연결하기', 'linkForm')
    .addItem('구글폼 기존 응답 가져오기', 'importForm')
    .addItem('알림 이메일 바꾸기', 'changeEmail')
    .addItem('연결 비밀값 다시 보기', 'showSecret')
    .addItem('테스트 문의 1건 넣기', 'testInquiry')
    .addItem('아침 브리핑 지금 받아보기', 'dailyCheck')
    .addToUi();
}

function props() { return PropertiesService.getScriptProperties(); }

function setup() {
  const ui = SpreadsheetApp.getUi();
  const ss = SpreadsheetApp.getActive();
  const sh = ss.getSheetByName(SHEET) || ss.insertSheet(SHEET, 0);
  sh.getRange(1, 1, 1, COLS.length).setValues([COLS]).setFontWeight('bold').setBackground('#2c2925').setFontColor('#f0e6d6');
  sh.setFrozenRows(1);
  sh.setFrozenColumns(3);
  const rows = sh.getMaxRows() - 1;
  const dv = list => SpreadsheetApp.newDataValidation().requireValueInList(list, true).build();
  sh.getRange(2, C['등급'], rows).setDataValidation(dv(['A','B','C']));
  sh.getRange(2, C['상태'], rows).setDataValidation(dv(STATUS));
  Object.keys(LISTS).forEach(k => sh.getRange(2, C[k], rows).setDataValidation(dv(LISTS[k])));
  DATES.forEach(k => sh.getRange(2, C[k], rows).setNumberFormat('yyyy-mm-dd'));
  ['접수일시','첫연락일시'].forEach(k => sh.getRange(2, C[k], rows).setNumberFormat('yyyy-mm-dd hh:mm'));
  sh.getRange(2, C['연락처'], rows).setNumberFormat('@');
  const g = sh.getRange(2, C['등급'], rows);
  sh.setConditionalFormatRules([
    SpreadsheetApp.newConditionalFormatRule().whenTextEqualTo('A').setBackground('#cfead6').setRanges([g]).build(),
    SpreadsheetApp.newConditionalFormatRule().whenTextEqualTo('B').setBackground('#fbefc4').setRanges([g]).build(),
    SpreadsheetApp.newConditionalFormatRule().whenTextEqualTo('C').setBackground('#e3e3e3').setRanges([g]).build(),
  ]);
  [['문의내용', 300], ['등급근거', 200], ['제일걱정', 260], ['연락기록', 320], ['진단서답변', 360], ['메모', 220]].forEach(([k, w]) => sh.setColumnWidth(C[k], w));
  if (!ss.getSheetByName(STATS)) ss.insertSheet(STATS);

  const p = props();
  if (!p.getProperty('SECRET')) p.setProperty('SECRET', Utilities.getUuid().replace(/-/g, '') + Utilities.getUuid().replace(/-/g, ''));
  if (!p.getProperty('NOTIFY_EMAIL')) {
    const r = ui.prompt('새 문의 알림을 받을 이메일', '휴대폰에 메일 앱 알림이 켜져 있는 주소를 적어 주세요.\n(비워 두면 auctionterior@naver.com)', ui.ButtonSet.OK);
    p.setProperty('NOTIFY_EMAIL', (r.getResponseText() || '').trim() || 'auctionterior@naver.com');
  }
  ScriptApp.getProjectTriggers().forEach(t => ScriptApp.deleteTrigger(t));
  ScriptApp.newTrigger('dailyCheck').timeBased().atHour(8).everyDays(1).inTimezone(TZ).create();
  if (p.getProperty('FORM_ID')) formTrigger(p.getProperty('FORM_ID'));
  monthlyStats();
  showSecret();
}

function changeEmail() {
  const ui = SpreadsheetApp.getUi();
  const r = ui.prompt('알림 이메일 바꾸기', '지금: ' + props().getProperty('NOTIFY_EMAIL'), ui.ButtonSet.OK_CANCEL);
  if (r.getSelectedButton() === ui.Button.OK && r.getResponseText().trim()) props().setProperty('NOTIFY_EMAIL', r.getResponseText().trim());
}

function showSecret() {
  SpreadsheetApp.getUi().alert('연결 비밀값 (INQUIRY_SECRET)',
    '아래 값을 Cloudflare 환경변수 INQUIRY_SECRET 에 그대로 붙여넣으세요.\n다른 사람에게 보여주지 마세요.\n\n' + props().getProperty('SECRET'),
    SpreadsheetApp.getUi().ButtonSet.OK);
}

/** 홈페이지·앱에서 들어오는 요청 */
function doPost(e) {
  let d;
  try { d = JSON.parse(e.postData.contents); } catch (x) { return out({ ok: false, error: 'bad json' }); }
  // 미팅 녹음은 태블릿 브라우저가 바로 보냄 (파일이 커서). 홈페이지가 만든 3시간짜리 서명표(ticket)로 확인
  if (d && d.action === 'drawSave') { try { return out(drawSave(d)); } catch (x) { return out({ ok: false, error: String(x && x.message || x) }); } }
  if (d && d.action === 'recSave') { try { return out(recSave(d)); } catch (x) { return out({ ok: false, error: String(x.message || x) }); } }
  if (!d || d.secret !== props().getProperty('SECRET')) return out({ ok: false, error: 'unauthorized' });
  const lock = LockService.getScriptLock();
  lock.waitLock(20000);
  try {
    if (d.action === 'list') return out({ ok: true, items: listAll() });
    if (d.action === 'update') return out({ ok: true, item: updateOne(d.id, d.fields || {}, d.log) });
    if (d.action === 'create') return out({ ok: true, id: saveInquiry(Object.assign({}, d.fields, { manual: true })) });
    if (d.action === 'diag') return out({ ok: true, id: saveDiag(d) });
    if (d.action === 'aiDraft') return out({ ok: true, id: saveAiDraft(d.id, d.draft) });
    if (d.action === 'meetSave') return out({ ok: true, id: saveMeet(d.id, d.data, d.col) });
    if (d.action === 'sttStart') return out(Object.assign({ ok: true }, sttStart(d.id, d.token, d.file)));
    if (d.action === 'sttGet') return out(Object.assign({ ok: true }, sttGet(d.id, d.token, d.job, d.file)));
    if (d.action === 'meetSum') return out({ ok: true, id: saveMeetSum(d.id, d.data) });
    if (d.action === 'shareSave') return out({ ok: true, token: shareSave(d) });
    if (d.action === 'shareGet') return out(shareGet(d.token));
    if (d.action === 'office') return out({ ok: true, data: officeData() });
    if (d.action === 'priceList') return out(Object.assign({ ok: true }, priceList()));
    if (d.action === 'pushGet') return out(Object.assign({ ok: true }, pushData()));
    if (d.action === 'pushSet') { if (!props().getProperty('VAPID')) props().setProperty('VAPID', JSON.stringify(d.vapid)); return out(Object.assign({ ok: true }, pushData())); }
    if (d.action === 'pushSub') { const subs = pushData().subs.filter(s => s.endpoint !== d.sub.endpoint); subs.push(Object.assign({}, d.sub, { label: d.label || '', at: stamp() })); props().setProperty('PUSH_SUBS', JSON.stringify(subs.slice(-10))); return out({ ok: true }); }
    if (d.action === 'pushDel') { props().setProperty('PUSH_SUBS', JSON.stringify(pushData().subs.filter(s => s.endpoint !== d.endpoint))); return out({ ok: true }); }
    return out({ ok: true, id: saveInquiry(d) });
  } catch (x) {
    return out({ ok: false, error: String(x.message || x) });
  } finally { lock.releaseLock(); }
}

/** 앱 알림(웹 푸시)용 키와 알림 받을 휴대폰 목록 */
function pushData() { const p = props(); return { vapid: JSON.parse(p.getProperty('VAPID') || 'null'), subs: JSON.parse(p.getProperty('PUSH_SUBS') || '[]') }; }

function out(o) { return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON); }
function clean(v, max) { v = String(v == null ? '' : v).trim().slice(0, max || 200); return /^[=+\-@]/.test(v) ? "'" + v : v; }
function stamp() { return Utilities.formatDate(new Date(), TZ, 'MM/dd HH:mm'); }
function sheet() { return SpreadsheetApp.getActive().getSheetByName(SHEET); }

function saveInquiry(d) {
  const sh = sheet();
  const now = new Date();
  const id = Utilities.formatDate(now, TZ, 'yyMMdd-HHmmss');
  const gr = grade(d);
  const row = new Array(COLS.length).fill('');
  const set = (k, v) => row[C[k] - 1] = v;
  set('접수번호', id); set('접수일시', now); set('등급', gr.grade); set('등급근거', gr.reason); set('상태', '미팅 전');
  set('성함', clean(d.name, 30)); set('연락처', clean(d.phone, 20)); set('공간', clean(d.space)); set('시공범위', clean(d.scope));
  set('평수', clean(d.size, 10)); set('지역', clean(d.region, 40)); set('단지·현장명', clean(d.place, 60)); set('예산', clean(d.budget)); set('희망시기', clean(d.timing));
  set('알게된경로', clean(d.source)); set('문의내용', clean(d.message, 2000)); set('개인정보동의', clean(d.agree));
  set('접수페이지', clean(d.page, 100));
  set('이메일', clean(d.email, 80)); set('연락가능시간', clean(d.callTime, 80)); set('현장상태', clean(d.siteState, 40)); set('소유형태', clean(d.own, 40));
  set('선호스타일', clean(d.style, 120)); set('입주·완료일', clean(d.end, 20)); set('현장방문가능', clean(d.visit, 200)); set('타업체상담', clean(d.other, 60)); set('참고자료', clean(d.refs, 1000));
  if (d.worry) set('제일걱정', clean(d.worry, 1000)); if (d.must) set('중요한곳', clean(d.must, 1000));
  Object.keys(LISTS).forEach(k => set(k, LISTS[k][0]));
  if (d.manual) { set('개인정보동의', '전화 상담(구두)'); set('접수페이지', '앱 직접 입력'); set('연락기록', stamp() + ' 앱에서 직접 등록'); }
  sh.appendRow(row);
  if (!d.manual && !d.quiet) notifyNew(d, gr, id);
  return id;
}

/** A/B/C 자동 분류 (초안: 대표님 기준에 맞게 바꾸면 됨) */
function grade(d) {
  const b = String(d.budget || ''), t = String(d.timing || ''), r = String(d.region || '');
  const budget = /미만/.test(b) ? 'low' : /1억|5천만~1억|3천~5천|3,000만~5,000만|5,000만~8,000만|8,000만/.test(b) ? 'high'
    : /1천~3천|1,000만~2,000만|2,000만~3,000만/.test(b) ? 'mid' : 'unknown';
  const timing = /1개월 이내|1~3개월/.test(t) ? 'soon' : /3~6개월/.test(t) ? 'mid' : 'late';
  const far = /부산|대구|대전|울산|세종|강원|충북|충남|충청|전북|전남|전라|경북|경남|경상|제주/.test(r);
  const why = ['예산 ' + (b || '-'), '시기 ' + (t || '-'), far ? '먼 지역' : '지역 ' + (r || '-')];
  let g = 'B';
  if (far) g = 'C';
  else if ((budget === 'high' && timing !== 'late') || (budget === 'mid' && timing === 'soon')) g = 'A';
  else if ((budget === 'low' && timing !== 'soon') || (budget === 'unknown' && timing === 'late')) g = 'C';
  return { grade: g, reason: why.join(' · ') };
}

function mail(subject, body, html) {
  const to = props().getProperty('NOTIFY_EMAIL');
  if (to) MailApp.sendEmail({ to, subject, body, htmlBody: html || undefined, name: '옥션테리어 문의관리' });
}

function notifyNew(d, gr, id) {
  const tel = String(d.phone || '').replace(/[^0-9]/g, '');
  const action = gr.grade === 'A' ? '30분 안에 전화' : gr.grade === 'B' ? '오늘 안에 전화' : '전화 후 맞지 않으면 정중히 안내';
  const subject = '[새 문의 ' + gr.grade + '] ' + [d.space, d.size ? d.size + '평' : '', d.place || d.region, d.budget].filter(Boolean).join(' / ');
  const lines = [
    '등급 ' + gr.grade + ' · ' + action, gr.reason, '',
    '성함: ' + d.name, '연락처: ' + d.phone, '공간: ' + d.space + (d.scope ? ' · ' + d.scope : ''),
    '평수: ' + (d.size || '-'), '지역: ' + d.region + (d.place ? ' · ' + d.place : ''), '예산: ' + d.budget, '희망시기: ' + d.timing,
    '알게된 경로: ' + (d.source || '-')].concat(d.callTime ? ['통화 가능: ' + d.callTime] : [], d.siteState ? ['현장 상태: ' + d.siteState] : [], d.other ? ['다른 업체: ' + d.other] : [], [
    '', '문의 내용:', d.message || '-', '',
    '전화 걸기 전 3분: 준공연도, 관리규정, 비슷한 우리 시공사례 확인', '고객관리 앱: https://auctionterior.co.kr/crm.html', '접수번호 ' + id,
  ]);
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const html = '<div style="font-family:sans-serif;font-size:15px;line-height:1.7">'
    + '<p><a href="tel:' + tel + '" style="display:inline-block;background:#3f8a55;color:#fff;padding:12px 18px;text-decoration:none;font-weight:bold;border-radius:8px">📞 ' + esc(d.phone) + ' 전화하기</a></p>'
    + lines.map(l => esc(l)).join('<br>') + '</div>';
  mail(subject, lines.join('\n'), html);
}

/** 고객이 온라인 사전진단서를 냈을 때 */
function saveDiag(d) {
  const sh = sheet();
  const v = sh.getDataRange().getValues();
  const tel = String(d.phone || '').replace(/[^0-9]/g, '');
  let row = -1;
  for (let i = v.length - 1; i >= 1; i--) {
    if (d.id && String(v[i][0]) === String(d.id)) { row = i + 1; break; }
  }
  if (row < 0 && tel) for (let i = v.length - 1; i >= 1; i--) {
    if (String(v[i][C['연락처'] - 1]).replace(/[^0-9]/g, '') === tel) { row = i + 1; break; }
  }
  const a = d.answers || {};
  const text = Object.keys(a).map(k => k + ': ' + clean(a[k], 600)).join('\n').slice(0, 45000);
  if (row < 0) { // 모르는 번호면 새 문의로 등록
    const id = saveInquiry({ name: d.name, phone: d.phone, space: a['공간'] || '', region: a['주소'] || '', place: a['단지·현장'] || '', size: a['평수'] || '', budget: a['예산'] || '', timing: a['희망 시기'] || '', source: '사전진단서', agree: d.agree || '동의', page: '/diag', manual: false });
    row = sh.getLastRow();
  }
  const put = (k, val) => { if (val) sh.getRange(row, C[k]).setValue(clean(val, 2000)); };
  sh.getRange(row, C['사전진단서']).setValue('작성 완료');
  sh.getRange(row, C['진단서답변']).setValue(text);
  put('제일걱정', a['가장 피하고 싶은 일']);
  put('중요한곳', [a['가장 오래 머무는 공간'], a['꼭 지키고 싶은 것']].filter(Boolean).join(' / '));
  put('안해도되는것', a['줄여도 되는 것']);
  put('예산메모', [a['예산'], a['돈 쓰는 방식']].filter(Boolean).join(' / '));
  if (a['단지·현장'] && !sh.getRange(row, C['단지·현장명']).getValue()) put('단지·현장명', a['단지·현장']);
  const log = sh.getRange(row, C['연락기록']);
  log.setValue(stamp() + ' 고객이 사전진단서 작성' + (log.getValue() ? '\n' + log.getValue() : ''));
  const name = sh.getRange(row, C['성함']).getValue();
  mail('[진단서 도착] ' + name + ' 님 · 오늘 안에 2차 전화', name + ' 님이 사전진단서를 작성했습니다.\n\n제일 걱정: ' + (a['가장 피하고 싶은 일'] || '-') + '\n\n' + text + '\n\n고객관리 앱: https://auctionterior.co.kr/crm.html');
  return String(sh.getRange(row, 1).getValue());
}

/** AI가 쓴 현장 사전분석 초안(JSON)을 고객 줄에 저장. 고객에게는 대표님 확인 후에만 나감 */
function saveAiDraft(id, draft) {
  const sh = sheet();
  if (sh.getRange(1, C['AI분석초안']).getValue() !== 'AI분석초안') sh.getRange(1, C['AI분석초안']).setValue('AI분석초안').setFontWeight('bold').setBackground('#2c2925').setFontColor('#f0e6d6');
  const ids = sh.getRange(2, 1, Math.max(1, sh.getLastRow() - 1), 1).getValues().map(r => String(r[0]));
  const i = ids.indexOf(String(id));
  if (i < 0) throw Error('고객을 찾을 수 없습니다: ' + id);
  const v = String(draft || '');
  if (v.length > 45000 || v.charAt(0) !== '{') throw Error('초안 형식 오류');
  sh.getRange(i + 2, C['AI분석초안']).setValue(v);
  const log = sh.getRange(i + 2, C['연락기록']);
  log.setValue(stamp() + ' AI 사전분석 초안 생성' + (log.getValue() ? '\n' + log.getValue() : ''));
  return String(id);
}

/** 미팅 판단표(JSON)와 미팅 녹음(드라이브 링크) */
function rowOf(id, col) {
  const sh = sheet();
  if (sh.getRange(1, C[col]).getValue() !== col) sh.getRange(1, C[col]).setValue(col).setFontWeight('bold').setBackground('#2c2925').setFontColor('#f0e6d6');
  const ids = sh.getRange(2, 1, Math.max(1, sh.getLastRow() - 1), 1).getValues().map(r => String(r[0]));
  const i = ids.indexOf(String(id));
  if (i < 0) throw Error('고객을 찾을 수 없습니다: ' + id);
  return i + 2;
}
function saveMeet(id, data, col) {
  const v = String(data || ''), c = col === '현장진단표' ? '현장진단표' : '미팅판단표';
  if (v.length > 45000 || v.charAt(0) !== '{') throw Error('표 형식 오류');
  sheet().getRange(rowOf(id, c), C[c]).setValue(v);
  return String(id);
}
function recFolder() {
  const p = props(), id = p.getProperty('REC_FOLDER');
  if (id) { try { const f = DriveApp.getFolderById(id); if (!f.isTrashed()) return f; } catch (x) {} }
  const f = DriveApp.createFolder('옥션테리어_고객상담녹음');
  f.setDescription('고객 동의를 받은 미팅 녹음. 공유하지 마세요. 상담 종료 후 1년 뒤 지웁니다.');
  p.setProperty('REC_FOLDER', f.getId());
  return f;
}
function recSave(d) {
  const t = d.ticket || {}, exp = Number(t.exp || 0), id = String(t.id || '');
  if (!id || !exp || exp < Date.now()) return { ok: false, error: '저장 시간이 지났습니다. [다시 저장]을 눌러 주세요.' };
  const want = Utilities.base64EncodeWebSafe(Utilities.computeHmacSha256Signature(id + '.' + exp, props().getProperty('SECRET'))).replace(/=+$/, '');
  if (want !== String(t.sig || '').replace(/=+$/, '')) return { ok: false, error: 'unauthorized' };
  if (d.consent !== true) return { ok: false, error: '고객 동의 체크가 없습니다.' };
  const b64 = String(d.b64 || '');
  if (!b64 || b64.length > 48000000) return { ok: false, error: '녹음 파일이 비었거나 너무 큽니다.' };
  const mime = /^audio\/(webm|mp4|ogg)/.test(String(d.mime)) ? String(d.mime).split(';')[0] : 'audio/webm';
  const ext = mime === 'audio/mp4' ? 'm4a' : mime === 'audio/ogg' ? 'ogg' : 'webm';
  const min = Math.max(1, Math.round(Number(d.sec || 0) / 60));
  const lock = LockService.getScriptLock();
  lock.waitLock(20000);
  try {
    const sh = sheet(), row = rowOf(id, '미팅녹음');
    const who = String(sh.getRange(row, C['성함']).getValue() || '').replace(/[\\/:*?"<>|]/g, '').slice(0, 20);
    const name = id + '_' + who + '_' + Utilities.formatDate(new Date(), TZ, 'yyyyMMdd_HHmm') + '_미팅녹음.' + ext;
    const f = recFolder().createFile(Utilities.newBlob(Utilities.base64Decode(b64), mime, name));
    f.setDescription('고객 동의 받음 · ' + min + '분 · 견적 참고용 · 상담 종료 후 1년 뒤 삭제');
    const cell = sh.getRange(row, C['미팅녹음']);
    cell.setValue(stamp() + ' · ' + min + '분 · ' + f.getUrl() + (cell.getValue() ? '\n' + cell.getValue() : ''));
    const log = sh.getRange(row, C['연락기록']);
    log.setValue(stamp() + ' 미팅 녹음 저장 (고객 동의, ' + min + '분)' + (log.getValue() ? '\n' + log.getValue() : ''));
    return { ok: true, url: f.getUrl(), min: min };
  } finally { lock.releaseLock(); }
}

/** 현장 실측 도면(태블릿에서 손으로 그린 그림)을 드라이브 '옥션테리어_현장실측도면' 폴더에 저장 */
function ticketOk(t) {
  t = t || {}; const exp = Number(t.exp || 0), id = String(t.id || '');
  if (!id || !exp || exp < Date.now()) return '';
  const want = Utilities.base64EncodeWebSafe(Utilities.computeHmacSha256Signature(id + '.' + exp, props().getProperty('SECRET'))).replace(/=+$/, '');
  return want === String(t.sig || '').replace(/=+$/, '') ? id : '';
}
function drawFolder() {
  const p = props(), id = p.getProperty('DRAW_FOLDER');
  if (id) { try { const f = DriveApp.getFolderById(id); if (!f.isTrashed()) return f; } catch (x) {} }
  const f = DriveApp.createFolder('옥션테리어_현장실측도면');
  f.setDescription('현장 진단 때 태블릿으로 그린 실측 도면. 견적 참고용. 공유하지 마세요.');
  p.setProperty('DRAW_FOLDER', f.getId());
  return f;
}
function drawSave(d) {
  const id = ticketOk(d.ticket);
  if (!id) return { ok: false, error: '저장 시간이 지났거나 로그인이 필요합니다. 다시 눌러 주세요.' };
  const b64 = String(d.b64 || '');
  if (!b64 || b64.length > 15000000) return { ok: false, error: '도면 그림이 비었거나 너무 큽니다.' };
  const mime = d.mime === 'image/jpeg' ? 'image/jpeg' : 'image/png', page = Math.max(1, Math.min(9, Number(d.page || 1)));
  const lock = LockService.getScriptLock();
  lock.waitLock(20000);
  try {
    const sh = sheet(), row = rowOf(id, '실측도면');
    const who = String(sh.getRange(row, C['성함']).getValue() || '').replace(/[\\/:*?"<>|]/g, '').slice(0, 20);
    const name = id + '_' + who + '_' + Utilities.formatDate(new Date(), TZ, 'yyyyMMdd_HHmm') + '_실측도면' + page + (mime === 'image/jpeg' ? '.jpg' : '.png');
    const f = drawFolder().createFile(Utilities.newBlob(Utilities.base64Decode(b64), mime, name));
    const cell = sh.getRange(row, C['실측도면']);
    cell.setValue(stamp() + ' · 도면 ' + page + ' · ' + f.getUrl() + (cell.getValue() ? '\n' + cell.getValue() : ''));
    return { ok: true, url: f.getUrl() };
  } finally { lock.releaseLock(); }
}

/** 받아쓰기(리턴제로 STT): 홈페이지가 받아 온 토큰으로 드라이브의 녹음 파일을 올리고 결과를 가져옴 */
const STT = 'https://openapi.vito.ai/v1/transcribe';
function recFileId(id, file) {
  const sh = sheet(), row = rowOf(id, '미팅녹음');
  const ids = (String(sh.getRange(row, C['미팅녹음']).getValue()).match(/\/d\/([\w-]{20,})/g) || []).map(x => x.slice(3));
  if (!ids.length) throw Error('이 고객의 미팅 녹음이 없습니다.');
  return file && ids.indexOf(file) >= 0 ? file : ids[0];
}
function sttStart(id, token, file) {
  const fid = recFileId(id, file), blob = DriveApp.getFileById(fid).getBlob();
  const r = UrlFetchApp.fetch(STT, { method: 'post', headers: { Authorization: 'Bearer ' + token, accept: 'application/json' }, muteHttpExceptions: true,
    payload: { file: blob, config: JSON.stringify({ use_diarization: true, diarization: { spk_count: 2 }, use_itn: true, use_disfluency_filter: true, use_paragraph_splitter: false }) } });
  const j = JSON.parse(r.getContentText() || '{}');
  if (r.getResponseCode() !== 200 || !j.id) throw Error('받아쓰기 요청 실패 ' + r.getResponseCode() + ' ' + (j.code || j.msg || r.getContentText().slice(0, 80)));
  return { job: j.id, file: fid };
}
function sttGet(id, token, job, file) {
  const r = UrlFetchApp.fetch(STT + '/' + encodeURIComponent(job), { headers: { Authorization: 'Bearer ' + token }, muteHttpExceptions: true });
  const j = JSON.parse(r.getContentText() || '{}');
  if (r.getResponseCode() !== 200) throw Error('받아쓰기 결과 확인 실패 ' + r.getResponseCode());
  if (j.status !== 'completed') return { status: j.status || 'transcribing', error: j.error && j.error.message };
  const mm = ms => { const s = Math.floor(ms / 1000); return ('0' + Math.floor(s / 60)).slice(-2) + ':' + ('0' + s % 60).slice(-2); };
  const text = ((j.results || {}).utterances || []).map(u => '[' + mm(u.start_at || 0) + '] 화자' + ((u.spk || 0) + 1) + ': ' + u.msg).join('\n');
  const fid = recFileId(id, file), src = DriveApp.getFileById(fid);
  const txt = recFolder().createFile(src.getName().replace(/\.[^.]+$/, '') + '_받아쓰기.txt', text, 'text/plain');
  txt.setDescription('미팅 녹음 받아쓰기 · 고객 정보 · 공유하지 마세요');
  return { status: 'completed', text: text.slice(0, 200000), txtUrl: txt.getUrl() };
}
function saveMeetSum(id, data) {
  const v = String(data || '');
  if (v.length > 45000 || v.charAt(0) !== '{') throw Error('요약 형식 오류');
  const sh = sheet(), row = rowOf(id, '미팅요약');
  sh.getRange(row, C['미팅요약']).setValue(v);
  const log = sh.getRange(row, C['연락기록']);
  log.setValue(stamp() + ' 미팅 받아쓰기·AI 요약' + (log.getValue() ? '\n' + log.getValue() : ''));
  return String(id);
}

/** 고객에게 보낸 자료 링크(/r/토큰) 저장소: '공유자료' 시트. 대표님이 확인한 내용만 들어옵니다 */
const SHARE = '공유자료';
function shareSheet() {
  const ss = SpreadsheetApp.getActive();
  let sh = ss.getSheetByName(SHARE);
  if (!sh) { sh = ss.insertSheet(SHARE); sh.getRange(1, 1, 1, 5).setValues([['토큰', '접수번호', '자료', '만든때', '내용']]).setFontWeight('bold'); sh.setFrozenRows(1); }
  return sh;
}
function shareSave(d) {
  if (!/^[0-9a-f]{20}$/.test(String(d.token)) || String(d.data || '').length > 45000) throw Error('형식 오류');
  shareSheet().appendRow([d.token, clean(d.id, 30), d.kind === 'budget' ? '자료② 예산 제안서' : '자료① 현장 사전분석', new Date(), String(d.data)]);
  const ids = sheet().getRange(2, 1, Math.max(1, sheet().getLastRow() - 1), 1).getValues().map(r => String(r[0]));
  const i = ids.indexOf(String(d.id));
  if (i >= 0) { const log = sheet().getRange(i + 2, C['연락기록']); log.setValue(stamp() + ' 고객용 링크 만듦 (' + (d.kind === 'budget' ? '자료②' : '자료①') + ')' + (log.getValue() ? '\n' + log.getValue() : '')); }
  return d.token;
}
function shareGet(token) {
  if (!/^[0-9a-f]{20}$/.test(String(token))) return { ok: false };
  const f = shareSheet().getRange('A:A').createTextFinder(String(token)).matchEntireCell(true).findNext();
  if (!f) return { ok: false };
  return { ok: true, data: String(shareSheet().getRange(f.getRow(), 5).getValue()) };
}

/* ---------- 구글폼 상담 신청서 ---------- */
// 질문 제목에 들어 있는 낱말로 칸을 찾습니다. 폼에서 질문 문구를 조금 바꿔도 낱말이 남아 있으면 그대로 됩니다.
const FORM_MAP = [
  [/성함|이름/, 'name'], [/연락처|전화번호|휴대폰/, 'phone'], [/이메일/, 'email'], [/연락.*시간대|통화.*시간/, 'callTime'],
  [/경로|알게/, 'source'], [/주소|단지|지역|현장 위치/, 'address'], [/건물.*유형|공간.*(유형|종류)/, 'space'], [/평수|면적/, 'size'],
  [/현장.*상태/, 'siteState'], [/소유|계약 형태/, 'own'], [/공사 종류|공사.*선택/, 'scope'], [/철거|변경하고/, 'demo'],
  [/스타일/, 'style'], [/불편|개선/, 'worry'], [/꼭 반영|반영하고/, 'must'], [/예산/, 'budget'], [/시작일/, 'start'], [/시기/, 'when'],
  [/입주|끝나야|완료일/, 'end'], [/방문/, 'visit'], [/다른.*업체/, 'other'], [/사진|영상|링크/, 'refs'], [/추가 문의|문의사항/, 'message'],
  [/개인정보/, 'agree'],
];

function formId(v) { const m = String(v || '').match(/\/d\/(?:e\/)?([\w-]{20,})/); return m ? m[1] : String(v || '').trim(); }

function formTrigger(id) {
  ScriptApp.getProjectTriggers().filter(t => t.getHandlerFunction() === 'onFormSubmit').forEach(t => ScriptApp.deleteTrigger(t));
  ScriptApp.newTrigger('onFormSubmit').forForm(id).onFormSubmit().create();
}

/** 이 계정에 상담 신청서(7문항) 구글폼을 만들고 바로 연결 */
function makeForm() {
  const ui = SpreadsheetApp.getUi();
  const p = props();
  if (p.getProperty('FORM_ID') && ui.alert('이미 연결된 상담 신청서가 있습니다', '새로 하나 더 만들어 연결할까요? (기존 폼과 응답은 그대로 남습니다)', ui.ButtonSet.YES_NO) !== ui.Button.YES) return;
  const f = FormApp.create('옥션테리어하우징 인테리어 상담 신청서');
  f.setDescription('안녕하세요, 옥션테리어하우징입니다.\n1분이면 끝나요. 남겨 주시면 확인 후 당일 안에 연락드립니다.\n급하시면 010-9234-6906으로 바로 전화 주세요.');
  f.setConfirmationMessage('신청이 접수되었습니다. 확인 후 당일 안에 연락드리겠습니다. 감사합니다.');
  f.setCollectEmail(false);
  f.setAllowResponseEdits(false);
  f.setLimitOneResponsePerUser(false);
  f.setShowLinkToRespondAgain(false);
  f.addTextItem().setTitle('이름').setRequired(true);
  f.addTextItem().setTitle('연락처').setHelpText('예: 010-1234-5678').setRequired(true)
    .setValidation(FormApp.createTextValidation().setHelpText('휴대폰 번호를 확인해 주세요. 예: 010-1234-5678').requireTextMatchesPattern('^0[0-9]{1,2}-?[0-9]{3,4}-?[0-9]{4}$').build());
  f.addMultipleChoiceItem().setTitle('공간 종류').setChoiceValues(['아파트', '빌라·주택', '상가', '사무실']).setRequired(true);
  f.addTextItem().setTitle('지역').setHelpText('예: 용인 수지구 풍덕천동 / 단지 이름을 알면 같이 적어 주세요').setRequired(true);
  f.addTextItem().setTitle('평수').setHelpText('대략이면 충분해요. 예: 32평').setRequired(true);
  f.addMultipleChoiceItem().setTitle('희망 공사 시기').setChoiceValues(['1개월 안', '3개월 안', '미정']);
  const src = f.addMultipleChoiceItem().setTitle('어떤 경로로 알게 되셨나요?').setChoiceValues(['인스타그램', '유튜브', '네이버 블로그', '네이버 검색', '지인 소개', '기타']);
  f.addCheckboxItem().setTitle('개인정보 수집·이용 동의')
    .setHelpText('수집 항목: 이름, 연락처, 공간 종류, 지역, 평수\n이용 목적: 인테리어 상담 연락과 현장 방문 안내\n보유 기간: 상담 종료 후 1년 뒤 파기\n동의하지 않으셔도 되지만, 이 경우 상담 연락을 드릴 수 없습니다.')
    .setChoiceValues(['동의합니다']).setRequired(true);
  p.setProperty('FORM_ID', f.getId());
  formTrigger(f.getId());
  const links = {};
  ['인스타그램', '유튜브', '네이버 블로그'].forEach(v => links[v] = f.createResponse().withItemResponse(src.createResponse(v)).toPrefilledUrl());
  p.setProperty('FORM_LINKS', JSON.stringify({ view: f.getPublishedUrl(), edit: f.getEditUrl(), links }));
  try { const folder = DriveApp.getFileById(SpreadsheetApp.getActive().getId()).getParents(); if (folder.hasNext()) DriveApp.getFileById(f.getId()).moveTo(folder.next()); } catch (x) {}
  showFormLinks();
}

function showFormLinks() {
  const l = JSON.parse(props().getProperty('FORM_LINKS') || 'null');
  const ui = SpreadsheetApp.getUi();
  if (!l) { ui.alert('아직 만든 상담 신청서가 없습니다. 메뉴 > 상담 신청서(구글폼) 새로 만들기'); return; }
  const html = '<div style="font:14px sans-serif;line-height:1.6">'
    + '<p><b>고객용 주소</b><br><input style="width:100%" value="' + l.view + '" readonly></p>'
    + Object.keys(l.links).map(k => '<p><b>' + k + '용 (경로 자동 선택)</b><br><input style="width:100%" value="' + l.links[k] + '" readonly></p>').join('')
    + '<p><b>폼 고치기</b><br><a href="' + l.edit + '" target="_blank">편집 화면 열기</a></p></div>';
  ui.showModalDialog(HtmlService.createHtmlOutput(html).setWidth(560).setHeight(420), '상담 신청서 링크');
}

function linkForm() {
  const ui = SpreadsheetApp.getUi();
  const p = props();
  const r = ui.prompt('구글폼 연결하기', '상담 신청서 구글폼의 편집 주소를 붙여넣으세요.\n(비워 두면 "옥션테리어하우징 인테리어 상담 신청서"를 연결합니다)', ui.ButtonSet.OK_CANCEL);
  if (r.getSelectedButton() !== ui.Button.OK) return;
  const id = formId(r.getResponseText()) || FORM_DEFAULT;
  const form = FormApp.openById(id);
  p.setProperty('FORM_ID', id);
  formTrigger(id);
  const n = form.getResponses().length;
  ui.alert('연결했습니다: ' + form.getTitle(), '이제 이 폼에 응답이 들어오면 바로 문의목록에 한 줄 생기고, 휴대폰 앱 알림과 메일이 갑니다.'
    + (n ? '\n\n지금까지 들어온 응답이 ' + n + '건 있습니다. 메뉴 > 구글폼 기존 응답 가져오기로 옮길 수 있습니다(알림 없이).' : ''), ui.ButtonSet.OK);
}

/** 폼 응답 1건 → 문의목록에 넣을 값 */
function formData(resp) {
  const d = { page: '구글폼', formResp: resp.getId() };
  resp.getItemResponses().forEach(ir => {
    const title = ir.getItem().getTitle();
    const hit = FORM_MAP.find(([re]) => re.test(title));
    let v = ir.getResponse();
    if (Array.isArray(v)) v = v.filter(Boolean).join(', ');
    if (hit && !d[hit[1]]) d[hit[1]] = String(v == null ? '' : v).trim();
  });
  const addr = d.address || '';
  const tok = addr.split(/\s+/).filter(Boolean);
  d.region = tok.length <= 3 ? addr : (tok.slice(0, 3).filter(t => /(도|시|군|구)$/.test(t)).join(' ') || tok.slice(0, 2).join(' '));
  d.place = addr;
  d.size = String(d.size || '').replace(/평\s*$/, '');
  d.timing = d.when ? ({ '1개월 안': '1개월 이내', '3개월 안': '1~3개월 이내' }[d.when] || d.when) : timingOf(d.start, d.end);
  d.agree = d.agree ? '동의(구글폼)' : '';
  d.message = [d.demo && '[철거·변경] ' + d.demo, d.message].filter(Boolean).join('\n');
  return d;
}

function timingOf(start, end) {
  const s = start || end;
  const when = [start && '시작 ' + start, end && '입주·완료 ' + end].filter(Boolean).join(' · ');
  if (!s) return '미정';
  const days = (new Date(s + 'T00:00:00+09:00') - new Date()) / 86400000;
  const band = isNaN(days) ? '' : days <= 31 ? '1개월 이내' : days <= 92 ? '1~3개월 이내' : days <= 183 ? '3~6개월 이내' : '6개월 이후';
  return [band, when && '(' + when + ')'].filter(Boolean).join(' ');
}

/** 폼에 응답이 들어올 때 자동 실행 (설치형 트리거) */
function onFormSubmit(e) {
  const d = formData(e.response);
  const lock = LockService.getScriptLock();
  lock.waitLock(20000);
  let id;
  try { id = saveInquiry(d); markImported(d.formResp); } finally { lock.releaseLock(); }
  const t = [d.space, d.size && d.size + '평', d.region].filter(Boolean).join(' · ');
  sitePush('📞 새 상담 문의 · ' + d.name + ' 님', t + '\n예산 ' + (d.budget || '-') + ' · ' + d.timing + (d.source ? ' · ' + d.source : ''), 'inq-' + id);
}

function markImported(rid) {
  const p = props();
  const done = JSON.parse(p.getProperty('FORM_DONE') || '[]');
  if (done.indexOf(rid) < 0) { done.push(rid); p.setProperty('FORM_DONE', JSON.stringify(done.slice(-3000))); }
}

/** 연결 전에 들어온 폼 응답을 알림 없이 옮기기 (같은 응답은 두 번 넣지 않음) */
function importForm() {
  const ui = SpreadsheetApp.getUi();
  const id = props().getProperty('FORM_ID');
  if (!id) { ui.alert('먼저 메뉴 > 구글폼 연결하기를 해 주세요.'); return; }
  const done = JSON.parse(props().getProperty('FORM_DONE') || '[]');
  let n = 0;
  FormApp.openById(id).getResponses().forEach(r => {
    if (done.indexOf(r.getId()) >= 0) return;
    const d = formData(r); d.quiet = true;
    saveInquiry(d); markImported(r.getId()); n++;
    Utilities.sleep(1100); // 접수번호가 초 단위라 겹치지 않게
  });
  ui.alert(n ? n + '건을 문의목록으로 옮겼습니다.' : '새로 옮길 응답이 없습니다.');
}

/** 휴대폰 앱 알림: 홈페이지 서버(/api/notify)가 대신 보냅니다. */
function sitePush(title, body, tag) {
  const p = props();
  try {
    const r = UrlFetchApp.fetch((p.getProperty('SITE_URL') || SITE_DEFAULT) + '/api/notify', {
      method: 'post', contentType: 'application/json', muteHttpExceptions: true,
      payload: JSON.stringify({ secret: p.getProperty('SECRET'), title, body, tag }),
    });
    if (r.getResponseCode() >= 300) console.error('앱 알림 실패', r.getResponseCode(), r.getContentText().slice(0, 200));
    else console.log('앱 알림 보냄', r.getContentText().slice(0, 200));
  } catch (x) { console.error('앱 알림 실패', x); }
}

/* ---------- 사무실 현황 (고객관리 앱 '사무실 현황' 탭) ---------- */
// 구글 드라이브의 'AI사무실_현황.json' 파일을 읽어 앱에 보여 줍니다. 각 부서가 이 파일을 고칩니다.
const OFFICE_FILE = 'AI사무실_현황.json';
function officeData() {
  const p = props();
  let f = null;
  const id = p.getProperty('OFFICE_FILE_ID');
  if (id) { try { f = DriveApp.getFileById(id); if (f.isTrashed()) f = null; } catch (x) { f = null; } }
  if (!f) {
    const it = DriveApp.getFilesByName(OFFICE_FILE);
    let best = null;
    while (it.hasNext()) { const x = it.next(); if (!x.isTrashed() && (!best || x.getLastUpdated() > best.getLastUpdated())) best = x; }
    if (!best) return null;
    f = best; p.setProperty('OFFICE_FILE_ID', f.getId());
  }
  return JSON.parse(f.getBlob().getDataAsString('UTF-8'));
}

/* ---------- 앱(crm.html)용 ---------- */
function toObj(r) {
  const o = {};
  COLS.forEach((n, i) => { const v = r[i]; o[n] = v instanceof Date ? Utilities.formatDate(v, TZ, (n === '접수일시' || n === '첫연락일시') ? 'yyyy-MM-dd HH:mm' : 'yyyy-MM-dd') : v; });
  return o;
}
function listAll() {
  const v = sheet().getDataRange().getValues().slice(1);
  return v.filter(r => r[0]).map(toObj).reverse();
}
function updateOne(id, fields, log) {
  const sh = sheet();
  const ids = sh.getRange(2, 1, Math.max(1, sh.getLastRow() - 1), 1).getValues().map(r => String(r[0]));
  const i = ids.indexOf(String(id));
  if (i < 0) throw Error('고객을 찾을 수 없습니다: ' + id);
  const row = i + 2;
  Object.keys(fields).forEach(k => {
    if (!C[k] || READONLY.indexOf(k) >= 0) return;
    let v = fields[k];
    if (DATES.indexOf(k) >= 0) v = v ? new Date(v + 'T00:00:00+09:00') : '';
    else v = clean(v, 2000);
    sh.getRange(row, C[k]).setValue(v);
  });
  if (fields['1차전화'] && fields['1차전화'] !== '안 함' && !sh.getRange(row, C['첫연락일시']).getValue()) sh.getRange(row, C['첫연락일시']).setValue(new Date());
  if (fields['상태'] === '견적발송' && !sh.getRange(row, C['견적발송일']).getValue()) sh.getRange(row, C['견적발송일']).setValue(new Date());
  if (log) {
    const c = sh.getRange(row, C['연락기록']);
    c.setValue(stamp() + ' ' + clean(log, 500) + (c.getValue() ? '\n' + c.getValue() : ''));
  }
  return toObj(sh.getRange(row, 1, 1, COLS.length).getValues()[0]);
}

/* ---------- 매일 아침 8시 브리핑 ---------- */
function dailyCheck() {
  const data = sheet().getDataRange().getValues().slice(1);
  const today = new Date(); today.setHours(0, 0, 0, 0);
  const days = d => d ? Math.floor((today - new Date(new Date(d).setHours(0, 0, 0, 0))) / 86400000) : null;
  const live = ['미팅 전','미팅 예정','미팅 완료','견적발송'];
  const promise = [], waiting = [], meet = [], fresh = [], quote = [], recon = [];
  data.forEach(r => {
    const g = k => r[C[k] - 1];
    if (!g('접수번호') || live.indexOf(g('상태')) < 0) return;
    const who = g('성함') + ' (' + g('연락처') + ', ' + [g('공간'), g('단지·현장명') || g('지역')].filter(Boolean).join(' ') + ')';
    const pd = days(g('약속기한'));
    if (g('약속내용') && pd !== null && pd >= 0) promise.push('· ' + who + ' — ' + g('약속내용') + (pd ? ' (' + pd + '일 지남)' : ' (오늘까지)'));
    if (g('1차전화') === '안 함') fresh.push('· [' + g('등급') + '] ' + who);
    const last = days(g('마지막연락일') || g('접수일시'));
    if (last !== null && last >= 2 && g('1차전화') !== '안 함') waiting.push('· ' + who + ' — 마지막 연락 ' + last + '일 전');
    const md = days(g('미팅일'));
    if (md === -1) meet.push('· 내일 미팅: ' + who + (g('전날안내') === '완료' ? '' : ' — 전날 안내 문자 보내기'));
    if (md === 0) meet.push('· 오늘 미팅: ' + who + (g('제일걱정') ? ' — 고객이 제일 걱정하는 것: ' + g('제일걱정') : ''));
    if (g('상태') === '견적발송' && [3, 7].indexOf(days(g('견적발송일'))) >= 0) quote.push('· ' + who + ' — 견적 보낸 지 ' + days(g('견적발송일')) + '일');
  });
  data.forEach(r => {
    const g = k => r[C[k] - 1];
    const rd = days(g('재접촉예정일'));
    if (['보류','종료'].indexOf(g('상태')) >= 0 && rd !== null && rd >= 0 && g('재접촉결과') !== '종료') recon.push('· ' + g('성함') + ' (' + g('연락처') + ') — ' + (g('보류·종료사유') || '') + (g('다시가능조건') ? ' · 다시 가능해지는 조건: ' + g('다시가능조건') : ''));
  });
  monthlyStats();
  const parts = [];
  if (promise.length) parts.push('■ 약속한 것 (가장 먼저)\n' + promise.join('\n'));
  if (meet.length) parts.push('■ 미팅\n' + meet.join('\n'));
  if (fresh.length) parts.push('■ 아직 첫 전화 전\n' + fresh.join('\n'));
  if (waiting.length) parts.push('■ 연락 기다리게 한 지 2일 넘음\n' + waiting.join('\n'));
  if (quote.length) parts.push('■ 견적 후 다시 연락할 때\n' + quote.join('\n'));
  if (recon.length) parts.push('■ 보류 고객 다시 연락할 날\n' + recon.join('\n'));
  const n = promise.length + meet.length + fresh.length + waiting.length + quote.length + recon.length;
  if (n) mail('[오늘 할 일 ' + n + '건] 아침 브리핑', parts.join('\n\n') + '\n\n고객관리 앱: https://auctionterior.co.kr/crm.html');
}

function monthlyStats() {
  const ss = SpreadsheetApp.getActive();
  const data = ss.getSheetByName(SHEET).getDataRange().getValues().slice(1);
  const m = {};
  const hrs = (a, b) => (new Date(b) - new Date(a)) / 3600000;
  data.forEach(r => {
    const g = k => r[C[k] - 1];
    if (!g('접수일시')) return;
    const k = Utilities.formatDate(new Date(g('접수일시')), TZ, 'yyyy-MM');
    const o = m[k] = m[k] || { n: 0, first: [], diag: 0, met: 0, won: 0, amt: 0, refuse: 0, src: {} };
    o.n++;
    if (g('첫연락일시')) o.first.push(hrs(g('접수일시'), g('첫연락일시')));
    if (/작성 완료|통화로 대신/.test(g('사전진단서'))) o.diag++;
    if (['미팅 완료','견적발송','계약'].indexOf(g('상태')) >= 0) o.met++;
    if (g('상태') === '계약') { o.won++; o.amt += Number(g('계약금액(만원)')) || 0; }
    if (/정중히 거절/.test(g('보류·종료사유'))) o.refuse++;
    const s = g('알게된경로') || '미선택'; o.src[s] = (o.src[s] || 0) + 1;
  });
  const rows = [['월', '문의 수', '첫 연락까지(시간, 평균)', '진단서 작성률', '미팅까지 간 수', '계약', '미팅→계약률', '계약금액(만원)', '정중히 거절', '많이 들어온 경로']];
  Object.keys(m).sort().reverse().forEach(k => {
    const o = m[k];
    const avg = o.first.length ? Math.round(o.first.reduce((a, b) => a + b, 0) / o.first.length * 10) / 10 : '';
    const top = Object.entries(o.src).sort((a, b) => b[1] - a[1]).slice(0, 3).map(([s, n]) => s + ' ' + n).join(', ');
    rows.push([k, o.n, avg, o.n ? o.diag / o.n : 0, o.met, o.won, o.met ? o.won / o.met : 0, o.amt, o.refuse, top]);
  });
  const st = ss.getSheetByName(STATS) || ss.insertSheet(STATS);
  st.clear();
  st.getRange(1, 1, rows.length, rows[0].length).setValues(rows);
  st.getRange(1, 1, 1, rows[0].length).setFontWeight('bold').setBackground('#2c2925').setFontColor('#f0e6d6');
  if (rows.length > 1) { st.getRange(2, 4, rows.length - 1).setNumberFormat('0%'); st.getRange(2, 7, rows.length - 1).setNumberFormat('0%'); }
  st.getRange(rows.length + 2, 1).setValue('목표: 첫 연락 0.5시간 안 · 진단서 작성 60% · 미팅→계약 50% 이상 · 거절도 10건 중 1~2건은 나오는 게 정상');
  st.setFrozenRows(1);
  sourceStats();
}

/** 유입경로별 성과: 어디서 온 문의가 실제 계약까지 가는지 */
function sourceStats() {
  const ss = SpreadsheetApp.getActive();
  const data = ss.getSheetByName(SHEET).getDataRange().getValues().slice(1);
  const m = {};
  data.forEach(r => {
    const g = k => r[C[k] - 1];
    if (!g('접수일시')) return;
    const s = g('알게된경로') || '미선택';
    const o = m[s] = m[s] || [0, 0, 0, 0, 0, 0, 0, 0];
    o[0]++;
    if (['부재중 1','부재중 2','부재중 3','안 함','번호 오류'].indexOf(g('1차전화')) < 0 || g('2차전화') === '완료') o[1]++;
    if (g('유효문의') === '예') o[2]++;
    if (/작성 완료|통화로 대신/.test(g('사전진단서'))) o[3]++;
    if (['미팅 완료','견적발송','계약'].indexOf(g('상태')) >= 0) o[4]++;
    if (g('견적발송일') || ['견적발송','계약'].indexOf(g('상태')) >= 0) o[5]++;
    if (g('상태') === '계약') { o[6]++; o[7] += Number(g('계약금액(만원)')) || 0; }
  });
  const pct = (a, b) => b ? a / b : '';
  const rows = [['유입경로', '문의', '연락 성공', '유효문의', '진단서', '미팅', '견적', '계약', '계약금액(만원)', '연락 성공률', '유효문의율', '전체 계약률']];
  Object.keys(m).sort((a, b) => m[b][0] - m[a][0]).forEach(s => { const o = m[s]; rows.push([s].concat(o, [pct(o[1], o[0]), pct(o[2], o[1]), pct(o[6], o[0])])); });
  const st = ss.getSheetByName('유입경로성과') || ss.insertSheet('유입경로성과');
  st.clear();
  st.getRange(1, 1, rows.length, rows[0].length).setValues(rows);
  st.getRange(1, 1, 1, rows[0].length).setFontWeight('bold').setBackground('#2c2925').setFontColor('#f0e6d6');
  if (rows.length > 1) st.getRange(2, 10, rows.length - 1, 3).setNumberFormat('0%');
  st.getRange(rows.length + 2, 1).setValue('문의 수보다 "유효문의"와 "계약"이 많은 경로에 시간과 돈을 쓰세요. 경로는 문의 때 고객이 고른 값입니다.');
  st.setFrozenRows(1);
}

function testInquiry() {
  saveInquiry({ name: '테스트', phone: '010-0000-0000', space: '아파트', scope: '전체 리모델링', size: '32', region: '용인시 수지구', place: '테스트아파트', budget: '3천~5천만원', timing: '1~3개월 이내', source: '네이버 검색', message: '테스트 문의입니다. 확인 후 이 줄은 지우셔도 됩니다.', agree: '동의', page: '/contact' });
  SpreadsheetApp.getUi().alert('테스트 문의를 넣었습니다. 알림 메일이 왔는지 휴대폰에서 확인해 주세요.');
}

// 단가표: 대표님이 구글 시트에 '단가표' 탭을 만들어 원가를 채움(공개 저장소에는 단가·문구를 두지 않음)
// 첫 줄 머리글: 번호 | 공정 | 항목 | 세부·기준 | 단위 | 원가 단가 | 비고 | 자동수량 | 안
const PRICE = '단가표';
function priceList() {
  const sh = SpreadsheetApp.getActive().getSheetByName(PRICE);
  if (!sh) return { rows: [], error: "구글 시트에 '" + PRICE + "' 탭이 없습니다." };
  const v = sh.getDataRange().getValues();
  let h = v.findIndex(r => String(r[0]).trim() === '번호');
  if (h < 0) return { rows: [], error: "'" + PRICE + "' 탭 첫 칸에 '번호' 머리글이 없습니다." };
  const head = v[h].map(x => String(x).trim());
  const rows = v.slice(h + 1).filter(r => String(r[0]).trim()).map(r => { const o = {}; head.forEach((k, i) => { if (k) o[k] = r[i] instanceof Date ? '' : r[i]; }); return o; });
  return { rows: rows, at: stamp() };
}
