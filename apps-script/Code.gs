/**
 * 전기 탐구실 — 구글 시트 연동 코드 (Google Apps Script)
 * ※ 별 탐구실과 다른 "새 스프레드시트"에 설치하기
 *
 * 처음 설치
 * 1. 구글 시트 → [확장 프로그램] → [Apps Script]
 * 2. 기본 코드를 모두 지우고 이 파일 내용을 붙여 넣은 뒤 저장
 * 3. [배포] → [새 배포] → 유형: 웹 앱 (실행: 나 / 액세스: 모든 사용자)
 * 4. 나오는 "웹 앱 URL"을 index.html 의 API_URL 에 붙여 넣기
 *
 * 코드를 바꾼 뒤 다시 배포 (주소 그대로 유지)
 *   [배포] → [배포 관리] → 연필(수정) → 버전: [새 버전] → [배포]
 *
 * 시트 (처음 사용할 때 자동 생성)
 *   - 학생 명부 : 반·번호·이름·닉네임(이 단원용)·PIN·점수 보정
 *       · 닉네임 바꾸기 → '닉네임' 칸 직접 수정
 *       · PIN 칸이 '(별 탐구실 PIN)'인 학생 → 별 탐구실과 같은 PIN으로 로그인
 *         PIN 잊어버림 → 별 탐구실 시트의 'PIN' 칸 지우기 (별 탐구실에서 새로 정하면 두 곳 모두 적용)
 *       · 점수 더하기/빼기 → '점수 보정' 칸에 숫자 (예: 5, -3)
 *   - 1차시 탐구 ~ 8차시 탐구 : 학생별 탐구 결과 (반·번호 순 자동 정렬)
 *   - 모둠 : 학생이 정한 모둠 번호·모둠원 (반·모둠 순)
 *   - 모둠 영상 : 학생이 올린 실험 영상 기록 (영상 파일은 내 구글 드라이브
 *       '전기 탐구실 영상 / 2차시 / 2-1반' 폴더에 저장, 시트에는 링크만)
 *       · 영상은 나(선생님)만 볼 수 있음 (공유 설정 바꾸지 않음)
 *       · 처음 영상 기능을 쓸 때 "Google Drive 접근 허용" 승인이 한 번 더 뜸
 *   - 질문 / 답변 : 호기심 회로 게시판
 *       · 부적절한 글 → '숨김' 체크 (게시판에서 사라지고 점수도 빠짐)
 *       · 좋은 글 → '좋은 글' 체크 (+5점)
 *       · 선생님 답변 → '답변' 시트 새 줄에 질문 ID 복사, 반 칸에 "교사", 답변 칸에 내용
 *   - 패널티 : 기간 동안 로그인 막기 (반·번호·이름·시작일·종료일·사유) → 학생 명부 '패널티' 칸에도 기간 표시
 *   - 이탈 기록 : 교사 화면 [👀 이탈 감지]를 켠 동안, 학생이 이 화면을 벗어난 시각·시간 기록
 *   - 빠른 투표 : 교사 화면 [📊]로 선택지(예: ↑ 위 / ↓ 아래)를 열면 학생 화면 아래에 버튼이 뜨고, 반별로 몇 명이 골랐는지 바로 보임
 *   - 실시간 평가 : 교사 화면 [⚡ 실시간 평가]에서 문제를 열면 반 전체가 동시에 풀고, 답·정답 여부·걸린 시간이 기록됨
 *   - 시트 메뉴 [⚡ 전기 탐구실] → 반·번호 순 정렬 / 학생 점수 새로 계산
 */

/* ===== 선생님 설정: 별 탐구실 구글 시트 주소(또는 ID)를 따옴표 안에 붙여 넣기 =====
 * 학생들이 별 탐구실과 같은 PIN으로 로그인함 (별 탐구실 '학생 명부'를 읽기만 하고 바꾸지 않음)
 * 비워 두면 전기 탐구실에서 PIN을 새로 정함 */
const STAR_SHEET = '';
/* ======================================================================= */
const STAR_PIN = '(별 탐구실 PIN)';
const CLASSES = ['2-1', '2-2', '2-3', '2-4'];
const MAXLEN = 2000;
const HEAD_BG = '#fff2cc';
const R_HEAD = ['반', '번호', '이름', '닉네임', 'PIN', '점수 보정', '등록 시각', '현재 점수', '등급'];
const Q_HEAD = ['ID', '작성 시각', '차시', '반', '번호', '이름', '내용', '숨김', '말머리', '익명', '좋은 글'];
const A_HEAD = ['ID', '질문 ID', '작성 시각', '반', '번호', '이름', '답변', '숨김', '좋은 글'];
const TAGS = ['궁금해요', '해 보고 싶은 탐구', '오늘의 발견'];
const TAG_OLD = { '질문': '궁금해요', '궁금해': '궁금해요', '생각한 점': '오늘의 발견', '새로 알게 된 점': '오늘의 발견' };
function tagOf_(t) { t = String(t || ''); t = TAG_OLD[t] || t; return TAGS.indexOf(t) >= 0 ? t : '궁금해요'; }
const LEVELS = [[0, '중성 원자', '⚪'], [5, '정전기', '✨'], [12, '건전지', '🔋'], [22, '전구', '💡'], [35, '전자석', '🧲'], [50, '전동기', '⚙️'], [70, '발전소', '🏭'], [100, '번개', '⚡']];
const LESSONS = ['1', '2', '3', '4', '5', '6', '7', '8'];
const VIDEO_ROOT = '전기 탐구실 영상';
const VIDEO_MAX_MB = 25;
const G_HEAD = ['수정 시각', '반', '모둠', '모둠원', '정한 학생 번호', '이름'];
const V_HEAD = ['올린 시각', '차시', '활동', '반', '모둠', '모둠원', '올린 학생 번호', '이름', '크기(MB)', '영상 링크', '파일 이름'];
const PTS = { post: 2, answer: 3, good: 5, dailyBoardCap: 10, minLen: 10 };

function doGet(e) {
  const p = (e && e.parameter) || {};
  if (p.action === 'list') return json_(listQuestions_(String(p.lesson || 'all')));
  if (p.action === 'track') { const t = trackState_(); return json_({ ok: true, track: t.on ? { on: true, cls: t.cls, until: t.until } : { on: false } }); }
  if (p.action === 'settrack') return json_(setTrack_(String(p.key || ''), String(p.on || ''), String(p.cls || ''), String(p.min || '')));
  if (p.action === 'away') return json_(awayList_(String(p.key || ''), String(p.cls || '')));
  if (p.action === 'setfocus') return json_(focusSet_(p));
  if (p.action === 'setpoll') return json_(pollSet_(p));
  if (p.action === 'pollstat') return json_(pollStat_(String(p.key || '')));
  if (p.action === 'focus') return json_({ ok: true, focus: focusFor_(String(p.cls || '')) });
  if (p.action === 'live') return json_(liveGet_(String(p.cls || '')));
  if (p.action === 'setlive') return json_(liveSet_(p));
  if (p.action === 'livestat') return json_(liveStat_(String(p.key || ''), String(p.cls || ''), String(p.lesson || '')));
  return json_({ ok: true, msg: '전기 탐구실 API 작동 중' });
}

