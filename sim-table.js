(function () {
  'use strict';

  const container = document.getElementById('sim-table-section');
  if (!container || !window.VFD_SIM) return;

  container.innerHTML =
    '<div class="sim-card">' +
      '<div class="card-title-row">' +
        '<h3>Observation &amp; Telemetry Table</h3>' +
        '<div class="sim-table-actions">' +
          '<button type="button" id="record-row-btn" class="btn btn-secondary">Record reading</button>' +
          '<button type="button" id="export-csv-btn" class="btn btn-secondary">Export CSV</button>' +
          '<button type="button" id="clear-table-btn" class="btn-link">Clear table</button>' +
        '</div>' +
      '</div>' +
      '<div id="sim-summary-strip" class="sim-summary-strip" aria-live="polite"></div>' +
      '<div class="table-wrap sim-table-scroll">' +
        '<table class="data-table" id="sim-obs-table">' +
          '<thead>' +
            '<tr>' +
              '<th>#</th>' +
              '<th>Time (s)</th>' +
              '<th>Status</th>' +
              '<th>Freq (Hz)</th>' +
              '<th>Voltage (V)</th>' +
              '<th>Current (A)</th>' +
              '<th>DC Bus (V)</th>' +
              '<th>Speed (rpm)</th>' +
              '<th>Dir</th>' +
              '<th>V/f (V/Hz)</th>' +
            '</tr>' +
          '</thead>' +
          '<tbody id="sim-obs-tbody"></tbody>' +
        '</table>' +
      '</div>' +
    '</div>';

  const tbody = document.getElementById('sim-obs-tbody');
  const summaryStrip = document.getElementById('sim-summary-strip');
  const recordBtn = document.getElementById('record-row-btn');
  const exportBtn = document.getElementById('export-csv-btn');
  const clearBtn = document.getElementById('clear-table-btn');

  let rows = [];
  let peakCurrent = 0;
  let peakDcBus = 560;
  let lastStatus = '';
  let lastSampleTime = -1;
  let latestSnap = window.VFD_SIM.getSnapshot();

  function formatVf(snap) {
    if (snap.frequency <= 0) {
      return (415 / (snap.p04 || 50)).toFixed(2);
    }
    return (snap.outputVoltage / snap.frequency).toFixed(2);
  }

  function makeRowData(snap) {
    const measuredI = snap.event === 'fault' && snap.peakCurrent ? snap.peakCurrent : snap.current;
    const measuredDc = snap.event === 'fault' && snap.peakDcBus ? snap.peakDcBus : snap.dcBus;
    const statusLabel = snap.status === 'FAULT' ? 'FAULT (' + snap.faultCode + ')' : snap.status;

    if (measuredI > peakCurrent) peakCurrent = measuredI;
    if (measuredDc > peakDcBus) peakDcBus = measuredDc;

    return {
      time: snap.simTime.toFixed(1),
      status: statusLabel,
      rawStatus: snap.status,
      freq: snap.frequency.toFixed(1),
      voltage: snap.outputVoltage.toFixed(1),
      current: measuredI.toFixed(2),
      dcBus: String(measuredDc),
      rpm: String(snap.rpm),
      dir: snap.direction,
      vf: formatVf(snap),
      warn: snap.direction === 'REV' || (snap.status === 'RUN' && Math.abs(50 - snap.p04) > 0.05)
    };
  }

  function updateSummary(snap) {
    const tripLimit = (1.5 * snap.p03).toFixed(2);
    const activeVf = (415 / (snap.p04 || 50)).toFixed(2);
    summaryStrip.innerHTML =
      '<span><strong>Peak Current:</strong> ' + peakCurrent.toFixed(2) + ' A</span>' +
      '<span><strong>Peak DC Bus:</strong> ' + peakDcBus + ' V</span>' +
      '<span><strong>Trip Limit (1.5 &times; P03):</strong> ' + tripLimit + ' A</span>' +
      '<span><strong>Active Slope:</strong> ' + activeVf + ' V/Hz</span>';
  }

  function renderTable() {
    if (rows.length === 0) {
      tbody.innerHTML =
        '<tr><td colspan="10" class="sim-table-empty">Press Run or click "Record reading" to capture drive telemetry.</td></tr>';
      return;
    }

    tbody.innerHTML = rows
      .map((r, idx) => {
        const cls = r.rawStatus === 'FAULT' ? 'row-fault' : r.warn ? 'row-warn' : '';
        return (
          '<tr class="' + cls + '">' +
            '<td>' + (idx + 1) + '</td>' +
            '<td>' + r.time + '</td>' +
            '<td><code>' + r.status + '</code></td>' +
            '<td>' + r.freq + '</td>' +
            '<td>' + r.voltage + '</td>' +
            '<td>' + r.current + '</td>' +
            '<td>' + r.dcBus + '</td>' +
            '<td>' + r.rpm + '</td>' +
            '<td>' + r.dir + '</td>' +
            '<td>' + r.vf + '</td>' +
          '</tr>'
        );
      })
      .join('');

    const scrollBox = tbody.closest('.sim-table-scroll');
    if (scrollBox) {
      scrollBox.scrollTop = scrollBox.scrollHeight;
    }
  }

  function pushRow(snap) {
    rows.push(makeRowData(snap));
    if (rows.length > 120) {
      rows = rows.slice(rows.length - 120);
    }
    renderTable();
  }

  window.VFD_SIM.subscribe((snap) => {
    latestSnap = snap;

    if (snap.event === 'init') {
      rows = [];
      peakCurrent = 0;
      peakDcBus = 560;
      lastStatus = snap.status;
      lastSampleTime = -1;
      updateSummary(snap);
      renderTable();
      return;
    }

    if (snap.event === 'start') {
      lastStatus = snap.status;
      lastSampleTime = snap.simTime;
      pushRow(snap);
      updateSummary(snap);
      return;
    }

    if (snap.event === 'fault' || snap.event === 'stop_cmd' || snap.event === 'reset') {
      lastStatus = snap.status;
      lastSampleTime = snap.simTime;
      pushRow(snap);
      updateSummary(snap);
      return;
    }

    if (snap.event === 'tick') {
      const statusChanged = snap.status !== lastStatus;
      const intervalElapsed = snap.simTime - lastSampleTime >= 0.79;
      if (statusChanged || (snap.status !== 'RUN' && intervalElapsed)) {
        lastStatus = snap.status;
        lastSampleTime = snap.simTime;
        pushRow(snap);
      }
      updateSummary(snap);
      return;
    }

    updateSummary(snap);
  });

  recordBtn.addEventListener('click', () => {
    const snap = window.VFD_SIM.getSnapshot();
    latestSnap = snap;
    pushRow(snap);
    updateSummary(snap);
  });

  clearBtn.addEventListener('click', () => {
    rows = [];
    peakCurrent = latestSnap.current || 0;
    peakDcBus = latestSnap.dcBus || 560;
    renderTable();
    updateSummary(latestSnap);
  });

  exportBtn.addEventListener('click', () => {
    const headers = ['#', 'Time (s)', 'Status', 'Freq (Hz)', 'Voltage (V)', 'Current (A)', 'DC Bus (V)', 'Speed (rpm)', 'Direction', 'V/f (V/Hz)'];
    const csvLines = [headers.join(',')];
    rows.forEach((r, idx) => {
      csvLines.push([
        idx + 1,
        r.time,
        '"' + r.status + '"',
        r.freq,
        r.voltage,
        r.current,
        r.dcBus,
        r.rpm,
        r.dir,
        r.vf
      ].join(','));
    });

    const blob = new Blob([csvLines.join('\n')], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'vfd-work-order-' + (latestSnap.workOrderId || '1') + '-telemetry.csv';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    setTimeout(() => URL.revokeObjectURL(url), 500);
  });

  // Initial render
  updateSummary(latestSnap);
  renderTable();
})();
