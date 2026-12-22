/**
 * JINGLE 封面人物｜接單後台（Google Apps Script）
 * 網站送出訂單 → 檢查資料、重新計算金額 → 藍新付款 → 付款成功才：建立 monday 訂單、簽名存 Drive、寄確認信＋通知你
 * （未開啟藍新時：送出即成立訂單）
 *
 * 本專案共兩個檔案：Code.gs（這個）＋ CryptoJS.gs（加密工具，照貼即可）
 *
 * 「專案設定 → 指令碼屬性」：
 *   MONDAY_TOKEN       monday 個人 API Token（機密）
 *   NOTIFY_EMAIL       收新訂單通知的信箱，例如 info@aguaistudios.com
 *   NEWEBPAY_MODE      test（測試）／live（正式）；空白＝不收款，送出即成立
 *   NEWEBPAY_MERCHANT  藍新商店代號（例如 MS12345678）
 *   NEWEBPAY_KEY       藍新 HashKey（機密）
 *   NEWEBPAY_IV        藍新 HashIV（機密）
 *   NEWEBPAY_TEST_AMT  測試價（例如 2）：填了每筆只刷這個金額，測完務必刪除
 */

const BOARD_ID = 18443973511;
const GROUP_ID = 'topics'; // 🆕 新訂單（待確認）
const LINE_ID = '@509jkwqg';

// 價格（要和網站 config.js 一致；後台以這裡為準重新計算）
const PLANS = {
  cover: { name: '封面人物', price: 15000, tail: 3000 },
  story: { name: '封面人物＋深度專訪', price: 29999, tail: 5000 },
};
const ADDON = { extended: 6500, chorus: 3900, gift: 2000, community: 3500, weekend: 1500 };
const PRIVATE_FEE = 6000;                       // 作品不公開：保密資訊流程費
const NORMAL_DAYS = 45, RUSH_MIN_DAYS = 30;     // 45 天以上正常件；最快 30 天
const RUSH_FEE_MIN = 4500, RUSH_FEE_MAX = 18000; // 44 天 → 30 天，等比例
const FLEX = { fromMonths: 3, toMonths: 6, discount: 300 };

// monday 欄位 ID
const COL = {
  orderNo: 'text_mma0skt3', plan: 'color_mma079gf', addons: 'dropdown_mma09g6c', chorus: 'numeric_mma09v2c',
  total: 'numeric_mma0ra2g', payType: 'color_mma09ysn', tailStatus: 'color_mma09d62', beauty: 'boolean_mma0bgdh',
  wantDate: 'date_mma0j25m', rush: 'color_mma0hae1', dayType: 'color_mma02ds5', name: 'text_mma0qvbp',
  phone: 'phone_mma0fxx6', email: 'email_mma0b0p2', lineName: 'text_mma0sh5s', ig: 'text_mma0sd8v', city: 'text_mma0jmpj',
  forWho: 'color_mma0zgxx', song: 'link_mma0cate', skill: 'color_mma06q0e', worry: 'long_text_mma03hgy',
  story: 'long_text_mma0rma5', note: 'long_text_mma0a9nf', source: 'dropdown_mma0tndt', public: 'color_mma0jk1d',
  status: 'color_mma0kgdz', recDates: 'text_mma93dm4', occasion: 'text_mma9qkap',
};

/* ---------- 網站呼叫 ---------- */
function doPost(e) {
  // 藍新付款結果（瀏覽器跳回＋背景通知都會進來）
  if (e.parameter && e.parameter.TradeInfo) return payResult(e.parameter);
  try {
    const o = JSON.parse(e.postData.contents);
    if (o.website) return json({ ok: true }); // 機器人欄位（正常客人不會填）
    // 編號、付款狀態等一律由後台產生，不採用網站送來的值
    ['orderNo', 'paid', 'paidAmt', 'tradeNo', 'payTime', 'itemId', 'sigUrl', 'chargeAmt', 'testPay', 'pid', 'rushFee'].forEach(function (k) { delete o[k]; });
    const err = validate(o);
    if (err) return json({ ok: false, error: err });

    const r = price(o);
    o.total = r.total; o.payNow = r.payNow; o.tail = r.tail; o.rush = rushLabel(o);
    o.beauty = o.payType === '全額';

    if (payOn()) return json({ ok: true, pay: startPayment(o) }); // 先付款，付款成功才成立

    finalize(o);
    return json({ ok: true, orderNo: o.orderNo, total: o.total, payNow: o.payNow, tail: o.tail });
  } catch (x) {
    console.error(x);
    return json({ ok: false, error: '系統忙碌，請稍後再試，或直接傳 LINE 給我們' });
  }
}

/* 訂單成立：給編號、存簽名、建 monday（呼叫前要先上鎖），之後再寄信 */
function establish(o) {
  o.orderNo = nextOrderNo();
  o.sigUrl = saveSignature(o);
  o.itemId = createItem(o);
  addUpdate(o.itemId, orderText(o) + (o.paid ? '\n\n【已付款】' + money(o.paidAmt) + (o.testPay ? '（⚠️ 測試價，非實際金額）' : '') + '｜藍新交易序號 ' + o.tradeNo + '｜' + o.payTime : '') + (o.sigUrl ? '\n\n簽名：' + o.sigUrl : ''));
}
function finalize(o) {
  const lock = LockService.getScriptLock(); lock.waitLock(25000);
  try { establish(o); } finally { lock.releaseLock(); }
  mailCustomer(o); mailOwner(o);
  return o;
}

