/**
 * 옥션테리어하우징 고객 문의 관리 (구글 시트 + Apps Script)
 * 설치: 구글 시트 > 확장 프로그램 > Apps Script 에 이 파일 내용을 통째로 붙여넣기 → 저장
 *       → 시트를 새로고침하면 위쪽 메뉴에 '문의관리'가 생깁니다 → '처음 설정하기'
 * 비밀값(SECRET)과 알림 이메일은 코드가 아니라 '스크립트 속성'에 저장됩니다.
 */
const SHEET = '문의목록';
const STATS = '월별통계';
const COLS = ['접수번호','접수일시','등급','등급근거','상태','성함','연락처','공간','시공범위','평수','지역','예산','희망시기','알게된경로','문의내용','견적발송일','견적금액(만원)','계약금액(만원)','결과사유','다음연락일','연락기록','메모','후속알림','개인정보동의','접수페이지'];
const STATUS = ['신규','연락완료','상담예정','견적발송','계약','보류','실패'];
const EDITABLE = ['등급','상태','성함','연락처','공간','시공범위','평수','지역','예산','희망시기','알게된경로','문의내용','견적발송일','견적금액(만원)','계약금액(만원)','결과사유','다음연락일','메모'];
const C = Object.fromEntries(COLS.map((n, i) => [n, i + 1]));
const TZ = 'Asia/Seoul';

function onOpen() {
  SpreadsheetApp.getUi().createMenu('문의관리')
    .addItem('처음 설정하기', 'setup')
    .addItem('알림 이메일 바꾸기', 'changeEmail')
    .addItem('연결 비밀값 다시 보기', 'showSecret')
    .addItem('테스트 문의 1건 넣기', 'testInquiry')
    .addItem('월별통계 지금 새로 계산', 'monthlyStats')
    .addToUi();
}

function props() { return PropertiesService.getScriptProperties(); }

function setup() {
  const ui = SpreadsheetApp.getUi();
  const ss = SpreadsheetApp.getActive();
  let sh = ss.getSheetByName(SHEET) || ss.insertSheet(SHEET, 0);
  sh.getRange(1, 1, 1, COLS.length).setValues([COLS]).setFontWeight('bold').setBackground('#2c2925').setFontColor('#f0e6d6');
  sh.setFrozenRows(1);
  sh.setFrozenColumns(3);
  const rows = sh.getMaxRows() - 1;
  sh.getRange(2, C['등급'], rows).setDataValidation(SpreadsheetApp.newDataValidation().requireValueInList(['A','B','C'], true).build());
  sh.getRange(2, C['상태'], rows).setDataValidation(SpreadsheetApp.newDataValidation().requireValueInList(STATUS, true).build());
  sh.getRange(2, C['견적발송일'], rows).setNumberFormat('yyyy-mm-dd');
  sh.getRange(2, C['다음연락일'], rows).setNumberFormat('yyyy-mm-dd');
  sh.getRange(2, C['접수일시'], rows).setNumberFormat('yyyy-mm-dd hh:mm');
  sh.getRange(2, C['연락처'], rows).setNumberFormat('@');
  // 등급 색: A 초록, B 노랑, C 회색
  const g = sh.getRange(2, C['등급'], rows);
  sh.setConditionalFormatRules([
    SpreadsheetApp.newConditionalFormatRule().whenTextEqualTo('A').setBackground('#cfead6').setRanges([g]).build(),
    SpreadsheetApp.newConditionalFormatRule().whenTextEqualTo('B').setBackground('#fbefc4').setRanges([g]).build(),
    SpreadsheetApp.newConditionalFormatRule().whenTextEqualTo('C').setBackground('#e3e3e3').setRanges([g]).build(),
  ]);
  [[C['문의내용'], 320], [C['등급근거'], 200], [C['메모'], 240], [C['연락기록'], 320]].forEach(([c, w]) => sh.setColumnWidth(c, w));
  if (!ss.getSheetByName(STATS)) ss.insertSheet(STATS);

  const p = props();
  if (!p.getProperty('SECRET')) p.setProperty('SECRET', Utilities.getUuid().replace(/-/g, '') + Utilities.getUuid().replace(/-/g, ''));
  if (!p.getProperty('NOTIFY_EMAIL')) {
    const r = ui.prompt('새 문의 알림을 받을 이메일', '휴대폰에 메일 앱 알림이 켜져 있는 주소를 적어 주세요.\n(비워 두면 auctionterior@naver.com)', ui.ButtonSet.OK);
    p.setProperty('NOTIFY_EMAIL', (r.getResponseText() || '').trim() || 'auctionterior@naver.com');
  }
  // 매일 오전 9시: 후속 연락 알림 + 월별통계
  ScriptApp.getProjectTriggers().forEach(t => ScriptApp.deleteTrigger(t));
  ScriptApp.newTrigger('dailyCheck').timeBased().atHour(9).everyDays(1).inTimezone(TZ).create();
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

/** 홈페이지에서 들어오는 문의 */
function doPost(e) {
  let d;
  try { d = JSON.parse(e.postData.contents); } catch (x) { return out({ ok: false, error: 'bad json' }); }
  if (!d || d.secret !== props().getProperty('SECRET')) return out({ ok: false, error: 'unauthorized' });
  const lock = LockService.getScriptLock();
  lock.waitLock(20000);
  try {
    if (d.action === 'list') return out({ ok: true, items: listAll() });
    if (d.action === 'update') return out({ ok: true, item: updateOne(d.id, d.fields || {}, d.log) });
    if (d.action === 'create') return out({ ok: true, id: saveInquiry(Object.assign({}, d.fields, { manual: true })) });
    const id = saveInquiry(d);
    return out({ ok: true, id });
  } catch (x) {
    return out({ ok: false, error: String(x.message || x) });
  } finally { lock.releaseLock(); }
}

function out(o) { return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON); }

