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
      o.orderNo = nextOrderNo();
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
/* ---------- HTML 信件（雜誌風格；所有客人輸入都先跳脫） ---------- */
const SITE = 'https://aguaistudios.github.io/jng/';
const C_RED = '#a81e28', C_INK = '#1c1917', C_IVORY = '#faf7f2', C_PAPER = '#f1ece4', C_LINE = '#e3dcd1', C_MUTED = '#7d746b';
const SERIF = "'Noto Serif TC','Songti TC','PMingLiU',serif", SANS = "'Noto Sans TC','PingFang TC','Microsoft JhengHei',sans-serif";
function h(x) { return String(x == null ? '' : x).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
function addsList(o) { return [o.extended && '加長版（3:00）', o.chorus && '多人合唱 ' + o.chorus + ' 人', o.gift && '倒數禮物頁', o.community && '登上 Jingle 社群', o.dayType === '週末' && '週末錄音'].filter(Boolean); }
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
    '<img src="' + SITE + 'images/aguai-logo-light.png" width="88" alt="見怪娛樂" style="display:block;margin:0 auto 12px;border:0">' +
    '<p style="margin:0;font:500 11px/1.8 ' + SANS + ';color:#9d948a;letter-spacing:.14em">JINGLE 封面人物｜見怪娛樂 × 阿怪總監<br>' +
    '<a href="' + SITE + '" style="color:#9d948a">aguaistudios.github.io/jng</a></p></td></tr>' +
    '</table></td></tr></table></body></html>';
}
function header(kicker, title) {
  return '<tr><td style="background:' + C_RED + ';padding:30px 24px 26px;text-align:center">' +
    '<img src="' + SITE + 'images/jingle-logo.png" width="150" alt="JINGLE COVER" style="display:block;margin:0 auto 18px;border:0">' +
    '<p style="margin:0 0 6px;font:italic 400 13px/1 Georgia,serif;letter-spacing:.24em;color:#f3c9cc">' + kicker + '</p>' +
    '<p style="margin:0;font:800 24px/1.4 ' + SERIF + ';color:#fff;letter-spacing:.08em">' + title + '</p></td></tr>';
}
function orderTable(o) {
  const adds = addsList(o);
  return '<table role="presentation" width="100%" cellpadding="0" cellspacing="0">' +
    row('方案', '<b>' + h(PLANS[o.planKey].name) + '</b>') +
    row('加購', adds.length ? h(adds.join('、')) : '無') +
    row('唱給誰', h(o.forWho)) +
    row('歌曲', h(o.songTitle || '') + (o.songUrl ? ' <a href="' + h(o.songUrl) + '" style="color:' + C_RED + '">連結</a>' : '')) +
    row('錄音日', h(o.dayType)) +
    row('希望完成', h(o.wantDate) + '<span style="color:' + C_MUTED + ';font-size:13px">（' + h(o.rush) + '）</span>') +
    '</table>';
}
function priceBox(o) {
  const dep = o.payType === '訂金';
  return '<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin-top:22px;border:1px solid ' + C_INK + '">' +
    '<tr><td style="padding:16px 18px;font:500 13px/1.6 ' + SANS + ';color:' + C_MUTED + ';letter-spacing:.08em">訂單總額</td>' +
    '<td align="right" style="padding:16px 18px;font:800 24px/1 Georgia,serif;color:' + C_INK + '">' + money2(o.total) + '</td></tr>' +
    (dep
      ? '<tr><td colspan="2" style="padding:0 18px 16px;font:500 13px/1.8 ' + SANS + ';color:' + C_INK + '">本次付訂金 <b style="color:' + C_RED + '">' + money2(o.payNow) + '</b>　｜　交件前付尾款 ' + money2(o.tail) + '</td></tr>'
      : '<tr><td colspan="2" style="padding:0 18px 16px;font:500 13px/1.8 ' + SANS + ';color:' + C_INK + '">一次付清 <b style="color:' + C_RED + '">' + money2(o.payNow) + '</b>　｜　🎁 贈「美肌救星」</td></tr>') +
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
function customerHtml(o) {
  const lineUrl = 'https://line.me/R/ti/p/' + encodeURIComponent(LINE_ID);
  const inner = header('Reservation Received', '你的封面，已經開始了') +
    '<tr><td style="padding:30px 28px 6px">' +
    '<p style="margin:0 0 14px;font:700 17px/1.7 ' + SERIF + ';color:' + C_INK + '">' + h(o.name) + '，你好：</p>' +
    '<p style="margin:0;font:400 15px/1.9 ' + SANS + ';color:#3a3430">謝謝你預約〈JINGLE 封面人物〉。我們已經收到你的訂單，接下來會一步一步陪你完成這一期屬於你的封面。</p>' +
    '</td></tr>' +
    '<tr><td style="padding:22px 28px 0" align="center"><table role="presentation" cellpadding="0" cellspacing="0" style="border-top:1px solid ' + C_INK + ';border-bottom:1px solid ' + C_INK + ';width:100%"><tr><td align="center" style="padding:16px 0">' +
    '<p style="margin:0;font:500 11px/1 ' + SANS + ';color:' + C_MUTED + ';letter-spacing:.3em">訂單編號</p>' +
    '<p style="margin:8px 0 0;font:700 26px/1 Georgia,serif;color:' + C_RED + ';letter-spacing:.1em">' + h(o.orderNo) + '</p></td></tr></table></td></tr>' +
    '<tr><td style="padding:28px 28px 4px"><p style="margin:0 0 16px;font:italic 400 12px/1 Georgia,serif;letter-spacing:.24em;color:' + C_RED + '">NEXT STEPS</p>' +
    '<table role="presentation" width="100%" cellpadding="0" cellspacing="0">' +
    step(1, '加入官方 LINE，確認錄音時段', '我們會在 LINE 與你聯繫，約定錄音日期。') +
    step(2, '完成付款', '確認時段後，我們會傳送付款連結；<b style="color:' + C_INK + '">完成付款才算預約成功</b>。') +
    step(3, '錄音與拍攝日', '依你的音域量身定 Key，製作人陪你一句一句唱好。') +
    '</table>' + btn(lineUrl, '加入官方 LINE　' + h(LINE_ID), '#06c755') + '</td></tr>' +
    '<tr><td style="padding:34px 28px 8px"><p style="margin:0 0 6px;font:italic 400 12px/1 Georgia,serif;letter-spacing:.24em;color:' + C_RED + '">YOUR ORDER</p>' +
    orderTable(o) + priceBox(o) + '</td></tr>' +
    '<tr><td style="padding:26px 28px 34px"><p style="margin:0;font:400 13px/1.9 ' + SANS + ';color:' + C_MUTED + '">有任何問題，直接回覆這封信，或在 LINE 留言給我們。</p>' +
    '<p style="margin:18px 0 0;text-align:right;font:500 13px/1 ' + SANS + ';color:' + C_INK + ';letter-spacing:.24em">— JINGLE 編輯部</p></td></tr>';
  return shell(inner, '已收到你的預約（' + o.orderNo + '），接下來我們會在 LINE 與你確認錄音時段。');
}
function ownerHtml(o) {
  const url = 'https://aguai.monday.com/boards/' + BOARD_ID + '/pulses/' + o.itemId;
  const inner = header('New Order', '新訂單 ' + h(o.orderNo)) +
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
    subject: '【JINGLE 封面人物】已收到你的預約｜' + o.orderNo,
    body: o.name + ' 你好，\n\n謝謝你預約 JINGLE 封面人物，我們已經收到你的訂單。\n接下來我們會透過官方 LINE（' + LINE_ID + '）和你確認錄音時段，並傳送付款連結；完成付款才算預約成功。\n\n' + orderText(o) + '\n\nJINGLE 編輯部',
    htmlBody: customerHtml(o),
  });
}
function mailOwner(o) {
  const to = prop('NOTIFY_EMAIL'); if (!to) return;
  MailApp.sendEmail({
    to: to, name: 'JINGLE 封面人物後台',
    subject: '🆕 新訂單 ' + o.orderNo + '｜' + o.name + '｜' + PLANS[o.planKey].name + '｜' + money(o.total),
    body: orderText(o) + '\n\nmonday：https://aguai.monday.com/boards/' + BOARD_ID + '/pulses/' + o.itemId + (o.sigUrl ? '\n簽名：' + o.sigUrl : ''),
    htmlBody: ownerHtml(o),
  });
}
/* 預覽：在 Apps Script 選 previewMail 執行，會用假資料寄兩封樣本信到 NOTIFY_EMAIL（不會建立 monday 訂單） */
function previewMail() {
  const o = { orderNo: 'JNG-10001', name: '王小明', phone: '0912345678', email: prop('NOTIFY_EMAIL'), lineName: '小明', ig: '@xiaoming', city: '台北市',
    planKey: 'story', forWho: '唱給家人', songTitle: '後來', songUrl: 'https://youtu.be/', skill: '還行普通', worry: '怕唱不好', story: '想唱給媽媽聽', note: '',
    extended: true, chorus: 0, gift: true, community: false, dayType: '平日', wantDate: '2027-03-01', payType: '訂金', source: ['朋友推薦'], public: '可公開', itemId: '0', sigUrl: '' };
  const r = price(o); o.total = r.total; o.payNow = r.payNow; o.tail = r.tail; o.rush = rushLabel(o.wantDate);
  mailCustomer(o); mailOwner(o);
}
function prop(k) { return PropertiesService.getScriptProperties().getProperty(k) || ''; }

/* ---------- 第一次設定時執行一次：授權＋測試 monday 連線 ---------- */
function setup() {
  const me = monday('{ me { name } boards(ids: [' + BOARD_ID + ']) { name } }');
  getFolder('JINGLE 封面人物｜訂單簽名');
  Logger.log('連線成功：' + me.me.name + '／' + me.boards[0].name + '；通知信箱：' + (prop('NOTIFY_EMAIL') || '（未設定）'));
}
