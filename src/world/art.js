/* Procedural pixel art for the cozy world. Every sprite is drawn with canvas
 * rectangles so the project ships no binary assets and no licence worries. */

export const W = 320;
export const H = 224;

const INK = "#5a3552";

function mk(w, h) {
  const cv = document.createElement("canvas");
  cv.width = w;
  cv.height = h;
  const g = cv.getContext("2d", {willReadFrequently: true});
  g.imageSmoothingEnabled = false;
  return [cv, g];
}

function px(g, c, x, y, w = 1, h = 1) {
  g.fillStyle = c;
  g.fillRect(x, y, w, h);
}

function ell(g, c, cx, cy, rx, ry) {
  for (let y = -ry; y <= ry; y += 1) {
    const t = 1 - (y * y) / (ry * ry || 1);
    const hw = Math.round(rx * Math.sqrt(Math.max(t, 0)));
    px(g, c, Math.round(cx - hw), Math.round(cy + y), hw * 2 + 1, 1);
  }
}

function rng(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function hexRgb(c) {
  const n = parseInt(c.slice(1), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

function addOutline(cv, color = INK) {
  const w = cv.width;
  const h = cv.height;
  const g = cv.getContext("2d");
  const img = g.getImageData(0, 0, w, h);
  const s = img.data;
  const out = g.createImageData(w, h);
  out.data.set(s);
  const [r, gg, b] = hexRgb(color);
  const A = (x, y) => (x < 0 || y < 0 || x >= w || y >= h ? 0 : s[(y * w + x) * 4 + 3]);
  for (let y = 0; y < h; y += 1) {
    for (let x = 0; x < w; x += 1) {
      if (A(x, y) < 128 && (A(x - 1, y) >= 128 || A(x + 1, y) >= 128 || A(x, y - 1) >= 128 || A(x, y + 1) >= 128)) {
        const i = (y * w + x) * 4;
        out.data[i] = r;
        out.data[i + 1] = gg;
        out.data[i + 2] = b;
        out.data[i + 3] = 255;
      }
    }
  }
  g.putImageData(out, 0, 0);
  return cv;
}

/* A sprite is drawn on a (w x h) area with a 1px margin all round, then outlined. */
function sprite(w, h, draw, outline = true) {
  const [cv, g] = mk(w + 2, h + 2);
  g.translate(1, 1);
  draw(g, w, h);
  g.setTransform(1, 0, 0, 1, 0, 0);
  return outline ? addOutline(cv) : cv;
}

function flat(w, h, draw) {
  const [cv, g] = mk(w, h);
  draw(g, w, h);
  return cv;
}

function fromMap(rows, pal, outline = true) {
  return sprite(rows[0].length, rows.length, (g) => {
    rows.forEach((row, y) => {
      [...row].forEach((ch, x) => {
        if (pal[ch]) px(g, pal[ch], x, y);
      });
    });
  }, outline);
}

/* ------------------------------------------------------------------ tiles */

function floorWood() {
  return flat(16, 16, (g) => {
    px(g, "#ecc9a0", 0, 0, 16, 16);
    px(g, "#dcb58a", 0, 7, 16, 1);
    px(g, "#dcb58a", 0, 15, 16, 1);
    px(g, "#dcb58a", 5, 0, 1, 7);
    px(g, "#dcb58a", 12, 8, 1, 7);
    px(g, "#f4dcbb", 1, 1, 3, 1);
    px(g, "#f4dcbb", 8, 9, 3, 1);
  });
}

function floorChecker() {
  return flat(16, 16, (g) => {
    px(g, "#fde4ef", 0, 0, 16, 16);
    px(g, "#fbcde0", 0, 0, 8, 8);
    px(g, "#fbcde0", 8, 8, 8, 8);
    px(g, "#ffffff", 1, 1, 2, 1);
    px(g, "#ffffff", 9, 9, 2, 1);
  });
}

function floorGrass() {
  return flat(16, 16, (g) => {
    const R = rng(7);
    px(g, "#93d68f", 0, 0, 16, 16);
    for (let i = 0; i < 16; i += 1) {
      const x = Math.floor(R() * 15);
      const y = Math.floor(R() * 14);
      px(g, R() < 0.5 ? "#7fc67c" : "#a8e3a1", x, y, 1, R() < 0.5 ? 2 : 1);
    }
    px(g, "#ffffff", 10, 4, 1, 1);
    px(g, "#ffd1e4", 3, 12, 1, 1);
  });
}

function wallTile(base, stripe, dots) {
  return flat(16, 48, (g) => {
    px(g, base, 0, 0, 16, 48);
    if (dots) {
      [[4, 10], [12, 20], [4, 30], [12, 6]].forEach(([x, y]) => px(g, stripe, x, y, 2, 2));
    } else {
      px(g, stripe, 0, 0, 2, 40);
      px(g, stripe, 8, 0, 2, 40);
    }
    px(g, "#eaa6c6", 0, 0, 16, 2);
    px(g, "#f6bfd8", 0, 2, 16, 1);
    px(g, "#e9b3cc", 0, 38, 16, 2);
    px(g, "#f0b5d0", 0, 40, 16, 2);
    px(g, "#d98bb0", 0, 42, 16, 5);
    px(g, "#c77aa0", 0, 47, 16, 1);
  });
}

function hedge() {
  return flat(16, 40, (g) => {
    px(g, "#6bb36a", 0, 0, 16, 22);
    px(g, "#58a05a", 0, 4, 4, 3);
    px(g, "#58a05a", 8, 10, 5, 3);
    px(g, "#58a05a", 3, 16, 4, 3);
    px(g, "#86cc83", 6, 2, 4, 2);
    px(g, "#86cc83", 11, 14, 4, 2);
    px(g, "#86cc83", 0, 11, 3, 2);
    px(g, "#4f9552", 0, 20, 16, 2);
    px(g, "#fff7ef", 1, 24, 5, 16);
    px(g, "#fff7ef", 2, 23, 3, 1);
    px(g, "#fff7ef", 3, 22, 1, 1);
    px(g, "#fff7ef", 9, 24, 5, 16);
    px(g, "#fff7ef", 10, 23, 3, 1);
    px(g, "#fff7ef", 11, 22, 1, 1);
    px(g, "#eed7c9", 5, 24, 1, 16);
    px(g, "#eed7c9", 13, 24, 1, 16);
    px(g, "#f0d9c8", 0, 28, 16, 2);
    px(g, "#f0d9c8", 0, 35, 16, 2);
  });
}

/* ---------------------------------------------------------- wall decor */

function door() {
  return sprite(16, 30, (g) => {
    px(g, "#7a4f35", 0, 0, 16, 30);
    px(g, "#c8956d", 2, 2, 12, 28);
    [[4, 5], [9, 5], [4, 17], [9, 17]].forEach(([x, y]) => px(g, "#b8825a", x, y, 3, 9));
    px(g, "#f6c453", 11, 16, 2, 2);
  });
}

function gate() {
  return sprite(24, 34, (g) => {
    px(g, "#fff7ef", 0, 6, 3, 28);
    px(g, "#fff7ef", 21, 6, 3, 28);
    px(g, "#fff7ef", 2, 2, 20, 4);
    px(g, "#fff7ef", 4, 0, 16, 2);
    px(g, "#d9b88f", 3, 6, 18, 28);
    const R = rng(3);
    for (let i = 0; i < 14; i += 1) {
      const onTop = i < 8;
      const x = onTop ? 2 + i * 3 : i % 2 ? 0 : 21;
      const y = onTop ? 1 + (i % 2) * 2 : 8 + (i - 8) * 4;
      px(g, "#6bb36a", x, y, 2, 2);
      if (R() < 0.8) px(g, "#f472b6", x + 1, y, 2, 2);
    }
  });
}

function windowTex() {
  return sprite(26, 26, (g) => {
    px(g, "#ffffff", 3, 3, 20, 21);
    px(g, "#bfe6ff", 5, 5, 16, 17);
    px(g, "#e3f5ff", 6, 6, 5, 2);
    px(g, "#e3f5ff", 6, 9, 2, 4);
    px(g, "#ffffff", 12, 5, 2, 17);
    px(g, "#ffffff", 5, 13, 16, 2);
    px(g, "#f0c8da", 2, 24, 22, 2);
    px(g, "#f472b6", 0, 2, 5, 22);
    px(g, "#ec4899", 3, 2, 2, 22);
    px(g, "#f472b6", 21, 2, 5, 22);
    px(g, "#ec4899", 21, 2, 2, 22);
    px(g, "#fbb6d3", 0, 14, 5, 2);
    px(g, "#fbb6d3", 21, 14, 5, 2);
  });
}

function corkboard() {
  return sprite(34, 26, (g) => {
    const R = rng(11);
    px(g, "#a9744f", 0, 0, 34, 26);
    px(g, "#d9a066", 2, 2, 30, 22);
    for (let i = 0; i < 40; i += 1) {
      px(g, R() < 0.5 ? "#c98f58" : "#e8b97f", 2 + Math.floor(R() * 29), 2 + Math.floor(R() * 21));
    }
    const notes = [[5, 5, 8, 8, "#ffc2da"], [15, 4, 8, 8, "#fff2a6"], [24, 9, 6, 8, "#b7f0d0"], [7, 15, 8, 6, "#d8c8ff"]];
    notes.forEach(([x, y, w, h, c]) => {
      px(g, c, x, y, w, h);
      px(g, "#b4668c", x + 1, y + 3, w - 3, 1);
      px(g, "#b4668c", x + 1, y + 5, w - 4, 1);
      px(g, "#ef4444", x + Math.floor(w / 2), y, 1, 1);
    });
  });
}

function calendar() {
  return sprite(18, 22, (g) => {
    px(g, "#fffdf8", 0, 0, 18, 22);
    px(g, "#ef6b8f", 0, 0, 18, 5);
    px(g, INK, 3, 0, 1, 2);
    px(g, INK, 14, 0, 1, 2);
    for (let r = 0; r < 3; r += 1) {
      for (let c = 0; c < 4; c += 1) px(g, "#d9b5c8", 2 + c * 4, 8 + r * 4, 2, 2);
    }
    px(g, "#f472b6", 6, 12, 4, 4);
    px(g, "#ffffff", 7, 13, 2, 2);
  });
}

function bookshelf() {
  return sprite(34, 42, (g) => {
    const R = rng(5);
    const cols = ["#f472b6", "#c4b5fd", "#86efac", "#fde68a", "#93c5fd", "#fda4af", "#fdba74"];
    px(g, "#a9744f", 0, 0, 34, 42);
    px(g, "#8a5a3c", 2, 2, 30, 38);
    [13, 26, 38].forEach((by) => {
      let x = 3;
      while (x < 29) {
        const w = 2 + Math.floor(R() * 3);
        const h = 7 + Math.floor(R() * 4);
        px(g, cols[Math.floor(R() * cols.length)], x, by - h, w, h);
        x += w;
      }
      px(g, "#c8956d", 2, by, 30, 2);
    });
  });
}

function certWall() {
  return sprite(70, 28, (g) => {
    const seals = ["#4aa3df", "#ff9900", "#52b788", "#f472b6"];
    seals.forEach((s, i) => {
      const x = 2 + i * 17;
      px(g, "#e6b84a", x, 2, 15, 20);
      px(g, "#fffdf8", x + 1, 3, 13, 18);
      px(g, "#c9b7c4", x + 3, 6, 9, 1);
      px(g, "#c9b7c4", x + 3, 9, 9, 1);
      px(g, "#c9b7c4", x + 3, 11, 6, 1);
      px(g, s, x + 5, 14, 5, 5);
      px(g, "#ffffff", x + 7, 16, 1, 1);
      px(g, "#8a5a3c", x + 7, 0, 1, 2);
    });
  });
}

function photoFrames() {
  const pic = (g, x, y, w, h, sky, hill) => {
    px(g, sky, x, y, w, h);
    px(g, hill, x, y + Math.floor(h * 0.6), w, h - Math.floor(h * 0.6));
    px(g, "#ffe08a", x + w - 5, y + 2, 3, 3);
  };
  return sprite(50, 28, (g) => {
    px(g, "#f9a8c9", 0, 6, 13, 17);
    pic(g, 2, 8, 9, 13, "#ffd6e7", "#f472b6");
    px(g, "#ffffff", 14, 1, 22, 24);
    pic(g, 16, 3, 18, 20, "#bfe3ff", "#8fd18c");
    px(g, "#c8956d", 14, 25, 22, 1);
    px(g, "#c4b5fd", 37, 6, 13, 17);
    pic(g, 39, 8, 9, 13, "#e9defe", "#a78bfa");
  });
}

/* ----------------------------------------------------------- furniture */

function deskSetup() {
  return sprite(50, 32, (g) => {
    px(g, "#3b2a3a", 14, 0, 22, 15);
    px(g, "#cfe9ff", 16, 2, 18, 11);
    px(g, "#f472b6", 18, 4, 8, 1);
    px(g, "#7dd3a8", 18, 6, 12, 1);
    px(g, "#f6c453", 18, 8, 6, 1);
    px(g, "#a78bfa", 18, 10, 10, 1);
    px(g, "#8a7a8a", 23, 15, 4, 2);
    px(g, "#8a7a8a", 21, 17, 8, 1);
    px(g, "#d9a77a", 0, 17, 50, 6);
    px(g, "#f0c9a0", 0, 17, 50, 1);
    px(g, "#b9824f", 1, 23, 48, 8);
    px(g, "#a9744f", 4, 25, 18, 5);
    px(g, "#a9744f", 28, 25, 18, 5);
    px(g, "#f6c453", 12, 27, 2, 1);
    px(g, "#f6c453", 36, 27, 2, 1);
    px(g, "#8a5a3c", 1, 31, 3, 1);
    px(g, "#8a5a3c", 46, 31, 3, 1);
    px(g, "#ffffff", 16, 18, 16, 3);
    px(g, "#e8d9e1", 17, 19, 14, 1);
    px(g, "#ffffff", 35, 19, 3, 2);
    px(g, "#f9a8c9", 4, 12, 6, 5);
    px(g, "#ffffff", 5, 13, 4, 1);
    px(g, "#f9a8c9", 10, 13, 2, 3);
    px(g, "#6bb36a", 41, 11, 4, 4);
    px(g, "#f472b6", 40, 15, 6, 3);
  });
}

function chair() {
  return sprite(18, 22, (g) => {
    px(g, "#f472b6", 3, 0, 12, 10);
    px(g, "#fba3cf", 4, 1, 10, 2);
    px(g, "#f9a8c9", 2, 10, 14, 5);
    px(g, "#8a7a8a", 8, 15, 2, 4);
    px(g, "#6b5b6b", 3, 19, 12, 2);
  });
}

function plant(big) {
  const w = big ? 22 : 16;
  const h = big ? 36 : 26;
  return sprite(w, h, (g) => {
    const m = Math.floor(w / 2);
    px(g, "#e98fb5", m - 5, h - 10, 10, 10);
    px(g, "#f2a8c6", m - 6, h - 10, 12, 2);
    px(g, "#7a4f35", m - 5, h - 9, 10, 1);
    px(g, "#5fb26a", m - 1, 4, 2, h - 14);
    const leaves = big
      ? [[2, 14, 8, 4], [11, 12, 9, 4], [0, 20, 9, 4], [11, 19, 10, 4], [6, 6, 10, 5], [3, 9, 6, 3], [13, 8, 6, 3]]
      : [[1, 11, 6, 3], [9, 9, 6, 3], [0, 15, 7, 3], [9, 14, 7, 3], [5, 2, 6, 5]];
    leaves.forEach(([x, y, lw, lh]) => {
      px(g, "#5fb26a", x, y, lw, lh);
      px(g, "#86d58f", x + 1, y, Math.max(lw - 3, 1), 1);
    });
  });
}

function lamp() {
  return sprite(14, 34, (g) => {
    px(g, "#c8956d", 3, 32, 8, 2);
    px(g, "#a9744f", 6, 10, 2, 22);
    px(g, "#ffe08a", 4, 0, 6, 2);
    px(g, "#ffe08a", 3, 2, 8, 2);
    px(g, "#ffe08a", 2, 4, 10, 6);
    px(g, "#fff3bf", 4, 2, 3, 6);
  });
}

function glow() {
  return flat(64, 64, (g) => {
    const grad = g.createRadialGradient(32, 32, 2, 32, 32, 32);
    grad.addColorStop(0, "rgba(255,226,150,0.55)");
    grad.addColorStop(1, "rgba(255,226,150,0)");
    g.fillStyle = grad;
    g.fillRect(0, 0, 64, 64);
  });
}

function catBed() {
  return flat(28, 14, (g) => {
    ell(g, "#ec4899", 14, 7, 13, 6);
    ell(g, "#f472b6", 14, 7, 12, 5);
    ell(g, "#fbb6d3", 14, 7, 9, 4);
    px(g, "#ffe4f0", 13, 6, 2, 2);
    px(g, "#ffe4f0", 11, 4, 1, 1);
    px(g, "#ffe4f0", 14, 4, 1, 1);
    px(g, "#ffe4f0", 17, 4, 1, 1);
  });
}

function rug(w, h, outer, mid, inner) {
  return flat(w, h, (g) => {
    ell(g, outer, w / 2, h / 2, w / 2 - 1, h / 2 - 1);
    ell(g, mid, w / 2, h / 2, w / 2 - 5, h / 2 - 4);
    ell(g, inner, w / 2, h / 2, w / 2 - 12, h / 2 - 9);
    for (let i = 0; i < 6; i += 1) {
      px(g, outer, Math.round(w / 2 - 14 + i * 5), Math.round(h / 2), 2, 2);
    }
  });
}

function sofa() {
  return sprite(58, 32, (g) => {
    px(g, "#f472b6", 3, 0, 52, 13);
    px(g, "#fba3cf", 5, 2, 48, 2);
    px(g, "#f9a8c9", 6, 13, 46, 10);
    px(g, "#e063a2", 8, 23, 42, 2);
    px(g, "#ec4899", 0, 6, 8, 20);
    px(g, "#f472b6", 1, 7, 6, 3);
    px(g, "#ec4899", 50, 6, 8, 20);
    px(g, "#f472b6", 51, 7, 6, 3);
    px(g, "#fff1f7", 10, 8, 16, 11);
    px(g, "#d8c8ff", 32, 8, 16, 11);
    px(g, "#e9dcff", 33, 9, 14, 2);
    px(g, "#8a5a3c", 4, 27, 3, 4);
    px(g, "#8a5a3c", 51, 27, 3, 4);
  });
}

function coffeeTable() {
  return sprite(30, 18, (g) => {
    px(g, "#e5b88a", 1, 6, 28, 7);
    px(g, "#f3d2ac", 2, 6, 26, 1);
    px(g, "#b9824f", 2, 13, 26, 3);
    px(g, "#8a5a3c", 3, 16, 2, 2);
    px(g, "#8a5a3c", 25, 16, 2, 2);
    px(g, "#ffffff", 6, 2, 5, 4);
    px(g, "#f472b6", 6, 2, 5, 1);
    px(g, "#cfe9ff", 19, 3, 4, 3);
    px(g, "#f472b6", 19, 1, 3, 2);
    px(g, "#5fb26a", 20, 3, 1, 1);
  });
}

function recordTable() {
  return sprite(24, 26, (g) => {
    px(g, "#c8956d", 1, 10, 22, 14);
    px(g, "#a9744f", 3, 13, 18, 9);
    px(g, "#8a5a3c", 2, 24, 2, 2);
    px(g, "#8a5a3c", 20, 24, 2, 2);
    px(g, "#3b2a3a", 2, 8, 20, 3);
    ell(g, "#2a1f2a", 12, 6, 8, 4);
    ell(g, "#f472b6", 12, 6, 2, 1);
    px(g, "#d8d0d8", 19, 1, 1, 6);
    px(g, "#fbcde0", 6, 16, 2, 2);
    px(g, "#fbcde0", 11, 16, 2, 2);
    px(g, "#fbcde0", 16, 16, 2, 2);
  });
}

function doormat() {
  return flat(28, 12, (g) => {
    px(g, "#f472b6", 0, 0, 28, 12);
    px(g, "#fff4e6", 1, 1, 26, 10);
    ell(g, "#f9a8c9", 14, 7, 3, 2);
    [[8, 4], [11, 2], [16, 2], [19, 4]].forEach(([x, y]) => px(g, "#f9a8c9", x, y, 2, 2));
  });
}

/* --------------------------------------------------------------- garden */

function tree(cherry) {
  return sprite(40, 52, (g) => {
    const R = rng(cherry ? 21 : 22);
    px(g, "#8a5a3c", 17, 36, 6, 14);
    px(g, "#6e432c", 21, 36, 2, 14);
    px(g, "#8a5a3c", 15, 48, 10, 2);
    const base = cherry ? "#f9a8c9" : "#5fb26a";
    const hi = cherry ? "#fde2ee" : "#7bc977";
    const lo = cherry ? "#f472b6" : "#4e9a5c";
    ell(g, base, 20, 20, 18, 17);
    ell(g, lo, 24, 28, 13, 8);
    ell(g, hi, 14, 14, 9, 7);
    for (let i = 0; i < 18; i += 1) {
      px(g, cherry ? "#ffffff" : hi, 5 + Math.floor(R() * 30), 6 + Math.floor(R() * 26), 2, 1);
    }
  });
}

function bush() {
  return sprite(22, 16, (g) => {
    ell(g, "#5fb26a", 11, 9, 10, 6);
    ell(g, "#7bc977", 8, 6, 5, 3);
    [[5, 10], [14, 8], [10, 12]].forEach(([x, y]) => px(g, "#f472b6", x, y, 2, 2));
  });
}

function flowers(tone) {
  const heads = tone === 1 ? ["#f472b6", "#ffe08a", "#ffffff", "#c4b5fd"] : ["#ffffff", "#f9a8c9", "#fcd34d", "#f472b6"];
  return sprite(18, 10, (g) => {
    heads.forEach((c, i) => {
      const x = 2 + i * 4;
      px(g, "#5fb26a", x + 1, 4, 1, 6);
      px(g, c, x, 2 + (i % 2), 3, 3);
      px(g, "#ffe08a", x + 1, 3 + (i % 2), 1, 1);
    });
  });
}

function bench() {
  return sprite(38, 20, (g) => {
    px(g, "#c8956d", 2, 0, 34, 6);
    px(g, "#d9a77a", 3, 1, 32, 1);
    px(g, "#d9a77a", 3, 3, 32, 1);
    px(g, "#e5b88a", 1, 6, 36, 5);
    px(g, "#f9a8c9", 8, 5, 22, 3);
    px(g, "#b9824f", 1, 11, 36, 2);
    px(g, "#8a5a3c", 3, 13, 3, 6);
    px(g, "#8a5a3c", 32, 13, 3, 6);
  });
}

function mailbox() {
  return sprite(16, 32, (g) => {
    px(g, "#a9744f", 6, 14, 4, 17);
    px(g, "#f472b6", 1, 4, 14, 11);
    px(g, "#f472b6", 3, 3, 10, 1);
    px(g, "#fba3cf", 2, 5, 12, 2);
    px(g, INK, 4, 9, 8, 1);
    px(g, "#ef4444", 14, 0, 2, 7);
    px(g, "#ef4444", 11, 0, 3, 2);
    px(g, "#ffffff", 7, 11, 2, 2);
  });
}

/* --------------------------------------------------------------- bits */

function sparkle(frame) {
  const a = ["....#....", "....#....", "...###...", ".#######.", "#########", ".#######.", "...###...", "....#....", "....#...."];
  const b = [".........", "....#....", "....#....", "..#####..", ".#######.", "..#####..", "....#....", "....#....", "........."];
  return fromMap(frame === 0 ? a : b, {"#": "#ffd84d"}, true);
}

const MARKER = [".#######.", ".#######.", "..#####..", "...###...", "....#...."];
const HEART = [".##...##.", "####.####", "#########", "#########", ".#######.", "..#####..", "...###...", "....#...."];
const ZZZ = [".#####..", "....#...", "...#....", "..#.....", ".#####.."];
const NOTE = ["...####", "...#..#", "...#...", "...#...", ".###...", "####...", ".##...."];
const DOTS = ["..#########..", ".###########.", "#############", "#...........#", "#.#..#..#...#", "#...........#", ".###########.", "..###..######", "..##........."];

function shadow() {
  return flat(20, 8, (g) => {
    g.fillStyle = "rgba(90,53,82,0.22)";
    ell(g, "rgba(90,53,82,0.22)", 10, 4, 9, 3);
  });
}

/* ----------------------------------------------------------- world map */

export function buildWorldTextures() {
  return {
    floorWood: floorWood(),
    floorChecker: floorChecker(),
    floorGrass: floorGrass(),
    wallOffice: wallTile("#f8dcea", "#f4cfe2", false),
    wallLiving: wallTile("#fbe6ef", "#f6c6dc", true),
    hedge: hedge(),
    door: door(),
    gate: gate(),
    window: windowTex(),
    corkboard: corkboard(),
    calendar: calendar(),
    bookshelf: bookshelf(),
    certWall: certWall(),
    photoFrames: photoFrames(),
    deskSetup: deskSetup(),
    chair: chair(),
    plant: plant(false),
    plantBig: plant(true),
    lamp: lamp(),
    glow: glow(),
    catBed: catBed(),
    rugOffice: rug(66, 42, "#f472b6", "#f9a8c9", "#fde2ee"),
    rugLiving: rug(100, 58, "#c4b5fd", "#fbcde0", "#fff4e6"),
    sofa: sofa(),
    coffeeTable: coffeeTable(),
    recordTable: recordTable(),
    doormat: doormat(),
    treeGreen: tree(false),
    treeCherry: tree(true),
    bush: bush(),
    flowers1: flowers(1),
    flowers2: flowers(2),
    bench: bench(),
    mailbox: mailbox(),
    sparkle0: sparkle(0),
    sparkle1: sparkle(1),
    marker: fromMap(MARKER, {"#": "#f472b6"}),
    heart: fromMap(HEART, {"#": "#ff5d8f"}),
    zzz: fromMap(ZZZ, {"#": "#8f7fd1"}),
    note: fromMap(NOTE, {"#": "#8f7fd1"}),
    dots: fromMap(DOTS, {"#": "#ffffff", ".": "#ffe4f0"}),
    shadow: shadow()
  };
}

/* -------------------------------------------------------------- avatars */

export function drawAvatar(o, dir, f) {
  const GL = "#5a3552";
  const EYE = "#3b2a3a";
  return sprite(14, 22, (g) => {
    const step = f === 0 ? 0 : f === 1 ? 1 : -1;
    const frame = (x, y, w, h) => {
      px(g, GL, x, y, w, 1);
      px(g, GL, x, y + h - 1, w, 1);
      px(g, GL, x, y, 1, h);
      px(g, GL, x + w - 1, y, 1, h);
    };
    const acc = o.accessory;

    if (dir === "right") {
      if (o.style === "long") px(g, o.hair, 2, 3, 6, 11);
      if (o.style === "bun") px(g, o.hair, 1, 1, 3, 3);
      // legs
      if (f === 0) {
        px(g, o.pants, 5, 18, 4, 3);
        px(g, o.shoes, 5, 21, 5, 1);
      } else {
        const bx = step === 1 ? 4 : 5;
        const fx = step === 1 ? 8 : 7;
        px(g, o.pants, bx, 18, 3, 3);
        px(g, o.shoes, bx - 1, 21, 4, 1);
        px(g, o.pants, fx, 18, 3, 2);
        px(g, o.shoes, fx, 20, 4, 1);
      }
      px(g, o.outfit, 4, 11, 6, 7);
      px(g, o.outfitDark, 4, 16, 6, 2);
      px(g, o.skin, 6, 10, 2, 1);
      px(g, o.outfit, 6 + step, 12, 3, 5);
      px(g, o.skin, 6 + step, 17, 3, 1);
      px(g, o.skin, 3, 3, 8, 8);
      g.globalAlpha = 0.45;
      px(g, "#ff7aa8", 8, 8, 2, 1);
      g.globalAlpha = 1;
      px(g, EYE, 8, 6, 1, 2);
      px(g, "#c4566f", 9, 9, 1, 1);
      // hair
      const back = o.style === "long" ? 12 : o.style === "bob" ? 9 : 5;
      px(g, o.hair, 2, 2, 7, back > 9 ? 12 : back);
      px(g, o.hair, 3, 1, 8, 3);
      px(g, o.hair, 8, 3, 3, 2);
      if (o.style === "bun") px(g, o.hair, 2, 0, 3, 2);
      if (acc === "bow") {
        px(g, "#ff5d9e", 1, 1, 3, 3);
        px(g, "#ffd1e4", 2, 2, 1, 1);
      }
      if (acc === "ears") {
        px(g, o.hair, 4, 0, 3, 3);
        px(g, "#ffb3d1", 5, 1, 1, 2);
      }
      if (acc === "headphones") {
        px(g, "#3b2a3a", 3, 0, 8, 1);
        px(g, "#ff8fbf", 5, 5, 4, 5);
      }
      if (acc === "glasses") {
        frame(7, 5, 4, 3);
        px(g, GL, 4, 6, 3, 1);
      }
      return;
    }

    const back = dir === "up";
    if (o.style === "long" && !back) px(g, o.hair, 1, 3, 12, 11);
    const lA = step === 1 ? 2 : 3;
    const lB = step === -1 ? 2 : 3;
    px(g, o.pants, 4, 18, 3, lA);
    px(g, o.pants, 7, 18, 3, lB);
    px(g, o.shoes, 4, 18 + lA, 3, 1);
    px(g, o.shoes, 7, 18 + lB, 3, 1);
    const aL = step === 1 ? -1 : 0;
    const aR = step === -1 ? -1 : 0;
    px(g, o.outfit, 1, 12 + aL, 2, 5);
    px(g, o.skin, 1, 17 + aL, 2, 1);
    px(g, o.outfit, 11, 12 + aR, 2, 5);
    px(g, o.skin, 11, 17 + aR, 2, 1);
    px(g, o.outfit, 3, 11, 8, 7);
    px(g, o.outfitDark, 3, 16, 8, 2);
    if (!back) {
      px(g, o.outfitDark, 5, 14, 4, 2);
      px(g, o.skin, 6, 11, 2, 1);
    }
    px(g, o.skin, 2, 3, 10, 8);
    if (back) {
      px(g, o.hair, 1, 1, 12, 11);
      if (o.style === "long") px(g, o.hair, 2, 11, 10, 4);
    } else {
      g.globalAlpha = 0.45;
      px(g, "#ff7aa8", 3, 8, 2, 1);
      px(g, "#ff7aa8", 9, 8, 2, 1);
      g.globalAlpha = 1;
      px(g, EYE, 4, 6, 1, 2);
      px(g, EYE, 9, 6, 1, 2);
      px(g, "#c4566f", 6, 9, 2, 1);
      px(g, o.hair, 1, 1, 12, 3);
      px(g, o.hair, 2, 3, 10, 2);
      if (o.style === "bob") {
        px(g, o.hair, 1, 3, 2, 8);
        px(g, o.hair, 11, 3, 2, 8);
      } else if (o.style === "long") {
        px(g, o.hair, 1, 3, 2, 12);
        px(g, o.hair, 11, 3, 2, 12);
      } else {
        px(g, o.hair, 1, 3, 1, 3);
        px(g, o.hair, 12, 3, 1, 3);
      }
      if (o.style === "bun") px(g, o.hair, 5, 0, 4, 2);
    }
    if (acc === "bow" && !back) {
      px(g, "#ff5d9e", 9, 1, 2, 3);
      px(g, "#ff5d9e", 12, 1, 2, 3);
      px(g, "#ffb3d1", 11, 2, 1, 1);
    }
    if (acc === "ears") {
      px(g, o.hair, 2, 0, 3, 3);
      px(g, o.hair, 9, 0, 3, 3);
      if (!back) {
        px(g, "#ffb3d1", 3, 1, 1, 2);
        px(g, "#ffb3d1", 10, 1, 1, 2);
      }
    }
    if (acc === "headphones") {
      px(g, "#3b2a3a", 1, 0, 12, 1);
      px(g, "#3b2a3a", 0, 1, 1, 5);
      px(g, "#3b2a3a", 13, 1, 1, 5);
      px(g, "#ff8fbf", 0, 6, 2, 4);
      px(g, "#ff8fbf", 12, 6, 2, 4);
    }
    if (acc === "glasses" && !back) {
      frame(3, 5, 4, 3);
      frame(8, 5, 4, 3);
      px(g, GL, 7, 6, 1, 1);
    }
  });
}

export function drawCat(look, pose, frame = 0) {
  const eye = look.eye || "#3b2a3a";
  const stripe = look.stripe || look.base;
  const acc = look.accent || look.base;
  const patterns = (g, kind) => {
    if (look.pattern === "tabby") {
      if (kind === "walk") {
        [5, 8, 11].forEach((x) => px(g, stripe, x, 5, 1, 3));
        px(g, stripe, 14, 3, 1, 2);
        px(g, stripe, 16, 3, 1, 2);
      } else if (kind === "sit") {
        [5, 7, 9].forEach((x) => px(g, stripe, x, 7, 1, 3));
        px(g, stripe, 12, 2, 1, 2);
        px(g, stripe, 14, 2, 1, 2);
      } else {
        [6, 9, 12].forEach((x) => px(g, stripe, x, 6, 1, 3));
      }
    }
    if (look.pattern === "calico") {
      const [p1, p2] = look.patches || ["#f6b26b", "#8a8a8a"];
      if (kind === "walk") {
        px(g, p1, 4, 5, 4, 3);
        px(g, p2, 9, 6, 3, 3);
        px(g, p1, 12, 3, 3, 3);
      } else if (kind === "sit") {
        px(g, p1, 5, 7, 4, 4);
        px(g, p2, 10, 2, 3, 3);
      } else {
        px(g, p1, 5, 6, 5, 4);
        px(g, p2, 11, 7, 3, 3);
      }
    }
  };

  return sprite(20, 14, (g) => {
    if (pose === "sleep") {
      px(g, stripe === look.base ? acc : stripe, 2, 11, 10, 2);
      ell(g, look.base, 10, 9, 8, 4);
      ell(g, look.base, 15, 10, 3, 3);
      px(g, look.base, 14, 6, 2, 2);
      px(g, "#ffb3d1", 15, 7, 1, 1);
      px(g, eye, 15, 9, 2, 1);
      patterns(g, "sleep");
      return;
    }
    if (pose === "sit") {
      px(g, look.base, 1, 11, 5, 2);
      px(g, stripe, 1, 11, 1, 2);
      px(g, look.base, 4, 6, 8, 8);
      px(g, look.base, 10, 7, 3, 7);
      px(g, acc, 11, 10, 2, 4);
      px(g, look.base, 10, 2, 7, 6);
      px(g, look.base, 10, 0, 2, 2);
      px(g, look.base, 15, 0, 2, 2);
      px(g, "#ffb3d1", 11, 1, 1, 1);
      px(g, "#ffb3d1", 16, 1, 1, 1);
      px(g, eye, 14, 4, 1, 2);
      px(g, "#ff8fbf", 16, 6, 1, 1);
      patterns(g, "sit");
      return;
    }
    const legs = frame === 0 ? [[3, 4], [5, 3], [9, 3], [11, 4]] : [[3, 3], [5, 4], [9, 4], [11, 3]];
    px(g, look.base, 0, 3, 2, 7);
    px(g, look.base, 0, 2, 3, 2);
    px(g, stripe, 0, 5, 2, 1);
    legs.forEach(([x, h]) => {
      px(g, look.base, x, 10, 2, h);
      px(g, acc, x, 10 + h - 1, 2, 1);
    });
    px(g, look.base, 2, 5, 11, 6);
    px(g, acc, 4, 10, 7, 1);
    px(g, look.base, 12, 3, 6, 6);
    px(g, look.base, 12, 1, 2, 2);
    px(g, look.base, 16, 1, 2, 2);
    px(g, "#ffb3d1", 13, 2, 1, 1);
    px(g, "#ffb3d1", 17, 2, 1, 1);
    px(g, eye, 15, 5, 1, 2);
    px(g, "#ff8fbf", 17, 7, 1, 1);
    patterns(g, "walk");
  });
}

export const NPC_LOOK = {
  skin: "#ffdcc4",
  hair: "#f472b6",
  style: "long",
  outfit: "#fff5fa",
  outfitDark: "#f9a8c9",
  pants: "#7f9bd6",
  shoes: "#ffffff",
  accessory: "headphones"
};