function doPost(e) {
  let d;
  try { d = JSON.parse(e.postData.contents); } catch (err) { return json_({ ok: false, error: '잘못된 요청' }); }
  if (sameAsStar_()) return json_({ ok: false, error: '설정 오류: 전기 탐구실 코드는 별 탐구실과 다른 스프레드시트에 설치해야 함 (선생님께 알리기)' });
  if (!isValidStudent_(d)) return json_({ ok: false, error: '반·번호·이름을 확인하기' });
  if (d.action === 'ping' || d.action === 'leave' || d.action === 'back') return json_(trackEvent_(d));
  if (d.action === 'video') return json_(video_(d));
  if (d.action === 'pollAns') {
    try { const me1 = auth_(d); if (!me1.ok) return json_(me1); return json_(pollAns_(d)); }
    catch (err) { return json_({ ok: false, busy: true, error: '잠시 후 다시 누르기' }); }
  }
  if (d.action === 'liveAns') {
    try { const me0 = auth_(d); if (!me0.ok) return json_(me0); return json_(liveAns_(d)); }
    catch (err) { return json_({ ok: false, busy: true, error: '잠시 후 다시 누르기' }); }
  }
  const lock = LockService.getScriptLock();
  lock.waitLock(20000);
  try {
    const pen = penaltyIn_(penaltySheet_(), d) || penaltyIn_(starPenaltySheet_(), d);
    if (pen) return json_({ ok: false, penalty: true, relogin: d.action !== 'login', error: penaltyMsg_(pen) });
    if (d.action === 'login') { const lr = login_(d); if (lr.ok) lr.penHist = penaltyHistory_(d); return json_(lr); }
    const me = auth_(d);
    if (!me.ok) return json_(me);
    let res;
    if (d.action === 'submit') res = submit_(d);
    else if (d.action === 'question') res = addQuestion_(d, me);
    else if (d.action === 'answer') res = addAnswer_(d);
    else if (d.action === 'me') res = { ok: true };
    else if (d.action === 'mine') res = mine_(d);
    else if (d.action === 'group') res = group_(d);
    else return json_({ ok: false, error: '알 수 없는 요청' });
    if (res.ok) { const p = pointsOf_(d.cls, d.num); res.points = p; res.level = level_(p); }
    if (res.ok && (d.action === 'mine' || d.action === 'me')) res.penHist = penaltyHistory_(d);
    return json_(res);
  } finally {
    lock.releaseLock();
  }
}

/* ---------------- 시트 메뉴 ---------------- */
function onOpen() {
  SpreadsheetApp.getUi().createMenu('⚡ 전기 탐구실')
    .addItem('탐구 결과 반·번호 순으로 정렬', 'sortAllSheets')
    .addItem('학생 명부 점수·등급 새로 계산', 'refreshRoster')
    .addItem('패널티 시트 정리 (상태·학생 명부 표시)', 'refreshPenalties')
    .addToUi();
}
function sortAllSheets() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  LESSONS.map(function (L) { return L + '차시 탐구'; }).concat(['학생 명부']).forEach(function (n) {
    const s = ss.getSheetByName(n);
    if (s) sortByClassNum_(s, n === '학생 명부' ? 1 : 2);
  });
}
function refreshRoster() {
  const s = sheet_('학생 명부', R_HEAD);
  const last = s.getLastRow();
  if (last < 2) return;
  const all = allPoints_();
  const rows = s.getRange(2, 1, last - 1, 2).getValues();
  const out = rows.map(function (r) { const p = all[key_(r[0], r[1])] || 0; const lv = level_(p); return [p, lv.icon + ' ' + lv.name]; });
  s.getRange(2, 8, out.length, 2).setValues(out);
}

