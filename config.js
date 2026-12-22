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
  PAYMENT: true,
  BACKEND_URL: "https://script.google.com/macros/s/AKfycbw7_G6O-aNERqth3gcwOimQHzW31Lz_JqDyHuLCJbg8tgo0rtgMETC06jm5mme4eiA/exec",

  // 價格
  PLANS: {
    cover: { name: "封面人物", price: 15000, list: 26500, tail: 3000 },
    story: { name: "封面人物 ＋ 深度專訪", price: 29999, list: 42800, tail: 5000 },
  },
  ADDONS: {
    extended: { name: "加長版", price: 6500 },
    chorus: { name: "多人合唱（每人）", price: 3900 },
    gift: { name: "倒數禮物頁", price: 2000 },
    community: { name: "登上 JINGLE 社群", price: 3500 },
    weekend: { name: "週末錄音", price: 1500 },
  },
  // 作品不公開：保密資訊流程費
  PRIVATE_FEE: 6000,
  // 交件日期（距今天數）
  NORMAL_DAYS: 45,      // 45 天以上為正常件
  RUSH_MIN_DAYS: 30,    // 最快可選 30 天後
  RUSH_FEE_MIN: 4500,   // 44 天：＋4,500
  RUSH_FEE_MAX: 18000,  // 30 天：＋18,000（中間依天數等比例）
  SUGGEST_DAYS: 60,     // 建議 60 天以上
  // 彈性交件（無特定日子、選 3～6 個月後的某一週交件）
  FLEX: { fromMonths: 3, toMonths: 6, discount: 300 },
  // 錄音候選日：最早 15 天後，最晚為交件日前 7 天；必填 3 個，最多 5 個
  REC: { minDays: 15, beforeDue: 7, need: 3, max: 5 },
};
