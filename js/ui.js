// ===== 共用的畫面效果（每一頁都會載入） =====
// 1. 上方導覽列：目前所在的頁面按鈕亮起來
// 2. 統計數字（.stat .num）改變時，用「跳動數字」的動畫顯示

(function () {
  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  // ----- 1. 標出目前的頁面 -----
  const page = location.pathname.split("/").pop() || "app.html";
  document.querySelectorAll(".topbar .user button").forEach(btn => {
    const target = (btn.getAttribute("onclick") || "").match(/location\.href='([^']+)'/);
    if (target && target[1] === page) btn.classList.add("active");
  });

  // ----- 2. 數字跳動 -----
  // 只處理「$1,234」「12」「12 台」這種格式，其他文字直接顯示
  const pattern = /^(\$?)([\d,]+)(\D*)$/;

  function animate(node, from, to, prefix, suffix) {
    const start = performance.now();
    const duration = 600;
    function frame(now) {
      const p = Math.min(1, (now - start) / duration);
      const eased = 1 - Math.pow(1 - p, 3);                 // 先快後慢
      const value = Math.round(from + (to - from) * eased);
      const text = prefix + value.toLocaleString() + suffix;
      node._uiFrame = text;                                  // 記住是自己改的，避免觸發自己
      node.textContent = text;
      if (p < 1) requestAnimationFrame(frame);
    }
    requestAnimationFrame(frame);
  }

  function handle(node) {
    const text = node.textContent.trim();
    if (text === node._uiFrame) return;                     // 動畫自己寫的字，不理它
    const m = text.match(pattern);
    if (!m) return;
    const to = Number(m[2].replace(/,/g, ""));
    const from = node._uiValue ?? 0;
    node._uiValue = to;
    if (reduceMotion || from === to) return;
    animate(node, from, to, m[1], m[3]);
  }

  const observer = new MutationObserver(list => {
    const seen = new Set();
    list.forEach(rec => {
      const node = rec.target.nodeType === 3 ? rec.target.parentElement : rec.target;
      const num = node && node.closest && node.closest(".stat .num");
      if (num && !seen.has(num)) { seen.add(num); handle(num); }
    });
  });
  observer.observe(document.body, { subtree: true, childList: true, characterData: true });
})();

// ----- 3. 老闆專區的入口：按住左上角「竹北榮詮」1.5 秒 -----
// 員工平常不會發現；進去之後還要輸入老闆密碼
(function () {
  const brand = document.querySelector(".topbar .brand");
  if (!brand) return;
  let timer = null, fired = false;
  const start = () => {
    fired = false;
    timer = setTimeout(() => { fired = true; location.href = "owner.html"; }, 1500);
  };
  const stop = () => clearTimeout(timer);
  brand.addEventListener("pointerdown", start);
  ["pointerup", "pointerleave", "pointercancel"].forEach(ev => brand.addEventListener(ev, stop));
  brand.addEventListener("click", e => { if (fired) e.preventDefault(); });
  brand.addEventListener("contextmenu", e => e.preventDefault());   // 手機長按不要跳出選單
})();

// ----- 4. 清單整列都可以點：點那一欄任何地方，等於按右邊的「打開」 -----
// 例外：點在車牌上不會打開（車牌要能點兩下、拖曳選取來複製）；
//       有選取文字時也不會打開；點到其他按鈕、輸入框照它們自己的功能
document.addEventListener("click", e => {
  const li = e.target.closest("li");
  if (!li) return;
  const btn = li.querySelector(".open-btn");
  if (!btn || e.target.closest(".open-btn")) return;
  if (e.target.closest(".plate, button, a, input, select, textarea, label")) return;
  const sel = window.getSelection();
  if (sel && !sel.isCollapsed && li.contains(sel.anchorNode)) return;
  btn.click();
});

// ----- 5. 畫面縮放固定 100% -----
// 電腦上按 Ctrl＋滾輪、Ctrl＋／－ 不會再把畫面放大縮小；
// 如果瀏覽器之前已經被放大（例如 125%），自動把畫面縮回 100% 的大小。
// 手機、平板不處理（它們本來就要用手指縮放）。
(function lockZoom() {
  if (matchMedia("(pointer: coarse)").matches) return;
  document.addEventListener("wheel", e => { if (e.ctrlKey) e.preventDefault(); }, { passive: false });
  document.addEventListener("keydown", e => {
    if ((e.ctrlKey || e.metaKey) && ["+", "-", "=", "_", "Add", "Subtract"].includes(e.key)) e.preventDefault();
  });
  const LEVELS = [0.5, 0.67, 0.75, 0.8, 0.9, 1, 1.1, 1.25, 1.5, 1.75, 2];
  const fix = () => {
    if (!window.outerWidth || !window.innerWidth) return;
    const ratio = window.outerWidth / window.innerWidth;           // 約等於瀏覽器目前的縮放
    const level = LEVELS.reduce((a, b) => Math.abs(b - ratio) < Math.abs(a - ratio) ? b : a);
    // 再用螢幕像素比對一次：瀏覽器縮放 × Windows 縮放 應該等於像素比，對不上就不動（例如開著開發者工具）
    const os = (window.devicePixelRatio || 1) / level;
    const osOk = [1, 1.25, 1.5, 1.75, 2, 2.25, 2.5, 3].some(x => Math.abs(x - os) < 0.03);
    const ok = Math.abs(level - ratio) < 0.04 && level !== 1 && osOk; // 對得上瀏覽器的縮放級距才處理
    document.documentElement.style.zoom = ok ? String(1 / level) : "";
  };
  fix();
  window.addEventListener("resize", fix);
})();
