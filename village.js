// V4.4 · shared paper panels. Inventory mutations stay in the game.
const village = (() => {
  const el = (id) => document.getElementById(id),
    root = el("village"),
    art = (j) => satchelUI.itemArt(j);
  const groups = ["全部", "蔬菜", "水果", "花卉"],
    english = ["All", "Vegetables", "Fruit", "Flowers"];
  const group = (k) =>
    k >= 40 || (k >= 6 && k <= 9) ? 3 : k >= 29 || k === 5 ? 2 : 1;
  const seasonName = (n) =>
    tr(["春", "夏", "秋", "冬"][n], ["Spring", "Summer", "Fall", "Winter"][n]);
  const cat = (i) => tr(groups[i], english[i]);
  const coin = '<i class="goldDot" aria-hidden="true"></i>';
  const btn = (cmd, name, cls = "", disabled = false) =>
    '<button data-v="' +
    cmd +
    '" class="' +
    cls +
    '" ' +
    (disabled ? "disabled" : "") +
    ">" +
    name +
    "</button>";
  const close = () =>
    '<button class="vclose" data-v="close" aria-label="' +
    tr("关闭", "Close") +
    '">×</button>';
  const langButton = () => btn("language", tr("EN", "中文"), "switchLanguage");
  const icon = (content) =>
    '<svg aria-hidden="true" viewBox="0 0 32 32" width="25" height="25" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round">' +
    content +
    "</svg>";
  const gear = icon(
    '<path d="M4 7h24M4 16h24M4 25h24"/><g fill="#ffda8a"><circle cx="11" cy="7" r="3"/><circle cx="21" cy="16" r="3"/><circle cx="13" cy="25" r="3"/></g>',
  );
  const weatherArt = () =>
    icon(
      wetDay() && season() === 3
        ? '<path stroke="#567786" d="M16 2v28M4 9l24 14M4 23L28 9M13 4l3 4 3-4M13 28l3-4 3 4M5 13l5-1-1-5M27 19l-5 1 1 5M9 25l1-5-5-1M23 7l-1 5 5 1"/>'
        : wetDay()
          ? '<path fill="#b2ccd0" stroke="#587178" d="M8 20a6 6 0 0 1 0-12Q17-2 23 10a5 5 0 0 1 1 10Z"/><path stroke="#507989" d="M10 24l-2 4m9-4-2 4m9-4-2 4"/>'
          : '<g stroke="#cc7926"><circle cx="16" cy="16" r="8" fill="#ffc643"/><path d="M16 2v3m0 22v3M2 16h3m22 0h3M6 6l2 2m16 16 2 2M6 26l2-2M24 8l2-2"/></g>',
    );
  let tab = "buy",
    filter = 0,
    pos = 0,
    items = [],
    origin = false,
    backSlot = 0;
  const isShop = () => mode === "shop" || mode === "goods";
  const types = ["shop", "goods", "store", "journal", "settings", "plant"];
  function clock() {
    const t = 360 + Math.floor(D.clock / 2);
    return (
      String(Math.floor(t / 60)).padStart(2, "0") +
      "∶" +
      String(t % 60).padStart(2, "0")
    );
  }
  function hud() {
    const date =
      seasonName(season()) + " · " + tr("第 " + D.day + " 天", "Day " + D.day);
    el("info").innerHTML =
      weatherArt() +
      "<b>" +
      date +
      '</b><time id="vtime">' +
      clock() +
      "</time><em>" +
      coin +
      D.money +
      "</em>";
    el("bag").innerHTML =
      '<img src="assets/ui/bag/mark.svg" alt="">' +
      tr("背包", "Bag") +
      " <kbd>B</kbd>";
    el("vJournal").innerHTML =
      satchelUI.icon(63) + tr("图鉴", "Journal") + " <kbd>J</kbd>";
    el("hint").innerHTML =
      "<kbd>WASD</kbd> " +
      tr("移动", "Walk") +
      "　" +
      tr("拖动视角", "Drag to look") +
      "　<kbd>E</kbd> " +
      tr("互动", "Interact");
    el("options").innerHTML = gear;
    el("options").ariaLabel = tr("设置", "Settings");
    el("help").ariaLabel = tr("田园手记", "Field notes");
    el("vSettings").innerHTML = icon('<path fill="currentColor" stroke="none" fill-rule="evenodd" d="M13 2h6l1 4 3 1 4-1 3 5-3 3v4l3 3-3 5-4-1-3 1-1 4h-6l-1-4-3-1-4 1-3-5 3-3v-4l-3-3 3-5 4 1 3-1z M21 16a5 5 0 1 0-10 0 5 5 0 1 0 10 0"/>');
    el("vSettings").ariaLabel = tr("设置", "Settings");
    el("vDay").textContent = durable ? date : tr("无法存档", "Save unavailable");
    el("begin").textContent = el("cover").dataset.resume === "true"
      ? tr("继续游戏", "Continue") : tr("开始游戏", "Start game");
    el("hint").hidden = D.hints === false;
  }
  function prompt(text) {
    if (el("use").dataset.action === text) return;
    el("use").dataset.action = text;
    el("use").innerHTML = "<kbd>E</kbd> " + text;
  }
  function settings() {
    const choice = (cmd, txt, on) => btn(cmd, txt, on ? "active" : "");
    return (
      '<div class="prefs"><div class="vhead"><strong>' +
      tr("游戏设置", "Settings") +
      "</strong>" +
      close() +
      "</div>" +
      "<label>" +
      tr("语言", "Language") +
      "<span>" +
      choice("zh", "中文", !D.en) +
      choice("en", "English", D.en) +
      "</span></label>" +
      "<label>" +
      tr("音效", "Effects") +
      ' <input id="vVolume" aria-label="' +
      tr("音效音量", "Effects volume") +
      '" type="range" min="0" max="100" value="' +
      (D.volume ?? 65) +
      '"><output>' +
      (D.volume ?? 65) +
      "%</output></label>" +
      "<label>" +
      tr("画质", "Graphics") +
      "<span>" +
      choice("low", tr("流畅", "Lite"), !!D.lite) +
      choice("high", tr("精细", "High"), !D.lite) +
      "</span></label>" +
      "<label>" +
      tr("迷你地图", "Minimap") + choice("mini", D.noMini ? tr("已关闭","Off") : tr("已开启","On"), !D.noMini) + "</label><label>" +
      tr("操作提示", "Control hints") +
      choice(
        "hints",
        D.hints === false ? tr("已关闭", "Off") : tr("已开启", "On"),
        D.hints !== false,
      ) +
      "</label>" +
      btn("close", tr("完成", "Done"), "vprimary") +
      "</div>"
    );
  }
  function slots() {
    const source = tab === "take" ? D.store : D.inv;
    if (mode === "journal" || tab === "buy")
      return Array.from({ length: 60 }, (_, k) => k).filter(
        (k) => !filter || group(k) === filter,
      );
    return source.flatMap((v, j) =>
      v && (tab !== "sell" || j >= 60) && (mode !== "plant" || j < 60)
        ? [j]
        : [],
    );
  }
  function render(focus = false) {
    if (mode === "settings") {
      root.innerHTML = settings();
      return;
    }
    const journal = mode === "journal",
      shop = isShop(),
      store = mode === "store",
      plant = mode === "plant";
    const heading = journal
      ? tr("收获图鉴", "Harvest journal")
      : shop
        ? tr("松果小铺", "Acorn Market")
        : store
          ? tr("小屋仓库", "Pantry")
          : tr("选择种子", "Choose seeds");
    const stat = journal
      ? D.found.length + " / 60"
      : shop
        ? coin + D.money
        : store
          ? count(D.store) + " / " + (D.owned.includes(4) ? 122 : 80)
          : "";
    const tabs = shop
      ? [
          ["buy", tr("买种子", "Seeds")],
          ["sell", tr("卖收成", "Sell")],
          ["goods", tr("家园杂货", "Home goods")],
        ]
      : store
        ? [
            ["put", tr("存入", "Deposit")],
            ["take", tr("取出", "Withdraw")],
          ]
        : [];
    const top =
      '<div class="vhead"><strong>' +
      heading +
      "</strong><b>" +
      stat +
      "</b>" +
      langButton() +
      close() +
      "</div>";
    const bar =
      '<div class="vtabs">' +
      tabs.map(([id, t]) => btn(id, t, tab === id ? "active" : "")).join("") +
      (store
        ? "<small>" + tr("背包 ", "Bag ") + count(D.inv) + "/24</small>"
        : "") +
      "</div>";
    const cats =
      journal || tab === "buy"
        ? '<div class="vfilters">' +
          groups
            .map((_, k) =>
              btn("filter" + k, cat(k), filter === k ? "marked" : ""),
            )
            .join("") +
          "</div>"
        : "";
    if (mode === "goods") {
      root.innerHTML =
        '<div class="vpic"></div><div class="vpage">' +
        top +
        bar +
        '<div class="wares">' +
        wares
          .map((w, k) =>
            btn(
              "ware" + k,
              w[D.en] +
                "<b>" +
                (D.owned.includes(k)
                  ? k === 2
                    ? tr("换装", "Change")
                    : tr("已拥有", "Owned")
                  : coin + w[2]) +
                "</b>",
              "",
              D.owned.includes(k) && k !== 2,
            ),
          )
          .join("") +
        "</div><small>" +
        tr("购买后自动布置或使用", "Upgrades apply immediately") +
        "</small></div>";
      return;
    }
    items = slots();
    pos = Math.max(0, Math.min(items.length - 1, pos));
    let j = items[pos],
      k = j % 60,
      a = crops[j >= 120 ? j - 60 : k],
      known = D.found.includes(j);
    if (!journal && a) sel = j;
    const size = plant ? 6 : 12,
      page = Math.floor(pos / size),
      pages = Math.ceil(items.length / size);
    const cards = items
      .slice(page * size, page * size + size)
      .map((id, i) => {
        const entry = crops[id >= 120 ? id - 60 : id % 60],
          seen = !journal || D.found.includes(id);
        const badge = journal
          ? ""
          : tab === "buy"
            ? coin + entry[3]
            : "×" + (tab === "take" ? D.store : D.inv)[id];
        return (
          '<button data-v="pick' +
          (page * size + i) +
          '" aria-label="' +
          (seen ? entry[D.en] : tr("未收获", "Undiscovered")) +
          '" aria-pressed="' +
          (pos === page * size + i) +
          '" class="' +
          (seen ? "" : "locked") +
          '">' +
          art(journal ? id + 60 : id) +
          (badge ? "<small>" + badge + "</small>" : "") +
          "</button>"
        );
      })
      .join("");
    const pager =
      pages > 1
        ? '<div class="vpager">' +
          btn("prev", "‹", "", page === 0) +
          (page + 1) +
          " / " +
          pages +
          btn("next", "›", "", page === pages - 1) +
          "</div>"
        : "";
    const empty = plant
      ? tr(
          "没有种子，过桥去松果小铺看看。",
          "No seeds. Visit Acorn Market across the bridge.",
        )
      : tab === "take"
        ? tr("仓库还是空的", "Storage is empty")
        : tab === "sell"
          ? tr("暂无可以出售的收成", "No harvest to sell")
          : tr("背包还是空的", "Your bag is empty");
    const spaces = plant
      ? ""
      : '<span class="blankCell" aria-hidden="true"></span>'.repeat(
          size - Math.min(size, items.length - page * size),
        );
    const grid = items.length
      ? '<div class="vgrid">' + cards + spaces + "</div>" + pager
      : '<div class="vempty">' + empty + "</div>";
    if (journal) {
      const left =
        '<div class="leafPage"><small>✿　' +
        String(j + 1).padStart(2, "0") +
        '　/　60</small><div class="specimen ' +
        (known ? "" : "locked") +
        '">' +
        art(j + 60) +
        "</div><strong>" +
        (known ? a[D.en] : tr("尚未收获", "Undiscovered")) +
        "</strong><span>" +
        cat(group(j)) +
        "　·　" +
        tr("适宜", "Best in ") +
        seasonName(fav(j)) +
        "</span><small>" +
        (known
          ? tr("生长 ", "Grows in ") +
            days(j) +
            tr(" 天　售价 ", " days　Value ") +
            coin +
            a[4]
          : tr("种植并收获后解锁", "Grow and harvest to unlock")) +
        "</small>" +
        (origin
          ? btn("return", tr("‹ 返回背包", "‹ Back to bag"), "returnBag")
          : "") +
        "</div>";
      root.innerHTML =
        left + '<div class="vpage">' + top + cats + grid + "</div>";
    } else {
      const acts = {
        buy: tr("购买", "Buy"),
        sell: tr("出售", "Sell"),
        take: tr("取出", "Take"),
        put: tr("存入", "Store"),
        plant: tr("播种", "Plant"),
      };
      const detail = a
        ? '<div class="vdetail"><span><b>' +
          a[D.en] +
          (j < 60 && !plant ? tr("种子", " seeds") : "") +
          "</b><small>" +
          (store
            ? tr("随身 ", "Bag ") +
              D.inv[j] +
              tr("　仓库 ", "　Stored ") +
              D.store[j]
            : j < 60
              ? days(j) +
                tr(" 天", " days") +
                (fav(j) === season() ? tr(" · 当季", " · In season") : "") +
                tr("　持有 ", "　Have ") +
                D.inv[j]
              : tr("持有 ", "Have ") + D.inv[j]) +
          "</small></span>" +
          btn(
            "trade",
            acts[tab] + (shop ? " " + coin + a[tab === "buy" ? 3 : 4] : ""),
            "vprimary",
          ) +
          "</div>"
        : "";
      root.innerHTML =
        (plant ? "" : '<div class="vpic"></div>') +
        '<div class="vpage">' +
        top +
        (plant ? "" : bar) +
        cats +
        grid +
        detail +
        "</div>";
    }
    if (focus) root.querySelector("[aria-pressed=true]")?.focus();
  }
  function enter(m, s, prev) {
    if (m !== prev) {
      origin = m === "journal" && prev === "bag";
      if (origin) backSlot = sel;
      filter = pos = 0;
      tab =
        m === "shop"
          ? s >= 60
            ? "sell"
            : "buy"
          : m === "store"
            ? count(D.inv)
              ? "put"
              : "take"
            : m;
      if (m === "journal" || m === "plant")
        pos = Math.max(0, slots().indexOf(s));
    }
    root.setAttribute("aria-label", tr("田园菜单", "Meadow menu"));
    render();
    root.focus();
  }
  function back() {
    if (origin && mode === "journal") {
      show("bag", backSlot);
      return;
    }
    show("");
  }
  function flip(delta) {
    const n = mode === "plant" ? 6 : 12,
      next = (Math.floor(pos / n) + delta) * n;
    if (next >= 0 && next < items.length) {
      pos = next;
      render();
      satchelUI.rustle();
    }
  }
  root.onclick = (e) => {
    const cmd = e.target.closest("button")?.dataset.v;
    if (!cmd) return;
    if (cmd === "close" || cmd === "return") return back();
    if (cmd === "language") {
      D.en = 1 - D.en;
      update();
      return render();
    }
    if (mode === "settings") {
      if (cmd === "zh" || cmd === "en") D.en = Number(cmd === "en");
      if (cmd === "low" || cmd === "high") {
        liteGraphics = D.lite = cmd === "low";
        resize();
      }
      if (cmd === "mini") { D.noMini = !D.noMini; save(); }
      if (cmd === "hints") D.hints = D.hints === false;
      update();
      return render();
    }
    if (cmd === "prev" || cmd === "next") return flip(cmd === "prev" ? -1 : 1);
    if (cmd.startsWith("pick")) {
      pos = +cmd.slice(4);
      return render();
    }
    if (cmd.startsWith("filter")) {
      satchelUI.rustle();
      filter = +cmd.slice(6);
      pos = 0;
      return render();
    }
    if (cmd === "goods") return show("goods");
    if (cmd.startsWith("ware")) return furnish(+cmd.slice(4));
    if (cmd === "trade") {
      if (items[pos] !== sel || mode === "journal") return;
      const before = D.inv[sel],
        id = sel,
        action = tab;
      trade(tab === "take" ? -1 : 1);
      if (before !== D.inv[id]) {
        satchelUI.rustle();
        toast(
          crops[id >= 120 ? id - 60 : id % 60][D.en] +
            (["take", "buy"].includes(action) ? " +1" : " −1"),
        );
      }
      return;
    }
    if (mode === "goods") return show("shop", cmd === "sell" ? 60 : 0);
    tab = cmd;
    pos = filter = 0;
    render();
  };
  root.oninput = (e) => {
    if (e.target.id === "vVolume") {
      D.volume = +e.target.value;
      root.querySelector("output").textContent = D.volume + "%";
    }
  };
  root.onchange = () => {
    save();
    satchelUI.rustle();
  };
  function key(e) {
    if (!types.includes(mode)) return false;
    if (e.code === "Escape") {
      back();
      return true;
    }
    if (e.code === "Tab") {
      const all = [...root.querySelectorAll("button:enabled,input")],
        i = all.indexOf(document.activeElement);
      all[(i + (e.shiftKey ? -1 : 1) + all.length) % all.length].focus();
      return true;
    }
    if (mode === "settings" || mode === "goods") return false;
    if (e.code === "PageUp" || e.code === "PageDown") {
      flip(e.code === "PageUp" ? -1 : 1);
      return true;
    }
    const cols = mode === "plant" ? 6 : 4;
    const d = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -cols, ArrowDown: cols }[
      e.code
    ];
    if (d) {
      pos += d;
      render(true);
      return true;
    }
    return false;
  }
  return { hud, clock, prompt, enter, key, types };
})();
