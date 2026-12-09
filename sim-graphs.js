(function () {
  'use strict';

  const container = document.getElementById('sim-graphs-section');
  if (!container || !window.VFD_SIM) return;

  container.innerHTML =
    '<div class="sim-card">' +
      '<div class="card-title-row">' +
        '<h3>Real-Time Simulation Graphs</h3>' +
        '<button type="button" id="clear-graphs-btn" class="btn-link">Clear graphs</button>' +
      '</div>' +
      '<div class="sim-graphs-grid">' +
        '<div class="sim-graph-panel">' +
          '<div class="sim-canvas-wrap">' +
            '<canvas id="graph-freq-current" class="sim-canvas" aria-label="Graph of output frequency and current versus time"></canvas>' +
          '</div>' +
          '<div class="sim-legend">' +
            '<span class="legend-item"><span class="legend-swatch" style="background: var(--blue);"></span>Frequency (Hz)</span>' +
            '<span class="legend-item"><span class="legend-swatch" style="background: var(--orange);"></span>Current (A)</span>' +
            '<span class="legend-item"><span class="legend-swatch dashed" style="border-color: var(--danger);"></span>Trip Limit (1.5 &times; P03)</span>' +
          '</div>' +
        '</div>' +
        '<div class="sim-graph-panel">' +
          '<div class="sim-canvas-wrap">' +
            '<canvas id="graph-dcbus" class="sim-canvas" aria-label="Graph of DC bus voltage versus time"></canvas>' +
          '</div>' +
          '<div class="sim-legend">' +
            '<span class="legend-item"><span class="legend-swatch" style="background: var(--success);"></span>DC Bus Voltage (V)</span>' +
            '<span class="legend-item"><span class="legend-swatch dashed" style="border-color: var(--danger);"></span>OV1 Trip Level (720 V)</span>' +
            '<span class="legend-item"><span class="legend-swatch dashed" style="border-color: var(--muted);"></span>Nominal (560 V)</span>' +
          '</div>' +
        '</div>' +
        '<div class="sim-graph-panel sim-graph-wide" style="grid-column: 1 / -1;">' +
          '<div class="sim-canvas-wrap">' +
            '<canvas id="graph-vf" class="sim-canvas" aria-label="Graph of V/f characteristic curve output voltage versus frequency"></canvas>' +
          '</div>' +
          '<div class="sim-legend">' +
            '<span class="legend-item"><span class="legend-swatch dashed" style="border-color: var(--blue);"></span>Nameplate V/f (415 V / 50 Hz = 8.3 V/Hz)</span>' +
            '<span class="legend-item"><span class="legend-swatch" style="background: var(--orange);"></span>Active Drive V/f (P04)</span>' +
            '<span class="legend-item"><span class="legend-swatch" style="background: var(--success); height: 8px; width: 8px; border-radius: 50%;"></span>Operating Point</span>' +
          '</div>' +
        '</div>' +
      '</div>' +
    '</div>';

  const canvasFreqCur = document.getElementById('graph-freq-current');
  const canvasDcBus = document.getElementById('graph-dcbus');
  const canvasVf = document.getElementById('graph-vf');
  const clearGraphsBtn = document.getElementById('clear-graphs-btn');

  let samples = [];
  let latestSnap = window.VFD_SIM.getSnapshot();

  function getThemeColors() {
    const styles = getComputedStyle(document.documentElement);
    const read = (name, fallback) => (styles.getPropertyValue(name) || '').trim() || fallback;
    return {
      bg: read('--bg', '#ffffff'),
      surface: read('--surface', '#f7f9fb'),
      text: read('--text', '#1f2937'),
      muted: read('--muted', '#64748b'),
      border: read('--border', '#d5dde5'),
      blue: read('--blue', '#1a77ab'),
      orange: read('--orange', '#e0600b'),
      slate: read('--slate', '#3a5675'),
      success: read('--success', '#15803d'),
      danger: read('--danger', '#b91c1c')
    };
  }

  function prepareCanvas(canvas) {
    const rect = canvas.getBoundingClientRect();
    const width = Math.max(240, Math.floor(rect.width));
    const height = Math.max(180, Math.floor(rect.height || 225));
    if (width <= 0 || height <= 0) return null;

    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    if (canvas.width !== width * dpr || canvas.height !== height * dpr) {
      canvas.width = width * dpr;
      canvas.height = height * dpr;
    }

    const ctx = canvas.getContext('2d');
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    return { ctx, width, height };
  }

  function drawGrid(ctx, pad, plotW, plotH, colors, xLabels, yLeftLabels, yRightLabels) {
    ctx.strokeStyle = colors.border;
    ctx.lineWidth = 1;
    ctx.font = '600 11px ui-monospace, Consolas, monospace';

    const rows = yLeftLabels.length - 1;
    for (let i = 0; i <= rows; i++) {
      const y = pad.top + (plotH * i) / rows;
      ctx.beginPath();
      ctx.moveTo(pad.left, y);
      ctx.lineTo(pad.left + plotW, y);
      ctx.stroke();

      ctx.fillStyle = colors.muted;
      ctx.textAlign = 'right';
      ctx.textBaseline = 'middle';
      ctx.fillText(yLeftLabels[rows - i], pad.left - 6, y);

      if (yRightLabels && yRightLabels[rows - i] !== undefined) {
        ctx.textAlign = 'left';
        ctx.fillText(yRightLabels[rows - i], pad.left + plotW + 6, y);
      }
    }

    const cols = xLabels.length - 1;
    for (let j = 0; j <= cols; j++) {
      const x = pad.left + (plotW * j) / cols;
      ctx.beginPath();
      ctx.moveTo(x, pad.top);
      ctx.lineTo(x, pad.top + plotH);
      ctx.stroke();

      ctx.fillStyle = colors.muted;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'top';
      ctx.fillText(xLabels[j], x, pad.top + plotH + 6);
    }
  }

  function getTimeWindow() {
    if (samples.length === 0) return { minT: 0, maxT: 12 };
    const lastT = samples[samples.length - 1].t;
    const maxT = Math.max(12, Math.ceil(lastT / 4) * 4);
    return { minT: 0, maxT: maxT };
  }

  function drawFreqCurrentGraph(colors) {
    const prep = prepareCanvas(canvasFreqCur);
    if (!prep) return;
    const { ctx, width, height } = prep;
    ctx.clearRect(0, 0, width, height);

    const pad = { top: 28, right: 44, bottom: 30, left: 44 };
    const plotW = width - pad.left - pad.right;
    const plotH = height - pad.top - pad.bottom;

    const { maxT } = getTimeWindow();
    const maxFreq = 60;
    const tripLimit = 1.5 * latestSnap.p03;
    const peakDataI = samples.reduce((m, s) => Math.max(m, s.current), 0);
    const maxCurr = Math.max(20, Math.ceil(Math.max(tripLimit + 2, peakDataI + 2) / 5) * 5);

    const xLabels = [];
    for (let i = 0; i <= 4; i++) {
      xLabels.push(((maxT * i) / 4).toFixed(0) + 's');
    }
    const yLeft = ['0', '15', '30', '45', '60'];
    const yRight = [];
    for (let i = 0; i <= 4; i++) {
      yRight.push(((maxCurr * i) / 4).toFixed(0));
    }

    drawGrid(ctx, pad, plotW, plotH, colors, xLabels, yLeft, yRight);

    // Titles & axis units
    ctx.fillStyle = colors.text;
    ctx.font = '700 12px Raleway, sans-serif';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'top';
    ctx.fillText('Frequency (Hz) & Current (A) vs Time', pad.left, 6);

    ctx.fillStyle = colors.blue;
    ctx.font = '700 10px ui-monospace, Consolas, monospace';
    ctx.fillText('Hz', 6, pad.top - 14);
    ctx.fillStyle = colors.orange;
    ctx.textAlign = 'right';
    ctx.fillText('A', width - 6, pad.top - 14);

    // Trip limit dashed line (1.5 * P03)
    if (tripLimit <= maxCurr) {
      const limitY = pad.top + plotH - (tripLimit / maxCurr) * plotH;
      ctx.save();
      ctx.setLineDash([5, 4]);
      ctx.strokeStyle = colors.danger;
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(pad.left, limitY);
      ctx.lineTo(pad.left + plotW, limitY);
      ctx.stroke();
      ctx.restore();

      ctx.fillStyle = colors.danger;
      ctx.font = '700 10px ui-monospace, Consolas, monospace';
      ctx.textAlign = 'right';
      ctx.textBaseline = 'bottom';
      ctx.fillText('Limit ' + tripLimit.toFixed(1) + ' A', pad.left + plotW - 4, limitY - 3);
    }

    if (samples.length === 0) return;

    const toX = (t) => pad.left + (t / maxT) * plotW;
    const toYf = (f) => pad.top + plotH - (Math.min(maxFreq, Math.max(0, f)) / maxFreq) * plotH;
    const toYi = (c) => pad.top + plotH - (Math.min(maxCurr, Math.max(0, c)) / maxCurr) * plotH;

    // Frequency curve
    ctx.strokeStyle = colors.blue;
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    samples.forEach((s, idx) => {
      const x = toX(s.t);
      const y = toYf(s.freq);
      if (idx === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    });
    ctx.stroke();

    // Current curve
    ctx.strokeStyle = colors.orange;
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    samples.forEach((s, idx) => {
      const x = toX(s.t);
      const y = toYi(s.current);
      if (idx === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    });
    ctx.stroke();

    // Fault markers for OC1 / OL1
    samples.forEach((s) => {
      if (s.fault === 'OC1' || s.fault === 'OL1') {
        const fx = toX(s.t);
        const fy = toYi(s.current);
        ctx.fillStyle = colors.danger;
        ctx.beginPath();
        ctx.arc(fx, fy, 4.5, 0, Math.PI * 2);
        ctx.fill();

        ctx.font = '800 10px ui-monospace, Consolas, monospace';
        ctx.textAlign = 'left';
        ctx.textBaseline = 'bottom';
        ctx.fillText(s.fault + ' (' + s.current.toFixed(1) + 'A)', Math.min(fx + 6, pad.left + plotW - 72), Math.max(fy - 4, pad.top + 12));
      }
    });
  }

  function drawDcBusGraph(colors) {
    const prep = prepareCanvas(canvasDcBus);
    if (!prep) return;
    const { ctx, width, height } = prep;
    ctx.clearRect(0, 0, width, height);

    const pad = { top: 28, right: 16, bottom: 30, left: 48 };
    const plotW = width - pad.left - pad.right;
    const plotH = height - pad.top - pad.bottom;

    const { maxT } = getTimeWindow();
    const minV = 400;
    const peakV = samples.reduce((m, s) => Math.max(m, s.dcBus), 560);
    const maxV = Math.max(850, Math.ceil((peakV + 60) / 100) * 100);

    const xLabels = [];
    for (let i = 0; i <= 4; i++) {
      xLabels.push(((maxT * i) / 4).toFixed(0) + 's');
    }
    const yLabels = [];
    for (let i = 0; i <= 4; i++) {
      yLabels.push(Math.round(minV + ((maxV - minV) * i) / 4).toString());
    }

    drawGrid(ctx, pad, plotW, plotH, colors, xLabels, yLabels);

    ctx.fillStyle = colors.text;
    ctx.font = '700 12px Raleway, sans-serif';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'top';
    ctx.fillText('DC Bus Voltage (V) vs Time', pad.left, 6);

    const toX = (t) => pad.left + (t / maxT) * plotW;
    const toY = (v) => pad.top + plotH - ((Math.min(maxV, Math.max(minV, v)) - minV) / (maxV - minV)) * plotH;

    // 560 V nominal reference
    const nomY = toY(560);
    ctx.save();
    ctx.setLineDash([3, 4]);
    ctx.strokeStyle = colors.muted;
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(pad.left, nomY);
    ctx.lineTo(pad.left + plotW, nomY);
    ctx.stroke();
    ctx.restore();

    // 720 V OV1 trip threshold
    const tripY = toY(720);
    ctx.save();
    ctx.setLineDash([5, 4]);
    ctx.strokeStyle = colors.danger;
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(pad.left, tripY);
    ctx.lineTo(pad.left + plotW, tripY);
    ctx.stroke();
    ctx.restore();

    ctx.fillStyle = colors.danger;
    ctx.font = '700 10px ui-monospace, Consolas, monospace';
    ctx.textAlign = 'right';
    ctx.textBaseline = 'bottom';
    ctx.fillText('OV1 Trip 720 V', pad.left + plotW - 4, tripY - 3);

    if (samples.length === 0) return;

    ctx.strokeStyle = colors.success;
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    samples.forEach((s, idx) => {
      const x = toX(s.t);
      const y = toY(s.dcBus);
      if (idx === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    });
    ctx.stroke();

    samples.forEach((s) => {
      if (s.fault === 'OV1') {
        const fx = toX(s.t);
        const fy = toY(s.dcBus);
        ctx.fillStyle = colors.danger;
        ctx.beginPath();
        ctx.arc(fx, fy, 4.5, 0, Math.PI * 2);
        ctx.fill();

        ctx.font = '800 10px ui-monospace, Consolas, monospace';
        ctx.textAlign = 'right';
        ctx.textBaseline = 'top';
        ctx.fillText('OV1 (' + s.dcBus + 'V)', Math.max(fx - 6, pad.left + 68), fy + 4);
      }
    });
  }

  function drawVfGraph(colors) {
    const prep = prepareCanvas(canvasVf);
    if (!prep) return;
    const { ctx, width, height } = prep;
    ctx.clearRect(0, 0, width, height);

    const pad = { top: 28, right: 20, bottom: 30, left: 48 };
    const plotW = width - pad.left - pad.right;
    const plotH = height - pad.top - pad.bottom;

    const p04 = latestSnap.p04 || 50;
    const maxF = Math.max(70, Math.ceil((p04 + 10) / 10) * 10);
    const maxV = 500;

    const xLabels = [];
    for (let i = 0; i <= 5; i++) {
      xLabels.push(Math.round((maxF * i) / 5) + ' Hz');
    }
    const yLabels = ['0', '125', '250', '375', '500'];

    drawGrid(ctx, pad, plotW, plotH, colors, xLabels, yLabels);

    ctx.fillStyle = colors.text;
    ctx.font = '700 12px Raleway, sans-serif';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'top';
    ctx.fillText('V/f Characteristic Curve (Output Voltage V vs Frequency Hz)', pad.left, 6);

    const toX = (f) => pad.left + (Math.min(maxF, Math.max(0, f)) / maxF) * plotW;
    const toY = (v) => pad.top + plotH - (Math.min(maxV, Math.max(0, v)) / maxV) * plotH;

    // Nameplate ideal V/f (50 Hz -> 415 V, clamped at 415 V)
    ctx.save();
    ctx.setLineDash([6, 4]);
    ctx.strokeStyle = colors.blue;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(toX(0), toY(0));
    ctx.lineTo(toX(50), toY(415));
    ctx.lineTo(toX(maxF), toY(415));
    ctx.stroke();
    ctx.restore();

    // Active V/f curve (P04 -> 415 V, clamped at 415 V)
    ctx.strokeStyle = colors.orange;
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.moveTo(toX(0), toY(0));
    ctx.lineTo(toX(Math.min(p04, maxF)), toY(Math.min(415, 415 * (Math.min(p04, maxF) / p04))));
    if (p04 < maxF) {
      ctx.lineTo(toX(maxF), toY(415));
    }
    ctx.stroke();

    // Active slope text
    const activeSlope = 415 / p04;
    ctx.fillStyle = colors.slate;
    ctx.font = '700 11px ui-monospace, Consolas, monospace';
    ctx.textAlign = 'right';
    ctx.textBaseline = 'top';
    ctx.fillText(
      'Active: ' + activeSlope.toFixed(2) + ' V/Hz (P04 = ' + p04 + ' Hz) | Ideal: 8.30 V/Hz',
      pad.left + plotW - 4,
      pad.top + 6
    );

    // Current Operating Point
    const opX = toX(latestSnap.frequency);
    const opY = toY(latestSnap.outputVoltage);
    ctx.fillStyle = colors.success;
    ctx.beginPath();
    ctx.arc(opX, opY, 5.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = colors.bg;
    ctx.lineWidth = 1.5;
    ctx.stroke();

    ctx.fillStyle = colors.text;
    ctx.font = '700 10.5px ui-monospace, Consolas, monospace';
    ctx.textAlign = opX > pad.left + plotW * 0.68 ? 'right' : 'left';
    ctx.textBaseline = 'bottom';
    const labelOffset = opX > pad.left + plotW * 0.68 ? -8 : 8;
    ctx.fillText(
      latestSnap.frequency.toFixed(1) + ' Hz, ' + latestSnap.outputVoltage.toFixed(0) + ' V',
      opX + labelOffset,
      Math.max(opY - 6, pad.top + 28)
    );
  }

  function renderAll() {
    const colors = getThemeColors();
    drawFreqCurrentGraph(colors);
    drawDcBusGraph(colors);
    drawVfGraph(colors);
  }

  function pushSample(snap) {
    const point = {
      t: snap.simTime,
      freq: snap.frequency,
      current: snap.event === 'fault' && snap.peakCurrent ? snap.peakCurrent : snap.current,
      dcBus: snap.event === 'fault' && snap.peakDcBus ? snap.peakDcBus : snap.dcBus,
      fault: snap.event === 'fault' ? snap.faultCode : ''
    };
    samples.push(point);

    // Drop to 0 A / 560 V visually right after a fault spike
    if (snap.event === 'fault') {
      samples.push({
        t: snap.simTime + 0.1,
        freq: 0,
        current: 0,
        dcBus: snap.faultCode === 'OV1' ? snap.peakDcBus : 560,
        fault: ''
      });
    }

    if (samples.length > 260) {
      samples = samples.slice(samples.length - 260);
    }
  }

  window.VFD_SIM.subscribe((snap) => {
    latestSnap = snap;
    if (snap.event === 'init' || snap.event === 'start') {
      samples = [{
        t: 0,
        freq: snap.frequency,
        current: snap.current,
        dcBus: snap.dcBus,
        fault: ''
      }];
    } else if (snap.event === 'tick' || snap.event === 'fault' || snap.event === 'stop_cmd' || snap.event === 'reset') {
      pushSample(snap);
    }
    renderAll();
  });

  clearGraphsBtn.addEventListener('click', () => {
    samples = [{
      t: latestSnap.simTime || 0,
      freq: latestSnap.frequency || 0,
      current: latestSnap.current || 0,
      dcBus: latestSnap.dcBus || 560,
      fault: ''
    }];
    renderAll();
  });

  if (typeof ResizeObserver === 'function') {
    const ro = new ResizeObserver(() => renderAll());
    ro.observe(container);
  } else {
    window.addEventListener('resize', renderAll);
  }

  const themeObserver = new MutationObserver(() => renderAll());
  themeObserver.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });

  // Initial seed
  samples = [{
    t: 0,
    freq: latestSnap.frequency || 0,
    current: latestSnap.current || 0,
    dcBus: latestSnap.dcBus || 560,
    fault: ''
  }];
  renderAll();
})();
