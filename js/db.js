/**
 * InterviewDB - LocalStorage Database Manager
 * Handles persistent storage for API keys, settings, and interview session logs.
 */
(function() {
  const STORAGE_KEYS = {
    API_KEY: 'ai_interview_api_key',
    SETTINGS: 'ai_interview_settings',
    HISTORY: 'ai_interview_history'
  };

  const InterviewDB = {
    // API KEY MANAGEMENT
    getApiKey: function() {
      const key = localStorage.getItem(STORAGE_KEYS.API_KEY);
      return key ? atob(key) : ''; // Basic obfuscation (not high security, but prevents simple shoulder-surfing)
    },

    saveApiKey: function(key) {
      if (!key) {
        localStorage.removeItem(STORAGE_KEYS.API_KEY);
      } else {
        localStorage.setItem(STORAGE_KEYS.API_KEY, btoa(key.trim()));
      }
    },

    clearApiKey: function() {
      localStorage.removeItem(STORAGE_KEYS.API_KEY);
    },

    // SETTINGS MANAGEMENT
    getSettings: function() {
      const defaultSettings = {
        voiceEnabled: true,
        speechSpeed: 1.0,
        selectedVoice: '',
        cameraEnabled: true,
        interviewLength: 5 // Default number of questions
      };
      
      try {
        const stored = localStorage.getItem(STORAGE_KEYS.SETTINGS);
        return stored ? { ...defaultSettings, ...JSON.parse(stored) } : defaultSettings;
      } catch (e) {
        console.error('Error parsing settings, returning defaults', e);
        return defaultSettings;
      }
    },

    saveSettings: function(settings) {
      localStorage.setItem(STORAGE_KEYS.SETTINGS, JSON.stringify(settings));
    },

    // INTERVIEW SESSIONS HISTORY
    getHistory: function() {
      try {
        const stored = localStorage.getItem(STORAGE_KEYS.HISTORY);
        return stored ? JSON.parse(stored) : [];
      } catch (e) {
        console.error('Error parsing history', e);
        return [];
      }
    },

    getSession: function(sessionId) {
      const history = this.getHistory();
      return history.find(s => s.id === sessionId) || null;
    },

    saveSession: function(session) {
      try {
        const history = this.getHistory();
        
        // Structure check
        const newSession = {
          id: session.id || 'sess_' + Date.now(),
          date: session.date || new Date().toISOString(),
          role: session.role || 'Software Engineer',
          type: session.type || 'technical',
          difficulty: session.difficulty || 'mid',
          score: typeof session.score === 'number' ? session.score : 0,
          metrics: session.metrics || { communication: 0, technical: 0, solving: 0, structure: 0 },
          strengths: session.strengths || [],
          weaknesses: session.weaknesses || [],
          questions: session.questions || [] // [{ question, answer, feedback, score, idealAnswer }]
        };

        // Add to front of history list
        history.unshift(newSession);
        
        // Keep last 30 sessions to avoid running out of localStorage quota
        const trimmedHistory = history.slice(0, 30);
        localStorage.setItem(STORAGE_KEYS.HISTORY, JSON.stringify(trimmedHistory));
        
        return newSession.id;
      } catch (e) {
        console.error('Failed to save interview session', e);
        return null;
      }
    },

    deleteSession: function(sessionId) {
      try {
        const history = this.getHistory();
        const updated = history.filter(s => s.id !== sessionId);
        localStorage.setItem(STORAGE_KEYS.HISTORY, JSON.stringify(updated));
        return true;
      } catch (e) {
        console.error('Failed to delete session', e);
        return false;
      }
    },

    clearHistory: function() {
      localStorage.removeItem(STORAGE_KEYS.HISTORY);
    }
  };

  // Expose to window global context
  window.InterviewDB = InterviewDB;
})();
