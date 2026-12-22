{
  const C = window.JNG_CONFIG;
  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => [...el.querySelectorAll(s)];
  const money = (n) => (n < 0 ? "－NT$" : "NT$") + Math.abs(n).toLocaleString("en-US");
  const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const form = $("#orderForm");

  /* ========== 內容資料 ========== */
  const WORKS = [
    // note：一句話介紹客戶與這首歌的關係
    // vc：黑膠唱片顏色（依影片畫面色調）
    { id: "jng-018", name: "張力文", song: "查某囡仔", note: "謝謝我的偶像，讓我找到生活的力量。", vc: "#d9a531" },
    { id: "jng-016", name: "MILI", song: "我不需要每一個人都愛我", note: "離婚不代表你是失敗者。", vc: "#b3202a" },
    { id: "jng-004", name: "丁衣凡", song: "Forever Young", note: "當歌手，是年輕時的夢想；這首歌，讓夢回到當年。", vc: "#2f7a56" },
    { id: "jng-013", name: "高以恒", song: "普通朋友", note: "這首歌是我歌唱人生的啟蒙，謝謝陶喆！", vc: "#d8682a" },
    { id: "jng-001", name: "凱薩琳", song: "當你", note: "當了媽媽，喜歡唱歌的那顆心，一直都在。", vc: "#3d6fb0" },
  ];
  const QUOTES = [
    { name: "丁衣凡", song: "Forever Young", title: "完全就是我要的感覺！", text: "歌手一直是人生的夢想，雖然礙於現實無法實現，但謝謝見怪的服務，讓我夢回了當年，收到成品也覺得好精緻、好感動。" },
    { name: "凱薩琳", song: "當你", title: "快速又專業！大推！", text: "雖然已經當媽媽，但喜歡的事情還是存在心中，透過很短的時間和合理的價格，製作了專屬的作品，放在IG上就讓我覺得很滿足了！謝謝見怪與JINGLE！" },
    { name: "HENRY", song: "普通朋友", title: "想不到有這種效果！", text: "第一次嘗試這種專業的錄音體驗，蠻特別的，看到成果也覺得質感真的很好。很推薦給想要經營自媒體的朋友。" },
  ];
  const CHAPTERS = [
    ["Ⅰ", "選一首歌", "我們連結 YouTube 全曲庫，讓你任意選擇想要的歌曲，再告訴我們想唱給誰。編曲會貼近原曲，並依你的音域調整 Key。"],
    ["Ⅱ", "錄音室的兩小時", "老師在現場一句一句帶你唱，不需要很會唱，只要帶著想唱的心情來。"],
    ["Ⅲ", "拍下你的封面（同一天）", "錄音完成後，在攝影棚拍攝 9:16 直式封面影片。深度專訪方案，總監會像名人專訪一樣訪問你的故事。"],
    ["Ⅳ", "收到你的雜誌", "修音、後製、剪輯完成後，作品會寄到你的信箱。製作期 45 天起，實際交件日期以雙方協定為主。"],
  ];
  const FAQ = [
    ["我不太會唱歌，可以嗎？", "當然可以！我們的客人幾乎都是素人。錄音當天，老師會依你的音域調整 Key，現場一句一句帶你唱，後製也會專業修音。你只要帶著想唱的心情來就好。"],
    ["從下單到收到作品，需要多久？", "每件作品都用心製作，製作期 45 天起；30～44 天可選急件（依天數加收 NT$4,500～18,000），也可以選擇 3～5 個月的彈性交件現折 NT$300。有其他需求，請聯繫我們確認檔期。"],
    ["錄音當天要準備什麼？要錄多久？", "請先把副歌旋律和歌詞聽熟、唱熟（現場可以看歌詞）。因為要拍封面影片，建議特別打扮，穿明亮色系，避免全黑。錄音加拍攝約 2 小時，深度專訪方案約 2.5 小時。"],
    ["可以指定任何歌嗎？", "可以！只要作品不做商業用途，任何歌曲都能選。如果作品會用於商業用途（例如品牌宣傳、廣告、營利活動），請在下單前告訴我們。商業使用需要另外確認版權授權，我們會協助你評估。"],
    ["歌曲確認後還能換嗎？", "歌曲確認後即無法更換。如需更換，需額外支付重新開案費用。下單前，請先在表單上播放確認，是不是你想要的那首。"],
    ["可以改期或取消嗎？", "錄音日 14 天前可以申請改期一次。錄音日 14 天內取消，或當天未到且未通知，將收取 $3,800 的費用。詳細規範請見製作同意書。"],
    ["可以多人一起唱嗎？", "可以！每多一人加購 NT$3,900（含多一人錄音、錄音多 30 分鐘與演唱配置協助），適合情侶、家人、朋友一起登上封面。"],
    ["作品可以公開到社群嗎？", "作品是你的，你可以分享給任何人。請注意：翻唱歌曲公開在社群平台上，可能因版權偵測被靜音或限制。"],
    ["錄音室在哪裡？", "我們位於台北市捷運圓山站與民權西路站之間。錄音室採預約制，完成預約後會告知詳細地址。"],
    ["付款方式有哪些？可以分期嗎？", "以信用卡付款為主，可分期 3～6 期。"],
  ];

  $("#crate").innerHTML = WORKS.map((w, i) => `
    <div class="rec" data-i="${i}" style="--vc:${w.vc}">
      <div class="vinyl"><i></i></div>
      <div class="sleeve">
        <img class="poster" src="videos/${w.id}.jpg" alt="${esc(w.name)}" decoding="async">
        <video muted loop playsinline preload="none" data-src="videos/${w.id}.mp4"></video>
        <span class="sound" hidden>點一下開聲音</span>
      </div>
    </div>`).join("");
  $("#crateDots").innerHTML = WORKS.map((w, i) => `<button type="button" aria-label="${esc(w.name)}" data-dot="${i}"></button>`).join("");
  $("#quotes").innerHTML = QUOTES.map((q) => `
    <figure class="voice">
      <p class="voice-tag">客戶見證</p>
      <h3>${esc(q.title)}</h3>
      <blockquote>${esc(q.text)}</blockquote>
      <figcaption><span class="avatar" aria-hidden="true">${esc(q.name.slice(0, 1))}</span><span><b>${esc(q.name)}</b>封面人物客戶・翻唱《${esc(q.song)}》</span></figcaption>
    </figure>`).join("");
  $("#chapters").innerHTML = CHAPTERS.map(([n, t, d]) => `<li><span class="ch-n">${n}</span><h3>${t}</h3><p>${d}</p></li>`).join("");
  $("#faqList").innerHTML = FAQ.map(([q, a]) => `<details><summary>${esc(q)}</summary><p>${esc(a)}</p></details>`).join("");

  /* ========== 作品唱片架 ========== */
  const crate = $("#crate"), recs = $$(".rec", crate), N = recs.length;
  let cur = 0, crateSeen = false, crateNear = false;
  const vid = (r) => r.querySelector("video");
  recs.forEach((r) => {
    const v = vid(r), snd = r.querySelector(".sound");
    v.addEventListener("playing", () => { r.classList.add("ready"); snd.hidden = false; }, { once: true });
    v.addEventListener("error", () => v.remove(), { once: true });
  });
  // 影片只在需要時才下載：目前這張先載，播放後再預載左右兩張
  const load = (r, pre) => {
    const v = vid(r); if (!v || !v.isConnected) return v;
    if (!v.src) { v.preload = pre; v.src = v.dataset.src; }
    else if (pre === "auto" && v.preload !== "auto") v.preload = "auto";
    return v;
  };
  const neighbors = () => [recs[(cur + 1) % N], recs[(cur - 1 + N) % N]].forEach((r) => load(r, "metadata"));
  function setCrate(i) {
    cur = (i + N) % N;
    recs.forEach((r, k) => {
      let d = k - cur;
      if (d > N / 2) d -= N;
      if (d < -N / 2) d += N;
      const a = Math.abs(d), sg = Math.sign(d);
      r.style.transform = d === 0 ? "translateX(-14%) translateZ(60px)"
        : `translateX(${d * 62 - 14}%) translateZ(${-a * 200}px) rotateY(${-sg * 48}deg)`;
      r.style.opacity = a > 1 ? 0 : 1;
      r.style.zIndex = 10 - a;
      r.classList.toggle("on", d === 0);
      r.setAttribute("aria-hidden", a > 1);
      const v = d === 0 && crateNear ? load(r, "auto") : vid(r);
      if (v && v.isConnected && v.src) {
        if (d === 0 && crateSeen) { v.play().catch(() => {}); v.addEventListener("playing", neighbors, { once: true }); }
        else { v.pause(); v.muted = true; const s = r.querySelector(".sound"); if (s) s.textContent = "點一下開聲音"; }
      }
    });
    const w = WORKS[cur];
    $("#crateInfo").innerHTML = `<p class="ci-no">${String(cur + 1).padStart(2, "0")} / ${String(N).padStart(2, "0")}</p>
      <h3>${esc(w.name)}</h3><p class="ci-song">翻唱《${esc(w.song)}》</p><p class="ci-note">${esc(w.note)}</p>`;
    $$("[data-dot]").forEach((b, k) => b.classList.toggle("on", k === cur));
  }
  function toggleSound(r) {
    const v = vid(r); if (!v || !v.isConnected) return;
    v.muted = !v.muted;
    r.querySelector(".sound").textContent = v.muted ? "點一下開聲音" : "播放中";
    if (!v.muted) { v.currentTime = 0; v.play().catch(() => {}); }
  }
  let downX = null, swiped = false;
  crate.addEventListener("pointerdown", (e) => { downX = e.clientX; swiped = false; });
  crate.addEventListener("pointerup", (e) => {
    if (downX === null) return;
    const dx = e.clientX - downX; downX = null;
    if (Math.abs(dx) > 40) { swiped = true; setCrate(cur + (dx < 0 ? 1 : -1)); }
  });
  crate.addEventListener("click", (e) => {
    if (swiped) return;
    const r = e.target.closest(".rec"); if (!r) return;
    const k = +r.dataset.i;
    k === cur ? toggleSound(r) : setCrate(k);
  });
  crate.addEventListener("keydown", (e) => {
    if (e.key === "ArrowRight") { e.preventDefault(); setCrate(cur + 1); }
    if (e.key === "ArrowLeft") { e.preventDefault(); setCrate(cur - 1); }
  });
  $$("[data-crate]").forEach((b) => b.addEventListener("click", () => setCrate(cur + +b.dataset.crate)));
  // 02 滑動提示：客人第一次操作後收起
  { const h = $("#swipeHint"), off = () => h && h.classList.add("gone");
    crate.addEventListener("pointerdown", off, { once: true }); $$("[data-crate]").forEach((b) => b.addEventListener("click", off, { once: true })); }
  $$("[data-dot]").forEach((b) => b.addEventListener("click", () => setCrate(+b.dataset.dot)));
  // 快滑到作品區前就先開始下載第一支
  new IntersectionObserver((ents, io) => ents.forEach((e) => {
    if (!e.isIntersecting) return;
    crateNear = true; load(recs[cur], "auto"); io.disconnect();
  }), { rootMargin: "1200px 0px" }).observe(crate);
  const crateIO = new IntersectionObserver((ents) => ents.forEach((e) => {
    crateSeen = e.isIntersecting;
    const v = crateSeen ? load(recs[cur], "auto") : vid(recs[cur]);
    if (v && v.isConnected && v.src) {
      if (crateSeen) { v.play().catch(() => {}); v.addEventListener("playing", neighbors, { once: true }); } else v.pause();
    }
  }), { threshold: 0.4 });
  crateIO.observe(crate);
  setCrate(0);

  /* ========== 手機底部按鈕 ========== */
  // 右下角「直接購買」一直顯示（下單頁、方案頁打開時會被蓋住）

  /* ========== 下單通道 ========== */
  const flow = $("#flow"), TOTAL_STEPS = 5;
  let step = 1;
  let draftTried = false;
  const openFlow = (plan, msg) => {
    if (!draftTried) { draftTried = true; restoreDraft(msg); }
    if (plan) $$("input[name=plan]").find((r) => r.value === plan).checked = true;
    flow.hidden = false; document.body.style.overflow = "hidden";
    update(); goStep();
  };
  /* ===== 追蹤（像素埋點）=====
     有 data-track 的元素被點擊時送出事件。之後裝好 Meta Pixel（fbq）、GA4（gtag）
     或 GTM（dataLayer）就會自動收到，不需要再改這裡。 */
  const track = (name, params = {}) => {
    try {
      (window.dataLayer = window.dataLayer || []).push({ event: name, ...params });
      if (window.fbq) window.fbq("trackCustom", name, params);
      if (window.gtag) window.gtag("event", name, params);
    } catch (e) {}
  };
  window.jngTrack = track;
  document.addEventListener("click", (e) => {
    const t = e.target.closest("[data-track]");
    if (t) track(t.dataset.track, t.dataset.trackPlan ? { plan: t.dataset.trackPlan } : {});
  });

  /* 方案卡：拆禮包看「你會得到」 */
  $$("[data-gift]").forEach((b) => b.addEventListener("click", () => {
    const open = b.getAttribute("aria-expanded") !== "true";
    b.setAttribute("aria-expanded", open);
    b.nextElementSibling.classList.toggle("open", open);
    b.querySelector(".gift-t b").textContent = open ? "你會得到這些" : "打開看看，你會得到什麼";
    const sm = b.querySelector(".gift-t small");
    sm.textContent = sm.textContent.replace(open ? "點一下拆開" : "點一下收合", open ? "點一下收合" : "點一下拆開");
    if (!open) return;
    b.classList.remove("pop"); void b.offsetWidth; b.classList.add("pop");
    const burst = b.querySelector(".gift-burst"); burst.innerHTML = "";
    for (let i = 0; i < 14; i++) {
      const sp = document.createElement("i"), a = (i / 14) * Math.PI * 2, d = 38 + Math.random() * 30;
      sp.style.setProperty("--x", `${Math.cos(a) * d}px`); sp.style.setProperty("--y", `${Math.sin(a) * d - 10}px`);
      sp.style.setProperty("--c", ["#a81e28", "#d7aa5f", "#e0525b", "#f0cf8e"][i % 4]);
      sp.style.animationDelay = `${Math.random() * 80}ms`;
      burst.appendChild(sp);
    }
    b.nextElementSibling.querySelectorAll(".gg, .get-incl, .get-plus-h").forEach((g, k) => g.style.setProperty("--k", k));
  }));

  /* 方案詳細頁 */
  const pp = $("#planPage");
  const openPlanPage = (k) => {
    $("#ppBody").replaceChildren($(`#tpl-${k}`).content.cloneNode(true));
    const sid = { cover: "jng-001", story: "jng-018" }[k], w = sid && WORKS.find((x) => x.id === sid);
    if (w) $("#ppBody .pv-head").insertAdjacentHTML("afterend", `<figure class="pv-video">
      <p class="pv-vk">▶ 範例影片｜${k === "story" ? "封面人物＋深度專訪" : "封面人物"}</p>
      <video src="videos/${sid}.mp4" poster="videos/${sid}.jpg" controls playsinline preload="metadata"></video>
      <figcaption>${esc(w.name)} 翻唱《${esc(w.song)}》・實際作品依你的歌曲與故事製作</figcaption></figure>`);
    $("#ppTag").textContent = { cover: "方案 A", story: "方案 B", compare: "A／B" }[k];
    pp.hidden = false; document.body.style.overflow = "hidden"; $("#ppScroll").scrollTop = 0;
  };
  const closePlanPage = () => { $$("#ppBody video").forEach((v) => v.pause()); pp.hidden = true; document.body.style.overflow = ""; };
  document.addEventListener("click", (e) => {
    const b = e.target.closest("[data-plan-page]");
    if (b) { openPlanPage(b.dataset.planPage); return; }
    if (e.target.closest("[data-pp-close]")) closePlanPage();
    const o = e.target.closest("#planPage [data-open-order]");
    if (o) { closePlanPage(); openFlow(o.dataset.openOrder); }
  });
  document.addEventListener("keydown", (e) => { if (e.key === "Escape" && !pp.hidden) closePlanPage(); });
  const closeFlow = () => { flow.hidden = true; document.body.style.overflow = ""; };
  $$("[data-open-order]").forEach((b) => b.addEventListener("click", () => openFlow(b.dataset.openOrder)));
  $("#flowClose").addEventListener("click", closeFlow);

  // 一頁式：所有區塊同時顯示，送出時一次檢查
  // 方案 → 歌曲 → 加購 → 日期 → 價格 ｜（價格 OK 後）→ 個人資料 → 同意書簽名
  const ORDER = [1, 2, 3, 4, 5, 6, 7], PRE = [1, 2, 3, 4, 5];
  let gateOpen = false;
  function goStep() {
    step = 5;
    $$(".step").forEach((s) => (s.hidden = s.hasAttribute("data-gated") && !gateOpen));
    $("#gate").hidden = gateOpen;
    $("#prevBtn").hidden = true;
    $("#nextBtn").textContent = gateOpen ? (C.PAYMENT ? "確認並前往付款" : "確認送出訂單") : "價格 OK，下一步填寫資料";
    $("#flowErr").hidden = true;
    renderReceipt(); renderAdjust(); requestAnimationFrame(() => { sizeCanvas(); restoreSig(); });
    flowProgress();
  }
  // 進度：依捲動位置顯示目前在第幾區
  function flowProgress() {
    const secs = ORDER.map((k) => $(`.step[data-step="${k}"]`)).filter((el) => !el.hidden), top = form.getBoundingClientRect().top + 120;
    let cur = 1; secs.forEach((el, i) => { if (el.getBoundingClientRect().top <= top) cur = i + 1; });
    const max = form.scrollHeight - form.clientHeight, pct = max > 0 ? form.scrollTop / max : 0;
    $("#flowCount").textContent = `${cur} / 7`;
    $("#flowBar").style.width = Math.max(4, pct * 100) + "%";
  }
  form.addEventListener("scroll", () => requestAnimationFrame(flowProgress), { passive: true });
  let errTarget = null;
  $("#flowErr").addEventListener("click", () => errTarget?.scrollIntoView({ behavior: "smooth", block: "center" }));
  $("#prevBtn").addEventListener("click", closeFlow);
  function validateAll(list = ORDER) {
    const labels = []; let el = null;
    for (const n of list) {
      const r = validateStep(n);
      if (r.msg) { labels.push(r.msg.replace(/^請完成：/, "")); el = el || r.el; }
    }
    return labels.length ? { msg: `請完成：${labels.join("、")}`, el } : {};
  }
  function showErr(bad) {
    const err = $("#flowErr");
    err.hidden = false; err.textContent = "⚠ " + bad.msg; errTarget = bad.el;
    err.classList.remove("shake"); void err.offsetWidth; err.classList.add("shake");
    bad.el?.scrollIntoView({ behavior: "smooth", block: "center" });
  }
  function openGate(scroll) {
    gateOpen = true; goStep(); saveSoon();
    if (scroll) requestAnimationFrame(() => $('.step[data-step="6"]').scrollIntoView({ behavior: "smooth", block: "start" }));
  }
  function next() {
    if (!gateOpen) {
      const bad = validateAll(PRE);
      if (bad.msg) return showErr(bad);
      jngTrack("price_ok", { plan: calc().planKey, value: calc().total });
      return openGate(true);
    }
    const bad = validateAll();
    if (bad.msg) return showErr(bad);
    saveDraft(); submit();
  }
  $("#nextBtn").addEventListener("click", next);
  $("#gateBtn").addEventListener("click", next);

  /* ========== 草稿暫存（付款失敗、頁面跳掉、重新整理都不會不見） ========== */
  const DRAFT_KEY = "jngDraft", DRAFT_DAYS = 14;
  const SKIP = new Set(["website", "agreeContract", "agreeNoRefund"]);
  let draftT, restoring = false;
  function saveDraft() {
    if (restoring || !draftTried) return;
    try {
      const f = {};
      for (const el of form.elements) {
        if (!el.name || SKIP.has(el.name) || el.type === "button") continue;
        if (el.type === "radio") { if (el.checked) f[el.name] = el.value; }
        else if (el.type === "checkbox") { (f[el.name] = f[el.name] || []); if (el.checked) f[el.name].push(el.value); }
        else f[el.name] = el.value;
      }
      localStorage.setItem(DRAFT_KEY, JSON.stringify({ t: Date.now(), f, recDates, gate: gateOpen, sig: hasInk ? cv.toDataURL("image/png") : "", agreed: form.agreeContract.checked }));
    } catch (e) {}
  }
  function saveSoon() { clearTimeout(draftT); draftT = setTimeout(saveDraft, 400); }
  function loadDraft() {
    try {
      const d = JSON.parse(localStorage.getItem(DRAFT_KEY) || "null");
      if (!d || Date.now() - d.t > DRAFT_DAYS * 864e5) return null;
      return d;
    } catch (e) { return null; }
  }
  function clearDraft() { try { localStorage.removeItem(DRAFT_KEY); } catch (e) {} }
  let pendingSig = "";
  function restoreDraft(msg) {
    const d = loadDraft(); if (!d) return false;
    restoring = true;
    for (const el of form.elements) {
      if (!el.name || SKIP.has(el.name) || !(el.name in d.f)) continue;
      const v = d.f[el.name];
      if (el.type === "radio") el.checked = el.value === v;
      else if (el.type === "checkbox") el.checked = Array.isArray(v) && v.includes(el.value);
      else el.value = v;
    }
    recDates = Array.isArray(d.recDates) ? d.recDates : [];
    const m = /[?&]v=([\w-]{11})/.exec(form.songUrl.value || "");
    if (m) pickSong(m[1], form.songTitle.value);
    if (d.agreed) { form.agreeContract.disabled = false; form.agreeContract.checked = true; }
    pendingSig = d.sig || "";
    if (d.gate) gateOpen = true;
    restoring = false;
    $("#draftMsg").textContent = msg || `已為你還原上次填寫的資料（${new Date(d.t).toLocaleString("zh-TW", { month: "numeric", day: "numeric", hour: "2-digit", minute: "2-digit" })}）`;
    $("#draftBar").hidden = false;
    return true;
  }
  function restoreSig() {
    if (!pendingSig) return;
    const img = new Image(), r = cv.getBoundingClientRect();
    img.onload = () => { ctx.drawImage(img, 0, 0, r.width, r.height); hasInk = true; };
    img.src = pendingSig; pendingSig = "";
  }
  $("#draftClear").addEventListener("click", () => {
    if (!confirm("確定要清除已填寫的內容，重新開始嗎？")) return;
    clearDraft(); location.reload();
  });
  form.addEventListener("input", saveSoon);
  form.addEventListener("change", saveSoon);

  /* ========== 選歌 ========== */
  const q = $("#songQuery"), results = $("#songResults"), picked = $("#songPicked"), searchBox = $(".song-search");
  const ytId = (s) => (String(s).match(/(?:youtu\.be\/|v=|shorts\/|embed\/)([\w-]{11})/) || [])[1];
  const decode = (s) => { const t = document.createElement("textarea"); t.innerHTML = s; return t.value; };
  let timer, activeIdx = -1, items = [];
  $("#songHint").textContent = C.YT_API_KEY ? "輸入後會自動搜尋，選好可以直接播放確認" : "請貼上 YouTube 影片連結，選好可以直接播放確認";

  async function fetchTitle(id) {
    const url = "https://www.youtube.com/watch?v=" + id;
    try {
      if (C.YT_API_KEY) {
        const d = await (await fetch(`https://www.googleapis.com/youtube/v3/videos?part=snippet&id=${id}&key=${C.YT_API_KEY}`)).json();
        return d.items?.[0]?.snippet?.title || "";
      }
      const d = await (await fetch("https://www.youtube.com/oembed?format=json&url=" + encodeURIComponent(url))).json();
      return d.title || "";
    } catch { return ""; }
  }
  function pickSong(id, title) {
    const url = "https://www.youtube.com/watch?v=" + id;
    form.songUrl.value = url;
    form.songTitle.value = title || "";
    results.hidden = true; q.value = ""; searchBox.hidden = true; picked.hidden = false;
    picked.innerHTML = `<iframe class="yt" src="https://www.youtube.com/embed/${id}" title="試聽" referrerpolicy="strict-origin-when-cross-origin" allow="encrypted-media; picture-in-picture" allowfullscreen></iframe>
      <div class="song-meta"><span class="song-ok">已選擇</span><b id="songName">${esc(title || "讀取歌名中…")}</b>
        <span class="song-acts"><a href="${url}" target="_blank" rel="noopener">播放不了？到 YouTube 確認</a><button type="button" class="linklike" id="songChange">換一首</button></span></div>`;
    $("#songChange").addEventListener("click", () => {
      picked.hidden = true; picked.innerHTML = ""; form.songUrl.value = ""; form.songTitle.value = ""; searchBox.hidden = false; q.focus();
    });
    if (!title) fetchTitle(id).then((t) => {
      if (form.songUrl.value !== url) return;
      form.songTitle.value = t;
      const n = $("#songName"); if (n) n.textContent = t || "已收到影片連結（歌名會由我們確認）";
    });
    clearInvalid($("#songField"));
  }
  function renderResults(list) {
    items = list; activeIdx = -1;
    results.innerHTML = list.length ? list.map((it, i) => `<li data-i="${i}"><img src="${esc(it.thumb)}" alt="" loading="lazy"><div>${esc(it.title)}<small>${esc(it.channel)}</small></div></li>`).join("")
      : `<li>找不到結果，換個關鍵字，或直接貼上 YouTube 連結</li>`;
    results.hidden = false;
  }
  async function search(term) {
    try {
      const url = `https://www.googleapis.com/youtube/v3/search?part=snippet&type=video&videoEmbeddable=true&maxResults=6&regionCode=TW&q=${encodeURIComponent(term)}&key=${C.YT_API_KEY}`;
      const d = await (await fetch(url)).json();
      if (d.error) throw d.error;
      renderResults((d.items || []).map((it) => ({ id: it.id.videoId, title: decode(it.snippet.title), channel: decode(it.snippet.channelTitle), thumb: it.snippet.thumbnails.medium.url })));
    } catch { results.innerHTML = `<li>搜尋暫時無法使用，請直接貼上 YouTube 影片連結</li>`; results.hidden = false; }
  }
  q.addEventListener("input", () => {
    const v = q.value.trim(); clearTimeout(timer);
    const id = ytId(v); if (id) return pickSong(id, "");
    if (v.length < 2) { results.hidden = true; return; }
    if (!C.YT_API_KEY) {
      results.innerHTML = `<li><a href="https://www.youtube.com/results?search_query=${encodeURIComponent(v)}" target="_blank" rel="noopener">到 YouTube 搜尋「${esc(v)}」，複製影片連結後貼回這裡 ↗</a></li>`;
      results.hidden = false; return;
    }
    timer = setTimeout(() => search(v), 600);
  });
  results.addEventListener("click", (e) => { const li = e.target.closest("li[data-i]"); if (li) { const it = items[+li.dataset.i]; pickSong(it.id, it.title); } });
  q.addEventListener("keydown", (e) => {
    const lis = $$("li[data-i]", results); if (!lis.length || results.hidden) return;
    if (e.key === "ArrowDown" || e.key === "ArrowUp") {
      e.preventDefault(); activeIdx = (activeIdx + (e.key === "ArrowDown" ? 1 : -1) + lis.length) % lis.length;
      lis.forEach((l, i) => l.classList.toggle("active", i === activeIdx));
    } else if (e.key === "Enter" && activeIdx >= 0) { e.preventDefault(); lis[activeIdx].click(); }
  });
  document.addEventListener("click", (e) => { if (!e.target.closest(".song-search")) results.hidden = true; });

  /* ========== 合唱人數 ========== */
  $$("[data-step-btn]").forEach((b) => b.addEventListener("click", () => {
    form.chorus.value = Math.max(1, Math.min(6, (+form.chorus.value || 0) + +b.dataset.stepBtn)); update();
  }));

  /* ========== 日期與急件 ========== */
  const today = new Date(); today.setHours(0, 0, 0, 0);
  const ymd = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
  const parseD = (v) => { const [y, m, d] = v.split("-").map(Number); return new Date(y, m - 1, d); };
  const addDays = (n) => { const d = new Date(today); d.setDate(d.getDate() + n); return d; };
  const addMonths = (n) => { const d = new Date(today); d.setMonth(d.getMonth() + n); return d; };
  const WD = "日一二三四五六";
  const fmtD = (v) => { const d = parseD(v); return `${d.getMonth() + 1}/${d.getDate()}（${WD[d.getDay()]}）`; };
  const dayDiff = (d) => Math.round((d - today) / 86400000);
  // 急件費：44 天 ＋4,500 → 30 天 ＋18,000，依天數等比例（取整到百位）
  function rushFee(days) {
    if (days >= C.NORMAL_DAYS || days < C.RUSH_MIN_DAYS) return 0;
    const top = C.NORMAL_DAYS - 1, k = (top - days) / (top - C.RUSH_MIN_DAYS);
    return Math.round((C.RUSH_FEE_MIN + k * (C.RUSH_FEE_MAX - C.RUSH_FEE_MIN)) / 100) * 100;
  }
  // 小日曆：single＝交件日；multi＝錄音候選日
  function makeCal(el, opt) {
    let y = today.getFullYear(), m = today.getMonth();
    const api = {
      render() {
        const { min, max } = opt.range();
        if (min && new Date(y, m + 1, 0) < min) { y = min.getFullYear(); m = min.getMonth(); }
        const first = new Date(y, m, 1), n = new Date(y, m + 1, 0).getDate(), sel = opt.selected();
        const atStart = !min || (y === min.getFullYear() && m === min.getMonth()) || new Date(y, m, 1) <= today;
        const atEnd = max && y === max.getFullYear() && m === max.getMonth();
        let cells = "";
        for (let i = 0; i < first.getDay(); i++) cells += "<span></span>";
        for (let d = 1; d <= n; d++) {
          const dt = new Date(y, m, d), v = ymd(dt), cls = opt.cls(dt);
          cells += `<button type="button" class="${cls}${sel.includes(v) ? " sel" : ""}" data-d="${v}" ${cls === "off" ? "disabled" : ""}>${d}</button>`;
        }
        el.innerHTML = `<div class="cal-head"><button type="button" data-cal="-1" aria-label="上個月" ${atStart ? "disabled" : ""}>‹</button>
            <b>${y} 年 ${m + 1} 月</b><button type="button" data-cal="1" aria-label="下個月" ${atEnd ? "disabled" : ""}>›</button></div>
          <div class="cal-grid">${[...WD].map((w) => `<i>${w}</i>`).join("")}${cells}</div>${opt.foot ? opt.foot() : ""}`;
      },
      jump(d) { y = d.getFullYear(); m = d.getMonth(); },
    };
    el.addEventListener("click", (e) => {
      const nav = e.target.closest("[data-cal]");
      if (nav) { m += +nav.dataset.cal; if (m < 0) { m = 11; y--; } if (m > 11) { m = 0; y++; } api.render(); return; }
      const b = e.target.closest("button[data-d]"); if (!b || b.disabled) return;
      opt.pick(b.dataset.d); clearInvalid(el); $("#flowErr").hidden = true; update();
    });
    return api;
  }
  const calEl = $("#cal"), recEl = $("#recCal");
  const wantCal = makeCal(calEl, {
    range: () => ({ min: addDays(C.RUSH_MIN_DAYS) }),
    selected: () => [form.wantDate.value].filter(Boolean),
    cls: (dt) => { const d = dayDiff(dt); return d < C.RUSH_MIN_DAYS ? "off" : d < C.NORMAL_DAYS ? "rush" : "ok"; },
    pick: (v) => { form.wantDate.value = v; },
    foot: () => `<p class="cal-sel">${form.wantDate.value ? `已選擇：${form.wantDate.value.replace(/-/g, " / ")}（週${WD[parseD(form.wantDate.value).getDay()]}）` : "請點選日期"}</p>`,
  });
  wantCal.jump(addDays(C.SUGGEST_DAYS));
  let recDates = [];
  // 錄音可選區間：最早 15 天後；最晚＝交件日（彈性交件取區間起點）前 7 天
  function recRange() {
    const due = form.dateMode.value === "flex" ? (form.flexWeek.value ? parseD(form.flexWeek.value) : null) : form.wantDate.value ? parseD(form.wantDate.value) : null;
    if (!due) return { min: null, max: null };
    const max = new Date(due); max.setDate(max.getDate() - C.REC.beforeDue);
    return { min: addDays(C.REC.minDays), max };
  }
  const recOk = (dt) => {
    const { min, max } = recRange(); if (!min || dt < min || dt > max) return false;
    const we = dt.getDay() === 0 || dt.getDay() === 6;
    return form.dayType.value === "週末" ? we : !we;
  };
  function recNeed() { // 區間內可選日不足 3 天時，最少需求跟著降低
    const { min, max } = recRange(); if (!min) return C.REC.need;
    let n = 0; for (let d = new Date(min); d <= max && n < C.REC.need; d.setDate(d.getDate() + 1)) if (recOk(d)) n++;
    return Math.max(1, n);
  }
  const recCal = makeCal(recEl, {
    range: recRange,
    selected: () => recDates,
    cls: (dt) => (recOk(dt) ? "ok" : "off"),
    pick: (v) => {
      if (recDates.includes(v)) recDates = recDates.filter((x) => x !== v);
      else if (recDates.length < C.REC.max) recDates = [...recDates, v].sort();
    },
  });
  $("#recPicked").addEventListener("click", (e) => { const x = e.target.closest("[data-rm]"); if (!x) return; recDates = recDates.filter((v) => v !== x.dataset.rm); update(); });
  $("#toFlex").addEventListener("click", () => { $$("input[name=dateMode]").find((x) => x.value === "flex").checked = true; update(); $("#flexBox").scrollIntoView({ block: "center", behavior: "smooth" }); });
  // 彈性交件：列出 3～6 個月後的每一週（週一～週日）
  const weekEnd = (v) => { const d = parseD(v); d.setDate(d.getDate() + 6); return d; };
  const fmtMD = (d) => `${d.getMonth() + 1}/${d.getDate()}`;
  function renderWeeks() {
    const start = addMonths(C.FLEX.fromMonths), end = addMonths(C.FLEX.toMonths);
    start.setDate(start.getDate() + ((8 - start.getDay()) % 7)); // 下一個週一
    let html = "", lastM = -1;
    for (const d = new Date(start); d <= end; d.setDate(d.getDate() + 7)) {
      const v = ymd(d), e = weekEnd(v);
      if (d.getMonth() !== lastM) { lastM = d.getMonth(); html += `<p class="wk-m">${d.getFullYear()} 年 ${d.getMonth() + 1} 月</p>`; }
      html += `<button type="button" class="wk${form.flexWeek.value === v ? " sel" : ""}" data-wk="${v}">${fmtMD(d)}～${fmtMD(e)}</button>`;
    }
    $("#weekList").innerHTML = html;
    const v = form.flexWeek.value;
    $("#weekSel").innerHTML = v ? `已選擇：<b>${ymd(parseD(v)).replace(/-/g, "/")} ～ ${ymd(weekEnd(v)).replace(/-/g, "/")}</b> 這一週交件` : "";
  }
  $("#weekList").addEventListener("click", (e) => {
    const b = e.target.closest("[data-wk]"); if (!b) return;
    form.flexWeek.value = b.dataset.wk; clearInvalid($("#weekList")); $("#flowErr").hidden = true; update();
  });
  function dateUpdate() {
    const mode = form.dateMode.value;
    $("#dateBox").hidden = mode !== "date";
    const fb = $("#flexBox"); fb.hidden = mode !== "flex";
    if (mode === "flex") renderWeeks();
    $("#occasionOtherF").hidden = form.occasion.value !== "其他";
    $("#flexOffer").hidden = !(mode === "date" && form.occasion.value === "無特定需求");
    // 交件日變動後，移除超出區間的錄音日
    recDates = recDates.filter((v) => recOk(parseD(v)));
    const { min } = recRange();
    recEl.hidden = !min;
    const need = recNeed();
    $("#recHint").textContent = min ? `可選 ${ymd(min).replace(/-/g, "/")} ～ ${ymd(recRange().max).replace(/-/g, "/")} 的${form.dayType.value}。必選 ${need} 個，可再多選 ${C.REC.max - need} 個備用日。` : "先選好交件時間，這裡才會出現可選日期。";
    $("#recPicked").innerHTML = recDates.map((v, i) => `<span class="rp">${i < need ? "候選" : "備用"} ${i + 1}｜${fmtD(v)}<button type="button" data-rm="${v}" aria-label="移除">✕</button></span>`).join("")
      + (min && recDates.length < need ? `<span class="rp-left">還要選 ${need - recDates.length} 個</span>` : "")
      + (min && recDates.length >= need && recDates.length < C.REC.max ? `<span class="rp-more">✓ 必選已完成！還可以再選 ${C.REC.max - recDates.length} 個備用日，選越多越快排到你</span>` : "");
    wantCal.render(); if (min) recCal.render();
    checkRush();
  }
  function checkRush() {
    const box = $("#rushBox");
    if (form.dateMode.value !== "date" || !form.wantDate.value) { box.hidden = true; return; }
    const days = dayDiff(parseD(form.wantDate.value)), fee = rushFee(days);
    box.hidden = false;
    if (!fee) { box.className = "rush ok"; box.textContent = `正常件（距今 ${days} 天）`; return; }
    box.className = "rush warn";
    box.innerHTML = `<b>急件</b>（距今 ${days} 天），急件費 <b>＋${fee.toLocaleString()}</b><br><small>選 ${C.NORMAL_DAYS} 天以後即為正常件，不需急件費。</small>`;
  }

  /* ========== 金額 ========== */
  function calc() {
    const planKey = (form.querySelector("input[name=plan]:checked") || {}).value;
    const plan = C.PLANS[planKey], lines = [];
    let total = 0;
    const add = (n, p) => { lines.push([n, p]); total += p; };
    if (plan) add(plan.name, plan.price);
    if (form.extended.checked) add("加長版", C.ADDONS.extended.price);
    const ch = form.chorusOn.checked ? Math.max(1, +form.chorus.value || 1) : 0;
    if (ch) add(`多人合唱 × ${ch} 人`, ch * C.ADDONS.chorus.price);
    if (form.gift.checked) add("倒數禮物頁", C.ADDONS.gift.price);
    if (form.community.checked) add("登上 JINGLE 社群", C.ADDONS.community.price);
    if (form.dayType.value === "週末") add("週末錄音", C.ADDONS.weekend.price);
    if (form.public.value === "不公開") add("保密資訊流程費（作品不公開）", C.PRIVATE_FEE);
    if (form.dateMode.value === "date" && form.wantDate.value) { const d = dayDiff(parseD(form.wantDate.value)), f = rushFee(d); if (f) add(`急件費（距今 ${d} 天）`, f); }
    if (form.dateMode.value === "flex") add("彈性交件折扣", -C.FLEX.discount);
    const isDeposit = form.payType.value === "deposit", tail = plan ? plan.tail : 0;
    return { plan, planKey, lines, total, isDeposit, tail, deposit: total - tail };
  }
  function update() {
    const r = calc();
    $("#storyField").hidden = r.planKey !== "story";
    $("#forWhoOtherF").hidden = form.forWho.value !== "其他";
    const on = form.chorusOn.checked;
    $("#chorusExtra").hidden = !on;
    if (on && !(+form.chorus.value)) form.chorus.value = 1;
    if (!on) form.chorus.value = 0;
    $("#depositEm").textContent = r.plan ? `訂金 ${money(r.deposit)}，尾款 ${money(r.tail)}` : "";
    dateUpdate();
    $("#totalLabel").textContent = r.isDeposit && r.plan ? `訂單總額 ${money(r.total)}｜本次付訂金` : "訂單總額";
    $("#totalNow").textContent = money(r.isDeposit && r.plan ? r.deposit : r.total);
    if (lastTotal && r.total !== lastTotal) {
      const d = r.total - lastTotal, el = $("#delta");
      el.textContent = (d > 0 ? "＋" : "－") + Math.abs(d).toLocaleString("en-US");
      el.className = "delta show " + (d > 0 ? "inc" : "dec");
      clearTimeout(deltaT); deltaT = setTimeout(() => (el.className = "delta"), 1800);
    }
    lastTotal = r.total;
    $("#flowDetail").innerHTML = r.lines.length ? r.lines.map(([n, p]) => `<div><span>${esc(n)}</span><span>${money(p)}</span></div>`).join("")
      + (r.isDeposit ? `<div class="sub"><span>本次付訂金／錄音當天付尾款</span><span>${money(r.deposit)}／${money(r.tail)}</span></div>` : `<div class="sub"><span>美肌救星（一次付清贈送）</span><span>$0</span></div>`)
 : "<div><span>尚未選擇方案</span></div>";
    if (step === 5) { renderReceipt(); renderAdjust(); }
    saveSoon();
  }
  let lastTotal = null, deltaT;

  /* ========== 步驟 5：調整項目＋加購推薦 ========== */
  const ADJ = [
    { k: "extended", name: "加長版", price: () => C.ADDONS.extended.price, pitch: "把整首歌完整留下來：歌曲延長，錄音時間多 30 分鐘。" },
    { k: "chorusOn", name: "多人合唱", price: () => C.ADDONS.chorus.price, unit: "／人", pitch: "和重要的人一起入鏡：多一人錄音、錄音多 30 分鐘，還有演唱配置協助。" },
    { k: "gift", name: "倒數禮物頁", price: () => C.ADDONS.gift.price, pitch: "送禮更有儀式感：專屬連結，時間到才能打開。" },
    { k: "community", name: "登上 JINGLE 社群", price: () => C.ADDONS.community.price, pitch: "與喜愛的藝人一起登上 IG 版面吧！置頂 Reels 頁面 10 日。" },
  ];
  function renderAdjust() {
    if (!$("#adjust")) return;
    const r = calc(), on = ADJ.filter((a) => form[a.k].checked), off = ADJ.filter((a) => !form[a.k].checked);
    const plans = Object.entries(C.PLANS).map(([k, p]) => `<button type="button" class="adj-plan${r.planKey === k ? " on" : ""}" data-adj-plan="${k}"><b>${esc(p.name)}</b><span>${money(p.price)}</span></button>`).join("");
    const chosen = on.map((a) => `<div class="adj-row"><span><b>${a.name}</b>${a.k === "chorusOn" ? `<span class="adj-step"><button type="button" data-adj-ch="-1" aria-label="減少">−</button><em>${form.chorus.value} 人</em><button type="button" data-adj-ch="1" aria-label="增加">＋</button></span>` : ""}</span>
      <span class="adj-r">${money(a.k === "chorusOn" ? a.price() * (+form.chorus.value || 1) : a.price())}<button type="button" class="linklike" data-adj-toggle="${a.k}">移除</button></span></div>`).join("");
    const upsell = [
      ...(r.planKey === "cover" ? [`<div class="up up-plan"><p class="up-tag">升級推薦</p><b>升級為「封面人物＋深度專訪」</b><p>像名人專訪一樣，由總監深度訪談與拍攝，說出你的故事。</p><button type="button" class="up-add" data-adj-plan="story">＋ 升級　${money(C.PLANS.story.price - C.PLANS.cover.price)}</button></div>`] : []),
      ...off.map((a) => `<div class="up"><p class="up-tag">加購推薦</p><b>${a.name}</b><p>${a.pitch}</p><button type="button" class="up-add" data-adj-toggle="${a.k}">＋ 加入　${money(a.price())}${a.unit || ""}</button></div>`),
    ].join("");
    // 只推薦還沒選的；全部都選了就不顯示（不和上方重複）
    $("#adjust").hidden = !upsell;
    $("#adjust").innerHTML = upsell ? `<p class="adj-k">Last chance｜最後追加</p>
      <h3 class="adj-h">付款前，還想讓封面更完整嗎？</h3>
      <p class="adj-lead">以下是你<b>還沒加選</b>的項目，點一下就加入，上方金額即時更新；加入後可在「追加項目」取消。</p>
      <div class="ups">${upsell}</div>` : "";
  }
  $("#adjust")?.addEventListener("click", (e) => {
    const p = e.target.closest("[data-adj-plan]"), t = e.target.closest("[data-adj-toggle]"), c = e.target.closest("[data-adj-ch]");
    if (p) $$("input[name=plan]").find((x) => x.value === p.dataset.adjPlan).checked = true;
    else if (t) form[t.dataset.adjToggle].checked = !form[t.dataset.adjToggle].checked;
    else if (c) form.chorus.value = Math.max(1, Math.min(6, (+form.chorus.value || 1) + +c.dataset.adjCh));
    else return;
    update();
  });
  form.addEventListener("change", (e) => { update(); clearInvalid(e.target); $("#flowErr").hidden = true; });
  form.addEventListener("input", (e) => { clearInvalid(e.target); $("#flowErr").hidden = true; });
  update();

  function renderReceipt() {
    const r = calc(), fd = new FormData(form);
    const rows = [
      ...r.lines.map(([n, p]) => [n, money(p)]),
      ...(r.isDeposit ? [] : [["美肌救星（一次付清贈送）", "$0"]]),
      ["歌曲", fd.get("songTitle") || (fd.get("songUrl") ? "已選擇（YouTube 連結）" : "—")],
      ["唱給誰", (fd.get("forWho") === "其他" ? `其他：${fd.get("forWhoOther")}` : fd.get("forWho")) || "—"],
      ["交件", fd.get("dateMode") === "flex" ? (fd.get("flexWeek") ? `彈性交件（${fd.get("flexWeek")} ～ ${ymd(weekEnd(fd.get("flexWeek")))} 這週）` : "彈性交件（尚未選週次）") : fd.get("wantDate") ? `${fd.get("wantDate")}（${fd.get("occasion") === "其他" ? fd.get("occasionOther") : fd.get("occasion") || "—"}）` : "—"],
      ["錄音候選日", recDates.length ? `${fd.get("dayType")}｜${recDates.map(fmtD).join("、")}` : "—"],
      ["付款方式", r.isDeposit ? `訂金 ${money(r.deposit)}，錄音當天付尾款 ${money(r.tail)}` : "一次付清（可分 3～6 期）"],
    ];
    $("#receipt").innerHTML = rows.map(([a, b]) => `<div class="r"><span>${esc(a)}</span><span>${esc(b)}</span></div>`).join("")
      + `<div class="r tot"><span>訂單總額</span><span>${money(r.total)}</span></div>`;
  }

  /* ========== 驗證 ========== */
  const LABEL = { plan: "方案", forWho: "唱給誰", skill: "歌唱程度", public: "作品是否公開", dayType: "平日或週末", payType: "付款方式", dateMode: "收件時間" };
  function mark(el, msg) {
    const box = el.closest(".f, .check") || el;
    box.classList.add("need-f");
    if (!box.querySelector(":scope > .need-msg") && !(box.nextElementSibling?.classList.contains("need-msg"))) {
      const p = document.createElement("p"); p.className = "need-msg"; p.textContent = msg;
      box.matches(".f, .check") ? box.append(p) : box.after(p);
    }
    return { el: box, msg };
  }
  function clearInvalid(el) {
    if (!el?.closest) return;
    el.classList.remove("invalid");
    el.closest(".chips,.opts")?.classList.remove("invalid-group");
    el.closest(".check")?.classList.remove("invalid");
    const box = el.closest(".need-f") || el.closest(".chips,.opts");
    if (box) { box.classList.remove("need-f"); box.querySelector(":scope > .need-msg")?.remove(); if (box.nextElementSibling?.classList.contains("need-msg")) box.nextElementSibling.remove(); }
  }
  function needRadio(name) {
    if (form.querySelector(`input[name=${name}]:checked`)) return null;
    const g = form.querySelector(`input[name=${name}]`).closest(".chips,.opts"); g.classList.add("invalid-group");
    return Object.assign(mark(g, `請選擇${LABEL[name]}`), { label: LABEL[name] });
  }
  function needText(el, label, test = (v) => v.trim()) {
    if (test(el.value)) return null; el.classList.add("invalid");
    return Object.assign(mark(el, el.value.trim() ? `${label}格式不正確` : `請填寫${label}`), { label });
  }
  function validateStep(n) {
    const bad = [];
    const push = (x) => x && bad.push(x);
    const flag = (el, label, msg) => { el.classList.add("invalid"); push(Object.assign(mark(el, msg), { label })); };
    if (n === 1) push(needRadio("plan"));
    if (n === 2) {
      push(needRadio("forWho"));
      if (form.forWho.value === "其他") push(needText(form.forWhoOther, "想唱給誰"));
      if (!form.songUrl.value) flag($("#songField"), "歌曲", "請選擇歌曲（貼上 YouTube 連結）");
      push(needRadio("skill"));
      if (calc().planKey === "story") push(needText(form.story, "歌曲的淵源"));
    }
    if (n === 6) {
      push(needText(form.elements.name, "姓名")); push(needText(form.phone, "電話"));
      push(needText(form.email, "Email", (v) => /^\S+@\S+\.\S+$/.test(v)));
      push(needText(form.lineName, "LINE 名稱")); push(needText(form.city, "居住縣市"));
      push(needRadio("public"));
    }
    if (n === 4) {
      push(needRadio("dateMode"));
      if (form.dateMode.value === "flex" && !form.flexWeek.value) flag($("#weekList"), "交件週次", "請選擇希望交件的週次");
      if (form.dateMode.value === "date") {
        if (!form.wantDate.value) flag(calEl, "希望完成日期", "請在日曆上點選希望完成日期");
        push(needText(form.occasion, "是否為特別的日子"));
        if (form.occasion.value === "其他") push(needText(form.occasionOther, "特別的日子"));
      }
      push(needRadio("dayType"));
      if (recRange().min && recDates.length < recNeed()) flag(recEl, "錄音日期", `請再選 ${recNeed() - recDates.length} 個可以錄音的日期`);
    }
    if (n === 5) push(needRadio("payType"));
    if (n === 7) {
      if (!form.agreeContract.checked) flag(form.agreeContract.closest(".check"), "製作同意書", "請先閱讀製作同意書並同意");
      if (!form.agreeNoRefund.checked) flag(form.agreeNoRefund.closest(".check"), "不退款同意", "請勾選同意");
      if (!hasInk) flag(cv, "簽名", "請在框內簽名");
    }
    return bad.length ? { msg: `請完成：${bad.map((x) => x.label).join("、")}`, el: bad[0].el } : {};
  }

  /* ========== 同意書 ========== */
  function renderContract(txt) {
    const lines = txt.split("\n").map((l) => l.trim());
    let html = "", titles = 0, open = false, item = false, list = false;
    const closeList = () => { if (list) { html += "</ul>"; list = false; } };
    const closeItem = () => { closeList(); if (item) { html += "</div></div>"; item = false; } };
    const closeSec = () => { closeItem(); if (open) { html += "</section>"; open = false; } };
    for (const l of lines) {
      if (!l) continue;
      if (titles < 3) {
        html += titles === 0 ? `<div class="c-cover"><p class="c-brand">${esc(l)}</p>` : titles === 1 ? `<h3 class="c-title">${esc(l)}</h3>` : `<p class="c-note">${esc(l)}</p></div>`;
        titles++; continue;
      }
      const sec = l.match(/^【(.+)】$/) || l.match(/^([一二三四五六七八九十]+)、(.+?)[：:]?$/);
      if (sec) {
        closeSec();
        const label = sec[2] ? `<span class="c-no">${sec[1]}</span>${esc(sec[2])}` : esc(sec[1]);
        html += `<section class="c-sec"><h4>${label}</h4>`; open = true; continue;
      }
      if (l.startsWith("◎")) { closeSec(); html += `<div class="c-end">${esc(l.replace(/^◎\s*/, ""))}</div>`; continue; }
      if (l.startsWith("*")) { if (!list) { html += "<ul>"; list = true; } html += `<li>${esc(l.replace(/^\*\s*/, ""))}</li>`; continue; }
      const num = l.match(/^(\d+)\.\s*(.*)$/);
      if (num) { closeItem(); html += `<div class="c-item"><span class="c-n">${num[1]}</span><div><p>${esc(num[2])}</p>`; item = true; continue; }
      closeList();
      html += `<p class="c-p">${esc(l)}</p>`;
    }
    closeSec();
    return html;
  }
  const cModal = $("#contractModal"), cBody = $("#contractBody"), agreeBtn = $("#agreeBtn");
  cBody.innerHTML = renderContract(window.JNG_CONTRACT || "");
  const atBottom = () => {
    const max = cBody.scrollHeight - cBody.clientHeight;
    const pct = max > 0 ? Math.min(100, Math.round((cBody.scrollTop / max) * 100)) : 100;
    $("#cBar").style.width = pct + "%"; $("#cPct").textContent = pct + "%";
    if (cBody.scrollTop + cBody.clientHeight >= cBody.scrollHeight - 12) { agreeBtn.disabled = false; $("#scrollHint").textContent = "已閱讀完畢"; }
  };
  cBody.addEventListener("scroll", atBottom, { passive: true });
  const openModal = (m) => (m.hidden = false);
  const closeModal = (m) => (m.hidden = true);
  $$("[data-open-contract]").forEach((b) => b.addEventListener("click", () => { openModal(cModal); requestAnimationFrame(atBottom); }));
  $$("[data-close]").forEach((b) => b.addEventListener("click", () => closeModal(b.closest(".modal"))));
  /* 05：藝人集錦（靜音自動循環，提早開始播；被擋自動播放時顯示大播放鍵；可開聲音） */
  {
    const v = $("#hlReel"), b = $("#hlSnd"), big = $("#hlBig");
    if (v) {
      const go = () => v.play().then(() => { big.hidden = true; }).catch(() => { big.hidden = false; });
      new IntersectionObserver((es) => { es[0].isIntersecting ? go() : v.pause(); }, { rootMargin: "1600px 0px" }).observe(v);
      big.addEventListener("click", () => { v.muted = false; b.textContent = "🔇 關聲音"; go(); });
      b.addEventListener("click", () => {
        const on = v.muted; v.muted = !on;
        if (on) { v.currentTime = 0; go(); }
        b.textContent = on ? "🔇 關聲音" : "🔊 開聲音";
      });
    }
  }
  /* 06：藝人翻唱作品牆（YouTube） */
  const ARTIST_WORKS = [
    { yt: "4p15Qq8IjjU", v: "aw-xinhuakai", artist: "李千娜", song: "心花開" },
    { yt: "6ct1yIUXeqM", v: "aw-123", artist: "鬼鬼", song: "123木頭人" },
    { yt: "7Vd63rSddxg", v: "aw-sunshine", artist: "曾沛慈", song: "今天陽光就是特別耀眼特別和諧" },
    { yt: "mFX77K06k1s", v: "aw-liar", artist: "梁文音", song: "你是說謊的人" },
    { yt: "xthuGeIPEyE", v: "aw-friend", artist: "孫協志", song: "友情歲月" },
    { yt: "yj24KMMMcPQ", v: "aw-leave", artist: "陶晶瑩", song: "離開我" },
    { yt: "QR0jtJNXiyA", v: "aw-ifcan", artist: "王淨", song: "如果可以" },
  ];
  // v：站內影片檔名（videos/v.mp4）。有檔案就用自己的播放器，不經過 YouTube。
  const awCard = (w) => `<button type="button" class="aw" data-yt="${w.yt}"${w.v ? ` data-v="${w.v}"` : ""} data-yt-title="${esc(w.artist)}｜${esc(w.song)}" data-track="artist_work_play">
      <span class="aw-img"><img src="${w.v ? `videos/${w.v}.jpg` : `https://i.ytimg.com/vi/${w.yt}/hqdefault.jpg`}" alt="${esc(w.artist)}《${esc(w.song)}》" loading="lazy" decoding="async"><i class="aw-play" aria-hidden="true">▶</i></span>
      <b>${esc(w.artist)}</b><small>${esc(w.song)}</small></button>`;
  // 內容放兩份，做無縫循環滑動；第二份對輔助工具隱藏
  {
    const set = ARTIST_WORKS.map(awCard).join(""), dup = set.replaceAll('type="button"', 'type="button" tabindex="-1"');
    $("#artistBelt").innerHTML = `<div class="rr-set" aria-hidden="true">${dup}</div><div class="rr-set">${set}</div><div class="rr-set" aria-hidden="true">${dup}</div>`;
  }
  // 自動慢慢滑動；手指或滑鼠操作時暫停，放開 2 秒後繼續。可以自由左右滑。
  {
    const tr = $("#artistTrack"); let hold = 0, last = 0, acc = 0, inView = false, cur = null;
    const pause = () => { hold = Date.now() + 2000; };
    ["pointerdown", "touchstart", "wheel", "focusin"].forEach((ev) => tr.addEventListener(ev, pause, { passive: true }));
    tr.addEventListener("mouseenter", () => { hold = Infinity; });
    tr.addEventListener("mouseleave", () => { hold = 0; });
    new IntersectionObserver((es) => { inView = es[0].isIntersecting; }).observe(tr);
    // 三份內容：永遠停在中間那份附近，往左往右都能一直滑
    const W = () => tr.scrollWidth / 3;
    const wrap = () => {
      const w = W();
      if (tr.scrollLeft < w * 0.5) { stopCard(); tr.scrollLeft += w; }
      else if (tr.scrollLeft >= w * 1.5) { stopCard(); tr.scrollLeft -= w; }
    };
    tr.addEventListener("scroll", wrap, { passive: true });
    requestAnimationFrame(() => { tr.scrollLeft = W(); });
    const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
    const step = (t) => {
      const dt = last ? t - last : 0; last = t;
      if (!reduce && inView && !cur && Date.now() > hold) {
        acc += dt * 0.035;
        if (acc >= 1) { const n = Math.floor(acc); acc -= n; tr.scrollLeft += n; }
      }
      requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
    // 點卡片：停止滑動，直接在卡片上播放（有聲音）；再點一下暫停／繼續；播完自動恢復滑動
    function stopCard() {
      if (!cur) return;
      const v = cur.querySelector("video"); if (v) { v.pause(); v.remove(); }
      cur.classList.remove("on", "paused"); cur = null; hold = Date.now() + 1500;
    }
    tr.addEventListener("click", (e) => {
      const c = e.target.closest(".aw[data-v]"); if (!c) return;
      if (c === cur) {
        const v = c.querySelector("video");
        if (v.paused) { v.play(); c.classList.remove("paused"); } else { v.pause(); c.classList.add("paused"); }
        return;
      }
      stopCard();
      recs.forEach((r) => { const v = vid(r); if (v && v.isConnected) v.pause(); });
      const hl = $("#hlReel"); if (hl && !hl.muted) { hl.muted = true; $("#hlSnd").textContent = "🔊 開聲音"; }
      const v = document.createElement("video");
      Object.assign(v, { src: `videos/${c.dataset.v}.mp4`, poster: `videos/${c.dataset.v}.jpg`, playsInline: true, preload: "auto" });
      v.setAttribute("playsinline", "");
      v.addEventListener("timeupdate", () => c.style.setProperty("--p", v.duration ? v.currentTime / v.duration : 0));
      v.addEventListener("ended", stopCard);
      c.querySelector(".aw-img").appendChild(v);
      c.classList.add("on"); cur = c;
      v.play().catch(() => { c.classList.add("paused"); });
      // 把正在播的卡片移到畫面中間
      const r = c.getBoundingClientRect(), tb = tr.getBoundingClientRect();
      tr.scrollBy({ left: r.left + r.width / 2 - (tb.left + tb.width / 2), behavior: "smooth" });
    });
    new IntersectionObserver((es) => { if (!es[0].isIntersecting) stopCard(); }).observe(tr);
  }

  /* 方案範例影片 */
  const SAMPLES = { "jng-001": "封面人物", "jng-018": "封面人物＋深度專訪" };
  const sv = $("#sampleVideo");
  function openSample(id) {
    const w = WORKS.find((x) => x.id === id);
    $("#sampleTitle").textContent = `範例影片｜${SAMPLES[id]}`;
    $("#sampleNote").textContent = `此為範例影片：${w.name} 翻唱《${w.song}》。實際作品依你的歌曲與故事製作。`;
    sv.poster = `videos/${id}.jpg`; sv.src = `videos/${id}.mp4`;
    recs.forEach((r) => { const v = vid(r); if (v && v.isConnected) v.pause(); });
    openModal($("#sampleModal")); sv.play().catch(() => {});
  }
  $$("[data-sample]").forEach((el) => {
    el.addEventListener("click", () => openSample(el.dataset.sample));
    el.addEventListener("keydown", (e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); openSample(el.dataset.sample); } });
  });
  $("#sampleModal [data-close]").addEventListener("click", () => { sv.pause(); sv.removeAttribute("src"); sv.load(); });

  let giftTimer;
  const giftTarget = new Date(Date.now() + ((2 * 24 + 14) * 3600 + 37 * 60 + 8) * 1000);
  const tickGift = () => {
    const ms = Math.max(0, giftTarget - Date.now()), t = Math.floor(ms / 1000);
    const parts = [[Math.floor(t / 86400), "天"], [Math.floor(t / 3600) % 24, "時"], [Math.floor(t / 60) % 60, "分"], [t % 60, "秒"]];
    $("#giftCount").innerHTML = parts.map(([n, u]) => `<span><b>${String(n).padStart(2, "0")}</b>${u}</span>`).join("");
  };
  $("#giftDate").textContent = `${giftTarget.getFullYear()}.${String(giftTarget.getMonth() + 1).padStart(2, "0")}.${String(giftTarget.getDate()).padStart(2, "0")} 解鎖`;
  $$("[data-open-gift]").forEach((b) => b.addEventListener("click", () => {
    tickGift(); clearInterval(giftTimer); giftTimer = setInterval(tickGift, 1000); openModal($("#giftModal"));
  }));
  $("#giftModal [data-close]").addEventListener("click", () => clearInterval(giftTimer));

  agreeBtn.addEventListener("click", () => {
    const cb = form.agreeContract; cb.disabled = false; cb.checked = true;
    $("#agreeLabel").textContent = "我已閱讀並同意製作同意書";
    clearInvalid(cb); closeModal(cModal);
  });

  /* ========== 簽名 ========== */
  const cv = $("#sig"), ctx = cv.getContext("2d");
  let drawing = false, hasInk = false;
  function sizeCanvas() {
    const r = cv.getBoundingClientRect(); if (!r.width) return;
    const dpr = window.devicePixelRatio || 1, data = hasInk ? cv.toDataURL() : null;
    cv.width = r.width * dpr; cv.height = r.height * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    Object.assign(ctx, { lineWidth: 2.4, lineCap: "round", lineJoin: "round", strokeStyle: "#121010" });
    if (data) { const img = new Image(); img.onload = () => ctx.drawImage(img, 0, 0, r.width, r.height); img.src = data; }
  }
  window.addEventListener("resize", sizeCanvas);
  const pos = (e) => { const r = cv.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; };
  cv.addEventListener("pointerdown", (e) => { drawing = true; cv.setPointerCapture(e.pointerId); ctx.beginPath(); ctx.moveTo(...pos(e)); });
  cv.addEventListener("pointermove", (e) => { if (drawing) { ctx.lineTo(...pos(e)); ctx.stroke(); hasInk = true; } });
  ["pointerup", "pointercancel"].forEach((t) => cv.addEventListener(t, () => { drawing = false; if (hasInk) { clearInvalid(cv); $("#flowErr").hidden = true; saveSoon(); } }));
  $("#sigClear").addEventListener("click", () => { ctx.clearRect(0, 0, cv.width, cv.height); hasInk = false; saveSoon(); });

  /* ========== 送出 ========== */
  // 暫時編號（只在後台連不上、改走 LINE 時使用）；正式編號 JNG-10001 起由後台依序產生
  function orderNo() {
    const d = new Date();
    return `JNG-T${String(d.getMonth() + 1).padStart(2, "0")}${String(d.getDate()).padStart(2, "0")}${String(Math.floor(Math.random() * 100)).padStart(2, "0")}`;
  }
  function buildOrder() {
    const r = calc(), fd = new FormData(form);
    return {
      orderNo: orderNo(), createdAt: new Date().toISOString(), planKey: r.planKey, website: fd.get("website") || "",
      name: fd.get("name"), phone: fd.get("phone"), email: fd.get("email"), lineName: fd.get("lineName"), ig: fd.get("ig"), city: fd.get("city"),
      plan: r.plan.name, forWho: fd.get("forWho") === "其他" ? `其他：${fd.get("forWhoOther")}` : fd.get("forWho"), songTitle: fd.get("songTitle"), songUrl: fd.get("songUrl"), skill: fd.get("skill"),
      worry: fd.get("worry"), story: fd.get("story") || "", note: fd.get("note"),
      extended: form.extended.checked, chorus: form.chorusOn.checked ? Math.max(1, +form.chorus.value || 1) : 0, gift: form.gift.checked, community: form.community.checked,
      dayType: fd.get("dayType"), dateMode: fd.get("dateMode"),
      wantDate: fd.get("dateMode") === "flex" ? ymd(weekEnd(fd.get("flexWeek"))) : fd.get("wantDate"),
      flexFrom: fd.get("dateMode") === "flex" ? fd.get("flexWeek") : "",
      occasion: fd.get("dateMode") === "flex" ? "無特定需求" : fd.get("occasion") === "其他" ? `其他：${fd.get("occasionOther")}` : fd.get("occasion"),
      recDates: recDates.slice(),
      payType: r.isDeposit ? "訂金" : "全額", total: r.total, payNow: r.isDeposit ? r.deposit : r.total, tail: r.isDeposit ? r.tail : 0,
      beauty: !r.isDeposit, source: fd.getAll("source"), public: fd.get("public"), signature: cv.toDataURL("image/png"),
    };
  }
  function lineText(o) {
    const adds = [o.extended && "加長版", o.chorus && `多人合唱 ${o.chorus} 人`, o.gift && "倒數禮物頁", o.community && "登上 JINGLE 社群", o.dayType === "週末" && "週末錄音", o.public === "不公開" && "保密資訊流程"].filter(Boolean);
    return [
      "【JINGLE 封面人物｜訂單資料】", `訂單編號：${o.orderNo}`, `姓名：${o.name}`, `電話：${o.phone}`, `Email：${o.email}`, `LINE 名稱：${o.lineName}`,
      `方案：${o.plan}`, `加購：${adds.length ? adds.join("、") : "無"}`, `唱給誰：${o.forWho}`, `歌曲：${o.songTitle || "（見連結）"}`, o.songUrl, `歌唱能力：${o.skill}`,
      `錄音候選日（${o.dayType}）：${o.recDates.map(fmtD).join("、")}`,
      o.dateMode === "flex" ? `交件：彈性交件 ${o.flexFrom} ～ ${o.wantDate}` : `希望完成日期：${o.wantDate}（${o.occasion}）`,
      `付款方式：${o.payType}${o.payType === "訂金" ? `（訂金 ${money(o.payNow)}／尾款 ${money(o.tail)}）` : "（贈美肌救星）"}`,
      `訂單總額：${money(o.total)}`, o.worry && `最擔心的問題：${o.worry}`, o.story && `故事：${o.story}`, o.note && `備註：${o.note}`,
    ].filter(Boolean).join("\n");
  }
  async function submit() {
    const o = buildOrder();
    if (!C.BACKEND_URL) { showDone(o); return; }
    const btn = $("#nextBtn"), label = btn ? btn.textContent : "";
    if (btn) { btn.disabled = true; btn.textContent = "送出中…"; }
    try {
      // text/plain：避免瀏覽器預檢，Google Apps Script 才收得到
      const res = await fetch(C.BACKEND_URL, { method: "POST", headers: { "Content-Type": "text/plain;charset=utf-8" }, body: JSON.stringify(o) });
      const d = await res.json();
      if (!d.ok) throw new Error(d.error || "送出失敗");
      if (d.pay) { // 藍新刷卡：付款成功後訂單才成立、才寄信通知
        jngTrack("begin_checkout", { plan: o.planKey, value: o.total });
        if (btn) btn.textContent = "前往安全付款頁…";
        try { sessionStorage.setItem("jngPending", JSON.stringify({ name: o.name, email: o.email, planKey: o.planKey, total: d.total, payNow: d.payNow })); } catch {}
        goPay(d.pay); return;
      }
      Object.assign(o, { orderNo: d.orderNo || o.orderNo, total: d.total, payNow: d.payNow, tail: d.tail, saved: true });
      jngTrack("order_submit", { plan: o.planKey, value: o.total });
    } catch (e) {
      o.saved = false; o.saveError = e.message;
    } finally {
      if (btn) { btn.disabled = false; btn.textContent = label; }
    }
    showDone(o);
  }
  function goPay(p) {
    const f = document.createElement("form");
    f.method = "POST"; f.action = p.action;
    ["MerchantID", "TradeInfo", "TradeSha", "Version"].forEach((k) => { const i = document.createElement("input"); i.type = "hidden"; i.name = k; i.value = p[k]; f.appendChild(i); });
    document.body.appendChild(f); f.submit();
  }
  // 從藍新付款頁回來：?paid=JNG-10002 或 ?payfail=原因
  function payReturn() {
    const q = new URLSearchParams(location.search);
    if (!q.has("paid") && !q.has("payfail")) return;
    let pend = {}; try { pend = JSON.parse(sessionStorage.getItem("jngPending") || "{}"); } catch {}
    history.replaceState(null, "", location.pathname + location.hash);
    if (q.has("paid")) {
      try { sessionStorage.removeItem("jngPending"); } catch {}
      clearDraft();
      jngTrack("purchase", { plan: pend.planKey, value: pend.payNow });
      showDone(Object.assign({ saved: true, paid: true, orderNo: q.get("paid") }, pend));
    } else {
      const why = q.get("payfail");
      openFlow(null, "付款沒有完成" + (why && why !== "1" ? "（" + why + "）" : "") + "，訂單尚未成立。你填的資料都還在，確認後再按一次付款即可。");
      $("#draftBar").classList.add("warn");
    }
  }
  const isDesktop = () => matchMedia("(hover: hover) and (pointer: fine)").matches && !/Android|iPhone|iPad|iPod|Mobile/i.test(navigator.userAgent);
  const lineMsgUrl = (text) => C.LINE_ID ? `https://line.me/R/oaMessage/${encodeURIComponent(C.LINE_ID)}/?${encodeURIComponent(text)}` : C.LINE_URL;
  function qrSvg(url) {
    if (!window.qrcode) return "";
    const qr = window.qrcode(0, "M"); qr.addData(url); qr.make();
    return qr.createSvgTag({ cellSize: 5, margin: 2, scalable: true });
  }
  async function copyText(txt) {
    try { await navigator.clipboard.writeText(txt); return true; }
    catch { const rg = document.createRange(); rg.selectNodeContents($("#copyBox")); const s = getSelection(); s.removeAllRanges(); s.addRange(rg); try { return document.execCommand("copy"); } catch { return false; } }
  }
  function showDone(o) {
    const desk = isDesktop();
    const shortTxt = `你好，我完成了 JINGLE 封面人物預約\n訂單編號：${o.orderNo}\n姓名：${o.name || ""}`;
    const txt = o.paid ? shortTxt : lineText(o);
    const k = o.paid ? "付款成功・預約完成" : o.saved ? "已收到你的訂單" : "訂單已建立";
    const mail = o.email && (o.paid || o.saved) ? `<p class="dn-mail">確認信已寄到 ${esc(o.email)}</p>` : "";
    const box = o.paid ? "" : `<details class="copy-d"><summary>查看訂單內容</summary><div class="copybox" id="copyBox">${esc(txt)}</div></details>`;
    const act = desk
      ? `<div class="qr">${qrSvg(lineMsgUrl(shortTxt))}</div>
         <p class="dn-tip">用手機相機或 LINE 掃描，會自動帶入訂單編號，按「傳送」就完成</p>`
      : `<button type="button" class="dn-line" id="goLine">開啟 LINE，傳送訂單編號</button>
         <p class="dn-tip">會自動帶入訂單編號，只要按「傳送」</p>`;
    $("#doneBody").innerHTML = `
      <div class="dn-hero"><div class="dn-check">✓</div><p class="dn-k">${k}</p>
        <p class="dn-cap">訂單編號</p><p class="done-num">${esc(o.orderNo)}</p>${mail}</div>
      <div class="dn-must"><span class="dn-tag">最後一步・必做</span>
        <h3>傳訂單編號到官方 LINE<br>預約你的錄音拍攝時間</h3>
        <p>完成這一步，我們才能為你安排錄音與拍攝。</p>
        ${act}
        ${C.LINE_ID ? `<p class="dn-id">沒有反應？在 LINE 搜尋 ID：<b>${esc(C.LINE_ID)}</b></p>` : ""}
      </div>${box}`;
    const mh = $("#doneModal .modal-head b"); if (mh) mh.textContent = o.paid ? "預約完成" : "訂單已建立";
    openModal($("#doneModal"));
    $("#goLine")?.addEventListener("click", async () => {
      await copyText(txt);
      $("#goLine").textContent = "正在開啟 LINE…";
      setTimeout(() => { location.href = lineMsgUrl(txt); }, 400);
    });
  }
  payReturn();
}
