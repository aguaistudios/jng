/**
 * JINGLE 封面人物｜接單後台（Google Apps Script）
 * 網站送出訂單 → 檢查資料、重新計算金額 → 建立 monday 訂單 → 簽名存 Google Drive → 寄確認信給客人＋通知你
 *
 * 需要在「專案設定 → 指令碼屬性」新增：
 *   MONDAY_TOKEN   monday 個人 API Token（機密，只放這裡）
 *   NOTIFY_EMAIL   收新訂單通知的信箱，例如 info@aguaistudios.com
 */

const BOARD_ID = 18443973511;
const GROUP_ID = 'topics'; // 🆕 新訂單（待確認）
const LINE_ID = '@509jkwqg';

// 價格（要和網站 config.js 一致；後台以這裡為準重新計算）
const PLANS = {
  cover: { name: '封面人物', price: 15000, tail: 3000 },
  story: { name: '封面人物＋深度專訪', price: 29999, tail: 5000 },
};
const ADDON = { extended: 6500, chorus: 3500, gift: 2000, community: 3500, weekend: 1500 };

// monday 欄位 ID
const COL = {
  orderNo: 'text_mma0skt3', plan: 'color_mma079gf', addons: 'dropdown_mma09g6c', chorus: 'numeric_mma09v2c',
  total: 'numeric_mma0ra2g', payType: 'color_mma09ysn', tailStatus: 'color_mma09d62', beauty: 'boolean_mma0bgdh',
  wantDate: 'date_mma0j25m', rush: 'color_mma0hae1', dayType: 'color_mma02ds5', name: 'text_mma0qvbp',
  phone: 'phone_mma0fxx6', email: 'email_mma0b0p2', lineName: 'text_mma0sh5s', ig: 'text_mma0sd8v', city: 'text_mma0jmpj',
  forWho: 'color_mma0zgxx', song: 'link_mma0cate', skill: 'color_mma06q0e', worry: 'long_text_mma03hgy',
  story: 'long_text_mma0rma5', note: 'long_text_mma0a9nf', source: 'dropdown_mma0tndt', public: 'color_mma0jk1d',
  status: 'color_mma0kgdz',
};

/* ---------- 網站呼叫 ---------- */
function doPost(e) {
  try {
    const o = JSON.parse(e.postData.contents);
    if (o.website) return json({ ok: true }); // 機器人欄位（正常客人不會填）
    const err = validate(o);
    if (err) return json({ ok: false, error: err });

    const r = price(o);
    o.total = r.total; o.payNow = r.payNow; o.tail = r.tail; o.rush = rushLabel(o.wantDate);
    o.beauty = o.payType === '全額';

    const lock = LockService.getScriptLock(); lock.waitLock(20000);
    try {
      o.sigUrl = saveSignature(o);
      o.itemId = createItem(o);
      addUpdate(o.itemId, orderText(o) + (o.sigUrl ? '\n\n簽名：' + o.sigUrl : ''));
    } finally { lock.releaseLock(); }

    mailCustomer(o); mailOwner(o);
    return json({ ok: true, orderNo: o.orderNo, total: o.total, payNow: o.payNow, tail: o.tail });
  } catch (x) {
    console.error(x);
    return json({ ok: false, error: '系統忙碌，請稍後再試，或直接傳 LINE 給我們' });
  }
}
function doGet() { return json({ ok: true, service: 'JINGLE 封面人物後台' }); }
function json(x) { return ContentService.createTextOutput(JSON.stringify(x)).setMimeType(ContentService.MimeType.JSON); }

