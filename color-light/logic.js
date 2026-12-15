// 调色光：纯规则（无 DOM），浏览器和 node 校验脚本共用。
// 颜色用位掩码：红 1、黄 2、蓝 4，混色 = 按位或（颜料规则：红+黄=橙，黄+蓝=绿，红+蓝=紫）。
(function (root) {
  const R = 1, Y = 2, B = 4;
  const COLOR_BY_CHAR = { R, Y, B, O: R | Y, G: Y | B, P: R | B };
  const DIRS = { '>': [1, 0], '<': [-1, 0], '^': [0, -1], 'v': [0, 1] };

  // 关卡格式：每格两个字符，空格分隔。按「解开」的状态书写，载入时再打乱可旋转镜子。
  //   ..  空      ##  墙
  //   R>  光源（颜色 R/Y/B + 方向 > < ^ v）
  //   /m \m  可旋转镜子（点一下在 / 和 \ 之间切换）    /f \f  固定镜子
  //   /s \s  分光镜（可旋转）：一束反射、一束直穿，同色
  //   gO  宝石（R Y B O G P），收到的光混起来正好是这个颜色才亮
  //   P>  棱镜：吃进所有射入的光，混色后朝箭头方向射出
  function parse(rows) {
    const grid = rows.map(r => r.trim().split(/\s+/));
    const h = grid.length, w = grid[0].length;
    const cells = [];
    for (let y = 0; y < h; y++) {
      if (grid[y].length !== w) throw new Error('row ' + y + ' width mismatch');
      for (let x = 0; x < w; x++) {
        const t = grid[y][x];
        let c;
        if (t === '..') c = { k: 'empty' };
        else if (t === '##') c = { k: 'wall' };
        else if (t[0] === '/' || t[0] === '\\') c = { k: 'mirror', m: t[0], rot: t[1] !== 'f', split: t[1] === 's' };
        else if (t[0] === 'g') c = { k: 'gem', color: COLOR_BY_CHAR[t[1]] };
        else if (t[0] === 'P') c = { k: 'prism', dir: DIRS[t[1]] };
        else if ('RYB'.includes(t[0]) && DIRS[t[1]]) c = { k: 'source', color: COLOR_BY_CHAR[t[0]], dir: DIRS[t[1]] };
        else if ('RYB'.includes(t[1]) && DIRS[t[0]]) c = { k: 'source', color: COLOR_BY_CHAR[t[1]], dir: DIRS[t[0]] };
        else throw new Error('bad token ' + t + ' at ' + x + ',' + y);
        cells.push(c);
      }
    }
    return { w, h, cells };
  }

  function clone(level) {
    return { w: level.w, h: level.h, cells: level.cells.map(c => ({ ...c })) };
  }

  // '/'：右→上；'\'：右→下
  function reflect(m, dx, dy) {
    return m === '/' ? [-dy, -dx] : [dy, dx];
  }

  // 一个发光点射出的光：遇到分光镜一分为二（一束照常反射，一束直穿），所以返回多段。
  // 每段 { pts, hit: 挡住它的格子下标或 -1, lastEmpty: 最后一段上最后经过的空格, loop }
  function walk(level, si, dir) {
    const { w, h, cells } = level;
    const out = [];
    const seen = new Set();
    const stack = [{ x: si % w, y: (si / w) | 0, dx: dir[0], dy: dir[1], pts: [[si % w, (si / w) | 0]] }];
    while (stack.length) {
      const b = stack.pop();
      let { x, y, dx, dy } = b;
      const pts = b.pts;
      let hit = -1, lastEmpty = -1, loop = false;
      for (;;) {
        x += dx; y += dy;
        if (x < 0 || y < 0 || x >= w || y >= h) { pts.push([x - dx * 0.5, y - dy * 0.5]); break; }
        const idx = y * w + x;
        const key = idx * 4 + (dx + 1) * 2 + (dy + 1);
        if (seen.has(key)) { pts.push([x, y]); loop = true; break; }
        seen.add(key);
        const c = cells[idx];
        if (c.k === 'empty') { lastEmpty = idx; continue; }
        if (c.k === 'mirror') {
          pts.push([x, y]);
          if (c.split) stack.push({ x, y, dx, dy, pts: [[x, y]] });
          [dx, dy] = reflect(c.m, dx, dy);
          lastEmpty = -1;
          continue;
        }
        pts.push([x, y]);
        hit = idx;
        break; // 墙、光源、宝石、棱镜都挡光
      }
      out.push({ pts, hit, lastEmpty, loop });
    }
    return out;
  }

  // 追踪全部光路。返回 { beams: [{color, pts:[[x,y]...]}], gemIn: Map(idx→color), lit: Set(idx), won }
  function trace(level) {
    const { cells } = level;
    const prismIn = new Map();
    let gemIn, beams;
    for (let iter = 0; iter < 12; iter++) {
      gemIn = new Map();
      beams = [];
      const nextPrism = new Map();
      const emitters = [];
      cells.forEach((c, i) => {
        if (c.k === 'source') emitters.push({ i, color: c.color, dir: c.dir });
        if (c.k === 'prism' && prismIn.get(i)) emitters.push({ i, color: prismIn.get(i), dir: c.dir });
      });
      for (const e of emitters) {
        for (const seg of walk(level, e.i, e.dir)) {
          beams.push({ color: e.color, pts: seg.pts });
          if (seg.hit < 0) continue;
          const c = cells[seg.hit];
          if (c.k === 'gem') gemIn.set(seg.hit, (gemIn.get(seg.hit) || 0) | e.color);
          if (c.k === 'prism') nextPrism.set(seg.hit, (nextPrism.get(seg.hit) || 0) | e.color);
        }
      }
    let changed = false;
      for (const [k, v] of nextPrism) if (prismIn.get(k) !== v) changed = true;
      for (const k of prismIn.keys()) if (!nextPrism.has(k)) changed = true;
      prismIn.clear();
      for (const [k, v] of nextPrism) prismIn.set(k, v);
      if (!changed) break;
    }
    const lit = new Set();
    let gems = 0;
    cells.forEach((c, i) => {
      if (c.k !== 'gem') return;
      gems++;
      if (gemIn.get(i) === c.color) lit.add(i);
    });
    return { beams, gemIn, prismIn, lit, won: gems > 0 && lit.size === gems };
  }

  function rotatables(level) {
    const out = [];
    level.cells.forEach((c, i) => { if (c.k === 'mirror' && c.rot) out.push(i); });
    return out;
  }

  function flip(level, i) {
    const c = level.cells[i];
    c.m = c.m === '/' ? '\\' : '/';
  }

  // 穷举所有可旋转镜子的状态，统计有几种解
  function countSolutions(level) {
    const ids = rotatables(level);
    const lv = clone(level);
    let n = 0;
    for (let mask = 0; mask < 1 << ids.length; mask++) {
      ids.forEach((i, b) => { lv.cells[i].m = (mask >> b) & 1 ? '\\' : '/'; });
      if (trace(lv).won) n++;
    }
    return { solutions: n, states: 1 << ids.length };
  }

  // 打乱：用确定的伪随机，保证开局没解开，且至少要点 2 下（只有 1 个可旋转镜子时除外）
  function scramble(level, seed) {
    const ids = rotatables(level);
    let s = seed >>> 0 || 1;
    const rnd = () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296);
    for (let tries = 0; tries < 200; tries++) {
      const lv = clone(level);
      let flips = 0;
      for (const i of ids) if (rnd() < 0.6) { flip(lv, i); flips++; }
      if (flips < Math.min(2, ids.length)) continue;
      if (!trace(lv).won) return lv;
    }
    const lv = clone(level);
    ids.forEach(i => flip(lv, i));
    return lv;
  }

  const LEVELS = [
    { name: '点一下镜子', rows: [
      '.. .. .. gR .. ..',
      '.. .. .. .. .. ..',
      'R> .. .. /m .. ..',
      '.. .. .. .. .. ..',
      '.. .. .. .. .. ..',
    ] },
    { name: '各回各家', rows: [
      '.. gB .. .. .. ..',
      '.. .. .. .. .. ..',
      'R> .. .. .. \\m ..',
      '.. .. .. .. .. ..',
      '.. \\m .. .. .. <B',
      '.. .. .. .. .. ..',
      '.. .. .. .. gR ..',
    ] },
    { name: '红加黄是橙', rows: [
      '.. .. .. .. .. ..',
      'R> .. .. \\m .. ..',
      '.. .. .. .. .. ..',
      '.. Yv .. .. .. ..',
      '.. .. .. .. .. ..',
      '.. \\m .. gO .. ..',
      '.. .. .. .. .. ..',
    ] },
    { name: '棱镜混色', rows: [
      '.. .. .. Rv .. ..',
      '.. .. .. .. .. ..',
      '.. .. .. .. .. ..',
      '.. /m .. P> .. \\m',
      '.. .. .. .. .. ..',
      '.. .. .. .. .. ..',
      '.. B^ .. .. .. gP',
    ] },
    { name: '橙和绿', rows: [
      '.. Rv .. .. .. .. ..',
      '.. .. .. .. .. .. ..',
      '.. \\m .. gO .. \\m ..',
      '.. .. .. .. .. .. ..',
      '.. .. .. .. .. \\m <Y',
      '.. .. .. .. .. .. ..',
      '.. /m .. gG .. \\m ..',
      '.. B^ .. .. .. Y^ ..',
    ] },
    { name: '一分为二', rows: [
      '.. gR .. \\m .. ..',
      '.. .. .. .. .. ..',
      'R> .. .. /s .. gR',
      '.. .. .. .. .. ..',
      '.. .. .. .. .. ..',
    ] },
    { name: '一束喂两颗', rows: [
      '.. .. ## Yv .. ..',
      'R> .. .. \\s .. gO',
      '.. .. .. .. .. ..',
      '.. .. .. .. .. ..',
      'gO .. .. /s .. ..',
      'gO .. .. /m .. ..',
      '## .. .. .. .. ..',
      '.. .. .. .. .. ..',
    ] },
    { name: '分了再混', rows: [
      '.. gO .. .. .. ..',
      'Y> /s \\m .. .. ..',
      'gO .. /s .. .. ..',
      'gO .. /m .. ## ..',
      '.. .. ## .. .. ..',
      '.. .. .. .. .. ..',
      '.. .. .. .. .. ..',
      '.. R^ .. .. .. ..',
    ] },
    { name: '橙色流水线', rows: [
      '.. Yv .. ## ## .. ..',
      '.. .. .. ## .. .. ..',
      '.. .. .. .. .. .. ..',
      'B> .. .. .. .. .. gB',
      'R> \\s .. .. \\m .. ..',
      '.. \\m .. .. \\m \\s gO',
      '.. .. .. .. .. .. ..',
      '.. .. .. .. .. \\s gO',
      '.. .. ## .. gO \\m gO',
    ] },
    { name: '绿野', rows: [
      '.. .. Bv .. .. .. ..',
      '.. .. .. .. .. .. ..',
      '.. /m .. \\m ## .. ##',
      'gG .. /s /s .. .. ..',
      '.. .. .. .. /m .. gY',
      '.. \\m .. .. .. .. Y<',
      '.. /m .. \\m /s gY ##',
      '.. .. .. .. .. .. ..',
      '.. R^ gG gR ## .. ..',
    ] },
    { name: '紫色迷宫', rows: [
      '## .. .. Bv gY \\m ..',
      '/m .. .. \\m \\s .. gB',
      '.. .. .. .. .. .. ..',
      '.. ## gP .. /s .. R<',
      '.. .. .. \\m .. /m ..',
      '.. .. .. /m /s .. ..',
      '.. .. .. \\m .. gP ##',
      '\\m \\m .. .. .. .. ..',
      '.. Y^ ## .. gP .. ..',
    ] },
    { name: '四色', rows: [
      '.. .. .. .. .. gY ..',
      '.. .. .. .. /m .. R<',
      '/m gG ## gR /m /m ..',
      '.. /m .. .. .. .. gB',
      '.. .. ## .. .. ## ..',
      '.. .. /m .. .. \\m ##',
      '\\s .. .. .. \\s /m ..',
      '\\m \\s .. .. .. \\m ..',
      '.. .. Y^ .. .. B^ ..',
    ] },
    { name: '满天光', rows: [
      '## Bv .. .. Yv gR ##',
      '## .. /m .. /s /m ..',
      'gP /m .. .. .. .. ..',
      '\\m /s \\s .. .. \\m ##',
      'gR /m .. .. /m /m ..',
      '.. .. .. .. .. .. ..',
      '.. .. .. .. .. .. ..',
      'gY .. /m .. /m .. ..',
      '.. gY R^ .. .. .. ..',
    ] },
  ];

  // 随机关：随机放光源、镜子、分光镜，随机定一个「答案」，顺着光路在每段终点放宝石；
  // 几段光终点重合就自动变成混色宝石。只留唯一解的关；按难度打分挑最好的。
  function generate(seed, opt) {
    const o = Object.assign({ w: 7, h: 9, sources: 3, mirrors: 14, splitters: 0, walls: 4, tries: 1500, minUsed: 6, minGems: 2 }, opt);
    let s = seed >>> 0 || 1;
    const rnd = () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296);
    const ri = n => (rnd() * n) | 0;
    const palette = [R, Y, B];
    let best = null, bestScore = -1;
    for (let t = 0; t < o.tries; t++) {
      const { w, h } = o;
      const cells = Array.from({ length: w * h }, () => ({ k: 'empty' }));
      const free = () => { for (;;) { const i = ri(w * h); if (cells[i].k === 'empty') return i; } };
      for (let k = 0; k < o.sources; k++) {
        const side = ri(4);
        let x, y, dir;
        if (side === 0) { x = 0; y = 1 + ri(h - 2); dir = [1, 0]; }
        else if (side === 1) { x = w - 1; y = 1 + ri(h - 2); dir = [-1, 0]; }
        else if (side === 2) { x = 1 + ri(w - 2); y = 0; dir = [0, 1]; }
        else { x = 1 + ri(w - 2); y = h - 1; dir = [0, -1]; }
        const i = y * w + x;
        if (cells[i].k !== 'empty') { k--; continue; }
        cells[i] = { k: 'source', color: palette[k % 3], dir };
      }
      for (let k = 0; k < o.mirrors; k++) cells[free()] = { k: 'mirror', m: rnd() < 0.5 ? '/' : '\\', rot: true, split: false };
      for (let k = 0; k < o.splitters; k++) cells[free()] = { k: 'mirror', m: rnd() < 0.5 ? '/' : '\\', rot: true, split: true };
      for (let k = 0; k < o.walls; k++) cells[free()] = { k: 'wall' };
      // 顺着答案光路走，记下每段光最后经过的空格
      const lv0 = { w, h, cells };
      const ends = new Map();
      const used = new Set();
      let bad = false;
      cells.forEach((c, i) => {
        if (c.k !== 'source') return;
        for (const seg of walk(lv0, i, c.dir)) {
          if (seg.loop) bad = true;
          for (const [px, py] of seg.pts) {
            if (px % 1 || py % 1) continue;
            const j = py * w + px;
            if (cells[j] && cells[j].k === 'mirror') used.add(j);
          }
          if (seg.lastEmpty >= 0) ends.set(seg.lastEmpty, (ends.get(seg.lastEmpty) || 0) | c.color);
        }
      });
      if (bad || ends.size < o.minGems) continue;
      cells.forEach((c, i) => { if (c.k === 'mirror' && !used.has(i)) cells[i] = { k: 'empty' }; });
      for (const [i, col] of ends) cells[i] = { k: 'gem', color: col };
      const lv = { w, h, cells };
      if (!trace(lv).won) continue;
      if (countSolutions(lv).solutions !== 1) continue;
      const mixedN = [...ends.values()].filter(c => c !== R && c !== Y && c !== B).length;
      const splitN = [...used].filter(i => cells[i].split).length;
      const score = used.size + mixedN * 3 + splitN * 2 + ends.size;
      if (score > bestScore) { bestScore = score; best = lv; best.score = score; }
      if (mixedN && used.size >= o.minUsed && splitN >= Math.min(1, o.splitters)) break;
    }
    return best;
  }

  const CHAR_BY_COLOR = { 1: 'R', 2: 'Y', 4: 'B', 3: 'O', 6: 'G', 5: 'P' };
  const CHAR_BY_DIR = d => d[0] > 0 ? '>' : d[0] < 0 ? '<' : d[1] < 0 ? '^' : 'v';
  // 关卡转回文本（答案状态），方便把生成的好关固定进关卡表
  function toRows(level) {
    const rows = [];
    for (let y = 0; y < level.h; y++) {
      const r = [];
      for (let x = 0; x < level.w; x++) {
        const c = level.cells[y * level.w + x];
        if (c.k === 'empty') r.push('..');
        else if (c.k === 'wall') r.push('##');
        else if (c.k === 'mirror') r.push(c.m + (c.split ? 's' : c.rot ? 'm' : 'f'));
        else if (c.k === 'gem') r.push('g' + CHAR_BY_COLOR[c.color]);
        else if (c.k === 'prism') r.push('P' + CHAR_BY_DIR(c.dir));
        else if (c.k === 'source') r.push(CHAR_BY_COLOR[c.color] + CHAR_BY_DIR(c.dir));
      }
      rows.push(r.join(' '));
    }
    return rows;
  }

  root.ColorLight = { R, Y, B, parse, clone, trace, rotatables, flip, countSolutions, scramble, generate, toRows, walk, LEVELS };
})(typeof window !== 'undefined' ? window : globalThis);
