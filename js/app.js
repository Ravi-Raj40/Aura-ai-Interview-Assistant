/**
 * InterviewApp - Main Orchestrator
 * Coordinates state, UI event handling, database syncing, speech streams, and animations.
 */
(function() {
  // Select DOM Elements
  const el = {
    setupScreen: document.getElementById('setup-screen'),
    interviewScreen: document.getElementById('interview-screen'),
    dashboardScreen: document.getElementById('dashboard-screen'),
    
    // Config Form
    apiKeyInput: document.getElementById('api-key-input'),
    apiKeyStatus: document.getElementById('api-key-status'),
    verifyKeyBtn: document.getElementById('verify-key-btn'),
    roleInput: document.getElementById('role-input'),
    difficultySelect: document.getElementById('difficulty-select'),
    typeSelect: document.getElementById('type-select'),
    experienceInput: document.getElementById('experience-input'),
    voiceSelect: document.getElementById('voice-select'),
    voiceToggle: document.getElementById('voice-toggle'),
    cameraToggle: document.getElementById('camera-toggle'),
    startInterviewBtn: document.getElementById('start-interview-btn'),
    historyList: document.getElementById('history-list'),
    clearHistoryBtn: document.getElementById('clear-history-btn'),
    
    // Interview Feed
    cameraContainer: document.getElementById('camera-container'),
    cameraFeed: document.getElementById('camera-feed'),
    avatarWaves: document.getElementById('avatar-waves'),
    interviewerStatus: document.getElementById('interviewer-status'),
    timerDisplay: document.getElementById('timer-display'),
    chatHistory: document.getElementById('chat-history'),
    chatInput: document.getElementById('chat-input'),
    micBtn: document.getElementById('mic-btn'),
    micWaves: document.getElementById('mic-waves'),
    sendBtn: document.getElementById('send-btn'),
    endInterviewBtn: document.getElementById('end-interview-btn'),
    
    // Dashboard / Evaluation
    dashboardBackBtn: document.getElementById('dashboard-back-btn'),
    deleteSessionBtn: document.getElementById('delete-session-btn'),
    printReportBtn: document.getElementById('print-report-btn'),
    evalRoleTitle: document.getElementById('eval-role-title'),
    evalMetaText: document.getElementById('eval-meta-text'),
    gaugeProgress: document.getElementById('gauge-progress'),
    gaugeNum: document.getElementById('gauge-num'),
    metricCommunication: document.getElementById('metric-communication'),
    metricTechnical: document.getElementById('metric-technical'),
    metricSolving: document.getElementById('metric-solving'),
    metricStructure: document.getElementById('metric-structure'),
    strengthsList: document.getElementById('strengths-list'),
    weaknessesList: document.getElementById('weaknesses-list'),
    qaAccordion: document.getElementById('qa-accordion'),
    
    // Loading overlay
    loadingOverlay: document.getElementById('loading-overlay'),
    loadingText: document.getElementById('loading-text')
  };

  // State Variables
  let sessionState = {
    config: {},
    history: [],
    timer: 0,
    timerInterval: null,
    active: false,
    webcamStream: null,
    currentSessionId: null
  };

  // ==========================================
  // INITIALIZATION
  // ==========================================
  function init() {
    setupEventListeners();
    loadSavedSettings();
    populateVoiceList();
    renderHistoryList();
    
    // Web Speech synthesis loads voices asynchronously
    if (window.speechSynthesis) {
      window.speechSynthesis.onvoiceschanged = populateVoiceList;
    }
  }

  // Load configuration from local storage
  function loadSavedSettings() {
    const key = window.InterviewDB.getApiKey();
    if (key) {
      el.apiKeyInput.value = key;
      updateApiKeyIndicator(true);
    } else {
      updateApiKeyIndicator(false);
    }

    const settings = window.InterviewDB.getSettings();
    el.voiceToggle.checked = settings.voiceEnabled;
    el.cameraToggle.checked = settings.cameraEnabled;
  }

  // Populate Speech Synthesis Voices
  function populateVoiceList() {
    if (!el.voiceSelect) return;
    
    const voices = window.InterviewSpeech.getVoices();
    el.voiceSelect.innerHTML = '<option value="">System Default</option>';
    
    // Filter for English voices by default as it's an English assistant
    const englishVoices = voices.filter(v => v.lang.startsWith('en'));
    const displayList = englishVoices.length > 0 ? englishVoices : voices;
    
    displayList.forEach(voice => {
      const option = document.createElement('option');
      option.value = voice.name;
      option.textContent = `${voice.name} (${voice.lang})`;
      el.voiceSelect.appendChild(option);
    });
  }

  // Hook UI Listeners
  function setupEventListeners() {
    // API Key setup
    el.verifyKeyBtn.addEventListener('click', verifyApiKey);
    el.apiKeyInput.addEventListener('input', () => {
      if (el.apiKeyInput.value === '') {
        window.InterviewDB.clearApiKey();
        updateApiKeyIndicator(false);
      }
    });

    // Start / End
    el.startInterviewBtn.addEventListener('click', startInterview);
    el.endInterviewBtn.addEventListener('click', () => endInterview(false));
    
    // Chat Inputs
    el.sendBtn.addEventListener('click', handleUserSendMessage);
    el.chatInput.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' && !e.shiftKey) {
        e.preventDefault();
        handleUserSendMessage();
      }
    });
    
    // Speech Toggles
    if (el.micBtn) {
      el.micBtn.addEventListener('click', toggleSpeechDictation);
    }
    
    // Dashboard Controls
    el.dashboardBackBtn.addEventListener('click', showSetupScreen);
    el.clearHistoryBtn.addEventListener('click', clearAllHistory);
    el.deleteSessionBtn.addEventListener('click', deleteCurrentSession);
    el.printReportBtn.addEventListener('click', () => window.print());
  }

  // ==========================================
  // VIEW MANAGER
  // ==========================================
  function showScreen(screenEl) {
    [el.setupScreen, el.interviewScreen, el.dashboardScreen].forEach(s => {
      s.classList.remove('active');
    });
    screenEl.classList.add('active');
  }

  function showLoading(text) {
    el.loadingText.textContent = text || 'Processing...';
    el.loadingOverlay.classList.add('active');
  }

  function hideLoading() {
    el.loadingOverlay.classList.remove('active');
  }

  // ==========================================
  // KEY VALIDATION
  // ==========================================
  async function verifyApiKey() {
    const key = el.apiKeyInput.value.trim();
    if (!key) {
      alert('Please enter an API key.');
      return;
    }

    showLoading('Verifying API Key with Google Gemini...');
    const isValid = await window.InterviewAPI.validateApiKey(key);
    hideLoading();

    if (isValid) {
      window.InterviewDB.saveApiKey(key);
      updateApiKeyIndicator(true);
      alert('API Key validated and saved successfully!');
    } else {
      alert('Invalid API key or network error. Please verify your Gemini API key credentials.');
      updateApiKeyIndicator(false);
    }
  }

  function updateApiKeyIndicator(configured) {
    if (configured) {
      el.apiKeyStatus.className = 'api-key-indicator configured';
      el.apiKeyStatus.innerHTML = '<span class="status-dot"></span> Live Gemini Mode';
    } else {
      el.apiKeyStatus.className = 'api-key-indicator demo';
      el.apiKeyStatus.innerHTML = '<span class="status-dot"></span> Demo/Offline Mode';
    }
  }

  // ==========================================
  // CAMERA STREAMING MANAGER
  // ==========================================
  async function startWebcam() {
    if (!el.cameraToggle.checked) {
      showCameraPlaceholder('Camera preview turned off in settings.');
      return;
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { width: 640, height: 480, facingMode: 'user' },
        audio: false // audio handled by SpeechRecognition separately
      });
      sessionState.webcamStream = stream;
      el.cameraFeed.srcObject = stream;
      el.cameraFeed.classList.remove('hidden');
      
      const placeholder = el.cameraContainer.querySelector('.camera-placeholder');
      if (placeholder) placeholder.style.display = 'none';
    } catch (err) {
      console.warn('Webcam permission denied or unavailable:', err);
      showCameraPlaceholder('Webcam preview blocked or unavailable. Audio-only mode active.');
    }
  }

  function stopWebcam() {
    if (sessionState.webcamStream) {
      sessionState.webcamStream.getTracks().forEach(track => track.stop());
      sessionState.webcamStream = null;
    }
    el.cameraFeed.srcObject = null;
    el.cameraFeed.classList.add('hidden');
    
    const placeholder = el.cameraContainer.querySelector('.camera-placeholder');
    if (placeholder) placeholder.style.display = 'flex';
  }

  function showCameraPlaceholder(message) {
    const placeholder = el.cameraContainer.querySelector('.camera-placeholder');
    if (placeholder) {
      placeholder.style.display = 'flex';
      placeholder.querySelector('p').textContent = message;
    }
  }

  // ==========================================
  // ACTIVE INTERVIEW FLOW
  // ==========================================
  async function startInterview() {
    // Collect Configuration
    const apiKey = window.InterviewDB.getApiKey();
    const role = el.roleInput.value.trim() || 'Frontend Web Engineer';
    const difficulty = el.difficultySelect.value;
    const type = el.typeSelect.value;
    const experience = el.experienceInput.value.trim();
    
    const settings = {
      voiceEnabled: el.voiceToggle.checked,
      cameraEnabled: el.cameraToggle.checked,
      selectedVoice: el.voiceSelect.value,
      speechSpeed: 1.0,
      interviewLength: 4 // Length of questions
    };
    
    window.InterviewDB.saveSettings(settings);

    // Initialise Active Session State
    sessionState = {
      config: {
        role: role,
        difficulty: difficulty,
        type: type,
        experience: experience,
        interviewerName: 'Sarah (AI Lead)',
        voiceName: settings.selectedVoice,
        voiceSpeed: settings.speechSpeed,
        voiceEnabled: settings.voiceEnabled,
        cameraEnabled: settings.cameraEnabled,
        interviewLength: settings.interviewLength
      },
      history: [],
      timer: 0,
      timerInterval: null,
      active: true,
      webcamStream: null,
      currentSessionId: null
    };

    // Clean current UI
    el.chatHistory.innerHTML = '';
    el.chatInput.value = '';
    el.timerDisplay.textContent = '00:00';
    
    showScreen(el.interviewScreen);
    
    // Run hardware streams
    await startWebcam();
    
    // Start active clock ticker
    startTimer();

    // Trigger Initial AI Greeting Turn
    triggerAIGreeting();
  }

  // Ticks stopwatch timer
  function startTimer() {
    sessionState.timer = 0;
    sessionState.timerInterval = setInterval(() => {
      sessionState.timer++;
      const mins = String(Math.floor(sessionState.timer / 60)).padStart(2, '0');
      const secs = String(sessionState.timer % 60).padStart(2, '0');
      el.timerDisplay.textContent = `${mins}:${secs}`;
    }, 1000);
  }

  function stopTimer() {
    if (sessionState.timerInterval) {
      clearInterval(sessionState.timerInterval);
      sessionState.timerInterval = null;
    }
  }

  // Greeting
  async function triggerAIGreeting() {
    appendSystemMessage('Interview initiated. The interviewer is preparing the opening greeting.');
    showInterviewerThinking(true);

    const apiKey = window.InterviewDB.getApiKey();
    const response = await window.InterviewAPI.generateResponse(apiKey, sessionState, null);
    
    showInterviewerThinking(false);
    appendChatMessage('ai', response);
    speakAIResponse(response);
  }

  // Handles text input submissions
  async function handleUserSendMessage() {
    const text = el.chatInput.value.trim();
    if (!text) return;
    
    // Cancel mic speaking if active
    if (window.InterviewSpeech.isRecording) {
      toggleSpeechDictation();
    }
    
    el.chatInput.value = '';
    
    // Stop current AI speaking voice synthesis
    window.InterviewSpeech.cancel();
    setAIVoiceWavesActive(false);
    
    appendChatMessage('user', text);
    
    // Fetch Next AI Question
    showInterviewerThinking(true);
    
    const apiKey = window.InterviewDB.getApiKey();
    const response = await window.InterviewAPI.generateResponse(apiKey, sessionState, text);
    
    showInterviewerThinking(false);
    appendChatMessage('ai', response);
    speakAIResponse(response);

    // Dynamic auto-completion prompt after limits
    const turns = sessionState.history.filter(m => m.sender === 'user').length;
    if (turns >= sessionState.config.interviewLength) {
      appendSystemMessage('System: Questionnaire target achieved. You can submit the transcript for final scoring.');
    }
  }

  // Speaking voice synthesiser trigger
  function speakAIResponse(text) {
    if (!sessionState.config.voiceEnabled) return;

    window.InterviewSpeech.speak(
      text,
      sessionState.config.voiceName,
      sessionState.config.voiceSpeed,
      // On start
      () => setAIVoiceWavesActive(true),
      // On end
      () => setAIVoiceWavesActive(false),
      // On error
      () => setAIVoiceWavesActive(false)
    );
  }

  // Helper toggle speak animation
  function setAIVoiceWavesActive(active) {
    if (active) {
      el.avatarWaves.classList.add('speaking');
      el.interviewerStatus.innerHTML = '<span class="status-dot"></span> Speaking...';
    } else {
      el.avatarWaves.classList.remove('speaking');
      el.interviewerStatus.innerHTML = '<span class="status-dot"></span> Ready';
    }
  }

  function showInterviewerThinking(thinking) {
    if (thinking) {
      el.interviewerStatus.innerHTML = '<span class="status-dot"></span> Analyzing response...';
      
      // Inject Typing bubble indicator
      const typingEl = document.createElement('div');
      typingEl.className = 'chat-message ai system-typing';
      typingEl.innerHTML = `
        <span class="message-sender">${sessionState.config.interviewerName}</span>
        <div class="message-bubble">
          <div class="typing-indicator">
            <span class="typing-dot"></span>
            <span class="typing-dot"></span>
            <span class="typing-dot"></span>
          </div>
        </div>
      `;
      el.chatHistory.appendChild(typingEl);
      el.chatHistory.scrollTop = el.chatHistory.scrollHeight;
    } else {
      const typingBubble = el.chatHistory.querySelector('.system-typing');
      if (typingBubble) {
        typingBubble.remove();
      }
      el.interviewerStatus.innerHTML = '<span class="status-dot"></span> Ready';
    }
  }

  // Render text element in transcript log container
  function appendChatMessage(sender, text) {
    const formattedText = text.replace(/\n/g, '<br>');
    const messageEl = document.createElement('div');
    messageEl.className = `chat-message ${sender}`;
    
    const senderName = sender === 'ai' ? sessionState.config.interviewerName : 'You';
    
    messageEl.innerHTML = `
      <span class="message-sender">${senderName}</span>
      <div class="message-bubble">${formattedText}</div>
    `;
    
    el.chatHistory.appendChild(messageEl);
    el.chatHistory.scrollTop = el.chatHistory.scrollHeight;

    // Record turn to memory
    sessionState.history.push({
      sender: sender,
      text: text,
      timestamp: new Date()
    });
  }

  function appendSystemMessage(text) {
    const messageEl = document.createElement('div');
    messageEl.className = 'chat-message system';
    messageEl.textContent = text;
    el.chatHistory.appendChild(messageEl);
    el.chatHistory.scrollTop = el.chatHistory.scrollHeight;
    
    sessionState.history.push({
      sender: 'system',
      text: text,
      timestamp: new Date()
    });
  }

  // Toggle Speech to Text Recording State
  function toggleSpeechDictation() {
    if (!window.InterviewSpeech.isRecognitionSupported()) {
      alert('Speech Recognition is not supported by your current browser. (Chrome is recommended for voice input)');
      return;
    }

    if (window.InterviewSpeech.isRecording) {
      window.InterviewSpeech.stopListening();
      el.micBtn.classList.remove('recording');
      el.micWaves.classList.remove('active');
      el.chatInput.placeholder = 'Type your answer...';
    } else {
      window.InterviewSpeech.cancel(); // Mute interviewer speech synthesis
      setAIVoiceWavesActive(false);

      el.micBtn.classList.add('recording');
      el.micWaves.classList.add('active');
      el.chatInput.placeholder = 'Listening to your response...';
      
      const originalValue = el.chatInput.value;
      
      window.InterviewSpeech.startListening(
        // On partial result
        (final, interim) => {
          el.chatInput.value = originalValue + (originalValue ? ' ' : '') + final + (interim ? ' ' + interim : '');
        },
        // On completed dictation
        (final) => {
          el.micBtn.classList.remove('recording');
          el.micWaves.classList.remove('active');
          el.chatInput.placeholder = 'Type your answer...';
        },
        // On error
        (err) => {
          console.error(err);
          el.micBtn.classList.remove('recording');
          el.micWaves.classList.remove('active');
          el.chatInput.placeholder = 'Type your answer...';
        }
      );
    }
  }

  // ==========================================
  // EVALUATION & REPORTING CARD
  // ==========================================
  async function endInterview(fromHistoryReview = false) {
    // Release streams and timer
    stopTimer();
    stopWebcam();
    window.InterviewSpeech.cancel();
    
    if (fromHistoryReview) {
      // Just reviewing an existing report
      return;
    }

    // Only process evaluation if they answered at least one question
    const userAnswers = sessionState.history.filter(m => m.sender === 'user');
    if (userAnswers.length === 0) {
      showSetupScreen();
      return;
    }

    showLoading('Generating detailed AI Performance Scorecard...');
    
    const apiKey = window.InterviewDB.getApiKey();
    const evaluation = await window.InterviewAPI.evaluateInterview(apiKey, sessionState);
    
    // Save to Database
    const sessionToSave = {
      role: sessionState.config.role,
      type: sessionState.config.type,
      difficulty: sessionState.config.difficulty,
      score: evaluation.overallScore,
      metrics: evaluation.metrics,
      strengths: evaluation.strengths,
      weaknesses: evaluation.weaknesses,
      questions: evaluation.questions
    };
    
    const sessionId = window.InterviewDB.saveSession(sessionToSave);
    sessionState.currentSessionId = sessionId;

    renderEvaluationDashboard(evaluation, sessionState.config.role, sessionState.config.difficulty, sessionState.config.type);
    hideLoading();
    
    showScreen(el.dashboardScreen);
    renderHistoryList();
  }

  // Paint the Dashboard Screen
  function renderEvaluationDashboard(data, role, difficulty, type) {
    el.evalRoleTitle.textContent = `${role} Evaluation`;
    el.evalMetaText.textContent = `${difficulty.toUpperCase()} • ${type.toUpperCase()} INTERVIEW`;
    
    // 1. Set Score Radial Gauge
    const scoreVal = data.overallScore || 0;
    el.gaugeNum.textContent = scoreVal;
    
    // Radial gauge circumference is 502. Subtract score percent from it.
    const offset = 502 - (502 * scoreVal) / 100;
    
    // Trigger animated offset fill after transition delay
    setTimeout(() => {
      el.gaugeProgress.style.strokeDashoffset = offset;
    }, 100);

    // 2. Set Metrics Progress Bars
    el.metricCommunication.style.width = `${data.metrics?.communication || 0}%`;
    el.metricCommunication.parentElement.previousElementSibling.querySelector('.metric-val').textContent = `${data.metrics?.communication || 0}%`;
    
    el.metricTechnical.style.width = `${data.metrics?.technical || 0}%`;
    el.metricTechnical.parentElement.previousElementSibling.querySelector('.metric-val').textContent = `${data.metrics?.technical || 0}%`;
    
    el.metricSolving.style.width = `${data.metrics?.solving || 0}%`;
    el.metricSolving.parentElement.previousElementSibling.querySelector('.metric-val').textContent = `${data.metrics?.solving || 0}%`;
    
    el.metricStructure.style.width = `${data.metrics?.structure || 0}%`;
    el.metricStructure.parentElement.previousElementSibling.querySelector('.metric-val').textContent = `${data.metrics?.structure || 0}%`;

    // 3. Render Strengths and Weaknesses
    el.strengthsList.innerHTML = '';
    (data.strengths || []).forEach(str => {
      const li = document.createElement('li');
      li.textContent = str;
      el.strengthsList.appendChild(li);
    });

    el.weaknessesList.innerHTML = '';
    (data.weaknesses || []).forEach(wk => {
      const li = document.createElement('li');
      li.textContent = wk;
      el.weaknessesList.appendChild(li);
    });

    // 4. Render Questions Scorecards Accordion
    el.qaAccordion.innerHTML = '';
    (data.questions || []).forEach((qItem, idx) => {
      const accordionItem = document.createElement('div');
      accordionItem.className = 'accordion-item';
      
      const scoreClass = qItem.score >= 8 ? 'high' : (qItem.score <= 5 ? 'low' : '');
      
      accordionItem.innerHTML = `
        <div class="accordion-header" onclick="this.parentElement.classList.toggle('open')">
          <span class="accordion-q-title">${idx + 1}. ${qItem.question}</span>
          <div class="accordion-q-meta">
            <span class="accordion-score-badge ${scoreClass}">Score: ${qItem.score}/10</span>
            <svg class="accordion-arrow" fill="none" stroke="currentColor" stroke-width="2.5" viewBox="0 0 24 24">
              <path stroke-linecap="round" stroke-linejoin="round" d="M19.5 8.25l-7.5 7.5-7.5-7.5"></path>
            </svg>
          </div>
        </div>
        <div class="accordion-body">
          <div class="accordion-content">
            <div class="qa-block">
              <span class="qa-label">Your Response</span>
              <span class="qa-val user-ans">${qItem.answer || '[No Answer Transcribed]'}</span>
            </div>
            <div class="qa-block">
              <span class="qa-label">AI Analysis & Feedback</span>
              <span class="qa-val feedback">${qItem.feedback}</span>
            </div>
            <div class="qa-block">
              <span class="qa-label">Ideal Response Guidelines</span>
              <span class="qa-val">${qItem.idealAnswer}</span>
            </div>
          </div>
        </div>
      `;
      el.qaAccordion.appendChild(accordionItem);
    });
  }

  // ==========================================
  // PAST INTERVIEW SESSIONS LIST
  // ==========================================
  function renderHistoryList() {
    const history = window.InterviewDB.getHistory();
    el.historyList.innerHTML = '';
    
    if (history.length === 0) {
      el.historyList.innerHTML = `
        <div class="history-empty">
          <svg fill="none" stroke="currentColor" stroke-width="1.5" viewBox="0 0 24 24">
            <path stroke-linecap="round" stroke-linejoin="round" d="M12 6.042A8.967 8.967 0 006 3.75c-1.052 0-2.062.18-3 .512v14.25A8.987 8.987 0 016 18c2.305 0 4.408.867 6 2.292m0-14.25a8.966 8.966 0 016-2.292c1.052 0 2.062.18 3 .512v14.25A8.987 8.987 0 0018 18a8.967 8.967 0 00-6 2.292m0-14.25v14.25"></path>
          </svg>
          <p>No interview history found. Complete a practice session to see logs here.</p>
        </div>
      `;
      return;
    }

    history.forEach(session => {
      const item = document.createElement('div');
      item.className = 'history-item';
      
      const dateFormatted = new Date(session.date).toLocaleDateString(undefined, {
        month: 'short',
        day: 'numeric',
        hour: '2-digit',
        minute: '2-digit'
      });

      item.innerHTML = `
        <div class="history-meta">
          <span class="history-role">${session.role}</span>
          <span class="history-date">${dateFormatted}</span>
        </div>
        <div class="history-score-capsule">
          <span class="history-score">${session.score}%</span>
          <span class="history-type-badge">${session.type}</span>
        </div>
      `;

      item.addEventListener('click', () => {
        loadHistorySessionToDashboard(session.id);
      });

      el.historyList.appendChild(item);
    });
  }

  // Opens a past evaluation
  function loadHistorySessionToDashboard(sessionId) {
    const session = window.InterviewDB.getSession(sessionId);
    if (!session) return;
    
    sessionState.currentSessionId = session.id;
    
    renderEvaluationDashboard(
      session,
      session.role,
      session.difficulty,
      session.type
    );
    
    showScreen(el.dashboardScreen);
  }

  function deleteCurrentSession() {
    if (!sessionState.currentSessionId) return;
    
    const confirmDelete = confirm('Are you sure you want to permanently delete this interview history log?');
    if (!confirmDelete) return;
    
    window.InterviewDB.deleteSession(sessionState.currentSessionId);
    sessionState.currentSessionId = null;
    
    renderHistoryList();
    showSetupScreen();
  }

  function clearAllHistory() {
    const confirmDelete = confirm('Are you sure you want to clear your entire interview history? This action is irreversible.');
    if (!confirmDelete) return;
    
    window.InterviewDB.clearHistory();
    renderHistoryList();
  }

  function showSetupScreen() {
    showScreen(el.setupScreen);
  }

  // Load app on document DOM loading complete
  document.addEventListener('DOMContentLoaded', init);
})();