/* ---------- 藍新金流（MPG） ---------- */
function payOn() { return /^(test|live)$/.test(prop('NEWEBPAY_MODE')) && prop('NEWEBPAY_MERCHANT') && prop('NEWEBPAY_KEY') && prop('NEWEBPAY_IV'); }
function gateway() { return prop('NEWEBPAY_MODE') === 'live' ? 'https://core.newebpay.com/MPG/mpg_gateway' : 'https://ccore.newebpay.com/MPG/mpg_gateway'; }
function execUrl() { return prop('EXEC_URL') || ScriptApp.getService().getUrl(); }
function aesEnc(text) {
  return CryptoJS.AES.encrypt(CryptoJS.enc.Utf8.parse(text), CryptoJS.enc.Utf8.parse(prop('NEWEBPAY_KEY')), { iv: CryptoJS.enc.Utf8.parse(prop('NEWEBPAY_IV')) }).ciphertext.toString(CryptoJS.enc.Hex);
}
function aesDec(hex) {
  return CryptoJS.AES.decrypt({ ciphertext: CryptoJS.enc.Hex.parse(hex) }, CryptoJS.enc.Utf8.parse(prop('NEWEBPAY_KEY')), { iv: CryptoJS.enc.Utf8.parse(prop('NEWEBPAY_IV')) }).toString(CryptoJS.enc.Utf8);
}
function tradeSha(info) { return CryptoJS.SHA256('HashKey=' + prop('NEWEBPAY_KEY') + '&' + info + '&HashIV=' + prop('NEWEBPAY_IV')).toString().toUpperCase(); }
function qs(p) { return Object.keys(p).map(function (k) { return encodeURIComponent(k) + '=' + encodeURIComponent(p[k]); }).join('&').replace(/%20/g, '+'); }

function startPayment(o) {
  // 付款前先暫存訂單（還不算成立、不寄信、不進 monday）
  const pid = 'P' + Utilities.formatDate(new Date(), 'Asia/Taipei', 'yyMMddHHmmss') + Math.floor(Math.random() * 900 + 100);
  o.pid = pid; o.createdAt = new Date().toISOString();
  const testAmt = parseInt(prop('NEWEBPAY_TEST_AMT'), 10);
  o.chargeAmt = testAmt > 0 ? testAmt : o.payNow; o.testPay = testAmt > 0;
  getFolder('JINGLE 封面人物｜待付款').createFile(pid + '.json', JSON.stringify(o), 'application/json');
  const info = qs({
    MerchantID: prop('NEWEBPAY_MERCHANT'), RespondType: 'JSON', TimeStamp: String(Math.floor(Date.now() / 1000)), Version: prop('NEWEBPAY_VERSION') || '2.0',
    MerchantOrderNo: pid, Amt: String(o.chargeAmt), ItemDesc: (o.testPay ? '【測試】' : '') + 'JINGLE 封面人物｜' + PLANS[o.planKey].name + '（' + (o.payType === '訂金' ? '訂金' : '全額') + '）',
    Email: o.email, EmailModify: '0', LoginType: '0', CREDIT: '1',
    ReturnURL: execUrl(), NotifyURL: execUrl(), ClientBackURL: SITE,
  });
  const ti = aesEnc(info);
  return { action: gateway(), MerchantID: prop('NEWEBPAY_MERCHANT'), TradeInfo: ti, TradeSha: tradeSha(ti), Version: prop('NEWEBPAY_VERSION') || '2.0' };
}

