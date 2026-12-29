(function (global) {
  'use strict';

  function attach(canvas, initialDataUrl, onChange) {
    if (!canvas) return null;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const width = canvas.clientWidth || 320;
    const height = canvas.clientHeight || 130;
    canvas.width = Math.round(width * dpr);
    canvas.height = Math.round(height * dpr);
    canvas.style.touchAction = 'none';

    const ctx = canvas.getContext('2d');
    ctx.scale(dpr, dpr);
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.lineWidth = 2.4;

    const getStrokeColor = () => {
      const theme = document.documentElement.getAttribute('data-theme');
      return theme === 'light' ? '#0F172A' : '#F8FAFC';
    };

    let drawing = false;
    let hasInk = false;
    let lastX = 0;
    let lastY = 0;

    function drawGuide() {
      ctx.save();
      ctx.strokeStyle = 'rgba(148, 163, 184, 0.25)';
      ctx.lineWidth = 1;
      ctx.setLineDash([4, 4]);
      ctx.beginPath();
      ctx.moveTo(16, height - 24);
      ctx.lineTo(width - 16, height - 24);
      ctx.stroke();
      ctx.restore();
    }

    drawGuide();

    if (initialDataUrl) {
      const img = new Image();
      img.onload = () => {
        ctx.drawImage(img, 0, 0, width, height);
        hasInk = true;
      };
      img.src = initialDataUrl;
    }

    function getPos(e) {
      const rect = canvas.getBoundingClientRect();
      return {
        x: e.clientX - rect.left,
        y: e.clientY - rect.top
      };
    }

    function onDown(e) {
      e.preventDefault();
      if (canvas.setPointerCapture) {
        try { canvas.setPointerCapture(e.pointerId); } catch (err) {}
      }
      drawing = true;
      const p = getPos(e);
      lastX = p.x;
      lastY = p.y;
      ctx.strokeStyle = getStrokeColor();
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.arc(p.x, p.y, 1.2, 0, Math.PI * 2);
      ctx.fillStyle = getStrokeColor();
      ctx.fill();
      hasInk = true;
    }

    function onMove(e) {
      if (!drawing) return;
      e.preventDefault();
      const p = getPos(e);
      ctx.strokeStyle = getStrokeColor();
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.moveTo(lastX, lastY);
      ctx.lineTo(p.x, p.y);
      ctx.stroke();
      lastX = p.x;
      lastY = p.y;
    }

    function exportPng() {
      if (!hasInk) return '';
      // Export onto light-transparent background with crisp dark ink so it prints clearly on receipts AND looks great on dark cards
      const out = document.createElement('canvas');
      out.width = width;
      out.height = height;
      const octx = out.getContext('2d');
      octx.fillStyle = '#FFFFFF';
      octx.fillRect(0, 0, width, height);
      octx.drawImage(canvas, 0, 0, width, height);
      // Invert light strokes if drawn in dark mode so saved signature is always dark ink on white paper
      const theme = document.documentElement.getAttribute('data-theme');
      if (theme !== 'light') {
        const tmp = document.createElement('canvas');
        tmp.width = width;
        tmp.height = height;
        const tctx = tmp.getContext('2d');
        tctx.drawImage(canvas, 0, 0, width, height);
        const imgData = tctx.getImageData(0, 0, width, height);
        const d = imgData.data;
        for (let i = 0; i < d.length; i += 4) {
          if (d[i + 3] > 20) {
            d[i] = 15;
            d[i + 1] = 23;
            d[i + 2] = 42;
          }
        }
        tctx.putImageData(imgData, 0, 0);
        octx.fillStyle = '#FFFFFF';
        octx.fillRect(0, 0, width, height);
        octx.drawImage(tmp, 0, 0);
      }
      return out.toDataURL('image/png');
    }

    function onUp(e) {
      if (!drawing) return;
      drawing = false;
      if (onChange) onChange(exportPng());
    }

    canvas.addEventListener('pointerdown', onDown);
    canvas.addEventListener('pointermove', onMove);
    canvas.addEventListener('pointerup', onUp);
    canvas.addEventListener('pointercancel', onUp);

    return {
      clear() {
        ctx.clearRect(0, 0, width, height);
        drawGuide();
        hasInk = false;
        if (onChange) onChange('');
      },
      getDataUrl: exportPng,
      hasSignature: () => hasInk,
      destroy() {
        canvas.removeEventListener('pointerdown', onDown);
        canvas.removeEventListener('pointermove', onMove);
        canvas.removeEventListener('pointerup', onUp);
        canvas.removeEventListener('pointercancel', onUp);
      }
    };
  }

  global.SiyanatiSignature = { attach };
})(window);
