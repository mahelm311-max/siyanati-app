(function (global) {
  'use strict';

  // Interactive 3x3 Android-style Pattern Lock Canvas
  // Dots are numbered 1..9 (row-major: top-left=1, top-right=3, bottom-right=9)

  const MID_POINTS = {
    '1-3': 2, '3-1': 2,
    '4-6': 5, '6-4': 5,
    '7-9': 8, '9-7': 8,
    '1-7': 4, '7-1': 4,
    '2-8': 5, '8-2': 5,
    '3-9': 6, '9-3': 6,
    '1-9': 5, '9-1': 5,
    '3-7': 5, '7-3': 5
  };

  function getDotCoords(size) {
    const pad = size * 0.18;
    const step = (size - pad * 2) / 2;
    const coords = [];
    for (let r = 0; r < 3; r++) {
      for (let c = 0; c < 3; c++) {
        coords.push({ id: r * 3 + c + 1, x: pad + c * step, y: pad + r * step });
      }
    }
    return coords;
  }

  function drawPattern(canvas, sequence, currentPointer, opts) {
    opts = opts || {};
    const ctx = canvas.getContext('2d');
    const dpr = window.devicePixelRatio || 1;
    const cssSize = opts.size || 210;
    if (canvas.width !== cssSize * dpr) {
      canvas.width = cssSize * dpr;
      canvas.height = cssSize * dpr;
      canvas.style.width = cssSize + 'px';
      canvas.style.height = cssSize + 'px';
    }
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, cssSize, cssSize);

    const coords = getDotCoords(cssSize);
    const byId = {};
    coords.forEach((d) => { byId[d.id] = d; });

    // Connecting lines
    if (sequence.length > 0) {
      ctx.beginPath();
      ctx.strokeStyle = opts.lineColor || '#8E9FF5';
      ctx.lineWidth = opts.compact ? 3 : 4;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      sequence.forEach((id, idx) => {
        const pt = byId[id];
        if (!pt) return;
        if (idx === 0) ctx.moveTo(pt.x, pt.y);
        else ctx.lineTo(pt.x, pt.y);
      });
      if (currentPointer) {
        ctx.lineTo(currentPointer.x, currentPointer.y);
      }
      ctx.stroke();
    }

    // Dots
    const outerR = opts.compact ? 11 : 16;
    const innerR = opts.compact ? 4.5 : 6;
    coords.forEach((d) => {
      const idx = sequence.indexOf(d.id);
      const active = idx >= 0;

      ctx.beginPath();
      ctx.arc(d.x, d.y, outerR, 0, Math.PI * 2);
      ctx.fillStyle = active ? 'rgba(142, 159, 245, 0.2)' : 'rgba(148, 163, 184, 0.1)';
      ctx.fill();
      ctx.lineWidth = active ? 2 : 1.5;
      ctx.strokeStyle = active ? '#8E9FF5' : 'rgba(148, 163, 184, 0.38)';
      ctx.stroke();

      ctx.beginPath();
      ctx.arc(d.x, d.y, innerR, 0, Math.PI * 2);
      ctx.fillStyle = active ? (idx === 0 ? '#4ADE9B' : '#E2E8FF') : '#828A9B';
      ctx.fill();

      // Order badge on active dots
      if (active && !opts.hideNumbers) {
        ctx.font = `bold ${opts.compact ? 9 : 10}px sans-serif`;
        ctx.fillStyle = '#FFFFFF';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(String(idx + 1), d.x + outerR * 0.72, d.y - outerR * 0.72);
      }
    });
  }

  function attachInteractive(canvas, initialSequence, onChange) {
    let sequence = Array.isArray(initialSequence) ? initialSequence.slice() : [];
    let drawing = false;
    const size = 210;
    const coords = getDotCoords(size);
    const hitRadius = 26;

    function getPos(e) {
      const rect = canvas.getBoundingClientRect();
      const clientX = e.touches ? e.touches[0].clientX : e.clientX;
      const clientY = e.touches ? e.touches[0].clientY : e.clientY;
      return {
        x: ((clientX - rect.left) / rect.width) * size,
        y: ((clientY - rect.top) / rect.height) * size
      };
    }

    function checkHit(pos) {
      for (const d of coords) {
        const dist = Math.hypot(pos.x - d.x, pos.y - d.y);
        if (dist <= hitRadius && sequence.indexOf(d.id) === -1) {
          if (sequence.length > 0) {
            const prev = sequence[sequence.length - 1];
            const mid = MID_POINTS[prev + '-' + d.id];
            if (mid && sequence.indexOf(mid) === -1) {
              sequence.push(mid);
            }
          }
          sequence.push(d.id);
        }
      }
    }

    function start(e) {
      e.preventDefault();
      drawing = true;
      sequence = [];
      const pos = getPos(e);
      checkHit(pos);
      drawPattern(canvas, sequence, pos, { size });
    }

    function move(e) {
      if (!drawing) return;
      e.preventDefault();
      const pos = getPos(e);
      checkHit(pos);
      drawPattern(canvas, sequence, pos, { size });
    }

    function end() {
      if (!drawing) return;
      drawing = false;
      drawPattern(canvas, sequence, null, { size });
      if (onChange) onChange(sequence.slice());
    }

    canvas.addEventListener('mousedown', start);
    window.addEventListener('mousemove', move);
    window.addEventListener('mouseup', end);
    canvas.addEventListener('touchstart', start, { passive: false });
    canvas.addEventListener('touchmove', move, { passive: false });
    canvas.addEventListener('touchend', end);

    drawPattern(canvas, sequence, null, { size });

    return {
      getSequence: () => sequence.slice(),
      setSequence: (seq) => {
        sequence = Array.isArray(seq) ? seq.slice() : [];
        drawPattern(canvas, sequence, null, { size });
      },
      clear: () => {
        sequence = [];
        drawPattern(canvas, sequence, null, { size });
        if (onChange) onChange([]);
      },
      destroy: () => {
        canvas.removeEventListener('mousedown', start);
        window.removeEventListener('mousemove', move);
        window.removeEventListener('mouseup', end);
        canvas.removeEventListener('touchstart', start);
        canvas.removeEventListener('touchmove', move);
        canvas.removeEventListener('touchend', end);
      }
    };
  }

  function renderStatic(canvas, sequence, size) {
    drawPattern(canvas, sequence || [], null, { size: size || 150, compact: (size || 150) < 170 });
  }

  global.SiyanatiPattern = { attachInteractive, renderStatic };
})(window);
