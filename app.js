(function () {
  'use strict';

  /* =========================================================================
     1. Navigation, Hash Routing, Hamburger Menu & Theme
     ========================================================================= */
  const VALID_TABS = [
    'aim',
    'theory',
    'pretest',
    'procedure',
    'simulation',
    'posttest',
    'references',
    'feedback'
  ];

  const labShell = document.getElementById('lab-shell');
  const menuToggle = document.getElementById('menu-toggle');
  const themeToggle = document.getElementById('theme-toggle');
  const tabButtons = Array.from(document.querySelectorAll('.tab-btn'));
  const tabPanels = Array.from(document.querySelectorAll('.tab-panel'));

  function activateTab(tabName, updateHash) {
    const target = VALID_TABS.includes(tabName) ? tabName : 'aim';

    tabButtons.forEach((btn) => {
      const isActive = btn.dataset.tab === target;
      btn.classList.toggle('active', isActive);
      btn.setAttribute('aria-selected', String(isActive));
    });

    tabPanels.forEach((panel) => {
      const isActive = panel.id === 'panel-' + target;
      panel.classList.toggle('active', isActive);
      panel.hidden = !isActive;
    });

    if (updateHash && window.location.hash !== '#' + target) {
      history.replaceState(null, '', '#' + target);
    }
  }

  tabButtons.forEach((btn) => {
    btn.addEventListener('click', () => {
      activateTab(btn.dataset.tab, true);
    });
  });

  function syncTabFromHash() {
    const hash = window.location.hash.replace('#', '').toLowerCase();
    activateTab(hash || 'aim', false);
  }

  window.addEventListener('hashchange', syncTabFromHash);

  menuToggle.addEventListener('click', () => {
    const hidden = labShell.classList.toggle('sidebar-hidden');
    menuToggle.setAttribute('aria-expanded', String(!hidden));
  });

  // Light / Dark theme toggle
  function applyTheme(theme) {
    document.documentElement.setAttribute('data-theme', theme);
    const isDark = theme === 'dark';
    themeToggle.setAttribute('aria-pressed', String(isDark));
    const icon = themeToggle.querySelector('.theme-icon');
    const label = themeToggle.querySelector('.theme-label');
    if (icon) icon.textContent = isDark ? '☾' : '☀';
    if (label) label.textContent = isDark ? 'Dark' : 'Light';
  }

  (function initTheme() {
    let saved = null;
    try {
      saved = localStorage.getItem('vfd-lab-theme');
    } catch (_) {
      saved = null;
    }
    const prefersDark =
      window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches;
    applyTheme(saved || (prefersDark ? 'dark' : 'light'));
  })();

  themeToggle.addEventListener('click', () => {
    const current = document.documentElement.getAttribute('data-theme') === 'dark' ? 'dark' : 'light';
    const next = current === 'dark' ? 'light' : 'dark';
    applyTheme(next);
    try {
      localStorage.setItem('vfd-lab-theme', next);
    } catch (_) {
      // Ignore storage errors on restricted origins
    }
  });

  /* =========================================================================
     2. Pretest & Posttest Quiz Engine
     ========================================================================= */
  function buildQuiz(formId, questions) {
    const form = document.getElementById(formId);
    if (!form || !Array.isArray(questions)) return;

    form.innerHTML = '';

    questions.forEach((q, qIndex) => {
      const fieldset = document.createElement('fieldset');
      fieldset.className = 'quiz-card';

      const legend = document.createElement('legend');
      legend.textContent = q.question;
      fieldset.appendChild(legend);

      const optionsWrap = document.createElement('div');
      optionsWrap.className = 'quiz-options';

      q.options.forEach((optText, oIndex) => {
        const label = document.createElement('label');
        label.className = 'quiz-option';

        const radio = document.createElement('input');
        radio.type = 'radio';
        radio.name = formId + '-q' + qIndex;
        radio.value = String(oIndex);

        const span = document.createElement('span');
        span.textContent = optText;

        label.appendChild(radio);
        label.appendChild(span);
        optionsWrap.appendChild(label);
      });

      const exp = document.createElement('div');
      exp.className = 'quiz-explanation';
      exp.hidden = true;
      exp.id = formId + '-exp-' + qIndex;

      fieldset.appendChild(optionsWrap);
      fieldset.appendChild(exp);
      form.appendChild(fieldset);
    });

    const actions = document.createElement('div');
    actions.className = 'quiz-actions';

    const submitBtn = document.createElement('button');
    submitBtn.type = 'submit';
    submitBtn.className = 'btn btn-primary';
    submitBtn.textContent = 'Submit';

    const resetBtn = document.createElement('button');
    resetBtn.type = 'button';
    resetBtn.className = 'btn btn-secondary';
    resetBtn.textContent = 'Try again';

    const scoreSpan = document.createElement('span');
    scoreSpan.className = 'quiz-score';
    scoreSpan.setAttribute('aria-live', 'polite');

    actions.appendChild(submitBtn);
    actions.appendChild(resetBtn);
    actions.appendChild(scoreSpan);
    form.appendChild(actions);

    form.addEventListener('submit', (e) => {
      e.preventDefault();
      let score = 0;

      questions.forEach((q, qIndex) => {
        const selected = form.querySelector('input[name="' + formId + '-q' + qIndex + '"]:checked');
        const expEl = document.getElementById(formId + '-exp-' + qIndex);
        const chosenIndex = selected ? Number(selected.value) : -1;
        const isCorrect = chosenIndex === q.answer;

        if (isCorrect) score += 1;

        expEl.hidden = false;
        expEl.className = 'quiz-explanation ' + (isCorrect ? 'correct' : 'incorrect');
        const prefix = isCorrect
          ? 'Correct: '
          : chosenIndex === -1
            ? 'Not answered (Correct: ' + q.options[q.answer] + '): '
            : 'Incorrect (Correct: ' + q.options[q.answer] + '): ';
        expEl.textContent = prefix + q.explanation;
      });

      scoreSpan.textContent = 'Score: ' + score + ' / ' + questions.length;
    });

    resetBtn.addEventListener('click', () => {
      form.reset();
      scoreSpan.textContent = '';
      questions.forEach((_, qIndex) => {
        const expEl = document.getElementById(formId + '-exp-' + qIndex);
        expEl.hidden = true;
        expEl.textContent = '';
        expEl.className = 'quiz-explanation';
      });
    });
  }

  /* =========================================================================
     3. VFD Simulation Bench
     ========================================================================= */
  const WORK_ORDERS = {
    '1': {
      id: '1',
      title: '1. Motor runs backwards (U/V/W leads swapped)',
      description: 'Commissioning check reports the conveyor motor spins in reverse when commanded Forward.',
      hint: 'Inspect the SVG motor wiring diagram: output leads V and W are swapped (V↔W). Uncheck the swapped leads toggle to restore U→U1, V→V1, W→W1.',
      initial: { p01: 10, p02: 10, p03: 7.5, p04: 50, p05: 'Keypad', swappedLeads: true, di1Connected: true }
    },
    '2': {
      id: '2',
      title: '2. OC1 trip on start (acceleration time too short)',
      description: 'Drive immediately trips on OC1 overcurrent within a second of pressing Run.',
      hint: 'Check P01 (Acceleration Time). With P01 = 1.5 s, accel current is 2.4 + 22/1.5 = 17.1 A, above 1.5 × 7.5 A (11.25 A). Increase P01 to at least 3.0 s (e.g., 10 s).',
      initial: { p01: 1.5, p02: 10, p03: 7.5, p04: 50, p05: 'Keypad', swappedLeads: false, di1Connected: true }
    },
    '3': {
      id: '3',
      title: '3. Run command ignored (P05 = Terminal, DI1 open)',
      description: 'Operator presses Run, but the drive stays READY at 0.0 Hz without starting or tripping.',
      hint: 'P05 (Run Command Source) is set to Terminal while the DI1–CM control loop is open. Close DI1–CM on the wiring panel (or switch P05 to Keypad).',
      initial: { p01: 10, p02: 10, p03: 7.5, p04: 50, p05: 'Terminal', swappedLeads: false, di1Connected: false }
    },
    '4': {
      id: '4',
      title: '4. OL1 trip with light load (P03 too low)',
      description: 'Drive trips on OL1 thermal overload during startup even though the motor shaft is lightly loaded.',
      hint: 'Check P03 (Motor Rated Current). It is set to 2.5 A instead of the 7.5 A nameplate rating, causing an OL1 trip at 4.6 A normal startup current.',
      initial: { p01: 10, p02: 10, p03: 2.5, p04: 50, p05: 'Keypad', swappedLeads: false, di1Connected: true }
    },
    '5': {
      id: '5',
      title: '5. OV1 trip while stopping (deceleration time too short)',
      description: 'Motor accelerates and runs normally, but trips on OV1 overvoltage whenever Stop is pressed.',
      hint: 'Run the drive up to speed and press Stop to observe the DC bus voltage rise to 960 V. Increase P02 (Deceleration Time) from 1.0 s to ≥ 2.5 s (e.g., 10 s).',
      initial: { p01: 10, p02: 1.0, p03: 7.5, p04: 50, p05: 'Keypad', swappedLeads: false, di1Connected: true }
    },
    '6': {
      id: '6',
      title: '6. Motor hot and weak (base frequency 60 Hz instead of 50 Hz)',
      description: 'Motor reaches speed without tripping, but lacks torque and draws high steady current (5.46 A) running hot.',
      hint: 'Check P04 (Base Frequency). It is set to 60 Hz on a 50 Hz motor, starving V/f flux at 50 Hz. Set P04 to 50 Hz.',
      initial: { p01: 10, p02: 10, p03: 7.5, p04: 60, p05: 'Keypad', swappedLeads: false, di1Connected: true }
    },
    '7': {
      id: '7',
      title: '7. Challenge: two faults together (wrong direction + OV on stop)',
      description: 'After panel maintenance, the motor runs backwards and trips on OV1 every time the operator presses Stop.',
      hint: 'Fix both faults: (1) restore U/V/W motor lead sequence (unswap V↔W) and (2) increase P02 Deceleration Time from 1.0 s to ≥ 2.5 s (e.g., 10 s).',
      initial: { p01: 10, p02: 1.0, p03: 7.5, p04: 50, p05: 'Keypad', swappedLeads: true, di1Connected: true }
    }
  };

  // DOM refs for Simulation
  const woSelect = document.getElementById('work-order-select');
  const showHintBtn = document.getElementById('show-hint-btn');
  const reloadWoBtn = document.getElementById('reload-wo-btn');
  const verifyFixBtn = document.getElementById('verify-fix-btn');
  const woBanner = document.getElementById('wo-status-banner');
  const hintBox = document.getElementById('hint-box');
  const verifyBox = document.getElementById('verify-box');
  const solvedCounter = document.getElementById('solved-counter');
  const lockBadge = document.getElementById('lock-badge');

  const inputP01 = document.getElementById('param-p01');
  const inputP02 = document.getElementById('param-p02');
  const inputP03 = document.getElementById('param-p03');
  const inputP04 = document.getElementById('param-p04');
  const inputP05 = document.getElementById('param-p05');
  const toggleSwapped = document.getElementById('toggle-swapped');
  const toggleDi1 = document.getElementById('toggle-di1');

  const btnRun = document.getElementById('btn-run');
  const btnStop = document.getElementById('btn-stop');
  const btnReset = document.getElementById('btn-reset');

  const lcdStatus = document.getElementById('lcd-status');
  const lcdFreq = document.getElementById('lcd-freq');
  const lcdCurrent = document.getElementById('lcd-current');
  const lcdDcBus = document.getElementById('lcd-dcbus');
  const lcdRpm = document.getElementById('lcd-rpm');
  const lcdDir = document.getElementById('lcd-dir');
  const lcdSource = document.getElementById('lcd-source');

  const leadV = document.getElementById('lead-v');
  const leadW = document.getElementById('lead-w');
  const swapSvgLabel = document.getElementById('swap-svg-label');
  const ctrlWireTop = document.getElementById('ctrl-wire-top');
  const ctrlWireBot = document.getElementById('ctrl-wire-bot');
  const ctrlBlade = document.getElementById('ctrl-switch-blade');
  const ctrlSvgLabel = document.getElementById('ctrl-svg-label');

  const fanRotor = document.getElementById('fan-rotor');
  const fanRpmReadout = document.getElementById('fan-rpm-readout');
  const fanDirReadout = document.getElementById('fan-dir-readout');
  const reducedMotionNote = document.getElementById('reduced-motion-note');
  const simLog = document.getElementById('sim-log');
  const clearLogBtn = document.getElementById('clear-log-btn');

  const solvedSet = new Set();
  const telemetryListeners = [];

  const simState = {
    workOrderId: '1',
    status: 'READY', // READY | ACCEL | RUN | DECEL | FAULT
    faultCode: '',
    frequency: 0,
    current: 0,
    dcBus: 560,
    rpm: 0,
    simTime: 0,
    timerId: null,
    fanAngle: 0,
    lastAnimTs: null,
    loggedWarnRun: false
  };

  const motionQuery = window.matchMedia
    ? window.matchMedia('(prefers-reduced-motion: reduce)')
    : { matches: false };

  function isReducedMotion() {
    return Boolean(motionQuery && motionQuery.matches);
  }

  function updateReducedMotionNote() {
    if (reducedMotionNote) {
      reducedMotionNote.hidden = !isReducedMotion();
    }
  }

  if (motionQuery && typeof motionQuery.addEventListener === 'function') {
    motionQuery.addEventListener('change', updateReducedMotionNote);
  }
  updateReducedMotionNote();

  function addLog(message, level) {
    const entry = document.createElement('div');
    entry.className = 'log-entry' + (level ? ' ' + level : '');
    const time = new Date().toLocaleTimeString([], { hour12: false, hour: '2-digit', minute: '2-digit', second: '2-digit' });
    entry.textContent = '[' + time + '] ' + message;
    simLog.prepend(entry);
  }

  function getParams() {
    const p01 = Math.max(0.1, Number(inputP01.value) || 0.1);
    const p02 = Math.max(0.1, Number(inputP02.value) || 0.1);
    const p03 = Math.max(0.5, Number(inputP03.value) || 0.5);
    const p04 = Math.max(10, Number(inputP04.value) || 10);
    const p05 = inputP05.value === 'Terminal' ? 'Terminal' : 'Keypad';
    const swappedLeads = toggleSwapped.checked;
    const di1Connected = toggleDi1.checked;
    return { p01, p02, p03, p04, p05, swappedLeads, di1Connected };
  }

  function setInputsLocked(locked) {
    const lockable = [inputP01, inputP02, inputP03, inputP04, inputP05, toggleSwapped, toggleDi1, woSelect];
    lockable.forEach((el) => {
      el.disabled = locked;
    });
    lockBadge.hidden = !locked;
  }

  function updateWiringSvg() {
    const swapped = toggleSwapped.checked;
    const di1Closed = toggleDi1.checked;

    if (swapped) {
      leadV.setAttribute('d', 'M 307 91 C 345 91, 355 111, 395 111');
      leadW.setAttribute('d', 'M 307 111 C 345 111, 355 91, 395 91');
      swapSvgLabel.hidden = false;
    } else {
      leadV.setAttribute('d', 'M 307 91 L 395 91');
      leadW.setAttribute('d', 'M 307 111 L 395 111');
      swapSvgLabel.hidden = true;
    }

    if (di1Closed) {
      ctrlWireTop.setAttribute('stroke', '#15803d');
      ctrlWireBot.setAttribute('stroke', '#15803d');
      ctrlBlade.setAttribute('x1', '365');
      ctrlBlade.setAttribute('y1', '204');
      ctrlBlade.setAttribute('x2', '365');
      ctrlBlade.setAttribute('y2', '224');
      ctrlBlade.setAttribute('stroke', '#15803d');
      ctrlSvgLabel.textContent = 'DI1–CM CLOSED';
      ctrlSvgLabel.setAttribute('class', 'w-ok');
    } else {
      ctrlWireTop.setAttribute('stroke', '#b91c1c');
      ctrlWireBot.setAttribute('stroke', '#b91c1c');
      ctrlBlade.setAttribute('x1', '365');
      ctrlBlade.setAttribute('y1', '204');
      ctrlBlade.setAttribute('x2', '348');
      ctrlBlade.setAttribute('y2', '219');
      ctrlBlade.setAttribute('stroke', '#b91c1c');
      ctrlSvgLabel.textContent = 'DI1–CM OPEN';
      ctrlSvgLabel.setAttribute('class', 'w-warn');
    }
  }

  function updateDisplays() {
    const params = getParams();
    const dir = params.swappedLeads ? 'REV' : 'FWD';

    lcdStatus.textContent =
      simState.status === 'FAULT' ? 'FAULT (' + simState.faultCode + ')' : simState.status;
    lcdStatus.classList.toggle('fault', simState.status === 'FAULT');

    lcdFreq.textContent = simState.frequency.toFixed(1) + ' Hz';
    lcdCurrent.textContent = simState.current.toFixed(1) + ' A';
    lcdDcBus.textContent = Math.round(simState.dcBus) + ' V';
    lcdRpm.textContent = Math.round(simState.rpm) + ' rpm';
    lcdDir.textContent = dir;
    lcdSource.textContent = params.p05;

    const running = simState.status === 'ACCEL' || simState.status === 'RUN' || simState.status === 'DECEL';
    setInputsLocked(running);

    btnRun.disabled = simState.status !== 'READY';
    btnStop.disabled = !(simState.status === 'ACCEL' || simState.status === 'RUN');
    btnReset.disabled = simState.status !== 'FAULT';

    fanRpmReadout.textContent = Math.round(simState.rpm) + ' rpm';
    if (simState.rpm > 0) {
      fanDirReadout.textContent = dir === 'FWD' ? 'FORWARD (CW)' : 'REVERSE (CCW)';
    } else {
      fanDirReadout.textContent = 'STOPPED (' + dir + ' wired)';
    }
  }

  function stopSimTimer() {
    if (simState.timerId !== null) {
      clearInterval(simState.timerId);
      simState.timerId = null;
    }
  }

  function buildSnapshot(eventName, extra) {
    const params = getParams();
    const outputVoltage =
      simState.frequency <= 0 ? 0 : Math.min(415, 415 * (simState.frequency / params.p04));
    const snap = {
      event: eventName || 'tick',
      workOrderId: simState.workOrderId,
      simTime: Number(simState.simTime.toFixed(1)),
      status: simState.status,
      faultCode: simState.faultCode,
      frequency: Number(simState.frequency.toFixed(1)),
      outputVoltage: Number(outputVoltage.toFixed(1)),
      current: Number(simState.current.toFixed(2)),
      dcBus: Math.round(simState.dcBus),
      rpm: Math.round(simState.rpm),
      direction: params.swappedLeads ? 'REV' : 'FWD',
      p01: params.p01,
      p02: params.p02,
      p03: params.p03,
      p04: params.p04,
      p05: params.p05,
      swappedLeads: params.swappedLeads,
      di1Connected: params.di1Connected
    };
    if (extra) {
      Object.assign(snap, extra);
    }
    return snap;
  }

  function emitTelemetry(eventName, extra) {
    if (telemetryListeners.length === 0) return;
    const snap = buildSnapshot(eventName, extra);
    telemetryListeners.forEach((fn) => {
      try {
        fn(snap);
      } catch (_) {
        // Isolate listener errors
      }
    });
  }

  function triggerFault(code, message, peakDcBus, peakCurrent) {
    stopSimTimer();
    simState.status = 'FAULT';
    simState.faultCode = code;
    simState.frequency = 0;
    simState.current = 0;
    simState.dcBus = peakDcBus !== undefined ? peakDcBus : 560;
    simState.rpm = 0;
    addLog(message, 'fault');
    updateDisplays();
    emitTelemetry('fault', {
      peakDcBus: peakDcBus !== undefined ? Math.round(peakDcBus) : Math.round(simState.dcBus),
      peakCurrent: peakCurrent !== undefined ? Number(peakCurrent.toFixed(2)) : 0
    });
  }

  function loadWorkOrder(id) {
    stopSimTimer();
    const wo = WORK_ORDERS[id] || WORK_ORDERS['1'];
    simState.workOrderId = wo.id;
    simState.status = 'READY';
    simState.faultCode = '';
    simState.frequency = 0;
    simState.current = 0;
    simState.dcBus = 560;
    simState.rpm = 0;
    simState.simTime = 0;
    simState.loggedWarnRun = false;

    inputP01.value = wo.initial.p01;
    inputP02.value = wo.initial.p02;
    inputP03.value = wo.initial.p03;
    inputP04.value = wo.initial.p04;
    inputP05.value = wo.initial.p05;
    toggleSwapped.checked = wo.initial.swappedLeads;
    toggleDi1.checked = wo.initial.di1Connected;

    woSelect.value = wo.id;
    woBanner.innerHTML = '<strong>Work Order ' + wo.id + ':</strong> ' + wo.description;
    hintBox.hidden = true;
    hintBox.textContent = '';
    verifyBox.hidden = true;
    verifyBox.innerHTML = '';

    updateWiringSvg();
    updateDisplays();
    addLog('Loaded Work Order ' + wo.id + ': ' + wo.title + '.', '');
    emitTelemetry('init');
  }

  function stepSimulation() {
    const params = getParams();
    const dtSim = 0.4; // 100 ms real tick * 4x time scale
    simState.simTime += dtSim;

    if (simState.status === 'ACCEL') {
      const accelCurrent = 2.4 + 22 / params.p01;
      const tripThreshold = 1.5 * params.p03;

      if (accelCurrent > tripThreshold) {
        const code = params.p03 < 6 ? 'OL1' : 'OC1';
        const msg =
          code === 'OL1'
            ? 'OL1 trip on start: motor current reached ' +
              accelCurrent.toFixed(1) +
              ' A, exceeding 1.5 × P03 (' +
              tripThreshold.toFixed(1) +
              ' A) with P03 = ' +
              params.p03.toFixed(1) +
              ' A.'
            : 'OC1 trip on start: acceleration current reached ' +
              accelCurrent.toFixed(1) +
              ' A, above the ' +
              tripThreshold.toFixed(1) +
              ' A trip level (P01 = ' +
              params.p01 +
              ' s).';
        triggerFault(code, msg, 560, accelCurrent);
        return;
      }

      simState.frequency = Math.min(50, simState.frequency + (50 / params.p01) * dtSim);
      simState.current = accelCurrent;
      simState.dcBus = 560;
      simState.rpm = simState.frequency * 28.8;

      if (simState.frequency >= 50) {
        simState.status = 'RUN';
        simState.frequency = 50;
        const steadyCurrent = 4.2 * (1 + (Math.abs(50 - params.p04) / 50) * 1.5);
        simState.current = steadyCurrent;
        simState.rpm = 50 * 28.8;

        const dir = params.swappedLeads ? 'REV' : 'FWD';
        if (params.swappedLeads) {
          addLog('Running at 50.0 Hz (1440 rpm) in REVERSE (REV) due to swapped output leads.', 'warn');
        } else if (Math.abs(50 - params.p04) > 0.05) {
          addLog(
            'Running at 50.0 Hz (1440 rpm, ' +
              dir +
              '), but steady current rose to ' +
              steadyCurrent.toFixed(2) +
              ' A (normal 4.20 A) because P04 = ' +
              params.p04 +
              ' Hz.',
            'warn'
          );
        } else {
          addLog(
            'Reached steady RUN: 50.0 Hz, 1440 rpm (' +
              dir +
              '), current ' +
              steadyCurrent.toFixed(2) +
              ' A, DC bus 560 V.',
            'ok'
          );
        }
      }
      updateDisplays();
      emitTelemetry('tick');
      return;
    }

    if (simState.status === 'RUN') {
      const steadyCurrent = 4.2 * (1 + (Math.abs(50 - params.p04) / 50) * 1.5);
      const tripThreshold = 1.5 * params.p03;
      if (steadyCurrent > tripThreshold) {
        const code = params.p03 < 6 ? 'OL1' : 'OC1';
        triggerFault(
          code,
          code +
            ' trip during run: current ' +
            steadyCurrent.toFixed(1) +
            ' A exceeded 1.5 × P03 (' +
            tripThreshold.toFixed(1) +
            ' A).',
          560,
          steadyCurrent
        );
        return;
      }
      simState.frequency = 50;
      simState.current = steadyCurrent;
      simState.dcBus = 560;
      simState.rpm = 1440;
      updateDisplays();
      emitTelemetry('tick');
      return;
    }

    if (simState.status === 'DECEL') {
      const decelDcBus = 560 + 400 / params.p02;
      if (decelDcBus > 720) {
        triggerFault(
          'OV1',
          'DC bus rose to ' +
            Math.round(decelDcBus) +
            ' V, above the 720 V trip level (P02 = ' +
            params.p02 +
            ' s is too short).',
          Math.round(decelDcBus),
          0
        );
        return;
      }

      simState.frequency = Math.max(0, simState.frequency - (50 / params.p02) * dtSim);
      simState.dcBus = Math.round(decelDcBus);
      simState.current = simState.frequency > 0 ? 1.8 : 0;
      simState.rpm = simState.frequency * 28.8;

      if (simState.frequency <= 0) {
        stopSimTimer();
        simState.status = 'READY';
        simState.frequency = 0;
        simState.current = 0;
        simState.dcBus = 560;
        simState.rpm = 0;
        addLog('Motor decelerated smoothly to 0.0 Hz (DC bus stayed safe at ' + Math.round(decelDcBus) + ' V).', 'ok');
      }
      updateDisplays();
      emitTelemetry('tick');
    }
  }

  btnRun.addEventListener('click', () => {
    if (simState.status !== 'READY') return;
    const params = getParams();

    if (params.p05 === 'Terminal' && !params.di1Connected) {
      addLog(
        'Drive stayed READY: P05 is set to Terminal, but DI1–CM is open so the start command is ignored.',
        'warn'
      );
      updateDisplays();
      emitTelemetry('run_ignored');
      return;
    }

    simState.status = 'ACCEL';
    simState.faultCode = '';
    simState.simTime = 0;
    addLog(
      'Starting motor (' +
        params.p05 +
        ' command): ramping to 50 Hz with P01 = ' +
        params.p01 +
        ' s.',
      ''
    );
    updateDisplays();
    emitTelemetry('start');
    stopSimTimer();
    simState.timerId = setInterval(stepSimulation, 100);
  });

  btnStop.addEventListener('click', () => {
    if (simState.status !== 'ACCEL' && simState.status !== 'RUN') return;
    const params = getParams();
    simState.status = 'DECEL';
    addLog('Stop commanded: decelerating with P02 = ' + params.p02 + ' s.', '');
    updateDisplays();
    emitTelemetry('stop_cmd');
  });

  btnReset.addEventListener('click', () => {
    if (simState.status !== 'FAULT') return;
    simState.status = 'READY';
    simState.faultCode = '';
    simState.frequency = 0;
    simState.current = 0;
    simState.dcBus = 560;
    simState.rpm = 0;
    addLog('Fault reset. Drive is READY.', '');
    updateDisplays();
    emitTelemetry('reset');
  });

  [toggleSwapped, toggleDi1].forEach((el) => {
    el.addEventListener('change', () => {
      updateWiringSvg();
      updateDisplays();
      emitTelemetry('param_change');
    });
  });

  [inputP01, inputP02, inputP03, inputP04, inputP05].forEach((el) => {
    el.addEventListener('change', () => {
      updateDisplays();
      emitTelemetry('param_change');
    });
  });

  woSelect.addEventListener('change', () => {
    loadWorkOrder(woSelect.value);
  });

  reloadWoBtn.addEventListener('click', () => {
    loadWorkOrder(woSelect.value);
  });

  showHintBtn.addEventListener('click', () => {
    const wo = WORK_ORDERS[simState.workOrderId];
    if (!wo) return;
    hintBox.textContent = 'Hint: ' + wo.hint;
    hintBox.hidden = false;
  });

  clearLogBtn.addEventListener('click', () => {
    simLog.innerHTML = '';
  });

  verifyFixBtn.addEventListener('click', () => {
    const params = getParams();
    const errors = [];

    if (simState.status === 'FAULT') {
      errors.push('Drive has an active fault (' + simState.faultCode + '). Fix the cause and click "Reset fault".');
    }

    if (params.swappedLeads) {
      errors.push('Output phase leads are swapped (V↔W) — motor runs backwards (REV) instead of FWD.');
    }

    if (params.p05 === 'Terminal' && !params.di1Connected) {
      errors.push('P05 is set to Terminal, but DI1–CM is open — connect DI1–CM or switch P05 to Keypad.');
    }

    if (Math.abs(params.p03 - 7.5) > 0.05) {
      errors.push('P03 (Motor Rated Current) is ' + params.p03.toFixed(1) + ' A — set to nameplate 7.5 A.');
    }

    if (Math.abs(params.p04 - 50) > 0.05) {
      errors.push('P04 (Base Frequency) is ' + params.p04 + ' Hz — set to nameplate 50 Hz.');
    }

    const accelI = 2.4 + 22 / params.p01;
    if (accelI > 1.5 * 7.5 || params.p01 < 3) {
      errors.push(
        'P01 (Acceleration Time = ' +
          params.p01 +
          ' s) produces ' +
          accelI.toFixed(1) +
          ' A accel current (> 11.25 A limit) — set P01 ≥ 3.0 s.'
      );
    }

    const decelDc = 560 + 400 / params.p02;
    if (decelDc > 720 || params.p02 < 2.5) {
      errors.push(
        'P02 (Deceleration Time = ' +
          params.p02 +
          ' s) raises DC bus to ' +
          Math.round(decelDc) +
          ' V (> 720 V trip) — set P02 ≥ 2.5 s.'
      );
    }

    verifyBox.hidden = false;

    if (errors.length === 0) {
      solvedSet.add(simState.workOrderId);
      solvedCounter.innerHTML = 'Solved: <strong>' + solvedSet.size + '</strong> / 7';
      verifyBox.className = 'verify-box pass';
      verifyBox.innerHTML =
        '<strong>Verified! Work Order ' +
        simState.workOrderId +
        ' resolved.</strong> All wiring and parameters match the 3.7 kW, 415 V, 7.5 A, 50 Hz, 4-pole, 1440 rpm motor nameplate (FWD rotation, safe accel/decel ramps).';
      addLog('Work Order ' + simState.workOrderId + ' passed verification.', 'ok');
    } else {
      verifyBox.className = 'verify-box fail';
      verifyBox.innerHTML =
        '<strong>Verification failed &mdash; issues remaining:</strong><ul>' +
        errors.map((err) => '<li>' + err + '</li>').join('') +
        '</ul>';
    }
  });

  // Smooth Fan Animation Loop
  function animateFan(ts) {
    if (simState.lastAnimTs !== null && simState.rpm > 0 && !isReducedMotion()) {
      const dtSec = (ts - simState.lastAnimTs) / 1000;
      const params = getParams();
      const dirSign = params.swappedLeads ? -1 : 1;
      const degPerSec = (simState.rpm / 1440) * 1080; // 3 visual rev/sec at 1440 rpm
      simState.fanAngle = (simState.fanAngle + dirSign * degPerSec * dtSec) % 360;
      fanRotor.setAttribute('transform', 'rotate(' + simState.fanAngle.toFixed(1) + ' 80 80)');
    }
    simState.lastAnimTs = ts;
    requestAnimationFrame(animateFan);
  }
  requestAnimationFrame(animateFan);

  /* =========================================================================
     4. Feedback Tab (Clipboard Copy with Fallback)
     ========================================================================= */
  const feedbackForm = document.getElementById('feedback-form');
  const feedbackStatus = document.getElementById('feedback-status');
  const feedbackPreviewWrap = document.getElementById('feedback-preview-wrap');
  const feedbackPreview = document.getElementById('feedback-preview');

  function fallbackCopy(text) {
    const temp = document.createElement('textarea');
    temp.value = text;
    temp.setAttribute('readonly', '');
    temp.style.position = 'fixed';
    temp.style.left = '-9999px';
    document.body.appendChild(temp);
    temp.select();
    let ok = false;
    try {
      ok = document.execCommand('copy');
    } catch (_) {
      ok = false;
    }
    document.body.removeChild(temp);
    return ok;
  }

  feedbackForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    const ratingInput = feedbackForm.querySelector('input[name="rating"]:checked');
    const rating = ratingInput ? ratingInput.value + ' / 5' : 'Not rated';
    const clearText = document.getElementById('fb-clear').value.trim() || '(none)';
    const improveText = document.getElementById('fb-improve').value.trim() || '(none)';

    const formatted =
      'VFD Troubleshooting Virtual Lab Feedback\n' +
      'Rating: ' + rating + '\n' +
      'What was clear: ' + clearText + '\n' +
      'What should improve: ' + improveText;

    feedbackPreview.value = formatted;
    feedbackPreviewWrap.hidden = false;

    let copied = false;
    if (navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
      try {
        await navigator.clipboard.writeText(formatted);
        copied = true;
      } catch (_) {
        copied = fallbackCopy(formatted);
      }
    } else {
      copied = fallbackCopy(formatted);
    }

    feedbackStatus.textContent = copied
      ? 'Feedback copied to clipboard.'
      : 'Clipboard unavailable; please copy from the text box below.';
  });

  /* =========================================================================
     5. Initialize Page & Public Simulation Bridge
     ========================================================================= */
  window.VFD_SIM = {
    getSnapshot: function () {
      return buildSnapshot('snapshot');
    },
    subscribe: function (listener) {
      if (typeof listener === 'function') {
        telemetryListeners.push(listener);
      }
      return function unsubscribe() {
        const idx = telemetryListeners.indexOf(listener);
        if (idx !== -1) telemetryListeners.splice(idx, 1);
      };
    }
  };

  syncTabFromHash();
  if (window.VFD_QUIZZES) {
    buildQuiz('pretest-form', window.VFD_QUIZZES.pretest);
    buildQuiz('posttest-form', window.VFD_QUIZZES.posttest);
  }
  loadWorkOrder('1');
})();
