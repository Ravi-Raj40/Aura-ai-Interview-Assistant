/**
 * InterviewSpeech - Web Speech API Wrapper
 * Manages Speech-to-Text (SpeechRecognition) and Text-to-Speech (SpeechSynthesis).
 */
(function() {
  const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
  
  const InterviewSpeech = {
    // STATE
    recognition: null,
    isRecording: false,
    synth: window.speechSynthesis,
    activeUtterance: null,
    
    // INITIALIZATION
    init: function() {
      if (SpeechRecognition) {
        this.recognition = new SpeechRecognition();
        this.recognition.continuous = true;
        this.recognition.interimResults = true;
        this.recognition.lang = 'en-US';
      } else {
        console.warn('Speech recognition is not supported in this browser.');
      }
    },

    // SPEECH TO TEXT (MICROPHONE INPUT)
    startListening: function(onResult, onEnd, onError) {
      if (!this.recognition) {
        if (onError) onError('Speech Recognition not supported in this browser.');
        return;
      }

      if (this.isRecording) return;

      this.isRecording = true;
      let finalTranscript = '';

      this.recognition.onstart = () => {
        console.log('Voice recognition started.');
      };

      this.recognition.onresult = (event) => {
        let interimTranscript = '';
        for (let i = event.resultIndex; i < event.results.length; ++i) {
          if (event.results[i].isFinal) {
            finalTranscript += event.results[i][0].transcript;
          } else {
            interimTranscript += event.results[i][0].transcript;
          }
        }
        if (onResult) {
          onResult(finalTranscript, interimTranscript);
        }
      };

      this.recognition.onerror = (event) => {
        console.error('Speech recognition error', event.error);
        this.isRecording = false;
        if (onError) onError(event.error);
      };

      this.recognition.onend = () => {
        console.log('Voice recognition ended.');
        this.isRecording = false;
        if (onEnd) onEnd(finalTranscript);
      };

      try {
        this.recognition.start();
      } catch (err) {
        console.error('Error starting recognition:', err);
        this.isRecording = false;
        if (onError) onError(err.message);
      }
    },

    stopListening: function() {
      if (!this.recognition || !this.isRecording) return;
      this.recognition.stop();
      this.isRecording = false;
    },

    isRecognitionSupported: function() {
      return !!SpeechRecognition;
    },

    // TEXT TO SPEECH (INTERVIEWER VOICE)
    getVoices: function() {
      if (!this.synth) return [];
      return this.synth.getVoices();
    },

    speak: function(text, voiceName, speed = 1.0, onStart, onEnd, onError) {
      if (!this.synth) {
        if (onError) onError('Speech synthesis not supported.');
        return;
      }

      this.cancel(); // Stop any active speech

      // Clean the text slightly (remove markdown styling like asterisks, code blocks, etc. for better reading)
      const cleanText = text
        .replace(/[\*\_\`\#]/g, '') // remove markdown markers
        .replace(/\n+/g, ' ');       // replace newlines with spaces

      const utterance = new SpeechSynthesisUtterance(cleanText);
      utterance.rate = parseFloat(speed) || 1.0;
      utterance.pitch = 1.0;

      // Find selected voice
      const voices = this.getVoices();
      if (voiceName) {
        const selectedVoice = voices.find(v => v.name === voiceName);
        if (selectedVoice) {
          utterance.voice = selectedVoice;
        }
      }

      utterance.onstart = () => {
        if (onStart) onStart();
      };

      utterance.onend = () => {
        this.activeUtterance = null;
        if (onEnd) onEnd();
      };

      utterance.onerror = (err) => {
        console.error('Speech synthesis error:', err);
        this.activeUtterance = null;
        if (onError) onError(err);
      };

      this.activeUtterance = utterance;
      this.synth.speak(utterance);
    },

    cancel: function() {
      if (this.synth) {
        this.synth.cancel();
      }
      this.activeUtterance = null;
    },

    isSpeaking: function() {
      return this.synth ? this.synth.speaking : false;
    }
  };

  // Expose to window global context
  window.InterviewSpeech = InterviewSpeech;
  
  // Call init immediately
  InterviewSpeech.init();
})();
