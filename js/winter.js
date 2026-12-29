// ===== 冬季背景（每一頁都會載入） =====
// 在畫面最底層放雪山、月亮、飄雪和聖誕老公公；顏色和飛行動畫寫在 style.css 最後面。
// 這一層只是裝飾：放在所有內容的後面，也點不到，不會影響操作。

(function () {
  // 電腦有開「減少動態效果」的人：只看得到雪山，不會動
  const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;

  // ----- 1. 畫出風景（SVG） -----
  const tree = (x, y, s) =>
    `<path transform="translate(${x} ${y}) scale(${s})" fill="var(--w-tree)"
       d="M0-60 L15-36 H8 L22-15 H12 L28 8 H4 V18 H-4 V8 H-28 L-12-15 H-22 L-8-36 H-15Z"/>
     <path transform="translate(${x} ${y}) scale(${s})" fill="var(--w-snow)"
       d="M0-60 L9-46 Q4-49 0-44 Q-4-49 -9-46Z M8-36 L15-26 Q7-31 0-26 Q-7-31 -15-26 L-8-36Z"/>`;

  // 一隻麋鹿；最前面那隻的鼻子是紅色的
  const deer = (x, y, redNose) => `
    <g transform="translate(${x} ${y})">
      <g stroke="#6b4226" stroke-width="5" stroke-linecap="round" fill="none">
        <path class="leg-a" d="M12 32 L6 46 L10 60"/><path class="leg-b" d="M19 32 L22 46 L16 60"/>
        <path class="leg-a" d="M52 32 L58 45 L54 59"/><path class="leg-b" d="M59 31 L69 41 L70 55"/>
      </g>
      <path fill="#fff6e8" d="M5 17 Q-5 12 -3 21 Q0 27 8 25Z"/>
      <path fill="#8a5a34" d="M6 22 Q8 12 24 14 L48 15 Q58 13 63 2 L70-10 Q73-17 81-16 L96-9 Q101-6 97-2 L85 1 Q80 3 78 9 Q74 28 64 34 Q36 41 14 35 Q4 31 6 22Z"/>
      <path fill="#8a5a34" d="M71-12 L61-19 Q63-9 70-7Z"/>
      <g stroke="#e7cfa6" stroke-width="3" stroke-linecap="round" fill="none">
        <path d="M75-15 Q66-29 69-42 M69-28 L58-36 M69-35 L77-45"/><path d="M79-15 Q80-28 88-37 M83-27 L94-29"/>
      </g>
      <circle cx="82" cy="-9" r="1.9" fill="#1d1410"/>
      <circle cx="98" cy="-5" r="${redNose ? 4.6 : 3}" fill="${redNose ? "#ff3b30" : "#3b2417"}"/>
      <path d="M58 11 Q66 22 76 19" stroke="#c8202b" stroke-width="5" fill="none"/>
      <circle cx="70" cy="22" r="3.4" fill="#ffd35c"/>
    </g>`;

  const santa = `
    <div class="santa"><svg viewBox="0 0 560 190">
      <g class="dust" fill="#ffe08a">
        <circle cx="26" cy="150" r="3"/><circle cx="8" cy="134" r="2"/><circle cx="-14" cy="152" r="2.6"/>
        <circle cx="-34" cy="140" r="1.8"/><circle cx="-52" cy="156" r="2.2"/><circle cx="12" cy="166" r="1.8"/>
      </g>
      <path d="M196 112 Q300 96 372 104 T520 92" stroke="#5a3a22" stroke-width="2.5" fill="none"/>
      ${deer(248, 88, false)}${deer(350, 84, false)}${deer(452, 78, true)}
      <!-- 禮物袋 -->
      <path fill="#a9743f" d="M52 112 Q36 66 66 50 Q62 40 72 38 Q84 36 84 48 Q114 62 104 112Z"/>
      <path d="M64 51 Q76 57 87 50" stroke="#ffd35c" stroke-width="4" fill="none"/>
      <path fill="#2f8f5b" d="M88 72 L112 66 L118 92 L94 98Z"/>
      <path d="M100 69 L106 95 M91 85 L115 79" stroke="#fff3cf" stroke-width="3.5"/>
      <!-- 聖誕老公公 -->
      <path fill="#d62834" d="M112 122 Q108 80 134 74 Q160 74 164 122Z"/>
      <path d="M114 106 Q138 114 163 104" stroke="#231815" stroke-width="7" fill="none"/>
      <rect x="133" y="103" width="12" height="10" rx="2" fill="#ffd35c"/>
      <path d="M146 86 Q168 98 184 90" stroke="#d62834" stroke-width="14" stroke-linecap="round" fill="none"/>
      <circle cx="188" cy="89" r="7.5" fill="#2b2b33"/><circle cx="140" cy="58" r="16" fill="#f6c9a4"/>
      <path fill="#fff" d="M124 58 Q124 90 144 90 Q164 86 157 60 Q150 68 143 65 Q132 68 124 58Z"/>
      <circle cx="155" cy="60" r="3.6" fill="#ee9b83"/><circle cx="148" cy="54" r="2" fill="#1d1410"/>
      <path fill="#d62834" d="M122 48 Q126 24 146 28 Q158 32 158 48Z M130 33 Q112 26 102 42 L108 46 Q118 38 128 44Z"/>
      <circle cx="103" cy="46" r="6.5" fill="#fff"/><rect x="119" y="44" width="42" height="9" rx="4.5" fill="#fff"/>
      <!-- 雪橇 -->
      <path fill="#b01e2a" d="M34 92 Q28 78 42 78 Q54 80 56 100 L166 104 Q182 102 184 86 Q200 88 198 108 Q194 144 160 146 L74 146 Q42 142 34 92Z"/>
      <path d="M38 90 Q44 106 58 109 L166 113 Q184 112 191 96" stroke="#ffd35c" stroke-width="4.5" fill="none" stroke-linecap="round"/>
      <path d="M84 146 V160 M150 146 V160" stroke="#d9a53a" stroke-width="5"/>
      <path d="M44 161 H196 Q220 160 216 140 Q212 130 204 138" stroke="#ffd35c" stroke-width="6" fill="none" stroke-linecap="round"/>
    </svg></div>`;

  const scene = document.createElement("div");
  scene.id = "winter-scene";
  scene.setAttribute("aria-hidden", "true");           // 螢幕報讀軟體不用念這一層
  scene.innerHTML = `
    <div class="moon"></div>
    <svg class="hills" viewBox="0 0 1440 400" preserveAspectRatio="xMidYMax slice">
      <path fill="var(--w-hill-1)" d="M0 210 L150 90 L260 170 L420 40 L600 190 L760 80 L930 200 L1090 60 L1260 180 L1440 90 V400 H0Z"/>
      <path fill="var(--w-snow)" opacity=".75" d="M420 40 L372 79 L398 74 L420 92 L446 78 L474 86Z M1090 60 L1046 96 L1072 90 L1092 106 L1114 92 L1140 95Z M150 90 L118 116 L148 110 L178 112Z M760 80 L727 103 L758 100 L790 110Z"/>
      <path fill="var(--w-hill-2)" d="M0 270 C200 190 380 250 560 260 S900 190 1100 240 S1340 260 1440 220 V400 H0Z"/>
      ${tree(70, 268, .8)}${tree(130, 262, 1.05)}${tree(330, 262, .8)}
      ${tree(1010, 240, .8)}${tree(1330, 262, 1.1)}${tree(1395, 258, .85)}
      <path fill="var(--w-snow)" d="M0 330 C240 270 460 340 720 325 S1180 280 1440 325 V400 H0Z"/>
      <g transform="translate(1180 262)">
        <path fill="var(--w-tree)" d="M8 20 H82 V58 H8Z M62-14 H72 V8 H62Z"/>
        <path fill="var(--w-snow)" d="M45-16 L96 24 H82 L45-3 L8 24 H-6Z M60-18 H74 V-12 H60Z"/>
        <path fill="var(--w-tree)" d="M45-3 L82 24 H8Z"/>
        <path fill="var(--w-window)" d="M20 30 H38 V44 H20Z M52 30 H68 V58 H52Z"/>
      </g>
    </svg>
    ${calm ? "" : santa}
    <canvas></canvas>`;
  document.body.prepend(scene);
  if (calm) return;

  // 聖誕老公公 40 秒飛一趟。依「現在幾點」決定飛到哪裡，換頁時才會接著飛，不會每次都重來
  scene.querySelector(".santa").style.animationDelay = `-${Date.now() % 40000}ms`;

  // ----- 2. 飄雪（畫在 canvas 上） -----
  const canvas = scene.querySelector("canvas");
  const ctx = canvas.getContext("2d");
  let flakes = [], w = 0, h = 0, raf = 0, last = 0;
  let storm = 0, busy = false, checked = 0;            // storm：0 = 平常，1 = 大雪

  function resize() {
    const dpr = Math.min(window.devicePixelRatio || 1, 1.5);   // 不用畫到最細，店裡電腦比較省力
    w = scene.clientWidth; h = scene.clientHeight;
    canvas.width = w * dpr; canvas.height = h * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    const count = Math.min(150, Math.round(w * h / 9000));     // 畫面越大，雪越多，最多 150 片
    // 前 count 片一直都在，其餘只在小助理回覆時陸續出現
    flakes = Array.from({ length: Math.round(count * 2.5) }, (_, i) => {
      const depth = Math.random();                             // 越近的雪越大、越快、越亮
      return {
        x: Math.random() * w, y: Math.random() * h,
        r: 1 + depth * 2.6, speed: 16 + depth * 38,
        sway: 8 + Math.random() * 16, phase: Math.random() * 6.28,
        alpha: 0.4 + depth * 0.5,
        joinAt: i < count ? -1 : 0.8 * (i - count) / (count * 1.5)
      };
    });
  }

  function frame(t) {
    const dt = Math.min((t - last) / 1000, 0.05);
    last = t;
    // 小助理正在想答案時（畫面上有 .ai-msg.wait），雪會變大，回答完再慢慢變小
    if (t - checked > 200) { checked = t; busy = !!document.querySelector(".ai-msg.wait"); }
    storm += ((busy ? 1 : 0) - storm) * Math.min(1, dt * (busy ? 2.2 : 0.7));

    ctx.clearRect(0, 0, w, h);
    ctx.fillStyle = "#fff";
    for (const f of flakes) {
      f.y += f.speed * (1 + storm * 1.1) * dt;
      f.x += Math.sin(t / 1400 + f.phase) * f.sway * dt;
      if (f.y > h + 5) { f.y = -5; f.x = Math.random() * w; }  // 掉到底了，從上面重新開始
      const shown = Math.min(1, Math.max(0, (storm - f.joinAt) * 6));
      if (!shown) continue;
      ctx.globalAlpha = f.alpha * shown;
      ctx.beginPath();
      ctx.arc(f.x, f.y, f.r, 0, 6.2832);
      ctx.fill();
    }
    raf = requestAnimationFrame(frame);
  }

  // 切到別的分頁時先停下來，不浪費電腦效能
  function update() {
    cancelAnimationFrame(raf);
    if (document.hidden) return;
    last = performance.now();
    raf = requestAnimationFrame(frame);
  }
  window.addEventListener("resize", resize);
  document.addEventListener("visibilitychange", update);
  resize();
  update();
})();