/* ---------------- 로그인 / 학생 명부 ---------------- */
/* ---- 별 탐구실 명부로 PIN 확인 (읽기만 함, 별 탐구실 시트는 바꾸지 않음) ---- */
function starId_() { return String(STAR_SHEET || '').replace(/^.*\/d\//, '').replace(/[\/?#].*$/, '').trim(); }
// 안전장치: 이 코드가 별 탐구실과 '같은 스프레드시트'에 설치되면 별 탐구실 명부를 건드리지 않도록 모든 요청을 멈춤
function sameAsStar_() { const id = starId_(); return !!id && id === SpreadsheetApp.getActiveSpreadsheet().getId(); }
function starRoster_() {
  const id = starId_();
  if (!id) return null;
  try { return SpreadsheetApp.openById(id).getSheetByName('학생 명부'); } catch (e) { return null; }
}
// found: 별 탐구실에 등록된 학생인지 · ok: 이름·PIN이 맞는지
function starCheck_(d, pin) {
  const s = starRoster_();
  if (!s) return { found: false };
  const f = findRoster_(s, d.cls, d.num);
  if (!f) return { found: false };
  if (String(f.row[2]).trim() !== String(d.name).trim()) return { found: true, ok: false, error: '별 탐구실에 등록된 이름과 다름 (선생님께 문의)' };
  if (!String(f.row[4])) return { found: true, ok: false, error: '별 탐구실 PIN이 비어 있음: 별 탐구실에서 먼저 새 PIN으로 로그인하기' };
  if (String(f.row[4]) !== hashWith_('starlab', d, pin)) return { found: true, ok: false, error: 'PIN이 맞지 않음 (별 탐구실과 같은 PIN · 잊었으면 선생님께 말하기)' };
  return { found: true, ok: true };
}

function login_(d) {
  const s = sheet_('학생 명부', R_HEAD);
  const pin = String(d.pin || '');
  if (!/^\d{4}$/.test(pin)) return { ok: false, error: 'PIN은 숫자 4자리' };
  const star = starCheck_(d, pin);
  if (star.found && !star.ok) return { ok: false, error: star.error };
  const found = findRoster_(s, d.cls, d.num);
  if (!found) {
    const nick = String(d.nick || '').trim();
    if (!nick) return { ok: false, need: 'register', star: star.found };
    const bad = checkNick_(nick, s);
    if (bad) return { ok: false, need: 'register', star: star.found, error: bad };
    s.appendRow([safe_(d.cls), Number(d.num), safe_(clip_(d.name, 20).trim()), safe_(nick), star.found ? STAR_PIN : safe_(hash_(d, pin)), '', new Date(), 0, LEVELS[0][2] + ' ' + LEVELS[0][1]]);
    sortByClassNum_(s, 1);
    return withPoints_({ ok: true, nick: nick, created: true }, d);
  }
  const r = found.row;
  if (String(r[2]).trim() !== String(d.name).trim()) return { ok: false, error: '이 반·번호로 등록된 이름과 다름 (선생님께 문의)' };
  if (star.found) {
    if (!String(r[4]) || String(r[4]) === hash_(d, pin)) s.getRange(found.idx, 5).setValue(STAR_PIN);
  } else if (!String(r[4]) || String(r[4]) === STAR_PIN) { // 선생님이 PIN을 지운 경우 → 새로 등록
    s.getRange(found.idx, 5).setValue(safe_(hash_(d, pin)));
  } else if (String(r[4]) !== hash_(d, pin)) {
    return { ok: false, error: 'PIN이 맞지 않음 (잊었으면 선생님께 말하기)' };
  }
  return withPoints_({ ok: true, nick: String(r[3]) }, d);
}
function auth_(d) {
  const s = sheet_('학생 명부', R_HEAD);
  const f = findRoster_(s, d.cls, d.num);
  if (!f) return { ok: false, error: '먼저 로그인하기', relogin: true };
  if (String(f.row[2]).trim() !== String(d.name).trim()) return { ok: false, error: '로그인 정보가 맞지 않음. 다시 로그인하기', relogin: true };
  const pin = String(d.pin || '');
  const okPin = String(f.row[4]) === STAR_PIN ? starCheck_(d, pin).ok === true : (String(f.row[4]) === hash_(d, pin) || starCheck_(d, pin).ok === true);
  if (!okPin) return { ok: false, error: '로그인 정보가 맞지 않음. 다시 로그인하기', relogin: true };
  return { ok: true, nick: String(f.row[3]) };
}
function withPoints_(o, d) { const p = pointsOf_(d.cls, d.num); o.points = p; o.level = level_(p); return o; }
function findRoster_(s, cls, num) {
  const last = s.getLastRow();
  if (last < 2) return null;
  const rows = s.getRange(2, 1, last - 1, R_HEAD.length).getValues();
  for (let i = 0; i < rows.length; i++) if (String(rows[i][0]) === cls && Number(rows[i][1]) === Number(num)) return { row: rows[i], idx: i + 2 };
  return null;
}
function checkNick_(nick, s) {
  if (nick.length < 2 || nick.length > 8) return '닉네임은 2~8자';
  if (/[<>"'&\s]/.test(nick)) return '닉네임에 띄어쓰기·특수 기호는 쓸 수 없음';
  if (['선생님', '교사', '익명', '관리자'].indexOf(nick) >= 0) return '쓸 수 없는 닉네임';
  const last = s.getLastRow();
  if (last >= 2) {
    const nicks = s.getRange(2, 4, last - 1, 1).getValues().map(function (r) { return String(r[0]).toLowerCase(); });
    if (nicks.indexOf(nick.toLowerCase()) >= 0) return '이미 다른 친구가 쓰는 닉네임';
  }
  return '';
}
function nickMap_() {
  const s = sheet_('학생 명부', R_HEAD);
  const last = s.getLastRow(), m = {};
  if (last < 2) return m;
  s.getRange(2, 1, last - 1, 4).getValues().forEach(function (r) { m[key_(r[0], r[1])] = String(r[3]); });
  return m;
}
function hash_(d, pin) { return hashWith_('eleclab', d, pin); }
function hashWith_(salt, d, pin) {
  const b = Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, salt + '|' + d.cls + '|' + Number(d.num) + '|' + pin, Utilities.Charset.UTF_8);
  return b.map(function (x) { return ('0' + (x & 255).toString(16)).slice(-2); }).join('').slice(0, 24);
}
function key_(cls, num) { return String(cls) + '#' + Number(num); }

/* ---------------- 점수 · 등급 ---------------- */
function level_(p) {
  let i = 0;
  for (let k = 0; k < LEVELS.length; k++) if (p >= LEVELS[k][0]) i = k;
  const next = LEVELS[i + 1];
  return { name: LEVELS[i][1], icon: LEVELS[i][2], idx: i, next: next ? next[0] : null, nextName: next ? next[1] : null };
}
function pointsOf_(cls, num) { return allPoints_()[key_(cls, num)] || 0; }
function allPoints_() {
  const ss = SpreadsheetApp.getActiveSpreadsheet(), pts = {};
  const add = function (k, v) { pts[k] = (pts[k] || 0) + v; };
  // 등급 점수는 호기심 은하 활동 + 선생님 보정만 반영 (탐구 제출·형성평가는 제외)
  // 게시판 (하루 상한)
  const daily = {};
  const board = function (rows, iCls, iNum, iTime, iText, iHide, iGood, base) {
    rows.forEach(function (r) {
      if (!r[0] || r[iHide] === true || String(r[iCls]) === '교사') return;
      const k = key_(r[iCls], r[iNum]);
      if (String(r[iText]).replace(/\s/g, '').length >= PTS.minLen) {
        const day = k + '|' + Utilities.formatDate(new Date(r[iTime]), 'Asia/Seoul', 'yyyyMMdd');
        const got = daily[day] || 0, gain = Math.max(0, Math.min(base, PTS.dailyBoardCap - got));
        daily[day] = got + gain; add(k, gain);
      }
      if (r[iGood] === true) add(k, PTS.good);
    });
  };
  board(rows_(sheet_('질문', Q_HEAD), Q_HEAD.length), 3, 4, 1, 6, 7, 10, PTS.post);
  board(rows_(sheet_('답변', A_HEAD), A_HEAD.length), 3, 4, 2, 6, 7, 8, PTS.answer);
  // 선생님 보정
  const rs = sheet_('학생 명부', R_HEAD);
  if (rs.getLastRow() >= 2) rs.getRange(2, 1, rs.getLastRow() - 1, 6).getValues().forEach(function (r) { const b = Number(r[5]); if (b) add(key_(r[0], r[1]), b); });
  Object.keys(pts).forEach(function (k) { if (pts[k] < 0) pts[k] = 0; });
  return pts;
}

/* ---------------- 탐구 결과 제출 ---------------- */
/* 학생 본인의 제출 결과 (다른 기기에서 로그인해도 불러오기) */
function mine_(d) {
  const out = {};
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  LESSONS.forEach(function (L) {
    const s = ss.getSheetByName(L + '차시 탐구');
    if (!s || s.getLastRow() < 2) return;
    const v = s.getRange(1, 1, s.getLastRow(), s.getLastColumn()).getValues();
    const h = v[0].map(String);
    for (let i = 1; i < v.length; i++) {
      if (String(v[i][1]).replace(/^'/, '') === d.cls && Number(v[i][2]) === Number(d.num)) {
        const o = {};
        for (let j = 5; j < h.length; j++) {
          let x = v[i][j];
          if (x === '' || x === null) continue;
          x = String(x).replace(/^'/, '');
          if (x) o[h[j]] = x;
        }
        out[L] = o;
        break;
      }
    }
  });
  let grp = null;
  const gs = SpreadsheetApp.getActiveSpreadsheet().getSheetByName('모둠');
  if (gs) rows_(gs, G_HEAD.length).forEach(function (r) { if (String(r[1]) === d.cls && Number(r[4]) === Number(d.num)) grp = { g: String(r[2]), m: String(r[3]) }; });
  return { ok: true, data: out, group: grp };
}

function submit_(d) {
  const L = String(d.lesson);
  if (LESSONS.indexOf(L) < 0) return { ok: false, error: '차시 오류' };
  const s = sheet_(L + '차시 탐구', ['최종 제출', '반', '번호', '이름', '제출 횟수']);
  const fields = (d.fields || []).slice(0, 40).map(function (f) { return [clip_(f[0], 60), clip_(f[1], MAXLEN)]; });
  let headers = s.getRange(1, 1, 1, s.getLastColumn()).getValues()[0].map(String);
  fields.forEach(function (f) {
    if (f[0] && headers.indexOf(f[0]) < 0) {
      headers.push(f[0]);
      s.getRange(1, headers.length).setValue(f[0]).setFontWeight('bold').setBackground(HEAD_BG);
    }
  });
  const last = s.getLastRow();
  let row = -1;
  if (last > 1) {
    const ids = s.getRange(2, 2, last - 1, 2).getValues();
    for (let i = 0; i < ids.length; i++) {
      if (String(ids[i][0]) === d.cls && Number(ids[i][1]) === Number(d.num)) { row = i + 2; break; }
    }
  }
  const vals = new Array(headers.length).fill('');
  let count = 0;
  if (row > 0) {
    const old = s.getRange(row, 1, 1, headers.length).getValues()[0];
    for (let i = 0; i < old.length; i++) vals[i] = typeof old[i] === 'string' ? safe_(old[i]) : old[i];
    count = Number(old[4]) || 0;
  } else {
    row = last + 1;
  }
  vals[0] = new Date();
  vals[1] = safe_(d.cls);
  vals[2] = Number(d.num);
  vals[3] = safe_(clip_(d.name, 20));
  vals[4] = count + 1;
  fields.forEach(function (f) { const i = headers.indexOf(f[0]); if (i >= 0) vals[i] = safe_(f[1]); });
  s.getRange(row, 1, 1, vals.length).setValues([vals]).setVerticalAlignment('top');
  s.getRange(row, 6, 1, Math.max(1, vals.length - 5)).setWrap(true);
  sortByClassNum_(s, 2);
  return { ok: true };
}

function sortByClassNum_(s, startCol) {
  const last = s.getLastRow();
  if (last > 2) s.getRange(2, 1, last - 1, s.getLastColumn()).sort([{ column: startCol, ascending: true }, { column: startCol + 1, ascending: true }]);
}

/* ---------------- 호기심 회로 게시판 ---------------- */
function addQuestion_(d, me) {
  const L = String(d.lesson);
  const text = clip_(d.text, 500).trim();
  const tag = tagOf_(d.tag);
  if (LESSONS.indexOf(L) < 0 || !text) return { ok: false, error: '내용 확인' };
  const s = sheet_('질문', Q_HEAD);
  ensureHead_(s, Q_HEAD);
  s.appendRow([safe_(newId_()), new Date(), L, safe_(d.cls), Number(d.num), safe_(clip_(d.name, 20)), safe_(text), false, safe_(tag), (tag === '궁금해요' && d.anon === true), false]);
  const r = s.getLastRow();
  s.getRange(r, 8).insertCheckboxes(); s.getRange(r, 10).insertCheckboxes(); s.getRange(r, 11).insertCheckboxes();
  return { ok: true };
}

function addAnswer_(d) {
  const text = clip_(d.text, 500).trim();
  const qid = clip_(d.qid, 20);
  if (!text || !qid) return { ok: false, error: '내용 확인' };
  const s = sheet_('답변', A_HEAD);
  ensureHead_(s, A_HEAD);
  s.appendRow([safe_(newId_()), safe_(qid), new Date(), safe_(d.cls), Number(d.num), safe_(clip_(d.name, 20)), safe_(text), false, false]);
  const r = s.getLastRow();
  s.getRange(r, 8).insertCheckboxes(); s.getRange(r, 9).insertCheckboxes();
  return { ok: true };
}

function listQuestions_(lesson) {
  const nicks = nickMap_(), pts = allPoints_();
  const who = function (cls, num, anon) {
    if (String(cls) === '교사' || String(cls) === '선생님') return { who: '선생님', icon: '👩‍🏫' };
    if (anon) return { who: '익명', icon: '🌑' };
    const k = key_(cls, num);
    return { who: nicks[k] || '전기탐험가', icon: level_(pts[k] || 0).icon };
  };
  const qs = rows_(sheet_('질문', Q_HEAD), Q_HEAD.length).filter(function (r) { return r[0] && r[7] !== true && (lesson === 'all' || String(r[2]) === lesson); });
  const as = rows_(sheet_('답변', A_HEAD), A_HEAD.length).filter(function (r) { return r[1] && r[7] !== true; });
  const out = qs.map(function (r) {
    const w = who(r[3], r[4], r[9] === true);
    return {
      id: String(r[0]), time: iso_(r[1]), lesson: String(r[2]), cls: String(r[3]), who: w.who, icon: w.icon,
      tag: tagOf_(r[8]), good: r[10] === true, text: String(r[6]),
      answers: as.filter(function (a) { return String(a[1]) === String(r[0]); })
        .map(function (a) { const aw = who(a[3], a[4], false); return { time: iso_(a[2]), who: aw.who, icon: aw.icon, good: a[8] === true, text: String(a[6]) }; })
        .sort(function (x, y) { return x.time < y.time ? -1 : 1; })
    };
  }).sort(function (x, y) { return x.time < y.time ? 1 : -1; });
  return { ok: true, questions: out };
}

/* ---------------- 패널티 (기간 동안 로그인 막기) ----------------
 * '패널티' 시트에 한 줄 = 한 명
 *   반 · 번호(비워도 됨) · 이름 · 시작일 · 종료일 · 사유 · 상태(자동)
 *   → 시작일~종료일(종료일 포함) 동안 로그인·제출·게시 모두 막힘, 종료일 다음 날 자동으로 풀림
 *   → 일찍 풀어 주려면 그 줄을 지우거나 종료일을 어제 날짜로 바꾸기
 */
const P_HEAD = ['반', '번호', '이름', '시작일', '종료일', '사유', '상태'];
const P_SEED = [
  ['2-1', '', '백송이', '2026-11-24', '2026-11-30', '수업 시간에 태블릿으로 다른 활동'],
  ['2-1', '', '박규배', '2026-11-24', '2026-11-30', '수업 시간에 태블릿으로 다른 활동']
];
function penaltySheet_() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  let s = ss.getSheetByName('패널티');
  const props = PropertiesService.getScriptProperties();
  if (!s) s = sheet_('패널티', P_HEAD);
  if (props.getProperty('PENALTY_SEED_1') !== 'done') {
    P_SEED.forEach(function (p) {
      s.appendRow([safe_(p[0]), p[1], safe_(p[2]), dateOf_(p[3]), dateOf_(p[4]), safe_(p[5]), '']);
    });
    props.setProperty('PENALTY_SEED_1', 'done');
    penaltyFormat_(s);
    markRosterPenalties_();
  }
  return s;
}
function penaltyFormat_(s) {
  const last = s.getLastRow();
  if (last < 2) return;
  s.getRange(2, 4, last - 1, 2).setNumberFormat('yyyy-mm-dd');
  const f = [];
  for (let r = 2; r <= last; r++) f.push(['=IF(OR(D' + r + '="",E' + r + '=""),"",IF(TODAY()<D' + r + ',"예정",IF(TODAY()<=E' + r + ',"🚫 패널티 중","종료")))']);
  s.getRange(2, 7, last - 1, 1).setFormulas(f);
}
function dateOf_(v) {
  const m = String(v).match(/(\d{4})\D+(\d{1,2})\D+(\d{1,2})/);
  return m ? new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3])) : '';
}
function ymd_(v) {
  if (v instanceof Date) return Utilities.formatDate(v, Session.getScriptTimeZone() || 'Asia/Seoul', 'yyyy-MM-dd');
  const m = String(v || '').match(/(\d{4})\D+(\d{1,2})\D+(\d{1,2})/);
  return m ? m[1] + '-' + ('0' + m[2]).slice(-2) + '-' + ('0' + m[3]).slice(-2) : '';
}
function mdKo_(ymd) { const p = ymd.split('-'); return Number(p[1]) + '월 ' + Number(p[2]) + '일'; }
// 시트 하나에서 이 학생의 패널티 줄 모두 찾기
function penaltyRows_(s, d) {
  const out = [];
  if (!s || s.getLastRow() < 2) return out;
  s.getRange(2, 1, s.getLastRow() - 1, 6).getValues().forEach(function (r) {
    const cls = String(r[0]).replace(/^'/, '').trim(), num = String(r[1]).trim(), name = String(r[2]).replace(/^'/, '').trim();
    if (cls !== d.cls || (!num && !name)) return;
    if (num && Number(num) !== Number(d.num)) return;
    if (name && name !== String(d.name).trim()) return;
    const a = ymd_(r[3]), b = ymd_(r[4]);
    if (a && b) out.push({ start: a, end: b, reason: String(r[5]).replace(/^'/, '').trim() });
  });
  return out;
}
function todayKst_() { return Utilities.formatDate(new Date(), 'Asia/Seoul', 'yyyy-MM-dd'); }
// 지금 패널티 중인지
function penaltyIn_(s, d) {
  const today = todayKst_();
  const hit = penaltyRows_(s, d).filter(function (p) { return p.start <= today && today <= p.end; });
  return hit.length ? hit[0] : null;
}
// 이미 받은 패널티 기록 (학생 화면에 계속 표시 → 앞으로 조심하도록)
function penaltyHistory_(d) {
  const today = todayKst_(), seen = {}, out = [];
  PEN_SHEETS_().forEach(function (s) {
    penaltyRows_(s, d).forEach(function (p) {
      const k = p.start + '|' + p.end;
      if (p.start > today || seen[k]) return;
      seen[k] = 1; out.push(p);
    });
  });
  return out.sort(function (x, y) { return x.start < y.start ? -1 : 1; });
}
function penaltyMsg_(p) {
  const n = new Date(Number(p.end.slice(0, 4)), Number(p.end.slice(5, 7)) - 1, Number(p.end.slice(8, 10)) + 1);
  return '🚫 패널티 기간 (' + mdKo_(p.start) + ' ~ ' + mdKo_(p.end) + ')' + (p.reason ? ' · 사유: ' + p.reason : '') +
    '\n이 기간에는 로그인할 수 없음. ' + (n.getMonth() + 1) + '월 ' + n.getDate() + '일부터 다시 들어올 수 있음';
}
// 학생 명부 '패널티' 칸(10열)에 기간 표시
function markRosterPenalties_() {
  const ps = SpreadsheetApp.getActiveSpreadsheet().getSheetByName('패널티');
  const rs = sheet_('학생 명부', R_HEAD);
  if (!ps || rs.getLastRow() < 2) { rs.getRange(1, 10).setValue('패널티').setFontWeight('bold').setBackground(HEAD_BG); return; }
  rs.getRange(1, 10).setValue('패널티').setFontWeight('bold').setBackground(HEAD_BG);
  const plist = ps.getLastRow() < 2 ? [] : ps.getRange(2, 1, ps.getLastRow() - 1, 6).getValues();
  const rows = rs.getRange(2, 1, rs.getLastRow() - 1, 3).getValues();
  const out = rows.map(function (r) {
    const cls = String(r[0]).replace(/^'/, ''), num = Number(r[1]), name = String(r[2]).replace(/^'/, '').trim();
    const hit = [];
    plist.forEach(function (p) {
      const pc = String(p[0]).replace(/^'/, '').trim(), pn = String(p[1]).trim(), pm = String(p[2]).replace(/^'/, '').trim();
      if (pc !== cls || (!pn && !pm) || (pn && Number(pn) !== num) || (pm && pm !== name)) return;
      const a = ymd_(p[3]), b = ymd_(p[4]);
      if (a && b) hit.push('패널티 ' + a + ' ~ ' + b);
    });
    return [hit.join(' / ')];
  });
  rs.getRange(2, 10, out.length, 1).setValues(out);
}
function PEN_SHEETS_() { return [SpreadsheetApp.getActiveSpreadsheet().getSheetByName('패널티'), starPenaltySheet_()]; }
function refreshPenalties() { const s = penaltySheet_(); penaltyFormat_(s); markRosterPenalties_(); }
// 별 탐구실 '패널티' 시트도 함께 확인 (읽기만 함)
function starPenaltySheet_() {
  const id = starId_();
  if (!id) return null;
  try { return SpreadsheetApp.openById(id).getSheetByName('패널티'); } catch (e) { return null; }
}

/* ---------------- 👀 이탈 감지 (수업 중 다른 앱·탭으로 나간 학생 기록) ----------------
 * 교사 화면 [👀 이탈 감지](watch.html)에서 반·시간을 정해 켜면 그 시간 동안만 기록함
 *   - 학생 화면 위쪽에 "수업 중 이탈 기록 중" 안내가 보임
 *   - '이탈 기록' 시트: 나간 시각 · 반 · 번호 · 이름 · 돌아온 시각 · 이탈 시간(초) · 보던 화면
 *   - 무엇을 했는지는 알 수 없고, 이 화면을 벗어났다는 것(다른 앱·탭·홈 화면·화면 꺼짐)만 기록됨
 */
const AW_HEAD = ['나간 시각', '반', '번호', '이름', '돌아온 시각', '이탈 시간(초)', '보던 화면', 'ID'];
function teacherHash_(key) {
  return Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, 'starlab-teacher|' + key, Utilities.Charset.UTF_8)
    .map(function (x) { return ('0' + (x & 255).toString(16)).slice(-2); }).join('');
}
function trackState_() {
  let t = null;
  try { t = JSON.parse(PropertiesService.getScriptProperties().getProperty('TRACK') || 'null'); } catch (e) { t = null; }
  if (!t || !t.on || Date.now() > Number(t.until)) return { on: false };
  return t;
}
function trackFor_(cls) { const t = trackState_(); return t.on && (t.cls === 'all' || t.cls === cls) ? t : null; }
function setTrack_(key, on, cls, min) {
  if (!awTeacherOk_(key)) return { ok: false, error: '비밀번호가 맞지 않음', badKey: true };
  const props = PropertiesService.getScriptProperties();
  if (on !== '1') { props.setProperty('TRACK', JSON.stringify({ on: false })); return { ok: true, track: { on: false } }; }
  if (cls !== 'all' && CLASSES.indexOf(cls) < 0) return { ok: false, error: '반 확인' };
  const m = Math.max(5, Math.min(180, Number(min) || 50));
  const t = { on: true, cls: cls, since: Date.now(), until: Date.now() + m * 60000 };
  props.setProperty('TRACK', JSON.stringify(t));
  return { ok: true, track: t };
}
function awCache_() { return CacheService.getScriptCache(); }
function awKey_(cls, num) { return 'aw|' + cls + '#' + Number(num); }
function awGet_(cls, num) { try { return JSON.parse(awCache_().get(awKey_(cls, num)) || 'null'); } catch (e) { return null; } }
function awPut_(cls, num, o) { awCache_().put(awKey_(cls, num), JSON.stringify(o), 21600); }
// 학생 화면에서 오는 신호: ping(보는 중) · leave(나감) · back(돌아옴)
function trackEvent_(d) {
  const t = trackFor_(d.cls);
  if (!t) return { ok: true, track: { on: false } };
  const now = Date.now(), name = clip_(d.name, 20).trim(), view = clip_(d.view, 30);
  const st = awGet_(d.cls, d.num) || {};
  st.name = name; st.seen = now; st.view = view;
  if (d.action === 'leave') {
    st.away = now; st.id = clip_(d.id, 20);
    awPut_(d.cls, d.num, st);
    awWrite_(function (s) { s.appendRow([new Date(st.away), safe_(d.cls), Number(d.num), safe_(name), '', '', safe_(view), safe_(st.id)]); });
  } else if (d.action === 'back') {
    const id = clip_(d.id, 20), sec = Math.max(0, Math.min(6 * 3600, Math.round(Number(d.sec) || 0))), at = now - sec * 1000;
    st.away = 0; st.lastAway = sec; awPut_(d.cls, d.num, st);
    awWrite_(function (s) {
      const last = s.getLastRow(), from = Math.max(2, last - 300);
      if (last >= 2) {
        const ids = s.getRange(from, 8, last - from + 1, 1).getValues();
        for (let i = ids.length - 1; i >= 0; i--) if (String(ids[i][0]).replace(/^'/, '') === id) { s.getRange(from + i, 5, 1, 2).setValues([[new Date(now), sec]]); return; }
      }
      s.appendRow([new Date(at), safe_(d.cls), Number(d.num), safe_(name), new Date(now), sec, safe_(view), safe_(id)]); // 나간 신호를 놓친 경우
    });
  } else {
    if (st.away && d.visible === true) st.away = 0;
    awPut_(d.cls, d.num, st);
  }
  return { ok: true, track: { on: true, cls: t.cls, until: t.until } };
}
function awWrite_(fn) {
  const lock = LockService.getScriptLock();
  lock.waitLock(20000);
  try {
    const s = sheet_('이탈 기록', AW_HEAD);
    fn(s);
  } finally { lock.releaseLock(); }
}
// 교사용: 한 반 학생들의 지금 상태 + 이번 감지 시간 동안의 이탈 횟수·시간
function awayList_(key, cls) {
  if (!awTeacherOk_(key)) return { ok: false, error: '비밀번호가 맞지 않음', badKey: true };
  if (CLASSES.indexOf(cls) < 0) return { ok: false, error: '반 확인' };
  const t = trackState_(), now = Date.now();
  const since = t.on ? Number(t.since) : now - 60 * 60000;
  const people = {};
  const rs = SpreadsheetApp.getActiveSpreadsheet().getSheetByName('학생 명부');
  if (rs && rs.getLastRow() >= 2) rs.getRange(2, 1, rs.getLastRow() - 1, 3).getValues().forEach(function (r) {
    if (String(r[0]).replace(/^'/, '') === cls) people[Number(r[1])] = { num: Number(r[1]), name: String(r[2]).replace(/^'/, ''), count: 0, total: 0 };
  });
  const s = SpreadsheetApp.getActiveSpreadsheet().getSheetByName('이탈 기록');
  if (s && s.getLastRow() >= 2) {
    const last = s.getLastRow(), from = Math.max(2, last - 1500);
    s.getRange(from, 1, last - from + 1, 6).getValues().forEach(function (r) {
      const at = new Date(r[0]).getTime();
      if (!(at >= since) || String(r[1]).replace(/^'/, '') !== cls) return;
      const n = Number(r[2]);
      const p = people[n] || (people[n] = { num: n, name: String(r[3]).replace(/^'/, ''), count: 0, total: 0 });
      const sec = r[5] === '' ? Math.round((now - at) / 1000) : Number(r[5]);
      if (sec >= 3) { p.count++; p.total += sec; }
    });
  }
  const keys = []; for (let n = 1; n <= 40; n++) keys.push(awKey_(cls, n));
  const cached = awCache_().getAll(keys);
  const out = [];
  for (let n = 1; n <= 40; n++) {
    let st = null; try { st = JSON.parse(cached[awKey_(cls, n)] || 'null'); } catch (e) { st = null; }
    const p = people[n];
    if (!p && !st) continue;
    const o = p || { num: n, name: st.name, count: 0, total: 0 };
    if (st && st.away && now - st.away < 3 * 3600000) { o.state = 'away'; o.awaySec = Math.round((now - st.away) / 1000); }
    else if (st && now - st.seen < 100000) o.state = 'here';
    else o.state = 'off';
    o.view = st ? st.view || '' : '';
    out.push(o);
  }
  return { ok: true, track: t, now: now, students: out };
}
// 교사용 페이지 비밀번호(별 탐구실과 같음)로 확인
const TEACHER_PAGE_HASH = 'f5fc84951e21513f2385c806857b4194ef4c526ceb8ec77430a2185b760f8cd3';
function awTeacherOk_(key) { return !!key && teacherHash_(String(key)) === TEACHER_PAGE_HASH; }

/* ================= 실시간 평가 (교사가 문제를 열면 반 전체가 20초 안에 동시에 풀기) ================= */
const LV_HEAD = ['제출 시각', '평가 ID', '차시', '문항', '반', '번호', '이름', '답', '정답 여부', '걸린 시간(초)', '제한 시간(초)'];
// 점수: 맞힌 문제마다 1000점(바로 냄) ~ 500점(시간 끝에 냄), 틀리면 0점
function liveScore_(correct, sec, dur) { if (!correct) return 0; dur = Number(dur) || 20; return Math.round(1000 * (1 - 0.5 * Math.min(Math.max(Number(sec) || 0, 0), dur) / dur)); }
function liveState_() {
  const c = CacheService.getScriptCache().get('LIVE');
  if (c) { try { return JSON.parse(c); } catch (e) { } }
  const p = PropertiesService.getScriptProperties().getProperty('LIVE');
  try { return p ? JSON.parse(p) : null; } catch (e) { return null; }
}
function liveSave_(st) {
  const t = JSON.stringify(st);
  CacheService.getScriptCache().put('LIVE', t, 21600);
  PropertiesService.getScriptProperties().setProperty('LIVE', t);
}
/* ================= 수업 집중 (교사가 켜면 학생 화면 잠금 · 한 차시만 열기) ================= */
function focusAll_() {
  const c = CacheService.getScriptCache().get('FOCUS');
  let f = null;
  if (c) { try { f = JSON.parse(c); } catch (e) { } }
  if (!f) { try { f = JSON.parse(PropertiesService.getScriptProperties().getProperty('FOCUS') || '{}'); } catch (e) { f = {}; } }
  return f || {};
}
function focusFor_(cls) {
  const f = focusAll_(), o = f[cls] || f.all;
  if (!o || Date.now() > Number(o.until)) return null;
  return { mode: o.mode, L: o.L || '', S: o.S || '', msg: o.msg || '', until: o.until };
}
function focusSet_(p) {
  if (!teacherOk_(String(p.key || ''))) return { ok: false, error: '비밀번호가 맞지 않음', badKey: true };
  const cls = String(p.cls || ''), mode = String(p.mode || '');
  if (cls !== 'all' && CLASSES.indexOf(cls) < 0) return { ok: false, error: '반 확인' };
  const f = focusAll_();
  Object.keys(f).forEach(function (k) { if (!f[k] || Date.now() > Number(f[k].until)) delete f[k]; });
  if (mode === 'off') { if (cls === 'all') { Object.keys(f).forEach(function (k) { delete f[k]; }); } else delete f[cls]; }
  else if (mode === 'lock' || mode === 'lesson' || mode === 'slide') {
    const m = Math.max(1, Math.min(120, Number(p.min) || 50)), S = String(p.S || '');
    if (mode === 'slide' && !/^L[1-8]:\d{1,2}:\d{1,2}$/.test(S)) return { ok: false, error: '화면 정보 확인' };
    f[cls] = { mode: mode, L: mode === 'lesson' ? String(p.L || '') : '', S: mode === 'slide' ? S : '', msg: clip_(String(p.msg || ''), 80), until: Date.now() + m * 60000 };
  } else return { ok: false, error: '알 수 없는 명령' };
  const t = JSON.stringify(f);
  CacheService.getScriptCache().put('FOCUS', t, 21600);
  PropertiesService.getScriptProperties().setProperty('FOCUS', t);
  return { ok: true, focus: f };
}
// 학생: 지금 열린 문제 (정답은 공개 뒤에만) + 수업 집중 상태
function liveGet_(cls) {
  const st = liveState_(), now = Date.now(), fo = focusFor_(cls);
  const po = pollFor_(cls);
  if (!st || st.cls !== cls || now - st.openAt > 30 * 60000) return { ok: true, live: null, focus: fo, poll: po };
  const end = st.openAt + st.dur * 1000;
  const o = { id: st.id, lesson: st.lesson, qi: st.qi, open: !st.closed && now < end, remain: Math.max(0, end - now), dur: st.dur * 1000, reveal: !!st.reveal };
  if (st.reveal) o.ans = st.ans;
  return { ok: true, live: o, focus: fo, poll: po };
}
// 교사: 문제 열기 / 닫기 / 정답 공개
function liveSet_(p) {
  if (!teacherOk_(String(p.key || ''))) return { ok: false, error: '비밀번호가 맞지 않음', badKey: true };
  const cmd = String(p.cmd || '');
  let st = liveState_();
  if (cmd === 'open') {
    if (CLASSES.indexOf(String(p.cls)) < 0) return { ok: false, error: '반 확인' };
    let ans; try { ans = JSON.parse(String(p.ans || 'null')); } catch (e) { return { ok: false, error: '정답 확인' }; }
    st = { id: newId_(), cls: String(p.cls), lesson: String(p.lesson), qi: Number(p.qi), openAt: Date.now(), dur: Math.min(120, Math.max(5, Number(p.dur) || 20)), ans: ans, closed: false, reveal: false };
  } else if (cmd === 'reset' && !st) {
    PropertiesService.getScriptProperties().setProperty('LVRESET_' + String(p.cls) + '_' + String(p.lesson), String(Date.now()));
    return { ok: true, live: null };
  } else if (!st) return { ok: false, error: '열린 문제 없음' };
  else if (cmd === 'close') st.closed = true;
  else if (cmd === 'reveal') { st.closed = true; st.reveal = true; }
  else if (cmd === 'end') { st.closed = true; st.reveal = false; st.cls = ''; }
  else if (cmd === 'reset') {
    const c = String(p.cls || st.cls), l = String(p.lesson || st.lesson);
    PropertiesService.getScriptProperties().setProperty('LVRESET_' + c + '_' + l, String(Date.now()));
    if (st.cls === c) { st.closed = true; st.reveal = false; st.cls = ''; }
  }
  else return { ok: false, error: '알 수 없는 명령' };
  liveSave_(st);
  return { ok: true, live: { id: st.id, cls: st.cls, lesson: st.lesson, qi: st.qi, openAt: st.openAt, dur: st.dur, closed: st.closed, reveal: st.reveal, now: Date.now() } };
}
function liveNorm_(t) { return String(t == null ? '' : t).replace(/\s+/g, '').toLowerCase(); }
// 학생: 답 제출 (잠금 없이 바로 기록, 한 문제에 한 번)
function liveAns_(d) {
  const st = liveState_(), now = Date.now();
  if (!st || st.id !== String(d.id) || st.cls !== d.cls) return { ok: false, error: '지금 열린 문제가 아님' };
  if (st.closed || now > st.openAt + st.dur * 1000 + 2500) return { ok: false, late: true, error: '시간이 끝났어요' };
  const cache = CacheService.getScriptCache(), dk = 'LA_' + st.id + '_' + d.cls + '_' + d.num;
  if (cache.get(dk)) return { ok: true, dup: true };
  cache.put(dk, '1', 21600);
  const a = st.ans || {}, v = d.v;
  let correct = false, shown = '';
  if (a.t === 'short') { shown = String(v || '').slice(0, 60); correct = (a.acc || []).some(function (x) { return liveNorm_(x) === liveNorm_(v); }); }
  else { shown = String(v); correct = Number(v) === Number(a.a); }
  const sec = Math.round((now - st.openAt) / 100) / 10;
  const ls = sheet_('실시간 평가', LV_HEAD);
  if (!ls.getRange(1, LV_HEAD.length).getValue()) ls.getRange(1, LV_HEAD.length).setValue(LV_HEAD[LV_HEAD.length - 1]).setFontWeight('bold').setBackground(HEAD_BG);
  ls.appendRow([new Date(), safe_(st.id), safe_(st.lesson), st.qi + 1, safe_(d.cls), Number(d.num), safe_(clip_(d.name, 20)), safe_(shown), correct, Math.min(sec, st.dur), st.dur]);
  return { ok: true };
}
// 교사: 지금 문제 제출 수 + 차시별 순위 (문항마다 마지막으로 연 회차 기준)
function liveStat_(key, cls, lesson) {
  if (!teacherOk_(key)) return { ok: false, error: '비밀번호가 맞지 않음', badKey: true };
  const st = liveState_(), now = Date.now();
  const s = sheet_('실시간 평가', LV_HEAD), U = function (v) { return String(v).replace(/^'/, ''); };
  const rt = Number(PropertiesService.getScriptProperties().getProperty('LVRESET_' + cls + '_' + lesson) || 0);
  const rows = rows_(s, LV_HEAD.length).map(function (r) { return [r[0], U(r[1]), U(r[2]), Number(r[3]), U(r[4]), r[5], U(r[6]), U(r[7]), r[8], r[9], r[10]]; })
    .filter(function (r) { return !rt || (r[0] instanceof Date ? r[0].getTime() : new Date(r[0]).getTime()) >= rt; });
  const last = {}; // 문항별 가장 최근 회차 ID
  rows.forEach(function (r) { if (String(r[4]) === cls && String(r[2]) === lesson) last[r[3]] = String(r[1]); });
  const people = {}, cur = { submitted: 0, correct: 0 };
  const roster = rows_(sheet_('학생 명부', R_HEAD), 4).filter(function (r) { return String(r[0]).replace(/^'/, '') === cls; });
  roster.forEach(function (r) { people[Number(r[1])] = { num: Number(r[1]), name: String(r[2]).replace(/^'/, ''), nick: String(r[3]).replace(/^'/, ''), correct: 0, answered: 0, time: 0, score: 0, q: {} }; });
  rows.forEach(function (r) {
    if (String(r[4]) !== cls || String(r[2]) !== lesson || last[r[3]] !== String(r[1])) return;
    const n = Number(r[5]), pp = people[n] = people[n] || { num: n, name: String(r[6]), nick: '', correct: 0, answered: 0, time: 0, score: 0, q: {} };
    if (pp.q[r[3]]) return; pp.q[r[3]] = r[8] === true ? 'O' : 'X';
    pp.answered++; pp.score += liveScore_(r[8] === true, r[9], r[10]); if (r[8] === true) { pp.correct++; pp.time += Number(r[9]) || 0; }
    if (st && String(r[1]) === st.id) { cur.submitted++; if (r[8] === true) cur.correct++; }
  });
  const list = Object.keys(people).map(function (k) { const p = people[k]; p.time = Math.round(p.time * 10) / 10; return p; })
    .sort(function (a, b) { return b.score - a.score || b.answered - a.answered || a.num - b.num; });
  let live = null;
  if (st && st.cls === cls) { const end = st.openAt + st.dur * 1000; live = { id: st.id, lesson: st.lesson, qi: st.qi, open: !st.closed && now < end, remain: Math.max(0, end - now), reveal: !!st.reveal }; }
  return { ok: true, live: live, cur: cur, total: roster.length, list: list };
}

function teacherOk_(key) { return awTeacherOk_(key); }

/* ================= 빠른 투표 (교사가 연 선택지를 학생이 고름) ================= */
const PO_HEAD = ['제출 시각', '투표 ID', '반', '번호', '이름', '선택'];
function pollState_() { const v = PropertiesService.getScriptProperties().getProperty('POLL'); try { return v ? JSON.parse(v) : null; } catch (e) { return null; } }
function pollFor_(cls) {
  const p = pollState_();
  if (!p || !p.open || (p.cls !== cls && p.cls !== 'all') || Date.now() - p.t > 90 * 60000) return null;
  return { id: p.id, q: p.q, opts: p.opts };
}
function pollSet_(p) {
  if (!teacherOk_(String(p.key || ''))) return { ok: false, error: '비밀번호가 맞지 않음', badKey: true };
  const cmd = String(p.cmd || ''), props = PropertiesService.getScriptProperties();
  let st = pollState_();
  if (cmd === 'open') {
    const opts = String(p.opts || '').split('|').map(function (x) { return clip_(String(x).trim(), 20); }).filter(function (x) { return x; }).slice(0, 5);
    if (opts.length < 2) return { ok: false, error: '선택지를 2개 이상 써 주세요' };
    const cls = String(p.cls || '');
    if (CLASSES.indexOf(cls) < 0 && cls !== 'all') return { ok: false, error: '반을 골라 주세요' };
    st = { id: 'P' + Date.now(), cls: cls, q: clip_(String(p.q || ''), 60), opts: opts, open: true, t: Date.now() };
  } else if (cmd === 'close') { if (st) st.open = false; }
  else return { ok: false, error: '알 수 없는 명령' };
  if (st) props.setProperty('POLL', JSON.stringify(st));
  return { ok: true, poll: st };
}
function pollAns_(d) {
  const st = pollState_();
  if (!st || !st.open || st.id !== String(d.id) || (st.cls !== d.cls && st.cls !== 'all')) return { ok: false, closed: true, error: '투표가 끝났어요' };
  const c = Number(d.choice);
  if (!(c >= 0 && c < st.opts.length) || c % 1) return { ok: false, error: '잘못된 선택' };
  const s = sheet_('빠른 투표', PO_HEAD);
  s.appendRow([new Date(), safe_(st.id), safe_(d.cls), Number(d.num), safe_(clip_(d.name, 20)), safe_(st.opts[c])]);
  return { ok: true };
}
function pollStat_(key) {
  if (!teacherOk_(key)) return { ok: false, error: '비밀번호가 맞지 않음', badKey: true };
  const st = pollState_();
  if (!st) return { ok: true, poll: null, counts: [], n: 0 };
  const s = sheet_('빠른 투표', PO_HEAD), last = s.getLastRow();
  const counts = st.opts.map(function () { return 0; });
  if (last >= 2) {
    const from = Math.max(2, last - 1500), vals = s.getRange(from, 1, last - from + 1, PO_HEAD.length).getValues(), me = {};
    vals.forEach(function (r) { if (String(r[1]).replace(/^'/, '') !== st.id) return; me[String(r[2]).replace(/^'/, '') + '_' + r[3]] = String(r[5]).replace(/^'/, ''); });
    Object.keys(me).forEach(function (k) { const i = st.opts.indexOf(me[k]); if (i >= 0) counts[i]++; });
  }
  return { ok: true, poll: st, counts: counts, n: counts.reduce(function (a, b) { return a + b; }, 0) };
}

/* ---------------- 모둠 ---------------- */
function group_(d) {
  const g = clip_(d.group, 4).replace(/[^0-9]/g, '');
  if (!g) return { ok: false, error: '모둠 번호를 고르기' };
  const s = sheet_('모둠', G_HEAD);
  const rows = rows_(s, G_HEAD.length);
  let r = -1;
  for (let i = 0; i < rows.length; i++) if (String(rows[i][1]) === d.cls && Number(rows[i][4]) === Number(d.num)) { r = i + 2; break; }
  const v = [new Date(), safe_(d.cls), Number(g), clip_(d.members, 120), Number(d.num), clip_(d.name, 20)];
  if (r > 0) s.getRange(r, 1, 1, v.length).setValues([v]); else s.appendRow(v);
  const last = s.getLastRow();
  if (last > 2) s.getRange(2, 1, last - 1, G_HEAD.length).sort([{ column: 2, ascending: true }, { column: 3, ascending: true }, { column: 5, ascending: true }]);
  return { ok: true };
}

/* ---------------- 모둠 영상 → 내 구글 드라이브 ---------------- */
function folder_(parent, name) { const it = parent.getFoldersByName(name); return it.hasNext() ? it.next() : parent.createFolder(name); }
function video_(d) {
  const lock = LockService.getScriptLock();
  lock.waitLock(20000);
  let me;
  try {
    const pen = penaltyIn_(penaltySheet_(), d) || penaltyIn_(starPenaltySheet_(), d);
    if (pen) return { ok: false, penalty: true, relogin: true, error: penaltyMsg_(pen) };
    me = auth_(d);
  } finally { lock.releaseLock(); }
  if (!me.ok) return me;
  const L = String(d.lesson);
  if (LESSONS.indexOf(L) < 0) return { ok: false, error: '차시 오류' };
  const g = clip_(d.group, 4).replace(/[^0-9]/g, '');
  if (!g) return { ok: false, error: '먼저 모둠을 정하기' };
  const b64 = String(d.data || '');
  if (b64.length < 100) return { ok: false, error: '영상이 비어 있음' };
  if (b64.length * 0.75 > VIDEO_MAX_MB * 1024 * 1024) return { ok: false, error: '영상이 너무 큼 (' + VIDEO_MAX_MB + 'MB 이하)' };
  const mime = /^video\/(mp4|webm|quicktime|x-matroska|3gpp)$/.test(String(d.mime || '').split(';')[0]) ? String(d.mime).split(';')[0] : 'video/mp4';
  const ext = { 'video/mp4': 'mp4', 'video/webm': 'webm', 'video/quicktime': 'mov', 'video/x-matroska': 'mkv', 'video/3gpp': '3gp' }[mime];
  const act = clip_(d.act, 30).replace(/[\\\/:*?"<>|]/g, '');
  const stamp = Utilities.formatDate(new Date(), Session.getScriptTimeZone(), 'MMdd-HHmm');
  const name = d.cls + '반 ' + g + '모둠 ' + act + ' ' + stamp + '.' + ext;
  const bytes = Utilities.base64Decode(b64);
  const root = folder_(DriveApp.getRootFolder(), VIDEO_ROOT);
  const dir = folder_(folder_(root, L + '차시'), d.cls + '반');
  const file = dir.createFile(Utilities.newBlob(bytes, mime, name));
  file.setDescription(d.cls + '반 ' + g + '모둠 / ' + clip_(d.members, 120) + ' / 올린 학생: ' + d.num + '번 ' + d.name);
  const mb = Math.round(bytes.length / 1048576 * 10) / 10;
  const lock2 = LockService.getScriptLock();
  lock2.waitLock(20000);
  try {
    sheet_('모둠 영상', V_HEAD).appendRow([new Date(), Number(L), act, safe_(d.cls), Number(g), clip_(d.members, 120), Number(d.num), clip_(d.name, 20), mb, file.getUrl(), name]);
  } finally { lock2.releaseLock(); }
  return { ok: true, name: name, mb: mb };
}

/* ---------------- 도우미 ---------------- */
function sheet_(name, headers) {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  let s = ss.getSheetByName(name);
  if (!s) {
    s = ss.insertSheet(name);
    s.getRange(1, 1, 1, headers.length).setValues([headers]).setFontWeight('bold').setBackground(HEAD_BG);
    s.setFrozenRows(1);
  }
  return s;
}
function ensureHead_(s, headers) {
  const n = s.getLastColumn();
  if (n < headers.length) s.getRange(1, 1, 1, headers.length).setValues([headers]).setFontWeight('bold').setBackground(HEAD_BG);
}
function rows_(s, n) {
  const last = s.getLastRow();
  if (last < 2) return [];
  return s.getRange(2, 1, last - 1, n).getValues();
}
function isValidStudent_(d) {
  return d && CLASSES.indexOf(d.cls) >= 0 && Number(d.num) >= 1 && Number(d.num) <= 40 && String(d.name || '').trim().length > 0;
}
function clip_(v, n) { return String(v == null ? '' : v).slice(0, n); }
/* 글자 그대로 저장 (수식·날짜로 바뀌지 않도록: "2-1" → 2월 1일 방지) */
function safe_(v) { v = String(v); return v === '' ? '' : "'" + v; }
function newId_() { return Utilities.getUuid().slice(0, 8); }
function iso_(t) { try { return new Date(t).toISOString(); } catch (e) { return ''; } }
function json_(o) { return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON); }
