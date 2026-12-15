// Kept separate from the inventory so the existing save format stays unchanged.
const satchelUI = (() => {
  const art = ["garden", "greens", "fruits", "flowers"];
  const host = document.getElementById("satchel"),
    sheet = document.getElementById("insideBag"),
    held = document.getElementById("held");
  let page = 0,
    index = 0,
    book = false,
    returnTo = 0,
    items = [],
    sound;
  const pages = () => (book ? 5 : 2);

  // Pixel bounds include a transparent gutter around each painted silhouette.
  const bounds = [
    [79, 51, 243, 276],
    [365, 76, 239, 240],
    [658, 63, 223, 263],
    [933, 73, 279, 241],
    [54, 362, 272, 249],
    [374, 364, 218, 245],
    [646, 355, 247, 262],
    [955, 360, 228, 258],
    [55, 644, 257, 270],
    [349, 648, 248, 266],
    [638, 674, 240, 219],
    [916, 653, 294, 253],
    [55, 948, 260, 255],
    [336, 945, 281, 263],
    [650, 941, 232, 268],
    [933, 943, 259, 265],
    [73, 47, 205, 252],
    [365, 37, 230, 276],
    [662, 35, 226, 268],
    [954, 48, 243, 252],
    [45, 361, 255, 241],
    [344, 342, 265, 263],
    [654, 337, 257, 283],
    [947, 343, 270, 261],
    [38, 640, 270, 267],
    [344, 637, 268, 278],
    [641, 655, 259, 244],
    [954, 637, 263, 274],
    [40, 944, 261, 275],
    [356, 953, 228, 247],
    [636, 956, 267, 260],
    [956, 939, 255, 280],
    [26, 41, 277, 253],
    [348, 40, 256, 256],
    [652, 25, 268, 280],
    [971, 41, 238, 256],
    [22, 346, 283, 260],
    [372, 328, 219, 288],
    [640, 349, 265, 253],
    [947, 323, 284, 292],
    [44, 638, 233, 282],
    [334, 637, 251, 283],
    [663, 643, 246, 274],
    [957, 649, 271, 266],
    [30, 945, 242, 276],
    [329, 951, 273, 270],
    [644, 952, 275, 263],
    [955, 952, 277, 270],
    [54, 50, 245, 254],
    [349, 51, 251, 253],
    [654, 48, 241, 256],
    [953, 48, 244, 256],
    [53, 344, 241, 254],
    [348, 344, 249, 254],
    [652, 344, 258, 248],
    [962, 341, 234, 257],
    [46, 634, 239, 260],
    [344, 643, 239, 251],
    [640, 637, 270, 257],
    [949, 634, 269, 260],
    [43, 948, 254, 258],
    [331, 961, 283, 211],
    [640, 945, 243, 259],
    [950, 945, 260, 268],
  ];
  function icon(n, extra = "") {
    const [x, y, w, h] = bounds[n],
      size = Math.max(w, h);
    const style =
      "background-image:url(assets/ui/bag/" +
      art[n >> 4] +
      ".webp);background-size:" +
      125400 / w +
      "% " +
      125400 / h +
      "%;background-position:" +
      (x * 100) / (1254 - w) +
      "% " +
      (y * 100) / (1254 - h) +
      "%;width:" +
      (100 * w) / size +
      "%;height:" +
      (100 * h) / size +
      "%";
    return (
      '<span aria-hidden="true" class="paintIcon ' +
      extra +
      '"><i style="' +
      style +
      '"></i></span>'
    );
  }
  const cropIndex = (j) => (j < 60 ? j : j - 60);
  const itemArt = (j) =>
    j < 60
      ? icon(62).replace("</span>", icon(j) + "</span>")
      : icon(cropIndex(j));
  const title = (j) =>
    crops[cropIndex(j)][D.en] + (j < 60 ? tr("种子", " seeds") : "");
  const known = (j) => !book || D.found.includes(j - 60);
  function rustle() {
    try {
      sound ??= new AudioContext();
      const n = Math.round(sound.sampleRate * 0.17),
        b = sound.createBuffer(1, n, sound.sampleRate),
        data = b.getChannelData(0);
      let prev = 0;
      for (let i = 0; i < n; i++) {
        prev = 0.82 * prev + 0.18 * (Math.random() - 0.5);
        data[i] = prev * 0.38 * Math.sin((Math.PI * i) / n) ** 2;
      }
      const src = sound.createBufferSource();
      src.buffer = b;
      src.connect(sound.destination);
      src.start();
    } catch {}
  }
  function move(delta) {
    const next = Math.max(0, Math.min(pages() - 1, page + delta));
    if (page === next) return;
    rustle();
    page = next;
    index = page * 12;
    render();
  }
  function toggle() {
    if (book) {
      book = false;
      index = returnTo;
    } else {
      returnTo = index;
      book = true;
      index = Math.min(59, Math.max(0, (items[index] ?? 60) % 60));
    }
    page = Math.floor(index / 12);
    rustle();
    render();
  }
  function render() {
    items = book
      ? Array.from({ length: 60 }, (_, k) => 60 + k)
      : D.inv.flatMap((v, j) => (v > 0 ? [j] : []));
    const j = items[index],
      has = j !== undefined,
      open = has && known(j),
      k = has ? cropIndex(j) : 0;
    const list = Array.from({ length: 12 }, (_, n) => {
      const pos = page * 12 + n,
        id = items[pos];
      if (id === undefined) return '<span aria-hidden="true"></span>';
      return (
        '<button data-pos="' +
        pos +
        '" aria-label="' +
        (known(id) ? title(id) : tr("未发现", "Undiscovered")) +
        (book ? "" : " × " + D.inv[id]) +
        '" aria-pressed="' +
        (index === pos) +
        '"><span class="cellArt ' +
        (known(id) ? "" : "unseen") +
        '">' +
        itemArt(id) +
        "</span>" +
        (book ? "" : '<span class="qty">' + D.inv[id] + "</span>") +
        "</button>"
      );
    }).join("");
    const isSeed = j < 60,
      kind = isSeed
        ? tr("种子", "Seed")
        : k >= 60
          ? tr("野外", "Wild")
          : k >= 40 || (k >= 6 && k <= 9)
            ? tr("花卉", "Flower")
            : k >= 29 || k === 5
              ? tr("水果", "Fruit")
              : tr("蔬菜", "Veg");
    const plot = !book && typeof near === "number";
    const clear = plot && D.plots[near],
      plant = plot && !clear && isSeed;
    const actButton =
      clear || plant
        ? '<button class="actionBag" data-do="' +
          (clear ? "clear" : "sow") +
          '">' +
          (clear ? tr("清除作物", "Clear plot") : tr("播种", "Plant")) +
          "</button>"
        : "";
    const details = open
      ? itemArt(j) +
        "<div><strong>" +
        title(j) +
        ' <span class="kind">' +
        kind +
        "</span></strong><small>" +
        (isSeed
          ? tr("生长 " + days(k) + " 天", "Grows in " + days(k) + " days") +
            (season() === fav(k) ? tr(" · 当季", " · In season") : "")
          : tr("售价", "Value") + ' <i class="coin"></i> ' + crops[k][4]) +
        "</small></div>"
      : book
        ? tr("尚未收获 · 收获后解锁", "Harvest to discover")
        : tr(
            items.length ? "这一页还是空的" : "背包里还没有物品",
            items.length ? "This page is empty" : "Your backpack is empty",
          );
    const heading = book ? tr("收获图鉴", "Journal") : tr("背包", "Backpack");
    host.setAttribute("aria-label", heading);
    held.innerHTML = open ? itemArt(j) : "";
    sheet.innerHTML =
      '<div class="bagRow">' +
      (book
        ? icon(63, "journalArt")
        : '<span class="journalArt packMark"></span>') +
      "<strong>" +
      heading +
      '</strong><span class="meter">' +
      (book ? D.found.length + "/60" : items.length + "/24") +
      '</span><button id="bagLang" data-do="lang">' +
      tr("EN", "中文") +
      '</button><button class="bagClose" aria-label="' +
      tr("关闭", "Close") +
      '" data-do="close">×</button></div><div id="slots">' +
      list +
      '</div><div id="turns" class="bagRow"><button data-do="prev" aria-label="' +
      tr("上一页", "Previous") +
      '" ' +
      (!page ? "disabled" : "") +
      ">‹</button>" +
      (page + 1) +
      " / " +
      pages() +
      '<button data-do="next" aria-label="' +
      tr("下一页", "Next") +
      '" ' +
      (page === pages() - 1 ? "disabled" : "") +
      '>›</button></div><div id="description" class="bagRow" aria-live="polite">' +
      details +
      actButton +
      '</div><button id="openJournal" data-do="journal">' +
      (book
        ? "‹　" + tr("返回背包", "Back to bag")
        : icon(63) +
          tr("收获图鉴", "Harvest journal") +
          "　" +
          D.found.length +
          "/60") +
      "</button>";
    if (has && !book) sel = j;
  }
  function select(i, focus) {
    if (i < 0 || i >= items.length) return;
    if (page !== Math.floor(i / 12)) rustle();
    index = i;
    page = Math.floor(i / 12);
    render();
    if (focus) sheet.querySelector("[aria-pressed=true]")?.focus();
  }
  sheet.onclick = (e) => {
    const b = e.target.closest("button");
    if (!b) return;
    const cmd = b.dataset.do;
    if (b.dataset.pos !== undefined)
      return select(+b.dataset.pos, e.detail === 0);
    if (cmd === "lang") {
      D.en = 1 - D.en;
      update();
      render();
    }
    if (cmd === "close") show("");
    if (cmd === "journal") toggle();
    if (cmd === "prev" || cmd === "next") move(cmd === "prev" ? -1 : 1);
    if (
      cmd === "clear" &&
      D.plots[near] &&
      confirm(tr("清除此格作物？", "Clear this plot?"))
    )
      clearPlot();
    if (
      cmd === "sow" &&
      typeof near === "number" &&
      !D.plots[near] &&
      items[index] < 60
    ) {
      mode = "plant";
      sel = items[index];
      trade(1);
    }
  };
  function key(e) {
    if (e.code === "Escape" && book) {
      toggle();
      return true;
    }
    if (e.code === "PageDown" || e.code === "PageUp") {
      move(e.code === "PageUp" ? -1 : 1);
      return true;
    }
    const n = { ArrowLeft: -1, ArrowRight: 1, ArrowDown: 4, ArrowUp: -4 }[
      e.code
    ];
    if (n) {
      select(index + n, true);
      return true;
    }
    if (e.code === "Tab") {
      const all = [...sheet.querySelectorAll("button:not(:disabled)")],
        i = all.indexOf(document.activeElement);
      all[(i + (e.shiftKey ? -1 : 1) + all.length) % all.length].focus();
      return true;
    }
    return false;
  }
  return {
    key,
    itemArt,
    open() {
      book = false;
      page = index = 0;
      host.style.setProperty("--pulp", grain.style.backgroundImage);
      render();
      host.focus();
    },
  };
})();
