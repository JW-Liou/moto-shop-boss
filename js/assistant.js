// ===== AI 小助理（每一頁右下角的「小助理」按鈕） =====
// 問問題 → 送到 Supabase 的 assistant（Edge Function）→ 它用 Gemini 查資料後回答
// 想新增預約或工單時，小助理只會「提出建議」，要在這裡按「確認新增」才會真的存進資料庫

(function () {
  if (typeof db === "undefined") return;

  const STORE = "ai-chat";
  const SUGGESTIONS = ["今天狀況怎樣？", "有哪些零件要叫貨？", "這個月營收多少？", "明天有哪些預約？"];
  let history = [];
  try { history = JSON.parse(sessionStorage.getItem(STORE) || "[]"); } catch (e) { history = []; }
  let busy = false;

  // ----- 畫面 -----
  const fab = document.createElement("button");
  fab.className = "ai-fab";
  fab.type = "button";
  fab.innerHTML = '<span class="ai-dot"></span>小助理';
  fab.title = "AI 小助理：查資料、算數字、幫忙新增預約和工單";

  const panel = document.createElement("section");
  panel.className = "ai-panel";
  panel.hidden = true;
  panel.innerHTML = `
    <div class="ai-head">
      <b>AI 小助理</b>
      <span>
        <button type="button" class="ai-icon" data-act="clear" title="清除對話">清除</button>
        <button type="button" class="ai-icon" data-act="close" title="關閉（Esc）">✕</button>
      </span>
    </div>
    <div class="ai-body" id="aiBody"></div>
    <div class="ai-sugs" id="aiSugs"></div>
    <form class="ai-input" id="aiForm">
      <textarea id="aiText" rows="1" maxlength="500" placeholder="問店裡的事，例如：ABC-1234 上次換什麼？"></textarea>
      <button class="btn" type="submit">送出</button>
    </form>
    <p class="ai-note">使用 Google Gemini 免費版：問題和查到的資料（不含電話）會傳給 Google。新增資料前都會先讓你確認。</p>`;
  document.body.append(fab, panel);

  const body = panel.querySelector("#aiBody");
  const text = panel.querySelector("#aiText");

  function save() {
    try { sessionStorage.setItem(STORE, JSON.stringify(history.slice(-30))); } catch (e) { /* 存不了就算了 */ }
  }

  let rendered = false;
  function open() {
    panel.hidden = false;
    fab.hidden = true;
    if (!rendered) { render(); rendered = true; }
    text.focus();
  }
  function close() {
    panel.hidden = true;
    fab.hidden = false;
  }
  fab.onclick = open;
  panel.querySelector('[data-act="close"]').onclick = close;
  panel.querySelector('[data-act="clear"]').onclick = () => {
    history = [];
    save();
    render();
  };
  document.addEventListener("keydown", e => {
    if (e.key === "Escape" && !panel.hidden) close();
  });

  // 簡單排版：**粗體**、條列（* 或 - 開頭）
  function format(str) {
    const esc = str.replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
    return esc
      .replace(/\*\*(.+?)\*\*/g, "<b>$1</b>")
      .replace(/^\s*[*-]\s+/gm, "• ");
  }

  function bubble(role, html, extraClass) {
    const div = document.createElement("div");
    div.className = "ai-msg " + (role === "user" ? "me" : "bot") + (extraClass ? " " + extraClass : "");
    div.innerHTML = html;
    body.appendChild(div);
    body.scrollTop = body.scrollHeight;
    return div;
  }

  function render() {
    body.innerHTML = "";
    if (!history.length) {
      bubble("bot", "嗨！我可以幫你查今天的狀況、某台車的紀錄、庫存、營收，也可以幫忙新增預約和工單。");
    }
    history.forEach(m => bubble(m.role, format(m.text)));
    const sugs = panel.querySelector("#aiSugs");
    sugs.innerHTML = "";
    if (history.length === 0) {
      SUGGESTIONS.forEach(s => {
        const b = document.createElement("button");
        b.type = "button";
        b.textContent = s;
        b.onclick = () => ask(s);
        sugs.appendChild(b);
      });
    }
  }

  panel.querySelector("#aiForm").onsubmit = e => {
    e.preventDefault();
    ask(text.value);
  };
  text.addEventListener("keydown", e => {
    if (e.key === "Enter" && !e.shiftKey && !e.isComposing) {
      e.preventDefault();
      ask(text.value);
    }
  });

  async function ask(question) {
    question = (question || "").trim();
    if (!question || busy) return;
    busy = true;
    text.value = "";
    history.push({ role: "user", text: question });
    save();
    panel.querySelector("#aiSugs").innerHTML = "";
    const mine = bubble("user", format(question));
    const wait = bubble("bot", '<span class="ai-typing"><i></i><i></i><i></i></span> 查資料中…', "wait");

    let reply, proposals = [], failed = false;
    try {
      const { data, error } = await db.functions.invoke("assistant", { body: { messages: history } });
      if (error) {
        let msg = error.message;
        const status = error.context && error.context.status;
        try {
          msg = (await error.context.json()).error || msg;
        } catch (e) {
          // 不是小助理自己回的錯誤（例如 Supabase 判定執行太久被停掉）
          if (status === 546 || status === 504) msg = "小助理等 Google 回應等太久了，請過一下再問一次。";
          else if (status) msg = `小助理暫時無法使用（${status}），請過一下再試。`;
        }
        throw new Error(msg);
      }
      reply = data.reply;
      proposals = data.proposals || [];
    } catch (e) {
      failed = true;
      reply = "⚠ " + (/Failed to send|fetch/i.test(e.message)
        ? "連不到小助理，請確認網路，或小助理還沒安裝（看設定說明）。"
        : e.message);
    }
    wait.remove();
    if (failed) {
      history.pop(); // 失敗的問題不留在對話裡，方便重問
      mine.remove();
      text.value = question;
      save();
      bubble("bot", format(reply), "err");
    } else {
      history.push({ role: "assistant", text: reply });
      save();
      bubble("bot", format(reply));
      proposals.forEach(showProposal);
    }
    busy = false;
  }

  // ----- 新增預約／工單：先讓人確認 -----
  function field(label, name, value, type) {
    const v = value == null ? "" : String(value).replace(/"/g, "&quot;");
    return `<label>${label}<input name="${name}" type="${type || "text"}" value="${v}"></label>`;
  }

  function showProposal(p) {
    const a = p.args || {};
    const card = document.createElement("form");
    card.className = "ai-proposal";
    if (p.type === "appointment") {
      card.innerHTML = `<b>新增預約</b>
        <div class="ai-grid">
          ${field("日期", "date", a.date, "date")}
          ${field("時間", "time", a.time, "time")}
          ${field("車牌", "plate", a.plate)}
          ${field("姓名", "name", a.name)}
          ${field("項目", "items", a.items)}
        </div>`;
    } else {
      card.innerHTML = `<b>新增工單（日期：今天）</b>
        <div class="ai-grid">
          ${field("車牌", "plate", a.plate)}
          ${field("項目", "items", a.items)}
          ${field("零件", "parts", a.parts)}
          ${field("金額（元）", "total", a.total, "number")}
          ${field("里程（公里）", "mileage", a.mileage, "number")}
        </div>
        <div class="ai-parts" hidden>
          <div class="ai-parts-head">扣庫存的零件
            <button type="button" class="link-btn" data-act="addpart">＋零件</button></div>
          <div class="ai-parts-rows"></div>
          <label class="ai-nostock"><input type="checkbox" name="nostock"> 這張不扣庫存（客人自備、代工、臨時零件）</label>
        </div>`;
      setupPartRows(card, a.parts || "");
    }
    card.insertAdjacentHTML("beforeend", `
      <p class="ai-result"></p>
      <div class="ai-actions">
        <button class="btn-small" type="submit">確認新增</button>
        <button class="btn-small btn-plain" type="button" data-act="drop">不要了</button>
      </div>`);
    card.querySelector('[data-act="drop"]').onclick = () => card.remove();
    card.onsubmit = async e => {
      e.preventDefault();
      const btn = card.querySelector('[type="submit"]');
      const out = card.querySelector(".ai-result");
      btn.disabled = true;
      out.textContent = "存檔中…";
      const f = Object.fromEntries(new FormData(card));
      if (p.type === "work_order") f.useParts = readPartRows(card);
      try {
        const done = p.type === "appointment" ? await saveAppointment(f) : await saveWorkOrder(f);
        out.textContent = "✅ " + done;
        card.classList.add("saved");
        card.querySelectorAll("input, select, button").forEach(x => (x.disabled = true));
        history.push({ role: "assistant", text: "（使用者已確認：" + done + "）" });
        save();
      } catch (err) {
        out.textContent = "⚠ " + err.message;
        btn.disabled = false;
      }
    };
    body.appendChild(card);
    body.scrollTop = body.scrollHeight;
  }

  // ----- 工單的「扣庫存零件」：從小助理寫的零件文字猜是哪一個，讓人確認 -----
  let partsCache = null;
  let ignoreStock = false;   // 庫存「數量先不管」：不顯示剩幾個、不問數量夠不夠
  async function getParts() {
    if (partsCache) return partsCache;
    const [{ data, error }, setting] = await Promise.all([
      db.from("parts")
        .select("id, name, spec, category, unit, stock, price, active").eq("active", true)
        .order("category").order("name"),
      db.from("inventory_settings").select("ignore_stock").eq("id", 1).maybeSingle()
    ]);
    ignoreStock = !setting.error && !!(setting.data && setting.data.ignore_stock);
    partsCache = error ? [] : data;   // 還沒啟用庫存就是空的
    setTimeout(() => (partsCache = null), 60000);
    return partsCache;
  }
  const label = p => [p.name, p.spec].filter(Boolean).join(" ");
  const flat = s => (s || "").toLowerCase().replace(/[\s\-_/]/g, "");

  // 「機油 半合成 10W-30 0.8L ×1、齒輪油」→ [{ part, qty }]；猜不出是哪一罐的，part 留空讓人選
  function guessParts(text, parts) {
    const out = [];
    text.split(/[、,，;；\n]+/).map(t => t.trim()).filter(Boolean).forEach(seg => {
      const qm = seg.match(/[x×*]\s*(\d+)/i) || seg.match(/(\d+)\s*(瓶|個|顆|條|組|罐)/);
      const qty = qm ? Number(qm[1]) : 1;
      const same = parts.filter(p => seg.includes(p.name));
      if (!same.length) return;
      const exact = same.filter(p => p.spec && flat(seg).includes(flat(p.spec)));
      const pick = exact.length === 1 ? exact[0] : same.length === 1 ? same[0] : null;
      out.push({ part: pick, qty, name: same[0].name });
    });
    return out;
  }

  function partRow(parts, guess) {
    const row = document.createElement("div");
    row.className = "ai-part-row";
    const sel = document.createElement("select");
    sel.innerHTML = `<option value="">${guess && guess.name ? `「${guess.name}」是哪一個？` : "選零件…"}</option>` +
      parts.map(p => `<option value="${p.id}">${label(p)}${ignoreStock ? "" : `（剩 ${p.stock}${p.unit}）`}</option>`).join("");
    if (guess && guess.part) sel.value = guess.part.id;
    const qty = document.createElement("input");
    qty.type = "number"; qty.min = 1; qty.value = (guess && guess.qty) || 1;
    const x = document.createElement("button");
    x.type = "button"; x.className = "btn-icon"; x.textContent = "×"; x.title = "拿掉";
    x.onclick = () => row.remove();
    row.append(sel, qty, x);
    return row;
  }

  async function setupPartRows(card, text) {
    const parts = await getParts();
    if (!parts.length) return;
    const box = card.querySelector(".ai-parts");
    const rows = card.querySelector(".ai-parts-rows");
    box.hidden = false;
    guessParts(text, parts).forEach(g => rows.appendChild(partRow(parts, g)));
    if (!rows.children.length && text.trim()) rows.appendChild(partRow(parts, null));
    card.querySelector('[data-act="addpart"]').onclick = () => rows.appendChild(partRow(parts, null));
  }

  function readPartRows(card) {
    if (card.querySelector('[name="nostock"]')?.checked) return [];
    return [...card.querySelectorAll(".ai-part-row")].map(r => ({
      id: Number(r.querySelector("select").value),
      qty: Number(r.querySelector("input").value),
      ask: r.querySelector("select option").textContent
    }));
  }

  const plateOf = s => (s || "").toUpperCase().replace(/[^A-Z0-9]/g, "");
  const todayStr = () => new Date().toLocaleDateString("sv-SE");

  async function findBike(plate) {
    const { data, error } = await db.from("bikes").select("*, customers(name, phone)").eq("plate", plate).maybeSingle();
    if (error) throw new Error("查詢車輛失敗：" + error.message);
    return data;
  }

  async function saveAppointment(f) {
    if (!f.date) throw new Error("請填日期");
    const plate = plateOf(f.plate);
    let name = (f.name || "").trim();
    let phone = "";
    if (!plate && !name) throw new Error("車牌和姓名至少填一個");
    if (plate) {
      const bike = await findBike(plate);
      if (bike && bike.customers) {
        if (!name) name = bike.customers.name || "";
        phone = bike.customers.phone || "";
      }
    }
    const { error } = await db.from("appointments").insert({
      date: f.date,
      time: f.time || null,
      plate: plate || null,
      name,
      phone,
      items: (f.items || "").trim(),
      source: "小助理"
    });
    if (error) throw new Error("新增預約失敗：" + error.message);
    if (typeof loadAppointments === "function") loadAppointments();
    return `已新增預約 ${f.date} ${f.time || ""} ${plate || name}`.replace(/\s+/g, " ").trim();
  }

  async function saveWorkOrder(f) {
    const plate = plateOf(f.plate);
    if (!plate) throw new Error("請填車牌");
    if (!(f.items || "").trim()) throw new Error("請填項目");
    const bike = await findBike(plate);
    if (!bike) throw new Error(`${plate} 還沒建檔，請先在工作看板的「車牌查詢」建檔`);
    // 扣庫存的零件：每一列都要選好、數量要對
    const use = (f.useParts || []);
    const parts = use.length ? await getParts() : [];
    for (const u of use) {
      if (!u.id) throw new Error(`請選好${u.ask.startsWith("「") ? u.ask.replace("？", "") : "零件"}，用不到就按 × 拿掉，或勾「這張不扣庫存」`);
      if (!Number.isInteger(u.qty) || u.qty <= 0) throw new Error("零件數量要是大於 0 的整數");
      const p = parts.find(x => x.id === u.id);
      if (p && !ignoreStock && u.qty > p.stock && !confirm(`${label(p)} 只剩 ${p.stock}${p.unit}，確定要用 ${u.qty}${p.unit} 嗎？`)) {
        throw new Error("已取消，請修改數量");
      }
    }
    const km = f.mileage ? Number(f.mileage) : null;
    // 里程怪怪的先問一下（AI 可能聽錯數字）
    if (km && km > 300000) throw new Error(`里程 ${km.toLocaleString()} 公里不太合理，請改一下`);
    if (km && bike.mileage && km < bike.mileage &&
        !confirm(`里程 ${km.toLocaleString()} 比這台車上次登記的 ${bike.mileage.toLocaleString()} 還少，確定嗎？`)) {
      throw new Error("已取消，請修改里程");
    }
    const { data: saved, error } = await db.from("service_records").insert({
      bike_id: bike.id,
      date: todayStr(),
      mileage: km,
      items: f.items.trim(),
      parts: (f.parts || "").trim(),
      total: Number(f.total) || 0,
      status: "已完成",                       // 不再分待修，新增就是已完成
      completed_at: new Date().toISOString()
    }).select("id").single();
    if (error) throw new Error("新增工單失敗：" + error.message);
    let stockNote = "";
    if (use.length) {
      const { error: e2 } = await db.from("stock_moves").insert(use.map(u => ({
        part_id: u.id, change: -u.qty, reason: "工單使用", record_id: saved.id
      })));
      stockNote = e2 ? "（但庫存沒有扣到：" + e2.message + "）"
        : "，已扣庫存：" + use.map(u => { const p = parts.find(x => x.id === u.id); return `${p ? label(p) : "零件"}×${u.qty}`; }).join("、");
      partsCache = null;
      if (typeof loadStockParts === "function") loadStockParts();
    }
    if (km && km > (bike.mileage || 0)) {
      await db.from("bikes").update({ mileage: km }).eq("id", bike.id);
    }
    if (typeof loadDashboard === "function") loadDashboard();
    return `已新增工單 ${plate}：${f.items.trim()}${stockNote}`;
  }
})();