function payResult(p) {
  let back = SITE + '?payfail=1', verified = false, o = null;
  try {
    if (p.TradeSha !== tradeSha(p.TradeInfo)) throw new Error('TradeSha 不符');
    verified = true;
    const d = JSON.parse(aesDec(p.TradeInfo));
    const r = d.Result || {};
    if (d.Status !== 'SUCCESS') {
      back = SITE + '?payfail=' + encodeURIComponent(d.Message || '付款未完成');
    } else {
      const lock = LockService.getScriptLock(); lock.waitLock(25000);
      let fresh = false;
      try {
        const it = getFolder('JINGLE 封面人物｜待付款').getFilesByName(r.MerchantOrderNo + '.json');
        if (!it.hasNext()) throw new Error('找不到暫存訂單 ' + r.MerchantOrderNo);
        const f = it.next();
        o = JSON.parse(f.getBlob().getDataAsString());
        if (!o.paid || !o.itemId) { // 同一筆只成立一次（瀏覽器跳回與背景通知都會進來）
          if (Number(r.Amt) !== Number(o.chargeAmt || o.payNow)) throw new Error('金額不符 ' + r.Amt + ' / ' + (o.chargeAmt || o.payNow));
          o.paid = true; o.paidAmt = Number(r.Amt); o.tradeNo = r.TradeNo || ''; o.payTime = r.PayTime || '';
          delete o.orderNo; establish(o); fresh = true;
          f.setContent(JSON.stringify(o));
        }
      } finally { lock.releaseLock(); }
      if (fresh) { mailCustomer(o); mailOwner(o); }
      back = SITE + '?paid=' + encodeURIComponent(o.orderNo);
    }
  } catch (x) {
    console.error(x);
    if (verified) notifyError(String(x)); // 只有藍新真的送來的資料出錯才通知
  }
  return resultPage(back, o);
}
/* 付款結果頁（Apps Script 頁面無法自動跳轉，所以成功時直接在這裡給「最後一步：傳 LINE」） */
function resultPage(back, o) {
  const ok = back.indexOf('?paid=') > -1, safe = h(back);
  const wrap = function (inner) {
    return HtmlService.createHtmlOutput('<meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">' +
      '<div style="font-family:' + SANS + ';background:' + C_IVORY + ';min-height:100vh;box-sizing:border-box;padding:28px 18px 40px;color:' + C_INK + '">' +
      '<div style="max-width:440px;margin:0 auto">' + inner + '</div></div>').setTitle('JINGLE 封面人物').setXFrameOptionsMode(HtmlService.XFrameOptionsMode.ALLOWALL);
  };
  if (!ok) return wrap('<div style="text-align:center;padding-top:40px"><p style="font-size:44px;margin:0">⚠️</p>' +
    '<p style="font-size:20px;font-weight:700;margin:12px 0 8px">付款沒有完成</p>' +
    '<p style="font-size:14px;color:' + C_MUTED + ';margin:0 0 28px;line-height:1.7">訂單尚未成立。你填的資料都還在，<br>回到網站確認後再付款一次即可。</p>' +
    '<a href="' + safe + '" target="_top" style="display:inline-block;background:' + C_RED + ';color:#fff;text-decoration:none;font-weight:700;padding:16px 30px;letter-spacing:.06em">再試一次（資料將保留5分鐘）</a></div>');
  return wrap(
    '<div style="text-align:center">' +
    '<div style="width:56px;height:56px;margin:0 auto 12px;border-radius:50%;background:#2f7a3b;color:#fff;font:700 30px/56px sans-serif">✓</div>' +
    '<p style="margin:0;font:700 13px/1 ' + SANS + ';letter-spacing:.24em;color:#2f7a3b">付款成功・預約完成</p>' +
    '<p style="margin:14px 0 2px;font-size:12px;color:' + C_MUTED + ';letter-spacing:.2em">訂單編號</p>' +
    '<p style="display:inline-block;margin:6px 0 0;padding:8px 20px;font:700 30px/1.2 Georgia,serif;color:' + C_RED + ';background:#fdf1f1;border:1.5px dashed ' + C_RED + ';letter-spacing:.08em">' + h(o.orderNo) + '</p>' +
    '<p style="margin:8px 0 0;font-size:13px;color:' + C_MUTED + '">確認信已寄到 ' + h(o.email) + '</p></div>' +
    '<div style="margin-top:26px;background:#fff;border:2px solid ' + C_RED + ';padding:22px 18px 18px;position:relative">' +
    '<span style="position:absolute;top:-13px;left:16px;background:' + C_RED + ';color:#fff;font:700 12px/1 ' + SANS + ';letter-spacing:.16em;padding:6px 10px">最後一步・必做</span>' +
    '<p style="margin:6px 0 8px;font:800 21px/1.45 ' + SERIF + '">傳訂單編號到官方 LINE<br>預約你的錄音拍攝時間</p>' +
    '<p style="margin:0 0 16px;font-size:13px;line-height:1.7;color:#57514b">完成這一步，我們才能為你安排錄音。按下按鈕會自動帶入訂單編號，只要按「傳送」。</p>' +
    '<a href="' + h(lineMsgUrl(o)) + '" target="_top" style="display:block;text-align:center;background:#06c755;color:#fff;text-decoration:none;font:700 17px/1 ' + SANS + ';letter-spacing:.1em;padding:19px 10px;border-radius:6px">開啟 LINE，傳送訂單編號</a>' +
    '<p style="margin:10px 0 0;text-align:center;font-size:12px;color:' + C_MUTED + '">沒有反應？在 LINE 搜尋 ID：<b style="color:' + C_INK + '">' + h(LINE_ID) + '</b></p></div>' +
    '<p style="text-align:center;margin:24px 0 0"><a href="' + safe + '" target="_top" style="font-size:13px;color:' + C_MUTED + '">回到網站</a></p>');
}
/* 補單：付款成功但訂單沒建立時使用。把 pid 換成 Drive「待付款」裡的檔名（不含 .json），選 recoverPaid 執行 */
function recoverPaid() {
  const pid = 'P261222111744980';
  const it = getFolder('JINGLE 封面人物｜待付款').getFilesByName(pid + '.json');
  if (!it.hasNext()) throw new Error('找不到 ' + pid);
  const f = it.next(), o = JSON.parse(f.getBlob().getDataAsString());
  if (o.paid && o.itemId) { console.log('這筆已經成立：' + o.orderNo); return; }
  o.paid = true; o.paidAmt = Number(o.chargeAmt || o.payNow); o.tradeNo = '（手動補單，請到藍新後台對帳）'; o.payTime = '';
  delete o.orderNo;
  const lock = LockService.getScriptLock(); lock.waitLock(25000);
  try { establish(o); f.setContent(JSON.stringify(o)); } finally { lock.releaseLock(); }
  mailCustomer(o); mailOwner(o);
  console.log('補單完成：' + o.orderNo + '　monday：https://aguai.monday.com/boards/' + BOARD_ID + '/pulses/' + o.itemId);
}
function notifyError(msg) {
  const to = prop('NOTIFY_EMAIL'); if (!to) return;
  MailApp.sendEmail(to, '⚠️ JINGLE 封面人物：付款結果處理失敗', msg + '\n\n請到藍新後台確認這筆交易，並檢查 Drive「JINGLE 封面人物｜待付款」資料夾。');
}

function doGet() { return json({ ok: true, service: 'JINGLE 封面人物後台' }); }
function json(x) { return ContentService.createTextOutput(JSON.stringify(x)).setMimeType(ContentService.MimeType.JSON); }

/* ---------- 訂單編號：JNG-10001、JNG-10002…（依序，不會重複） ---------- */
function nextOrderNo() {
  const p = PropertiesService.getScriptProperties();
  const n = (parseInt(p.getProperty('ORDER_SEQ'), 10) || 0) + 1;
  p.setProperty('ORDER_SEQ', String(n));
  return 'JNG-' + (10000 + n);
}

