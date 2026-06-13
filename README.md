# AURA - Intelligent AI Mock Interview Assistant

AURA is a high-fidelity, client-side web application designed to help job seekers practice interview scenarios. Powered by Google's **Gemini 2.5 Flash API**, AURA generates adaptive, conversational interview turns based on customized parameters and provides detailed evaluation scorecards.

---

## 🌟 Key Features

1. **Flexible Customization**: Select target job roles, difficulty levels (Junior to Principal), and interview structures (Technical, Behavioral, System Design).
2. **AI-Enabled Conversational Agent**: Interacts dynamically. If you provide a shallow answer, AURA's AI interviewer follows up with deep-dives or asks you about architectural trade-offs.
3. **Web Speech Engine**:
   - **Speech Synthesis (TTS)**: The AI speaks questions aloud using configurable English voices.
   - **Speech Recognition (STT)**: Speak your answers directly via your microphone, transcribing spoken replies into the text area.
4. **Camera Simulation mirror**: Renders a live visual camera feed frame next to the AI interviewer face to simulate a live conference call (e.g. Zoom/Google Meet) interview environment.
5. **Detailed Scorecards Dashboard**:
   - Aggregated overall performance rating represented in an interactive radial percentage meter.
   - Core competencies breakdown (Communication, Technical accuracy, Problem solving, STAR structure completeness).
   - Strengths and Weaknesses lists.
   - Question-by-question accordion reviews displaying: Question Asked vs Your Response vs AI Critique Feedback vs Ideal Answer Guidelines.
6. **Local Database & History**: Securely saves API keys, settings, and practice logs in the browser's `localStorage` for offline security. Past logs can be re-reviewed anytime.
7. **Print & PDF Export**: A CSS print template removes headers, buttons, and settings panels, formatting your detailed evaluation report into a clean, physical PDF.

---

## 🚀 Getting Started

### Prerequisites
AURA runs client-side and requires **Python 3** (installed on your system) to serve the files securely over `localhost` (which is required by browsers to access webcam and mic hardware).

### How to Run
1. Double-click the **`run.bat`** file in the project folder.
2. The script will automatically fire up Python's built-in server and launch your default browser to:  
   **[http://localhost:8000](http://localhost:8000)**
3. Alternatively, open your command terminal in the folder and execute:
   ```bash
   python -m http.server 8000
   ```
   Then open `http://localhost:8000` in your web browser.

---

## 🔑 AI Key Setup

AURA has two modes of operation:
- **Live Gemini API Mode**: Click the Google AI Studio link in the setup card to grab a free key. Paste it in the input and click **Verify**. It will be saved securely to your browser storage.
- **Demo / Mock Mode**: Leave the API key field empty. AURA will run locally using a built-in pre-programmed 3-question sequence and evaluate your responses dynamically, allowing you to test the interface instantly without network calls or API setup.

---

## 🛠️ File Structure

- **`index.html`**: Entry page and UI screens.
- **`css/`**: Styling modules.
  - `base.css`: Typography, global variables, scrollbars, and keyframe animations.
  - `layout.css`: View layouts and viewport transitions.
  - `components.css`: Buttons, glass panels, circular score meters, and soundwave elements.
- **`js/`**: Core logic scripts.
  - `db.js`: Safe `localStorage` controller.
  - `speech.js`: Audio synthesis and mic dictation handlers.
  - `api.js`: Gemini REST client and mock demo service.
  - `app.js`: Main state orchestrator connecting hardware and views.
- **`run.bat`**: Startup script.
