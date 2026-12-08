# Troubleshooting Industrial VFD (Variable Frequency Drive) Panel Wiring and Parameterization

A Virtual Labs style interactive web experiment for diagnosing VFD panel wiring faults and drive parameter errors.

![HTML5](https://img.shields.io/badge/HTML5-E34F26?style=flat-square&logo=html5&logoColor=white)
![CSS3](https://img.shields.io/badge/CSS3-1572B6?style=flat-square&logo=css3&logoColor=white)
![JavaScript](https://img.shields.io/badge/JavaScript-F7DF1E?style=flat-square&logo=javascript&logoColor=black)
[![Live Demo](https://img.shields.io/badge/Live%20Demo-GitHub%20Pages-1a77ab?style=flat-square)]([GITHUB PAGES LINK])

## 🖼️ Screenshot

![Screenshot](screenshots/home.png)

## 📘 About the Project

This virtual experiment teaches how to inspect, diagnose, and fix wiring faults and parameter errors in an industrial Variable Frequency Drive (VFD) panel. Students learn VFD working principles, safe isolation and DC bus discharge checks, terminal wiring, fault code analysis, and nameplate parameterization for a 3.7 kW, 415 V, 7.5 A, 50 Hz, 4-pole, 1440 rpm induction motor.

It is designed for diploma and undergraduate engineering students in Electrical Engineering, Instrumentation, and Industrial Automation. The entire app runs locally in any modern browser without a backend server.

## ✨ Features

- **8 Experiment Tabs:** Includes Aim, Theory, Pretest, Procedure, Simulation, Posttest, References, and Feedback with URL hash routing (`#aim` to `#feedback`) and a collapsible sidebar.
- **7 Fault-Finding Work Orders:** Covers reversed motor rotation, acceleration overcurrent (`OC1`), open terminal run loop, low overload current (`OL1`), deceleration overvoltage (`OV1`), wrong base frequency, and a combined two-fault challenge.
- **Interactive SVG Wiring Diagram:** Displays `R/S/T` mains, `U/V/W` to `U1/V1/W1` phase routing with a lead-swap toggle, and a `DI1–CM` control loop toggle.
- **VFD LCD Keypad Display:** Dark-green monospace display showing drive status (`READY`, `ACCEL`, `RUN`, `DECEL`, `FAULT`), output frequency, current, DC bus voltage, shaft speed, direction, and run source.
- **Animated Motor Fan:** SVG cooling fan rotates at a speed proportional to rpm in the forward or reverse direction, while respecting `prefers-reduced-motion`.
- **Quizzes with Explanations:** 5-question Pretest and 7-question Posttest with instant scoring, per-question feedback, and a reset button.
- **Light and Dark Mode:** Theme switcher powered by CSS variables with local preference saving.
- **Mobile-Friendly Layout:** Converts the sidebar into a horizontal scrollable tab strip under 760 px and wraps wide tables to prevent horizontal page scrolling.

## 🧪 Experiment Overview

| Work Order | Symptom | Fault Code / State | Root Cause |
| :--- | :--- | :--- | :--- |
| 1 | Motor runs backwards (`REV`) | `RUN` (`REV`) | Output leads `V` and `W` swapped (`U/V/W` to `U1/V1/W1`) |
| 2 | Drive trips immediately on start | `FAULT (OC1)` | `P01` acceleration time too short (`1.5 s`) |
| 3 | Pressing Run does nothing | `READY` (ignored) | `P05` set to `Terminal` while `DI1–CM` is open |
| 4 | Trips on light load during startup | `FAULT (OL1)` | `P03` motor rated current set too low (`2.5 A` instead of `7.5 A`) |
| 5 | Trips when stopping the motor | `FAULT (OV1)` | `P02` deceleration time too short (`1.0 s`), raising DC bus to `960 V` |
| 6 | Motor runs hot and weak with high current | `RUN` (`5.46 A`) | `P04` base frequency set to `60 Hz` instead of `50 Hz` |
| 7 | Runs backwards and trips on stop | `REV` + `FAULT (OV1)` | Swapped `V/W` motor leads and `P02` too short (`1.0 s`) |

## 🛠️ Tech Stack

| Technology | Purpose |
| :--- | :--- |
| HTML5 | Semantic page structure, accessible forms, and inline SVG diagrams |
| CSS3 | Virtual Labs styling, CSS variables for light/dark themes, and responsive layout |
| Vanilla JavaScript | Tab routing, quiz evaluation, VFD physics timer, DOM updates, and clipboard feedback |
| Google Fonts (`Raleway`) | Clean sans-serif typography with system font fallbacks |

## 📁 Project Structure

```text
VR-Project/
├── index.html          # Main experiment page with all 8 tabs and SVG diagrams
├── styles.css          # Layout, Virtual Labs color palette, dark mode, and responsive rules
├── app.js              # Tab switching, quiz engine, VFD simulation model, and feedback copy
├── quiz-data.js        # Pretest (5 MCQs) and Posttest (7 MCQs) questions and explanations
├── README.md           # Project documentation for GitHub
├── LICENSE             # MIT License file
└── screenshots/
    └── .gitkeep        # Placeholder folder for repository screenshots
```

## 🚀 How to Run

- **Option 1 (Direct Local Run):** Download the project files and open `index.html` directly in any web browser.
- **Option 2 (Git Clone):** Run `git clone [REPO LINK]`, open the cloned folder, and open `index.html` in your browser.
- **Option 3 (GitHub Pages Live Demo):** Open `[GITHUB PAGES LINK]` in your browser. To host your own copy on GitHub Pages, go to **Settings > Pages > Deploy from branch > main** and save.

## ⚙️ How to Use the Simulation

1. Open the **Simulation** tab and pick a work order from the **Active Work Order** dropdown.
2. Inspect the wiring diagram (`U/V/W` leads and `DI1–CM` switch) and drive parameters (`P01`–`P05`).
3. Press **Run** (and **Stop** if testing deceleration) to observe the LCD keypad and motor fan.
4. Read the **Diagnostic Event Log** to see why the drive tripped or misbehaved.
5. Reset any active fault using **Reset fault**, then fix the wiring toggle or parameter value while the motor is stopped.
6. Press **Verify fix** to check every item against the `3.7 kW, 415 V, 7.5 A, 50 Hz, 4-pole, 1440 rpm` nameplate and increment your solved counter.

## 🎯 Learning Outcomes

- Explain AC induction motor speed control using frequency and pole count (`Ns = 120f / P`) and constant `V/f` operation.
- Identify VFD power terminals (`R, S, T, U, V, W, PE, DC+/BR`) and control terminals (`DI1, CM, +24V, AI1, RO`).
- Apply safe isolation, Lockout/Tagout (LOTO), and DC bus discharge checks before servicing drive panels.
- Interpret VFD fault codes (`OC`, `OV`, `UV`, `OL`, `OH`, `GF`, `PF`) and separate wiring faults from parameter errors.
- Configure drive parameters (`P01`–`P05`) from motor nameplate data to restore safe forward operation.

## 👨‍💻 Author

- **Name:** [Priyanshi]
- **Roll No :** [2507340130046]
- **Branch and Semester:** [Information Technology, 3rd]
- **College:** [Rajkiya Engineering College, Banda]
- **University:** [Dr. A.P.J. Abdul Kalam Technical University (AKTU)]
- **Guide / Supervisor:** [Dr. Ashutosh Tiwari]
- **Email:** [shuklapriyanshi0307@gmail.com]

## 🙏 Acknowledgements

I thank **[Dr.Ashutosh Tiwari]**, the Department, and **[Rajkiya Engineering College, Banda]** for their guidance and support during this project.

The page layout is inspired by the Virtual Labs (Ministry of Education, Government of India) experiment format ([https://www.vlab.co.in](https://www.vlab.co.in)). This is an independent student project and is not affiliated with Virtual Labs.

## 📄 License

This project is licensed under the MIT License. See the [LICENSE](LICENSE) file for details.
