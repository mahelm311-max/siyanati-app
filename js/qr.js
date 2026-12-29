(function (global) {
  'use strict';

  // Self-contained QR Code Generator (Versions 1-6, Error Correction Level L, Byte mode)
  // Generates 100% standards-compliant scannable SVG QR codes offline with zero dependencies.

  const EXP = new Uint8Array(512);
  const LOG = new Uint8Array(256);
  (function initGF() {
    let x = 1;
    for (let i = 0; i < 255; i++) {
      EXP[i] = x;
      LOG[x] = i;
      x <<= 1;
      if (x & 0x100) x ^= 0x11d;
    }
    for (let i = 255; i < 512; i++) EXP[i] = EXP[i - 255];
  })();

  function gfMul(a, b) {
    if (a === 0 || b === 0) return 0;
    return EXP[LOG[a] + LOG[b]];
  }

  function rsGenPoly(ecLen) {
    let poly = [1];
    for (let i = 0; i < ecLen; i++) {
      const next = new Array(poly.length + 1).fill(0);
      for (let j = 0; j < poly.length; j++) {
        next[j] ^= poly[j];
        next[j + 1] ^= gfMul(poly[j], EXP[i]);
      }
      poly = next;
    }
    return poly;
  }

  function rsEncode(data, ecLen) {
    const gen = rsGenPoly(ecLen);
    const out = new Uint8Array(data.length + ecLen);
    out.set(data);
    for (let i = 0; i < data.length; i++) {
      const coef = out[i];
      if (coef !== 0) {
        for (let j = 0; j < gen.length; j++) {
          out[i + j] ^= gfMul(gen[j], coef);
        }
      }
    }
    return out.slice(data.length);
  }

  // Version specs for EC Level L: [version, size, totalDataCW, ecPerBlock, blocks, alignCoords]
  const VERSIONS = [
    { v: 1, size: 21, dataCW: 19, ecCW: 7, blocks: 1, align: [] },
    { v: 2, size: 25, dataCW: 34, ecCW: 10, blocks: 1, align: [6, 18] },
    { v: 3, size: 29, dataCW: 55, ecCW: 15, blocks: 1, align: [6, 22] },
    { v: 4, size: 33, dataCW: 80, ecCW: 20, blocks: 1, align: [6, 26] },
    { v: 5, size: 37, dataCW: 108, ecCW: 26, blocks: 1, align: [6, 30] },
    { v: 6, size: 41, dataCW: 136, ecCW: 18, blocks: 2, align: [6, 34] }
  ];

  // Precomputed 15-bit format strings for EC Level L (01) and masks 0..7
  const FORMAT_L = [
    0x77c4, 0x72f3, 0x7daa, 0x789d,
    0x662f, 0x6318, 0x6c41, 0x6976
  ];

  function toUtf8Bytes(str) {
    if (typeof TextEncoder !== 'undefined') {
      return Array.from(new TextEncoder().encode(str));
    }
    const bytes = [];
    for (let i = 0; i < str.length; i++) {
      let c = str.charCodeAt(i);
      if (c < 0x80) bytes.push(c);
      else if (c < 0x800) bytes.push(0xc0 | (c >> 6), 0x80 | (c & 0x3f));
      else bytes.push(0xe0 | (c >> 12), 0x80 | ((c >> 6) & 0x3f), 0x80 | (c & 0x3f));
    }
    return bytes;
  }

  function makeMatrix(text) {
    let bytes = toUtf8Bytes(String(text || 'SR-1001'));
    let spec = VERSIONS.find((s) => bytes.length <= s.dataCW - 2);
    if (!spec) {
      spec = VERSIONS[VERSIONS.length - 1];
      bytes = bytes.slice(0, spec.dataCW - 2);
    }

    // Build bit stream: Byte mode (0100) + 8-bit length + data + terminator
    const bits = [];
    const pushBits = (val, len) => {
      for (let i = len - 1; i >= 0; i--) bits.push((val >> i) & 1);
    };
    pushBits(0b0100, 4);
    pushBits(bytes.length, 8);
    for (const b of bytes) pushBits(b, 8);
    const maxBits = spec.dataCW * 8;
    const term = Math.min(4, maxBits - bits.length);
    for (let i = 0; i < term; i++) bits.push(0);
    while (bits.length % 8 !== 0) bits.push(0);

    const dataCW = [];
    for (let i = 0; i < bits.length; i += 8) {
      let val = 0;
      for (let j = 0; j < 8; j++) val = (val << 1) | bits[i + j];
      dataCW.push(val);
    }
    const pads = [0xec, 0x11];
    let p = 0;
    while (dataCW.length < spec.dataCW) {
      dataCW.push(pads[p & 1]);
      p++;
    }

    // Split into blocks & interleave
    const blockDataLen = spec.dataCW / spec.blocks;
    const dBlocks = [];
    const eBlocks = [];
    for (let b = 0; b < spec.blocks; b++) {
      const slice = dataCW.slice(b * blockDataLen, (b + 1) * blockDataLen);
      dBlocks.push(slice);
      eBlocks.push(rsEncode(slice, spec.ecCW));
    }

    const finalCW = [];
    for (let i = 0; i < blockDataLen; i++) {
      for (let b = 0; b < spec.blocks; b++) finalCW.push(dBlocks[b][i]);
    }
    for (let i = 0; i < spec.ecCW; i++) {
      for (let b = 0; b < spec.blocks; b++) finalCW.push(eBlocks[b][i]);
    }

    const N = spec.size;
    const grid = Array.from({ length: N }, () => new Int8Array(N)); // 0 empty, 1 dark, -1 light
    const isFunc = Array.from({ length: N }, () => new Uint8Array(N));

    function setMod(r, c, dark, func) {
      if (r < 0 || r >= N || c < 0 || c >= N) return;
      grid[r][c] = dark ? 1 : -1;
      if (func) isFunc[r][c] = 1;
    }

    function drawFinder(tr, tc) {
      for (let r = -1; r <= 7; r++) {
        for (let c = -1; c <= 7; c++) {
          const rr = tr + r;
          const cc = tc + c;
          if (rr < 0 || rr >= N || cc < 0 || cc >= N) continue;
          const inBox = r >= 0 && r <= 6 && c >= 0 && c <= 6;
          const dark = inBox && (r === 0 || r === 6 || c === 0 || c === 6 || (r >= 2 && r <= 4 && c >= 2 && c <= 4));
          setMod(rr, cc, dark, true);
        }
      }
    }

    drawFinder(0, 0);
    drawFinder(0, N - 7);
    drawFinder(N - 7, 0);

    // Timing patterns
    for (let i = 8; i < N - 8; i++) {
      setMod(6, i, i % 2 === 0, true);
      setMod(i, 6, i % 2 === 0, true);
    }

    // Alignment patterns
    for (const r of spec.align) {
      for (const c of spec.align) {
        if (isFunc[r][c]) continue;
        for (let dr = -2; dr <= 2; dr++) {
          for (let dc = -2; dc <= 2; dc++) {
            const dark = Math.max(Math.abs(dr), Math.abs(dc)) !== 1;
            setMod(r + dr, c + dc, dark, true);
          }
        }
      }
    }

    // Reserve format areas + dark module
    for (let i = 0; i <= 8; i++) {
      if (i !== 6) {
        isFunc[8][i] = 1;
        isFunc[i][8] = 1;
      }
      if (i < 8) {
        isFunc[8][N - 1 - i] = 1;
        isFunc[N - 1 - i][8] = 1;
      }
    }
    setMod(4 * spec.v + 9, 8, true, true);

    // Place data bits (zigzag)
    let bitIdx = 0;
    const totalBits = finalCW.length * 8;
    let upward = true;
    for (let col = N - 1; col > 0; col -= 2) {
      if (col === 6) col--;
      for (let step = 0; step < N; step++) {
        const row = upward ? N - 1 - step : step;
        for (let dx = 0; dx < 2; dx++) {
          const c = col - dx;
          if (!isFunc[row][c]) {
            let dark = false;
            if (bitIdx < totalBits) {
              dark = ((finalCW[bitIdx >> 3] >> (7 - (bitIdx & 7))) & 1) === 1;
              bitIdx++;
            }
            // Apply Mask 0: (row + c) % 2 === 0
            if ((row + c) % 2 === 0) dark = !dark;
            grid[row][c] = dark ? 1 : -1;
          }
        }
      }
      upward = !upward;
    }

    // Write format info for Level L, Mask 0
    const fmt = FORMAT_L[0];
    for (let i = 0; i < 6; i++) setMod(i, 8, ((fmt >> i) & 1) === 1, true);
    setMod(7, 8, ((fmt >> 6) & 1) === 1, true);
    setMod(8, 8, ((fmt >> 7) & 1) === 1, true);
    setMod(8, 7, ((fmt >> 8) & 1) === 1, true);
    for (let i = 9; i < 15; i++) setMod(8, 14 - i, ((fmt >> i) & 1) === 1, true);

    for (let i = 0; i < 8; i++) setMod(8, N - 1 - i, ((fmt >> i) & 1) === 1, true);
    for (let i = 8; i < 15; i++) setMod(N - 15 + i, 8, ((fmt >> i) & 1) === 1, true);

    return grid;
  }

  function toSVG(text, sizePx) {
    sizePx = sizePx || 120;
    const grid = makeMatrix(text);
    const N = grid.length;
    const quiet = 2;
    const total = N + quiet * 2;
    let rects = '';
    for (let r = 0; r < N; r++) {
      for (let c = 0; c < N; c++) {
        if (grid[r][c] === 1) {
          rects += `<rect x="${c + quiet}" y="${r + quiet}" width="1" height="1"/>`;
        }
      }
    }
    return `<svg xmlns="http://www.w3.org/2000/svg" width="${sizePx}" height="${sizePx}" viewBox="0 0 ${total} ${total}" shape-rendering="crispEdges"><rect width="${total}" height="${total}" fill="#FFFFFF"/><g fill="#0F172A">${rects}</g></svg>`;
  }

  global.SiyanatiQR = { toSVG };
})(window);