function clean(v, max) { v = String(v == null ? '' : v).trim().slice(0, max || 200); return /^[=+\-@]/.test(v) ? "'" + v : v; }

function saveInquiry(d) {
  const sh = SpreadsheetApp.getActive().getSheetByName(SHEET);
  const now = new Date();
  const id = Utilities.formatDate(now, TZ, 'yyMMdd-HHmmss');
  const gr = grade(d);
  const row = new Array(COLS.length).fill('');
  const set = (k, v) => row[C[k] - 1] = v;
  set('접수번호', id); set('접수일시', now); set('등급', gr.grade); set('등급근거', gr.reason); set('상태', '신규');
  set('성함', clean(d.name, 30)); set('연락처', clean(d.phone, 20)); set('공간', clean(d.space)); set('시공범위', clean(d.scope));
  set('평수', clean(d.size, 10)); set('지역', clean(d.region, 40)); set('예산', clean(d.budget)); set('희망시기', clean(d.timing));
  set('알게된경로', clean(d.source)); set('문의내용', clean(d.message, 2000)); set('개인정보동의', clean(d.agree));
  set('접수페이지', clean(d.page, 100));
  if (d.manual) { set('개인정보동의', '전화 상담(구두)'); set('접수페이지', '앱 직접 입력'); set('연락기록', stamp() + ' 앱에서 직접 등록'); }
  sh.appendRow(row);
  if (!d.manual) notifyNew(d, gr, id);
  return id;
}

/** A/B/C 자동 분류 (초안: 대표님 기준에 맞게 숫자만 바꾸면 됨) */
function grade(d) {
  const b = String(d.budget || ''), t = String(d.timing || ''), r = String(d.region || '');
  const budget = /1억|5천만~1억|3천~5천/.test(b) ? 'high' : /1천~3천/.test(b) ? 'mid' : /미만/.test(b) ? 'low' : 'unknown';
  const timing = /1개월 이내|1~3개월/.test(t) ? 'soon' : /3~6개월/.test(t) ? 'mid' : 'late';
  const far = /부산|대구|대전|울산|세종|강원|충북|충남|충청|전북|전남|전라|경북|경남|경상|제주/.test(r);
  const why = ['예산 ' + (b || '-'), '시기 ' + (t || '-'), far ? '먼 지역' : '지역 ' + (r || '-')];
  let g = 'B';
  if (far) g = 'C';
  else if ((budget === 'high' && timing !== 'late') || (budget === 'mid' && timing === 'soon')) g = 'A';
  else if ((budget === 'low' && timing !== 'soon') || (budget === 'unknown' && timing === 'late')) g = 'C';
  return { grade: g, reason: why.join(' · ') };
}

