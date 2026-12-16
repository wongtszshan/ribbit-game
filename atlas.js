// North up. Both views sample a single 200 m square in world space.
function makeAtlas() {
  const wrap = document.createElement("div");
  wrap.innerHTML = `<style>
 #locator{position:fixed;right:3%;top:calc(4% + 52px);padding:3px;background:#fff0c9;border-radius:50%;box-shadow:0 2px 0 #81522c,0 4px 14px #382b1d44}
 #locator canvas,#atlas canvas{position:static;display:block;width:100%;height:auto}
 #locator canvas{width:clamp(72px,10vw,122px);border-radius:50%}
 #locator.compact{border-radius:24px}#locator.compact b{position:static;display:block;transform:none;padding:7px 12px}
 #locator b{position:absolute;bottom:-7px;left:50%;transform:translateX(-50%);background:#fff1cd;color:#61442a;border-radius:20px;padding:2px 8px;font-size:12px}
 #bearing{position:fixed;top:14%;left:50%;transform:translateX(-50%);pointer-events:none;color:#fff4d8;background:#57371fe6;padding:6px 13px;border-radius:22px}
 #bearing b{display:inline-block;color:#ffc264;margin-right:7px}
 #atlas{border:2px solid #c79761;color:#59391f;background:#ffedc6;width:min(90vw,calc(95dvh - 110px),800px);max-width:94vw;box-sizing:content-box;padding:10px;border-radius:20px;box-shadow:0 14px 60px #38211250;font:600 14px system-ui,sans-serif}
 #atlas::backdrop{background:#18271285;backdrop-filter:blur(5px)}
 #atlas section{display:flex;align-items:center;justify-content:space-between;gap:5px;min-height:38px}
 #atlas strong{font-size:18px;color:#884522}
 #atlas button{padding:5px 10px;white-space:nowrap}
 #atlas canvas{cursor:crosshair;border-radius:12px}
 #atlas small{font-size:clamp(11px,2vw,14px)}
 @media(max-height:480px){#atlas{font-size:11px;padding:4px;width:calc(95dvh - 74px)}#atlas section{min-height:30px}#atlas strong{font-size:13px}}
 </style><button hidden id="locator"><canvas width="256" height="256"></canvas><b>M</b></button><div hidden id="bearing"><b>↑</b><span></span></div>
 <dialog id="atlas" aria-labelledby="atlasTitle"><section><strong id="atlasTitle"></strong><small></small><button autofocus>×</button></section><canvas width="1200" height="1200"></canvas><section><small></small><button></button></section></dialog>`;
  document.body.append(wrap);
  const [, mini, guide, dialog] = wrap.children;
  const view = dialog.querySelector("canvas"),
    [exit, clear] = dialog.querySelectorAll("button"),
    [area, hint] = dialog.querySelectorAll("small");
  const sheet = () => {
    const c = document.createElement("canvas");
    c.width = c.height = 1200;
    return c.getContext("2d");
  };
  const base = sheet(),
    mist = sheet(),
    paper = sheet(),
    g = view.getContext("2d"),
    m = mini.firstChild.getContext("2d");
  const places = [
    [4, -6, "小屋", "Home", 0, -12, -1],
    [-12, -4, "狐狸商店", "Shop", -12, -6, 0],
    [1, -29, "风车", "Mill", 9, -2, 1],
    [-28, 9, "果园", "Orchard", -9, 7, 2],
    [28, 0, "花田", "Flowers", 9, 6, 3],
    [-4, 20, "睡莲湾", "Lily Cove", 13, 1, 4],
    [-6, -77, "溪源瀑布", "Brook Falls", 0, -10, 4],
    [-63, -48, "松露森林", "Truffle Woods", 0, 9, 5],
    [48, -65, "白石山谷", "White Stone", 0, 9, 6],
    [64, 6, "樱花山丘", "Cherry Hill", 0, 9, 7],
    [55, 73, "灯塔", "Lighthouse", 0, -12, 8],
    [19, 79, "贝壳海岸", "Shell Coast", 0, 9, 4],
  ];
  function line(c, pts, color, w, fill) {
    c.beginPath();
    for (const p of pts) c.lineTo(...p);
    if (fill) {
      c.fillStyle = fill;
      c.fill();
    }
    c.lineJoin = c.lineCap = "round";
    c.strokeStyle = color;
    c.lineWidth = w;
    c.stroke();
  }
  function oval(c, x, z, r, h, color) {
    c.fillStyle = color;
    c.beginPath();
    c.ellipse(x, z, r, h, 0, 0, 2 * Math.PI);
    c.fill();
  }
  function stamp(c, x, z, k) {
    c.save();
    c.translate(x, z);
    const ink = "#794936",
      red = "#ce5934",
      white = "#fff2cf",
      wood = "#95542c";
    const path = (pts, f, w = 0.35) => line(c, pts, ink, w, f);
    oval(c, 0, 1, 4, 1.3, "#52402246");
    if (k <= 1 || k === 8) {
      const r = k === 8 ? 1.25 : 3,
        h = k === 8 ? 6 : 4;
      path(
        [
          [-r, 1],
          [-r * 0.8, -h],
          [r * 0.8, -h],
          [r, 1],
          [-r, 1],
        ],
        white,
      );
      path(
        [
          [-r - 1, -h],
          [0, -h - 2.5],
          [r + 1, -h],
          [-r - 1, -h],
        ],
        red,
      );
      c.fillStyle = k === 8 ? red : wood;
      c.fillRect(-r * 0.4, -2, r * 0.8, 3);
      if (k === 0)
        for (let i = -3; i <= 3; i++)
          oval(c, i, -3, 0.62, 1, i % 2 ? white : "#edaa43");
      if (k === 1) {
        c.translate(0, -4);
        c.rotate(0.55);
        for (let i = 0; i < 4; i++) {
          path(
            [
              [0, 0],
              [0, -4],
              [1, -4],
              [1, -1],
            ],
            white,
          );
          c.rotate(Math.PI / 2);
        }
      }
    } else if (k === 4) {
      for (let j = -1; j <= 1; j++)
        line(
          c,
          [
            [-4, j * 1.6],
            [-2, j * 1.6 - 0.6],
            [1, j * 1.6],
            [3, j * 1.6 - 0.6],
          ],
          white,
          0.75,
        );
    } else if (k === 6) {
      path(
        [
          [-6, 1],
          [-1, -7],
          [5, 1],
        ],
        "#a28e74",
      );
      path(
        [
          [-3.4, -3],
          [-1, -7],
          [2, -3],
          [-1, -4],
        ],
        white,
      );
    } else if (k === 5) {
      for (let i of [-3, 3, 0]) {
        let y = i ? 1 : 0;
        path(
          [
            [i - 2, y],
            [i, y - 6],
            [i + 2, y],
            [i - 2, y],
          ],
          i ? "#638457" : "#416748",
        );
      }
    } else {
      line(
        c,
        [
          [0, 1],
          [0, -3],
        ],
        wood,
        0.9,
      );
      for (let j = 0; j < 6; j++)
        oval(
          c,
          2 * cos(j * 1.047),
          -3 + 2 * sin(j * 1.047),
          1.75,
          1.7,
          k === 7 ? "#ee9c92" : k === 3 ? white : "#54743c",
        );
      oval(c, 0, -3, 1.3, 1.3, k === 2 ? red : "#ffbd4d");
    }
    c.restore();
  }
  let built = false,
    dirty = true,
    prev = "",
    lastMini = -Infinity,
    target = D.pin || null;
  const seen = new Set(D.tracks || []);
  function uncover(x, z, r) {
    const fade = mist.createRadialGradient(x, z, r * 0.54, x, z, r);
    fade.addColorStop(0, "black");
    fade.addColorStop(1, "transparent");
    mist.fillStyle = fade;
    mist.fillRect(x - r, z - r, 2 * r, 2 * r);
  }
  function build() {
    for (const c of [base, mist, paper, g])
      c.setTransform(6, 0, 0, 6, 600, 600);
    base.drawImage(map.image, -128, -128, 256, 256);
    base.fillStyle = "#ffeab638";
    base.fillRect(-100, -100, 200, 200);
    const coast = [],
      banks = [];
    for (let i = -100; i <= 100; i += 0.5) {
      coast.push([i, terrain.coast(i)]);
      if (i >= -80 && i <= 89) {
        banks.push([stream.edge(i, -1), i]);
        banks.unshift([stream.edge(i, 1), i]);
      }
    }
    line(base, banks, "#fff0c5", 0.55, "#57b2af");
    line(base, [[-100, 101], ...coast, [100, 101]], "#fff1ce", 1, "#69babc");
    for (let i = 0; i < 45; i++)
      oval(base, 97 * sin(i * 14), 94 + 4 * cos(i * 9), 1.8, 0.19, "#d0f1da");
    for (let z of [-28.4, 1, 28.4]) {
      line(
        base,
        [
          [-9, z],
          [-3, z],
        ],
        "#714327",
        3,
      );
      for (let x = -9; x <= -3; x += 0.8)
        line(
          base,
          [
            [x, z - 1],
            [x, z + 1],
          ],
          "#edb778",
          0.58,
        );
    }
    for (let k of [5, 6, 7])
      for (let j = 0; j < 10; j++) {
        const [x, z] = places.find((p) => p[6] === k);
        base.save();
        base.scale(0.65, 0.65);
        stamp(
          base,
          (x + sin(j * 8) * (12 + j)) / 0.65,
          (z + cos(j * 8) * (12 + j)) / 0.65,
          k,
        );
        base.restore();
      }
    mist.fillStyle = "#fff6dfaa";
    mist.fillRect(-100, -100, 200, 200);
    mist.globalCompositeOperation = "destination-out";
    uncover(0, 0, 41);
    for (let key of seen) {
      const [x, z] = key.split(",").map(Number);
      uncover(x, z, 22);
    }
    built = true;
  }
  function refresh() {
    if (!built) build();
    if (!dirty) return;
    paper.drawImage(base.canvas, -100, -100, 200, 200);
    for (let [x, z, , , , , k] of places) stamp(paper, x, z, k);
    paper.drawImage(mist.canvas, -100, -100, 200, 200);
    dirty = false;
  }
  function marker(c, x, z, a, s) {
    c.save();
    c.translate(x, z);
    c.rotate(-a);
    c.scale(s, s);
    line(
      c,
      [
        [-2, -3],
        [0, -6],
        [2, -3],
      ],
      "#fff3db",
      0.5,
      "#be4926",
    );
    c.rotate(a);
    oval(c, 0, 0, 3.4, 3.4, "#79442c");
    oval(c, 0, 0, 3, 3, "#fff3d7");
    for (let i of [-1, 1]) {
      oval(c, i, -2.6, 0.78, 1.6, "#fff3d7");
      oval(c, i, -3, 0.4, 0.9, "#e98969");
      oval(c, i, 0, 0.33, 0.55, "#4d3225");
    }
    oval(c, 0, 0.8, 0.47, 0.36, "#c65c32");
    c.restore();
  }
  function pin(c) {
    if (!target) return;
    const [x, z] = target;
    line(
      c,
      [
        [x, z],
        [x, -7 + z],
      ],
      "#813522",
      0.8,
    );
    line(
      c,
      [
        [x, z - 8],
        [x + 5, z - 6],
        [x, z - 4],
        [x, z - 8],
      ],
      "#fff1cf",
      0.45,
      "#c84124",
    );
  }
  function draw() {
    refresh();
    g.drawImage(paper.canvas, -100, -100, 200, 200);
    g.font = "bold 4.4px system-ui,sans-serif";
    g.textAlign = "center";
    g.lineWidth = 1.25;
    g.strokeStyle = "#fff3d4";
    g.fillStyle = "#513829";
    for (let [x, z, cn, en, dx, dz] of [
      ...places,
      [89, -83, "↑ 北", "↑ N", 0, 0],
    ]) {
      g.strokeText(tr(cn, en), x + dx, z + dz);
      g.fillText(tr(cn, en), x + dx, z + dz);
    }
    const { x, z } = bunny.position;
    marker(g, x, z, bunny.rotation.y, 1.08);
    pin(g);
    area.textContent = compass.textContent || tr("苔溪村", "Mossbrook");
    hint.textContent = target
      ? tr("距标记 ", "Pin · ") +
        Math.round(hypot(target[0] - x, target[1] - z)) +
        " m"
      : tr("点击地图标记目的地", "Tap to mark a destination");
    clear.hidden = !target;
  }
  function open() {
    if (mode || inside || !cover.hidden || trip || dialog.open) return;
    keys = {};
    joy = [0, 0];
    dialog.querySelector("strong").textContent = tr(
      "苔溪手绘地图",
      "Mossbrook",
    );
    exit.ariaLabel = tr("关闭", "Close");
    clear.textContent = tr("清除标记", "Clear");
    draw();
    dialog.showModal();
  }
  mini.onclick = open;
  exit.onclick = () => dialog.close();
  clear.onclick = () => {
    target = D.pin = null;
    save();
    draw();
  };
  view.onclick = (e) => {
    const r = view.getBoundingClientRect(),
      x = ((e.clientX - r.left) * 200) / r.width - 100,
      z = ((e.clientY - r.top) * 200) / r.height - 100;
    for (let d = 0; d <= 6; d += 0.5)
      for (let a = 0; a < 6.28; a += 0.25) {
        const u = x + d * cos(a),
          v = z + d * sin(a);
        if (free(u, v)) {
          target = D.pin = [u, v];
          save();
          draw();
          return;
        }
      }
    hint.textContent = tr("请选择陆地", "Choose a point on land");
  };
  function tick(p, t) {
    mini.hidden = guide.hidden = true;
    if (inside || mode || trip) return;
    const x = Math.round(p.x / 5) * 5,
      z = Math.round(p.z / 5) * 5,
      key = x + "," + z;
    if (!seen.has(key)) {
      seen.add(key);
      D.tracks = [...seen];
      save();
      if (built) uncover(x, z, 22);
      dirty = true;
    }
    if (target) {
      const dx = target[0] - p.x,
        dz = target[1] - p.z,
        d = hypot(dx, dz);
      if (d < 2) {
        target = D.pin = null;
        save();
        toast(tr("抵达标记点", "Destination reached"));
      } else {
        guide.hidden = false;
        guide.firstChild.style.transform =
          "rotate(" + (Math.atan2(dx, -dz) + yaw) + "rad)";
        guide.lastChild.textContent = Math.ceil(d) + " m";
      }
    }
    mini.hidden = false;
    mini.classList.toggle("compact",!!D.noMini);
    mini.firstChild.style.display = D.noMini ? "none" : "block";
    mini.lastChild.textContent = D.noMini ? tr("地图 M", "Map M") : "M";
    mini.ariaLabel = tr("世界地图 M", "World map M");
    if (D.noMini || t - lastMini < 90) return;
    lastMini = t;
    const state = [p.x, p.z, bunny.rotation.y, target].join(":");
    if (prev === state && !dirty) return;
    prev = state;
    refresh();
    m.setTransform(4, 0, 0, 4, 128 - 4 * p.x, 128 - 4 * p.z);
    m.fillStyle = "#ffebc2";
    m.fillRect(p.x - 32, p.z - 32, 64, 64);
    m.drawImage(paper.canvas, -100, -100, 200, 200);
    pin(m);
    marker(m, p.x, p.z, bunny.rotation.y, 1.34);
  }
  return { open, tick, dialog };
}