/* ---------- 檢查與計算 ---------- */
function validate(o) {
  const need = { name: '姓名', phone: '電話', email: 'Email', lineName: 'LINE 名稱', planKey: '方案', forWho: '唱給誰', skill: '歌唱能力', wantDate: '希望完成日期', public: '是否可公開' };
  const miss = Object.keys(need).filter((k) => !String(o[k] || '').trim()).map((k) => need[k]);
  if (miss.length) return '缺少：' + miss.join('、');
  if (!PLANS[o.planKey]) return '方案不正確';
  if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(o.email)) return 'Email 格式不正確';
  if (!o.signature || o.signature.indexOf('data:image/png;base64,') !== 0) return '缺少簽名';
  if (o.signature.length > 800000) return '簽名檔過大';
  if (o.dateMode !== 'flex' && o.dateMode !== 'date') return '缺少：交件方式';
  if (o.dateMode === 'flex' && !/^\d{4}-\d{2}-\d{2}$/.test(o.wantDate)) return '缺少：交件週次';
  if (o.dateMode === 'date') {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(o.wantDate)) return '缺少：希望完成日期';
    if (daysUntil(o.wantDate) < RUSH_MIN_DAYS - 1) return '完成日期最快為 ' + RUSH_MIN_DAYS + ' 天後';
  }
  o.recDates = (Array.isArray(o.recDates) ? o.recDates : []).filter(function (v) { return /^\d{4}-\d{2}-\d{2}$/.test(v); }).slice(0, 5);
  if (!o.recDates.length) return '缺少：錄音候選日';
  return '';
}
function price(o) {
  const p = PLANS[o.planKey];
  const chorus = Math.max(0, Math.min(10, parseInt(o.chorus, 10) || 0));
  o.chorus = chorus;
  let t = p.price;
  if (o.extended) t += ADDON.extended;
  t += chorus * ADDON.chorus;
  if (o.gift) t += ADDON.gift;
  if (o.community) t += ADDON.community;
  if (o.dayType === '週末') t += ADDON.weekend;
  if (o.public === '不公開') t += PRIVATE_FEE;
  o.rushFee = o.dateMode === 'date' ? rushFee(daysUntil(o.wantDate)) : 0;
  t += o.rushFee;
  if (o.dateMode === 'flex') t -= FLEX.discount;
  const dep = o.payType === '訂金';
  return { total: t, payNow: dep ? t - p.tail : t, tail: dep ? p.tail : 0 };
}
// 距今天數（台灣時間）
function daysUntil(v) {
  const t = Utilities.formatDate(new Date(), 'Asia/Taipei', 'yyyy-MM-dd');
  return Math.round((new Date(v + 'T00:00:00Z') - new Date(t + 'T00:00:00Z')) / 86400000);
}
function rushFee(days) {
  if (days >= NORMAL_DAYS || days < RUSH_MIN_DAYS - 1) return 0;
  days = Math.max(RUSH_MIN_DAYS, days);
  const top = NORMAL_DAYS - 1, k = (top - days) / (top - RUSH_MIN_DAYS);
  return Math.round((RUSH_FEE_MIN + k * (RUSH_FEE_MAX - RUSH_FEE_MIN)) / 100) * 100;
}
function rushLabel(o) {
  if (o.dateMode === 'flex') return '彈性交件';
  return o.rushFee ? '急件' : '正常件';
}

/* ---------- monday ---------- */
function monday(query, variables) {
  const res = UrlFetchApp.fetch('https://api.monday.com/v2', {
    method: 'post', contentType: 'application/json', muteHttpExceptions: true,
    headers: { Authorization: prop('MONDAY_TOKEN'), 'API-Version': '2024-10' },
    payload: JSON.stringify({ query: query, variables: variables || {} }),
  });
  const body = JSON.parse(res.getContentText());
  if (body.errors || body.error_message) throw new Error('monday: ' + res.getContentText());
  return body.data;
}
function createItem(o) {
  const adds = [o.extended && '加長版（3:00）', o.chorus && '多人合唱', o.gift && '倒數禮物頁', o.community && '登上 Jingle 社群', o.rush === '急件' && '加急', o.public === '不公開' && '保密資訊流程', o.dateMode === 'flex' && '彈性交件折扣'].filter(Boolean);
  const v = {};
  v[COL.orderNo] = o.orderNo;
  v[COL.plan] = { label: PLANS[o.planKey].name };
  if (adds.length) v[COL.addons] = { labels: adds };
  if (o.chorus) v[COL.chorus] = String(o.chorus);
  v[COL.total] = String(o.total);
  v[COL.payType] = { label: o.payType };
  v[COL.tailStatus] = { label: o.payType === '訂金' ? '未收' : '不需（全額）' };
  if (o.beauty) v[COL.beauty] = { checked: 'true' };
  v[COL.wantDate] = { date: o.wantDate };
  v[COL.rush] = { label: o.rush };
  v[COL.dayType] = { label: o.dayType === '週末' ? '週末（＋1,500）' : '平日' };
  v[COL.name] = o.name;
  v[COL.phone] = { phone: String(o.phone).replace(/[^\d+]/g, ''), countryShortName: 'TW' };
  v[COL.email] = { email: o.email, text: o.email };
  v[COL.lineName] = o.lineName;
  if (o.ig) v[COL.ig] = o.ig;
  if (o.city) v[COL.city] = o.city;
  if (/^唱給/.test(o.forWho)) v[COL.forWho] = { label: o.forWho };
  if (o.songUrl) v[COL.song] = { url: o.songUrl, text: o.songTitle || '歌曲連結' };
  v[COL.skill] = { label: o.skill };
  if (o.worry) v[COL.worry] = { text: o.worry };
  if (o.story) v[COL.story] = { text: o.story };
  const note = [o.forWho && !/^唱給/.test(o.forWho) ? '唱給：' + o.forWho : '', o.songTitle ? '歌曲：' + o.songTitle : '', o.note || ''].filter(Boolean).join('\n');
  if (note) v[COL.note] = { text: note };
  if (o.source && o.source.length) v[COL.source] = { labels: o.source };
  v[COL.public] = { label: o.public };
  v[COL.status] = { label: '待排錄音' };
  v[COL.recDates] = o.recDates.join('、');
  if (o.occasion) v[COL.occasion] = o.occasion;

  const d = monday(
    'mutation ($b: ID!, $g: String!, $n: String!, $v: JSON!) { create_item(board_id: $b, group_id: $g, item_name: $n, column_values: $v, create_labels_if_missing: true) { id } }',
    { b: BOARD_ID, g: GROUP_ID, n: o.orderNo + ' ' + o.name, v: JSON.stringify(v) }
  );
  return d.create_item.id;
}
function addUpdate(itemId, text) {
  monday('mutation ($i: ID!, $t: String!) { create_update(item_id: $i, body: $t) { id } }', { i: itemId, t: text.replace(/\n/g, '<br>') });
}