/* ---------- 檢查與計算 ---------- */
function validate(o) {
  const need = { name: '姓名', phone: '電話', email: 'Email', lineName: 'LINE 名稱', planKey: '方案', forWho: '唱給誰', skill: '歌唱能力', wantDate: '希望完成日期', public: '是否可公開' };
  const miss = Object.keys(need).filter((k) => !String(o[k] || '').trim()).map((k) => need[k]);
  if (miss.length) return '缺少：' + miss.join('、');
  if (!PLANS[o.planKey]) return '方案不正確';
  if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(o.email)) return 'Email 格式不正確';
  if (!o.signature || o.signature.indexOf('data:image/png;base64,') !== 0) return '缺少簽名';
  if (o.signature.length > 800000) return '簽名檔過大';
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
  const dep = o.payType === '訂金';
  return { total: t, payNow: dep ? t - p.tail : t, tail: dep ? p.tail : 0 };
}
function rushLabel(want) {
  const d = Math.ceil((new Date(want + 'T00:00:00+08:00') - new Date()) / 86400000);
  return d <= 20 ? '急件 20天內' : d <= 44 ? '急件 21～44天' : '正常件';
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
  const adds = [o.extended && '加長版（3:00）', o.chorus && '多人合唱', o.gift && '倒數禮物頁', o.community && '登上 Jingle 社群', o.rush !== '正常件' && '加急'].filter(Boolean);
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

  const d = monday(
    'mutation ($b: ID!, $g: String!, $n: String!, $v: JSON!) { create_item(board_id: $b, group_id: $g, item_name: $n, column_values: $v, create_labels_if_missing: true) { id } }',
    { b: BOARD_ID, g: GROUP_ID, n: o.orderNo + '｜' + o.name, v: JSON.stringify(v) }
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
  const adds = [o.extended && '加長版（3:00）', o.chorus && '多人合唱 ' + o.chorus + ' 人', o.gift && '倒數禮物頁', o.community && '登上 Jingle 社群', o.dayType === '週末' && '週末錄音'].filter(Boolean);
  return [
    '訂單編號：' + o.orderNo, '姓名：' + o.name, '電話：' + o.phone, 'Email：' + o.email, 'LINE 名稱：' + o.lineName,
    '方案：' + PLANS[o.planKey].name, '加購：' + (adds.length ? adds.join('、') : '無'),
    '唱給誰：' + o.forWho, '歌曲：' + (o.songTitle || '') + (o.songUrl ? '（' + o.songUrl + '）' : ''), '歌唱能力：' + o.skill,
    '希望錄音日：' + o.dayType, '希望完成日期：' + o.wantDate + '（' + o.rush + '）',
    '付款方式：' + o.payType + (o.payType === '訂金' ? '（本次 ' + money(o.payNow) + '／尾款 ' + money(o.tail) + '）' : '（贈美肌救星）'),
    '訂單總額：' + money(o.total),
    o.worry ? '最擔心的問題：' + o.worry : '', o.story ? '故事：' + o.story : '', o.note ? '備註：' + o.note : '',
  ].filter(Boolean).join('\n');
}
function mailCustomer(o) {
  MailApp.sendEmail({
    to: o.email, name: 'JINGLE 封面人物', replyTo: prop('NOTIFY_EMAIL'),
    subject: '【JINGLE 封面人物】已收到你的預約｜' + o.orderNo,
    body: o.name + ' 你好，\n\n謝謝你預約 JINGLE 封面人物，我們已經收到你的訂單。\n' +
      '接下來我們會透過官方 LINE（' + LINE_ID + '）和你確認錄音時段，並傳送付款連結；完成付款才算預約成功。\n\n' +
      '──────── 訂單內容 ────────\n' + orderText(o) + '\n\n有任何問題，直接回覆這封信或傳 LINE 給我們。\nJINGLE 編輯部',
  });
}
function mailOwner(o) {
  const to = prop('NOTIFY_EMAIL'); if (!to) return;
  MailApp.sendEmail({
    to: to, name: 'JINGLE 封面人物後台',
    subject: '🆕 新訂單 ' + o.orderNo + '｜' + o.name + '｜' + PLANS[o.planKey].name + '｜' + money(o.total),
    body: orderText(o) + '\n\nmonday：https://aguai.monday.com/boards/' + BOARD_ID + '/pulses/' + o.itemId + (o.sigUrl ? '\n簽名：' + o.sigUrl : ''),
  });
}
function prop(k) { return PropertiesService.getScriptProperties().getProperty(k) || ''; }

/* ---------- 第一次設定時執行一次：授權＋測試 monday 連線 ---------- */
function setup() {
  const me = monday('{ me { name } boards(ids: [' + BOARD_ID + ']) { name } }');
  getFolder('JINGLE 封面人物｜訂單簽名');
  Logger.log('連線成功：' + me.me.name + '／' + me.boards[0].name + '；通知信箱：' + (prop('NOTIFY_EMAIL') || '（未設定）'));
}
