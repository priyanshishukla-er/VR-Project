window.VFD_QUIZZES = {
  pretest: [
    {
      id: 'pre-1',
      question: '1. Using Ns = 120f / P, what is the synchronous speed of a 4-pole AC induction motor supplied at 50 Hz?',
      options: [
        '1000 rpm',
        '1440 rpm',
        '1500 rpm',
        '3000 rpm'
      ],
      answer: 2,
      explanation: 'Ns = (120 × 50) / 4 = 1500 rpm. The 1440 rpm value on the nameplate is the full-load shaft speed after accounting for rotor slip.'
    },
    {
      id: 'pre-2',
      question: '2. In a standard AC-DC-AC Variable Frequency Drive, what is the main role of the DC bus capacitor bank?',
      options: [
        'To convert 50 Hz mains directly to 60 Hz AC',
        'To smooth the rectified DC voltage and store energy between the rectifier and inverter stages',
        'To measure motor insulation resistance automatically',
        'To step down 415 V AC to 24 V DC for digital inputs'
      ],
      answer: 1,
      explanation: 'The diode rectifier charges the DC bus capacitors to ~560 V DC (for 415 V mains), providing a stiff, low-ripple DC link for the IGBT PWM inverter.'
    },
    {
      id: 'pre-3',
      question: '3. What happens if a 415 V, 50 Hz motor is operated at 50 Hz with the VFD base frequency (P04) mistakenly set to 60 Hz?',
      options: [
        'The motor develops higher starting torque and runs cooler',
        'The output voltage at 50 Hz drops below 415 V, reducing V/f flux and causing weak torque and overheating',
        'The drive immediately reverses the motor shaft direction',
        'The synchronous speed increases to 1800 rpm at 50 Hz output'
      ],
      answer: 1,
      explanation: 'With P04 = 60 Hz, the drive reaches 415 V only at 60 Hz. At 50 Hz it outputs ~346 V, lowering V/f magnetic flux, weakening torque, increasing slip, and overheating the stator.'
    },
    {
      id: 'pre-4',
      question: '4. Which VFD power terminals must connect to the 3-phase AC supply and which connect to the motor?',
      options: [
        'Supply to U, V, W; Motor to R, S, T',
        'Supply to DC+/BR; Motor to DI1, CM, PE',
        'Supply to R, S, T; Motor to U, V, W',
        'Supply and motor can be interchanged freely on R, S, T and U, V, W'
      ],
      answer: 2,
      explanation: 'R, S, T (L1, L2, L3) feed the input rectifier, whereas U, V, W (T1, T2, T3) deliver PWM output from the IGBTs to the motor. Connecting mains to U, V, W destroys the inverter stage.'
    },
    {
      id: 'pre-5',
      question: '5. After isolating and locking out a VFD panel, why must you wait and measure across DC+/DC− before touching power terminals?',
      options: [
        'To let the cooling fan warm up the heatsink',
        'Because DC bus capacitors hold hazardous ~560 V DC charge even after AC mains are switched off',
        'To reset parameter P05 back to Keypad automatically',
        'Because the motor continues generating 415 V AC indefinitely at standstill'
      ],
      answer: 1,
      explanation: 'Large electrolytic DC bus capacitors remain charged at lethal DC voltage after mains isolation. Always wait the discharge time and prove < 30 V DC with a rated voltmeter.'
    }
  ],
  posttest: [
    {
      id: 'post-1',
      question: '1. After motor re-termination, the VFD runs smoothly with normal current but the pump spins in reverse. What is the safest, quickest fix?',
      options: [
        'Swap any two incoming mains leads (R and S)',
        'Increase P01 acceleration time',
        'Isolate safely and swap any two motor output leads (e.g., V and W)',
        'Lower P04 base frequency to 40 Hz'
      ],
      answer: 2,
      explanation: 'Output phase sequence U-V-W sets the rotating magnetic field direction. Swapping incoming R/S/T does not change output phase rotation because the input is rectified to DC.'
    },
    {
      id: 'post-2',
      question: '2. A drive trips on OC1 (Overcurrent) within a second of pressing Run. Megger and motor windings test healthy. Which parameter is the primary suspect?',
      options: [
        'P01 (Acceleration Time) is set too short for the load inertia',
        'P02 (Deceleration Time) is set too long',
        'P05 (Run Command Source) is set to Terminal',
        'AI1 analog input filter is too high'
      ],
      answer: 0,
      explanation: 'Too short an acceleration ramp forces high inertial acceleration current (I = 2.4 + 22/P01), exceeding the drive overcurrent threshold and tripping OC1.'
    },
    {
      id: 'post-3',
      question: '3. Pressing the Run key on the VFD keypad leaves the display stuck at READY with zero frequency and zero fault codes. What is the most likely cause?',
      options: [
        'U, V, and W leads are swapped',
        'P05 is set to Terminal (external DI1–CM control), so the local keypad Run button is ignored',
        'P03 motor rated current is too high',
        'The dynamic braking resistor is disconnected'
      ],
      answer: 1,
      explanation: 'When P05 = Terminal, the drive awaits a closed run contact across DI1–CM and ignores local keypad start commands until switched to Keypad or triggered via DI1.'
    },
    {
      id: 'post-4',
      question: '4. A 7.5 A motor trips on OL1 (Overload) during light-load startup even though measured phase current is only 4.6 A. What should you check first?',
      options: [
        'Check whether P03 (Motor Rated Current) is mistakenly set far below 7.5 A',
        'Swap U and V motor leads',
        'Decrease P02 deceleration time to 1.0 s',
        'Disconnect the PE earth conductor'
      ],
      answer: 0,
      explanation: 'The drive compares motor current against P03 for thermal overload (OL1) protection. If P03 is set too low (e.g., 2.5 A), even light normal current triggers OL1.'
    },
    {
      id: 'post-5',
      question: '5. When Stop is pressed on a high-inertia fan, DC bus voltage spikes from 560 V to 960 V and the drive trips on OV1. Why did this happen?',
      options: [
        'Input voltage at R, S, T dropped below 300 V',
        'P02 deceleration time is too short, causing regenerative energy from the spinning load to overcharge the DC bus',
        'DI1–CM opened too slowly',
        'P04 base frequency was set to 50 Hz'
      ],
      answer: 1,
      explanation: 'Decelerating faster than natural coasting turns the motor into an induction generator, pumping kinetic energy back into the DC bus capacitors (560 + 400/P02 > 720 V).'
    },
    {
      id: 'post-6',
      question: '6. Before performing a 500 V/1000 V Megger insulation test on the motor stator and field cable, what mandatory step prevents VFD damage?',
      options: [
        'Switch P05 to Keypad mode',
        'Disconnect the motor leads completely from VFD terminals U, V, and W',
        'Jumper DI1 to CM during the Megger test',
        'Set P01 and P02 to 0.1 s'
      ],
      answer: 1,
      explanation: 'High Megger DC test voltages applied while connected to U, V, W will puncture the VFD inverter IGBT gates and snubber/sensing electronics.'
    },
    {
      id: 'post-7',
      question: '7. At 50 Hz steady state, a 3.7 kW / 415 V / 50 Hz motor draws elevated current (5.46 A vs 4.2 A baseline), lacks torque, and runs hot. Which parameter mismatch explains this?',
      options: [
        'P01 acceleration time is 10 s instead of 15 s',
        'P04 base frequency is set to 60 Hz instead of 50 Hz',
        'P02 deceleration time is 10 s',
        'RO relay output is wired Normally Open'
      ],
      answer: 1,
      explanation: 'Setting P04 = 60 Hz on a 50 Hz motor under-fluxes the core at 50 Hz (only ~346 V applied), increasing slip and stator current while cutting available torque.'
    }
  ]
};