/* ---------- 簽名存 Drive ---------- */
function saveSignature(o) {
  const folder = getFolder('JINGLE 封面人物｜訂單簽名');
  const bytes = Utilities.base64Decode(o.signature.split(',')[1]);
  const file = folder.createFile(Utilities.newBlob(bytes, 'image/png', o.orderNo + '_' + o.name + '_簽名.png'));
  return file.getUrl(); // 只有你看得到（不公開）
}
function getFolder(name) {
  const it = DriveApp.getFoldersByName(name);
  return it.hasNext() ? it.next() : DriveApp.createFolder(name);
}

/* ---------- 信件 ---------- */
function money(n) { return 'NT$' + Number(n).toLocaleString('en-US'); }
function orderText(o) {
  const adds = [o.extended && '加長版', o.chorus && '多人合唱 ' + o.chorus + ' 人', o.gift && '倒數禮物頁', o.community && '登上 JINGLE 社群', o.dayType === '週末' && '週末錄音'].filter(Boolean);
  return [
    '訂單編號：' + o.orderNo, '姓名：' + o.name, '電話：' + o.phone, 'Email：' + o.email, 'LINE 名稱：' + o.lineName,
    '方案：' + PLANS[o.planKey].name, '加購：' + (adds.length ? adds.join('、') : '無'),
    '唱給誰：' + o.forWho, '歌曲：' + (o.songTitle || '') + (o.songUrl ? '（' + o.songUrl + '）' : ''), '歌唱能力：' + o.skill,
    '錄音候選日（' + o.dayType + '）：' + o.recDates.join('、'),
    o.dateMode === 'flex' ? '交件：彈性交件 ' + (o.flexFrom || '') + ' ～ ' + o.wantDate + '（折 ' + FLEX.discount + '）' : '希望完成日期：' + o.wantDate + '（' + o.rush + (o.rushFee ? ' ＋' + o.rushFee : '') + '｜' + (o.occasion || '') + '）',
    o.public === '不公開' ? '作品不公開：＋保密資訊流程費 ' + PRIVATE_FEE : '',
    '付款方式：' + o.payType + (o.payType === '訂金' ? '（本次 ' + money(o.payNow) + '／尾款 ' + money(o.tail) + '）' : '（贈美肌救星）'),
    '訂單總額：' + money(o.total),
    o.worry ? '最擔心的問題：' + o.worry : '', o.story ? '故事：' + o.story : '', o.note ? '備註：' + o.note : '',
  ].filter(Boolean).join('\n');
}
/* ---------- HTML 信件（雜誌風格；所有客人輸入都先跳脫） ---------- */
const SITE = 'https://aguaistudios.github.io/jng/';
const SHORT_URL = 'http://bit.ly/jngcover';
const C_RED = '#a81e28', C_INK = '#1c1917', C_IVORY = '#faf7f2', C_PAPER = '#f1ece4', C_LINE = '#e3dcd1', C_MUTED = '#7d746b';
const SERIF = "'Noto Serif TC','Songti TC','PMingLiU',serif", SANS = "'Noto Sans TC','PingFang TC','Microsoft JhengHei',sans-serif";
function h(x) { return String(x == null ? '' : x).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
function addsList(o) { return [o.extended && '加長版', o.chorus && '多人合唱 ' + o.chorus + ' 人', o.gift && '倒數禮物頁', o.community && '登上 JINGLE 社群', o.dayType === '週末' && '週末錄音', o.public === '不公開' && '保密資訊流程'].filter(Boolean); }
function row(k, v) {
  return '<tr><td style="padding:11px 0;border-bottom:1px solid ' + C_LINE + ';font:500 13px/1.6 ' + SANS + ';color:' + C_MUTED + ';letter-spacing:.08em;width:96px;vertical-align:top">' + k +
    '</td><td style="padding:11px 0;border-bottom:1px solid ' + C_LINE + ';font:500 15px/1.6 ' + SANS + ';color:' + C_INK + '">' + v + '</td></tr>';
}
function money2(n) { return 'NT$' + Number(n).toLocaleString('en-US'); }
function shell(inner, preheader) {
  return '<!DOCTYPE html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width"></head>' +
    '<body style="margin:0;padding:0;background:' + C_PAPER + '">' +
    '<div style="display:none;max-height:0;overflow:hidden;opacity:0">' + h(preheader) + '</div>' +
    '<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:' + C_PAPER + '"><tr><td align="center" style="padding:28px 12px">' +
    '<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:560px;background:' + C_IVORY + '">' + inner +
    '<tr><td style="background:' + C_INK + ';padding:28px 24px;text-align:center">' +
    '<p style="margin:0;font:500 11px/1.8 ' + SANS + ';color:#9d948a;letter-spacing:.14em">JINGLE 封面人物｜見怪娛樂 × 阿怪總監<br>' +
    '<a href="' + SHORT_URL + '" style="color:#9d948a">bit.ly/jngcover</a></p></td></tr>' +
    '</table></td></tr></table></body></html>';
}
const NUMFONT = "'Helvetica Neue',Arial,'PingFang TC','Microsoft JhengHei',sans-serif";
function orderBadge(no) {
  return '<table role="presentation" cellpadding="0" cellspacing="0" align="center" style="margin:14px auto 0"><tr><td style="background:#fff;padding:8px 16px;font:700 15px/1 ' + NUMFONT + ';color:' + C_INK + ';letter-spacing:.04em">' +
    '<span style="font-weight:400;font-size:12px;color:' + C_MUTED + ';letter-spacing:.1em">訂單編號&nbsp;&nbsp;</span>' + h(no) + '</td></tr></table>';
}
function header(kicker, title, badge) {
  return '<tr><td style="background:' + C_RED + ';padding:30px 24px 26px;text-align:center">' +
    '<p style="margin:0 0 16px;font:800 30px/1 Georgia,\'Times New Roman\',serif;letter-spacing:.12em;color:#fff">JINGLE <span style="font-size:13px;letter-spacing:.3em;vertical-align:middle">COVER</span></p>' +
    '<p style="margin:0 0 6px;font:italic 400 13px/1 Georgia,serif;letter-spacing:.24em;color:#f3c9cc">' + kicker + '</p>' +
    '<p style="margin:0;font:800 24px/1.4 ' + SERIF + ';color:#fff;letter-spacing:.08em">' + title + '</p>' + (badge || '') + '</td></tr>';
}
function orderTable(o) {
  const adds = addsList(o);
  return '<table role="presentation" width="100%" cellpadding="0" cellspacing="0">' +
    row('方案', '<b>' + h(PLANS[o.planKey].name) + '</b>') +
    row('加購', adds.length ? h(adds.join('、')) : '無') +
    row('唱給誰', h(o.forWho)) +
    row('歌曲', h(o.songTitle || '') + (o.songUrl ? ' <a href="' + h(o.songUrl) + '" style="color:' + C_RED + '">連結</a>' : '')) +
    row('錄音候選日', h(o.dayType) + '｜' + h((o.recDates || []).join('、'))) +
    (o.dateMode === 'flex' ? row('交件', '彈性交件 ' + h(o.flexFrom) + ' ～ ' + h(o.wantDate)) :
      row('希望完成', h(o.wantDate) + '<span style="color:' + C_MUTED + ';font-size:13px">（' + h(o.rush) + (o.occasion ? '｜' + h(o.occasion) : '') + '）</span>')) +
    '</table>';
}
function priceBox(o) {
  const dep = o.payType === '訂金';
  return '<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin-top:22px;border:1px solid ' + C_INK + '">' +
    '<tr><td style="padding:16px 18px;font:500 13px/1.6 ' + SANS + ';color:' + C_MUTED + ';letter-spacing:.08em">訂單總額</td>' +
    '<td align="right" style="padding:16px 18px;font:800 24px/1 Georgia,serif;color:' + C_INK + '">' + money2(o.total) + '</td></tr>' +
    (dep
      ? '<tr><td colspan="2" style="padding:0 18px 16px;font:500 13px/1.8 ' + SANS + ';color:' + C_INK + '">' + (o.paid ? '已付訂金' : '本次付訂金') + ' <b style="color:' + C_RED + '">' + money2(o.payNow) + '</b>　｜　交件前付尾款 ' + money2(o.tail) + '</td></tr>'
      : '<tr><td colspan="2" style="padding:0 18px 16px;font:500 13px/1.8 ' + SANS + ';color:' + C_INK + '">' + (o.paid ? '已付清' : '一次付清') + ' <b style="color:' + C_RED + '">' + money2(o.payNow) + '</b>　｜　🎁 贈「美肌救星」</td></tr>') +
    '</table>';
}
function step(n, t, d) {
  return '<tr><td width="44" valign="top" style="padding:0 0 16px"><div style="width:30px;height:30px;border-radius:50%;background:' + C_RED + ';color:#fff;text-align:center;font:700 14px/30px Georgia,serif">' + n + '</div></td>' +
    '<td valign="top" style="padding:3px 0 16px"><p style="margin:0;font:700 15px/1.5 ' + SERIF + ';color:' + C_INK + '">' + t + '</p>' +
    '<p style="margin:2px 0 0;font:400 13px/1.7 ' + SANS + ';color:' + C_MUTED + '">' + d + '</p></td></tr>';
}
function btn(href, label, bg) {
  return '<table role="presentation" cellpadding="0" cellspacing="0" align="center" style="margin:8px auto 0"><tr><td style="background:' + bg + '">' +
    '<a href="' + href + '" style="display:inline-block;padding:15px 34px;font:700 15px/1 ' + SANS + ';color:#fff;text-decoration:none;letter-spacing:.14em">' + label + '</a></td></tr></table>';
}
function lineMsgUrl(o) {
  const t = '你好，我完成了 JINGLE 封面人物預約\n訂單編號：' + o.orderNo + '\n姓名：' + o.name + '\n想預約錄音拍攝時間';
  return 'https://line.me/R/oaMessage/' + encodeURIComponent(LINE_ID) + '/?' + encodeURIComponent(t);
}
function customerHtml(o) {
  const inner = header('Reservation Received', '你的封面，已經開始了') +
    '<tr><td style="padding:30px 28px 6px">' +
    '<p style="margin:0 0 14px;font:700 17px/1.7 ' + SERIF + ';color:' + C_INK + '">' + h(o.name) + '，你好：</p>' +
    '<p style="margin:0;font:400 15px/1.9 ' + SANS + ';color:#3a3430">謝謝你預約〈JINGLE 封面人物〉，' + (o.paid ? '付款已完成，你的預約正式成立。' : '我們已經收到你的訂單。') + '接下來，我們會為你安排<b style="color:' + C_INK + '">錄音拍攝時間</b>。</p>' +
    '<p style="margin:14px 0 0;font:500 13px/1.6 ' + NUMFONT + ';color:' + C_MUTED + ';letter-spacing:.04em">訂單編號&nbsp;&nbsp;<b style="color:' + C_INK + '">' + h(o.orderNo) + '</b></p>' +
    '</td></tr>' +
    '<tr><td style="padding:28px 28px 4px"><p style="margin:0 0 16px;font:italic 400 12px/1 Georgia,serif;letter-spacing:.24em;color:' + C_RED + '">NEXT STEPS</p>' +
    '<table role="presentation" width="100%" cellpadding="0" cellspacing="0">' +
    step(1, '錄音拍攝時間確認中', '我們已經收到你提交的錄音時間，將會與錄音室、錄音師協調確認，確認後將於 LINE 通知您。') +
    step(2, '確認已於 LINE 送出訂單編號', '為了確保能收到正確的時間通知，若付費完成後尚未加入 LINE，請點選下方按鈕加入，並送出我們幫你填寫好的訂單資訊。') +
    '</table>' + btn(lineMsgUrl(o), '加入 LINE，送出訂單資訊', '#06c755') + '</td></tr>' +
    '<tr><td style="padding:34px 28px 8px"><p style="margin:0 0 6px;font:italic 400 12px/1 Georgia,serif;letter-spacing:.24em;color:' + C_RED + '">YOUR ORDER</p>' +
    orderTable(o) + priceBox(o) + '</td></tr>' +
    '<tr><td style="padding:26px 28px 34px"><p style="margin:0;font:400 13px/1.9 ' + SANS + ';color:' + C_MUTED + '">有任何問題，直接回覆這封信，或在 LINE 留言給我們。</p>' +
    '<p style="margin:18px 0 0;text-align:right;font:500 13px/1 ' + SANS + ';color:' + C_INK + ';letter-spacing:.24em">— JINGLE 編輯部</p></td></tr>';
  return shell(inner, '已收到你的預約，接下來只需要在 LINE 預約錄音拍攝時間。');
}
function ownerHtml(o) {
  const url = 'https://aguai.monday.com/boards/' + BOARD_ID + '/pulses/' + o.itemId;
  const inner = header('New Order', o.paid ? '新訂單・已付款' : '新訂單', orderBadge(o.orderNo)) +
    '<tr><td style="padding:26px 28px 6px">' +
    '<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="border:1px solid ' + C_INK + '"><tr>' +
    '<td style="padding:16px 18px"><p style="margin:0;font:800 20px/1.4 ' + SERIF + ';color:' + C_INK + '">' + h(o.name) + '</p>' +
    '<p style="margin:4px 0 0;font:500 13px/1.6 ' + SANS + ';color:' + C_MUTED + '">' + h(PLANS[o.planKey].name) + '｜' + h(o.rush) + '</p></td>' +
    '<td align="right" style="padding:16px 18px"><p style="margin:0;font:800 22px/1 Georgia,serif;color:' + C_RED + '">' + money2(o.total) + '</p>' +
    '<p style="margin:6px 0 0;font:500 12px/1 ' + SANS + ';color:' + C_MUTED + '">' + h(o.payType) + (o.payType === '訂金' ? ' ' + money2(o.payNow) : '') + '</p></td></tr></table>' +
    btn(url, '在 monday 開啟訂單', C_INK) + '</td></tr>' +
    '<tr><td style="padding:22px 28px 6px"><p style="margin:0 0 6px;font:italic 400 12px/1 Georgia,serif;letter-spacing:.24em;color:' + C_RED + '">CONTACT</p>' +
    '<table role="presentation" width="100%" cellpadding="0" cellspacing="0">' +
    row('電話', '<a href="tel:' + h(o.phone) + '" style="color:' + C_INK + '">' + h(o.phone) + '</a>') +
    row('Email', '<a href="mailto:' + h(o.email) + '" style="color:' + C_INK + '">' + h(o.email) + '</a>') +
    (o.paid ? row('付款', '<b style="color:#0a8a3a">已付 ' + money2(o.paidAmt) + '</b><br><span style="font-size:12px;color:' + C_MUTED + '">藍新 ' + h(o.tradeNo) + '｜' + h(o.payTime) + '</span>') : '') +
    row('LINE', h(o.lineName)) + (o.ig ? row('IG', h(o.ig)) : '') + (o.city ? row('縣市', h(o.city)) : '') +
    '</table></td></tr>' +
    '<tr><td style="padding:22px 28px 6px"><p style="margin:0 0 6px;font:italic 400 12px/1 Georgia,serif;letter-spacing:.24em;color:' + C_RED + '">ORDER</p>' +
    orderTable(o) + '<table role="presentation" width="100%" cellpadding="0" cellspacing="0">' + row('歌唱能力', h(o.skill)) +
    (o.worry ? row('最擔心', h(o.worry)) : '') + (o.story ? row('故事', h(o.story).replace(/\n/g, '<br>')) : '') + (o.note ? row('備註', h(o.note).replace(/\n/g, '<br>')) : '') +
    row('從何得知', h((o.source || []).join('、') || '—')) + row('公開', h(o.public)) +
    (o.sigUrl ? row('簽名', '<a href="' + h(o.sigUrl) + '" style="color:' + C_RED + '">查看簽名檔</a>') : '') +
    '</table></td></tr><tr><td style="padding:10px 28px 30px"></td></tr>';
  return shell(inner, o.name + '｜' + PLANS[o.planKey].name + '｜' + money2(o.total));
}
function mailCustomer(o) {
  MailApp.sendEmail({
    to: o.email, name: 'JINGLE 封面人物', replyTo: prop('NOTIFY_EMAIL'),
    subject: '【JINGLE 封面人物】' + (o.paid ? '付款成功，預約完成' : '已收到你的預約') + '｜' + o.orderNo,
    body: o.name + ' 你好，\n\n謝謝你預約 JINGLE 封面人物，我們已經收到你的訂單。\n我們已經收到你提交的錄音時間，將會與錄音室、錄音師協調確認，確認後將於 LINE 通知您。\n若尚未加入官方 LINE，請點以下連結加入並送出訂單資訊：\n' + lineMsgUrl(o) + '\n\n' + orderText(o) + '\n\nJINGLE 編輯部',
    htmlBody: customerHtml(o),
  });
}
function mailOwner(o) {
  const to = prop('NOTIFY_EMAIL'); if (!to) return;
  MailApp.sendEmail({
    to: to, name: 'JINGLE 封面人物後台',
    subject: (o.paid ? '💳 已付款 ' : '🆕 新訂單 ') + o.orderNo + '｜' + o.name + '｜' + PLANS[o.planKey].name + '｜' + money(o.total),
    body: orderText(o) + '\n\nmonday：https://aguai.monday.com/boards/' + BOARD_ID + '/pulses/' + o.itemId + (o.sigUrl ? '\n簽名：' + o.sigUrl : ''),
    htmlBody: ownerHtml(o),
  });
}
/* 預覽：在 Apps Script 選 previewMail 執行，會用假資料寄兩封樣本信到 NOTIFY_EMAIL（不會建立 monday 訂單） */
function previewMail() {
  const o = { orderNo: 'JNG-10001', name: '王小明', phone: '0912345678', email: prop('NOTIFY_EMAIL'), lineName: '小明', ig: '@xiaoming', city: '台北市',
    planKey: 'story', forWho: '唱給家人', songTitle: '後來', songUrl: 'https://youtu.be/', skill: '還行普通', worry: '怕唱不好', story: '想唱給媽媽聽', note: '',
    extended: true, chorus: 0, gift: true, community: false, dayType: '平日', dateMode: 'date', wantDate: '2027-03-01', occasion: '生日', recDates: ['2027-01-12', '2027-01-14', '2027-01-19'], payType: '訂金', source: ['朋友推薦'], public: '可公開', itemId: '0', sigUrl: '' };
  const r = price(o); o.total = r.total; o.payNow = r.payNow; o.tail = r.tail; o.rush = rushLabel(o);
  mailCustomer(o); mailOwner(o);
}
// 去掉貼上時多出的空白、換行
function prop(k) { return String(PropertiesService.getScriptProperties().getProperty(k) || '').replace(/[\s\u200b\ufeff]/g, ''); }

/* ---------- 藍新設定檢查：選 checkNewebpay 執行，看「執行記錄」（不會顯示金鑰內容） ---------- */
function checkNewebpay() {
  const k = prop('NEWEBPAY_KEY'), iv = prop('NEWEBPAY_IV'), raw = PropertiesService.getScriptProperties();
  const rawK = raw.getProperty('NEWEBPAY_KEY') || '', rawIv = raw.getProperty('NEWEBPAY_IV') || '';
  console.log('模式 NEWEBPAY_MODE：' + (prop('NEWEBPAY_MODE') || '（空白＝未開啟）') + '　→ ' + gateway());
  console.log('商店代號：' + prop('NEWEBPAY_MERCHANT'));
  console.log('HashKey 長度：' + k.length + '（應為 32）' + (rawK.length !== k.length ? '｜原本含空白或換行，已自動去除' : ''));
  console.log('HashIV 長度：' + iv.length + '（應為 16）' + (rawIv.length !== iv.length ? '｜原本含空白或換行，已自動去除' : ''));
  console.log('測試價：' + (prop('NEWEBPAY_TEST_AMT') || '未設定'));
  console.log('回傳網址 EXEC_URL：' + execUrl());
  if (k.length === 16 && iv.length === 32) console.log('⚠️ HashKey 和 HashIV 看起來填反了');
}

/* ---------- 第一次設定時執行一次：授權＋測試 monday 連線 ---------- */
function setup() {
  const me = monday('{ me { name } boards(ids: [' + BOARD_ID + ']) { name } }');
  getFolder('JINGLE 封面人物｜訂單簽名');
  Logger.log('連線成功：' + me.me.name + '／' + me.boards[0].name + '；通知信箱：' + (prop('NOTIFY_EMAIL') || '（未設定）'));
}
