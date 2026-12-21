// ===== 網站設定（之後串接時只要改這裡）=====
window.JNG_CONFIG = {
  // YouTube Data API 金鑰（第 2 階段填入；空白時改用「貼上連結」模式）
  YT_API_KEY: "",

  // 官方 LINE
  LINE_URL: "https://bit.ly/linejingle",
  // 官方 LINE 帳號 ID（含 @，例如 "@jingle"）。填入後：手機會直接開啟 LINE 並自動帶入訂單內容；電腦版顯示可掃描的 QR Code
  LINE_ID: "@509jkwqg",

  // 後台（Google Apps Script）網址，第 4 階段填入
  // 藍新刷卡開啟後改成 true（按鈕會變成「確認並前往付款」）
  PAYMENT: false,
  BACKEND_URL: "https://script.google.com/macros/s/AKfycbw7_G6O-aNERqth3gcwOimQHzW31Lz_JqDyHuLCJbg8tgo0rtgMETC06jm5mme4eiA/exec",

  // 價格
  PLANS: {
    cover: { name: "封面人物", price: 15000, list: 26500, tail: 3000 },
    story: { name: "封面人物 ＋ 深度專訪", price: 29999, list: 42800, tail: 5000 },
  },
  ADDONS: {
    extended: { name: "加長版（3:00 完整音樂檔）", price: 6500 },
    chorus: { name: "多人合唱（每人）", price: 3500 },
    gift: { name: "倒數禮物頁", price: 2000 },
    community: { name: "登上 Jingle 社群", price: 3500 },
    weekend: { name: "週末錄音", price: 1500 },
  },
  // 急件：距離希望完成日的天數（45 天以上為正常件）
  NORMAL_DAYS: 45,
  RUSH: [
    { maxDays: 20, fee: 9000, label: "急件｜20 天內" },
    { maxDays: 44, fee: 5000, label: "急件｜21～44 天" },
  ],
};