function notifyNew(d, gr, id) {
  const to = props().getProperty('NOTIFY_EMAIL');
  if (!to) return;
  const tel = String(d.phone || '').replace(/[^0-9]/g, '');
  const action = gr.grade === 'A' ? '오늘 바로 전화 추천' : gr.grade === 'B' ? '오늘 안에 연락' : '정중히 안내 문자';
  const sms = '안녕하세요, 옥션테리어하우징 박정훈입니다. 홈페이지 상담 신청 확인했습니다. 오늘 중으로 전화드려 자세히 여쭙겠습니다. 감사합니다.';
  const subject = '[새 문의 ' + gr.grade + '] ' + [d.space, d.size ? d.size + '평' : '', d.region, d.budget].filter(Boolean).join(' / ');
  const lines = [
    '등급 ' + gr.grade + ' (' + action + ')  ·  ' + gr.reason, '',
    '성함: ' + d.name, '연락처: ' + d.phone, '공간: ' + d.space + (d.scope ? ' · ' + d.scope : ''),
    '평수: ' + (d.size || '-'), '지역: ' + d.region, '예산: ' + d.budget, '희망시기: ' + d.timing,
    '알게된 경로: ' + (d.source || '-'), '', '문의 내용:', d.message || '-', '',
    '첫 연락 문자 예시 (복사해서 보내세요):', sms, '', '접수번호 ' + id,
    '문의목록: ' + SpreadsheetApp.getActive().getUrl(),
  ];
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const html = '<div style="font-family:sans-serif;font-size:15px;line-height:1.7">'
    + '<p><a href="tel:' + tel + '" style="display:inline-block;background:#c8a67a;color:#1c1a18;padding:12px 18px;text-decoration:none;font-weight:bold">📞 ' + esc(d.phone) + ' 전화하기</a></p>'
    + lines.map(l => esc(l)).join('<br>') + '</div>';
  MailApp.sendEmail({ to, subject, body: lines.join('\n'), htmlBody: html, name: '홈페이지 문의 알림' });
}

/** 매일 오전 9시: 연락 안 한 문의, 견적 후 3일·7일 무응답 알림 + 월별통계 */
function dailyCheck() {
  const sh = SpreadsheetApp.getActive().getSheetByName(SHEET);
  const data = sh.getDataRange().getValues();
  const today = new Date(); today.setHours(0, 0, 0, 0);
  const days = d => Math.floor((today - new Date(new Date(d).setHours(0, 0, 0, 0))) / 86400000);
  const todo = [];
  for (let i = 1; i < data.length; i++) {
    const r = data[i], st = r[C['상태'] - 1], who = r[C['성함'] - 1] + ' (' + r[C['연락처'] - 1] + ', ' + r[C['공간'] - 1] + ' ' + r[C['지역'] - 1] + ')';
    if (st === '신규' && r[C['접수일시'] - 1] && days(r[C['접수일시'] - 1]) >= 1) todo.push('· 아직 연락 전 [' + r[C['등급'] - 1] + '] ' + who);
    const nx = r[C['다음연락일'] - 1];
    if (nx && days(nx) >= 0 && ['계약','실패'].indexOf(st) < 0) todo.push('· 오늘 연락하기로 한 고객 ' + who);
    const sent = r[C['견적발송일'] - 1];
    if (st === '견적발송' && sent) {
      const n = days(sent), done = String(r[C['후속알림'] - 1] || '');
      const step = n >= 7 && !/7일/.test(done) ? '7일' : n >= 3 && !/3일/.test(done) ? '3일' : '';
      if (step) {
        todo.push('· 견적 보낸 지 ' + n + '일, 다시 연락할 때 ' + who);
        sh.getRange(i + 1, C['후속알림']).setValue((done ? done + ',' : '') + step);
      }
    }
  }
  monthlyStats();
  const to = props().getProperty('NOTIFY_EMAIL');
  if (todo.length && to) MailApp.sendEmail({ to, subject: '[오늘 연락할 고객 ' + todo.length + '명] 문의관리', body: todo.join('\n') + '\n\n문의목록: ' + SpreadsheetApp.getActive().getUrl(), name: '문의관리 알림' });
}

/** 상태를 '견적발송'으로 바꾸면 견적발송일 자동 입력 */
function onEdit(e) {
  const r = e.range, sh = r.getSheet();
  if (sh.getName() !== SHEET || r.getColumn() !== C['상태'] || r.getRow() < 2) return;
  if (e.value === '견적발송') {
    const c = sh.getRange(r.getRow(), C['견적발송일']);
    if (!c.getValue()) c.setValue(new Date());
  }
}

function monthlyStats() {
  const ss = SpreadsheetApp.getActive();
  const data = ss.getSheetByName(SHEET).getDataRange().getValues().slice(1);
  const m = {};
  data.forEach(r => {
    if (!r[C['접수일시'] - 1]) return;
    const k = Utilities.formatDate(new Date(r[C['접수일시'] - 1]), TZ, 'yyyy-MM');
    const o = m[k] = m[k] || { n: 0, A: 0, B: 0, C: 0, won: 0, amt: 0, hold: 0, lost: 0, src: {} };
    o.n++; o[r[C['등급'] - 1]] = (o[r[C['등급'] - 1]] || 0) + 1;
    const st = r[C['상태'] - 1];
    if (st === '계약') { o.won++; o.amt += Number(r[C['계약금액(만원)'] - 1]) || 0; }
    if (st === '보류') o.hold++; if (st === '실패') o.lost++;
    const s = r[C['알게된경로'] - 1] || '미선택'; o.src[s] = (o.src[s] || 0) + 1;
  });
  const rows = [['월', '문의 수', 'A', 'B', 'C', '계약', '보류', '실패', '계약률', '계약금액(만원)', '많이 들어온 경로']];
  Object.keys(m).sort().reverse().forEach(k => {
    const o = m[k];
    const top = Object.entries(o.src).sort((a, b) => b[1] - a[1]).slice(0, 3).map(([s, n]) => s + ' ' + n).join(', ');
    rows.push([k, o.n, o.A, o.B, o.C, o.won, o.hold, o.lost, o.n ? o.won / o.n : 0, o.amt, top]);
  });
  const st = ss.getSheetByName(STATS) || ss.insertSheet(STATS);
  st.clear();
  st.getRange(1, 1, rows.length, rows[0].length).setValues(rows);
  st.getRange(1, 1, 1, rows[0].length).setFontWeight('bold').setBackground('#2c2925').setFontColor('#f0e6d6');
  if (rows.length > 1) st.getRange(2, 9, rows.length - 1).setNumberFormat('0%');
  st.setFrozenRows(1);
}

function testInquiry() {
  saveInquiry({ name: '테스트', phone: '010-0000-0000', space: '아파트', scope: '전체 리모델링', size: '32', region: '용인시 수지구', budget: '3천~5천만원', timing: '1~3개월 이내', source: '네이버 검색', message: '테스트 문의입니다. 확인 후 이 줄은 지우셔도 됩니다.', agree: '동의', page: '/contact' });
  SpreadsheetApp.getUi().alert('테스트 문의를 넣었습니다. 알림 메일이 왔는지 휴대폰에서 확인해 주세요.');
}

/* ---------- 고객관리 앱(crm.html)용 ---------- */
function stamp() { return Utilities.formatDate(new Date(), TZ, 'MM/dd HH:mm'); }
function toObj(r) {
  const o = {};
  COLS.forEach((n, i) => { const v = r[i]; o[n] = v instanceof Date ? Utilities.formatDate(v, TZ, n === '접수일시' ? 'yyyy-MM-dd HH:mm' : 'yyyy-MM-dd') : v; });
  return o;
}
function listAll() {
  const v = SpreadsheetApp.getActive().getSheetByName(SHEET).getDataRange().getValues().slice(1);
  return v.filter(r => r[0]).map(toObj).reverse();
}
function updateOne(id, fields, log) {
  const sh = SpreadsheetApp.getActive().getSheetByName(SHEET);
  const ids = sh.getRange(2, 1, Math.max(1, sh.getLastRow() - 1), 1).getValues().map(r => String(r[0]));
  const i = ids.indexOf(String(id));
  if (i < 0) throw Error('고객을 찾을 수 없습니다: ' + id);
  const row = i + 2;
  Object.keys(fields).forEach(k => {
    if (EDITABLE.indexOf(k) < 0) return;
    let v = fields[k];
    if ((k === '견적발송일' || k === '다음연락일') && v) v = new Date(v + 'T00:00:00+09:00');
    else v = clean(v, 2000);
    sh.getRange(row, C[k]).setValue(v);
  });
  if (fields['상태'] === '견적발송' && !sh.getRange(row, C['견적발송일']).getValue()) sh.getRange(row, C['견적발송일']).setValue(new Date());
  if (log) {
    const c = sh.getRange(row, C['연락기록']);
    c.setValue(stamp() + ' ' + clean(log, 500) + (c.getValue() ? '\n' + c.getValue() : ''));
  }
  return toObj(sh.getRange(row, 1, 1, COLS.length).getValues()[0]);
}
