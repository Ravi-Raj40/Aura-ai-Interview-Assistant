/**
 * InterviewAPI - Gemini API and Demo Mode Handler
 * Manages HTTP communication with the Gemini API or returns intelligent mock data in Demo Mode.
 */
(function() {
  const GEMINI_URL = 'https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent';

  const InterviewAPI = {
    // Check if key is active/valid
    validateApiKey: async function(key) {
      if (!key) return false;
      try {
        const response = await fetch(`${GEMINI_URL}?key=${key}`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            contents: [{ role: 'user', parts: [{ text: 'Hello' }] }]
          })
        });
        return response.ok;
      } catch (e) {
        console.error('API key verification error', e);
        return false;
      }
    },

    // Generates the next question or response
    generateResponse: async function(apiKey, sessionState, userMessage) {
      // If no API key, use Mock service
      if (!apiKey) {
        return this._getMockResponse(sessionState, userMessage);
      }

      try {
        const history = this._formatHistoryForGemini(sessionState, userMessage);
        const systemInstruction = this._buildSystemInstruction(sessionState);

        const response = await fetch(`${GEMINI_URL}?key=${apiKey}`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            contents: history,
            systemInstruction: {
              parts: [{ text: systemInstruction }]
            },
            generationConfig: {
              temperature: 0.6,
              maxOutputTokens: 500
            }
          })
        });

        if (!response.ok) {
          const errData = await response.json();
          throw new Error(errData.error?.message || 'API request failed');
        }

        const data = await response.json();
        return data.candidates[0].content.parts[0].text;
      } catch (e) {
        console.error('Gemini API Error:', e);
        // Graceful error fallback
        return `[System: API Connection Error: ${e.message}. Using offline backup interviewer.] Let's continue. Can you expand on your last point, especially regarding how you optimize for performance and maintainability?`;
      }
    },

    // Submits the transcript for final scoring
    evaluateInterview: async function(apiKey, sessionState) {
      if (!apiKey) {
        return this._generateMockEvaluation(sessionState);
      }

      try {
        const transcript = sessionState.history.map(m => `${m.sender.toUpperCase()}: ${m.text}`).join('\n\n');
        
        const evaluationPrompt = `
          Analyze the following interview transcript and generate a detailed performance evaluation report.
          The interview was for a "${sessionState.config.role}" role (Difficulty: ${sessionState.config.difficulty}, Type: ${sessionState.config.type}).
          
          Interview Transcript:
          """
          ${transcript}
          """
          
          Please output a JSON object containing the evaluation scorecard. Do NOT include markdown blocks (\`\`\`json ...) or extra conversational words, return raw JSON string matching the schema.
          
          JSON Schema:
          {
            "overallScore": number (0 to 100),
            "metrics": {
              "communication": number (0 to 100, evaluating articulation and structure),
              "technical": number (0 to 100, evaluating correctness, engineering terminology, depth),
              "solving": number (0 to 100, evaluating approach to problems, edge cases),
              "structure": number (0 to 100, evaluating completeness and STAR method usage)
            },
            "strengths": [string (3 detailed points of what the candidate did well)],
            "weaknesses": [string (3 detailed points of what the candidate needs to improve on)],
            "questions": [
              {
                "question": "The actual question asked by the interviewer",
                "answer": "The candidate's final response",
                "score": number (0 to 10, evaluation score for this question),
                "feedback": "Constructive criticism detailing strengths, weaknesses and correctness of the answer.",
                "idealAnswer": "An exemplary response illustrating what a stellar candidate would have answered."
              }
            ]
          }
        `;

        const response = await fetch(`${GEMINI_URL}?key=${apiKey}`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            contents: [{ role: 'user', parts: [{ text: evaluationPrompt }] }],
            generationConfig: {
              temperature: 0.2,
              responseMimeType: "application/json"
            }
          })
        });

        if (!response.ok) {
          throw new Error('API evaluation request failed');
        }

        const data = await response.json();
        const jsonText = data.candidates[0].content.parts[0].text;
        return JSON.parse(jsonText);
      } catch (e) {
        console.error('Evaluation generation error:', e);
        return this._generateMockEvaluation(sessionState); // Fallback to avoid empty screen
      }
    },

    // INTERNAL: Build System Prompt for Interviewer
    _buildSystemInstruction: function(sessionState) {
      const cfg = sessionState.config;
      return `
        You are ${cfg.interviewerName}, an expert AI Interviewer conducting a formal job interview.
        Target Job Role: ${cfg.role}
        Interview Type: ${cfg.type} (e.g. behavioral, technical code, system architecture)
        Difficulty Level: ${cfg.difficulty}
        Candidate Context: ${cfg.experience ? "Resume details: " + cfg.experience : "No experience details provided."}
        
        Rules:
        1. Maintain your persona as a professional, supportive, yet challenging interviewer.
        2. Ask EXACTLY ONE question at a time.
        3. Do not output conversational filler like "Great job! Here is my next question." Every time. Be brief, validate their response professionally, then ask the next question.
        4. Focus questions on the target role "${cfg.role}" and interview type "${cfg.type}" matching the difficulty level "${cfg.difficulty}".
        5. Deepen the questioning. If the candidate gives a shallow answer, ask a follow-up about edge cases, design trade-offs, or concrete examples before moving to the next topic.
        6. Start your first message with a brief introduction (1-2 sentences greeting the candidate) and immediately present the first question.
      `;
    },

    // INTERNAL: Converts application dialogue formats into Gemini contents structure
    _formatHistoryForGemini: function(sessionState, userMessage) {
      const formatted = [];
      
      // Filter dialogues between ai and user
      sessionState.history.forEach(msg => {
        if (msg.sender === 'system') return;
        formatted.push({
          role: msg.sender === 'ai' ? 'model' : 'user',
          parts: [{ text: msg.text }]
        });
      });

      // Add the latest user message if not already in history
      if (userMessage) {
        formatted.push({
          role: 'user',
          parts: [{ text: userMessage }]
        });
      }

      return formatted;
    },

    // ==========================================
    // MOCK SERVICE FOR DEMO MODE
    // ==========================================
    _mockQuestions: {
      behavioral: [
        "Welcome to the interview! To start off, tell me about a time you had a major technical conflict with a team member. What was the issue and how did you resolve it?",
        "Interesting. How do you prioritize tasks when you have multiple tight deadlines or competing requirements from different stakeholders?",
        "Understood. Tell me about a project you worked on that failed or fell short of expectations. What did you learn and how did you pivot?"
      ],
      technical: [
        "Welcome to the technical interview! Let's start with Javascript fundamentals. Can you explain the difference between Event Delegation and standard Event Listeners, and why event delegation is beneficial?",
        "Good. How does prototype-based inheritance differ from class-based inheritance, and what are JavaScript closures?",
        "Okay. Let's talk about performance optimization. How do you identify bottlenecks in a web application, and what strategies do you employ to improve paint times and execution speed?"
      ],
      system: [
        "Welcome to the system architecture interview! How would you design a highly available, real-time comment notification service for a site with 10 million active daily users?",
        "Good design. What database strategy would you use for this? How do you choose between SQL and NoSQL for caching notification histories?",
        "Understood. How would you handle spikes in traffic (e.g., sudden viral events) to prevent system failure and ensure data consistency?"
      ]
    },

    _getMockResponse: function(sessionState, userMessage) {
      const type = sessionState.config.type || 'technical';
      const questionIndex = sessionState.history.filter(m => m.sender === 'user').length;
      const questionsList = this._mockQuestions[type] || this._mockQuestions.technical;

      return new Promise((resolve) => {
        setTimeout(() => {
          if (questionIndex === 0) {
            // First question
            resolve(questionsList[0]);
          } else if (questionIndex < questionsList.length) {
            // Next question
            const responses = [
              "That is a solid explanation. Following up on that, ",
              "I see. That makes sense. Let's transition to the next topic: ",
              "Perfect, thanks for that detailed explanation. Let's move on: "
            ];
            const prefix = responses[questionIndex % responses.length];
            resolve(prefix + questionsList[questionIndex]);
          } else {
            // Out of preset questions
            resolve("Excellent. We have covered the main parts of this interview session. You can now click 'End Interview' to see your performance metrics.");
          }
        }, 1200); // Simulate API latency
      });
    },

    _generateMockEvaluation: function(sessionState) {
      return new Promise((resolve) => {
        setTimeout(() => {
          const userMessages = sessionState.history.filter(m => m.sender === 'user');
          const aiMessages = sessionState.history.filter(m => m.sender === 'ai');
          
          // Compute score based on answer lengths (as a placeholder heuristic)
          let totalChars = 0;
          userMessages.forEach(m => totalChars += m.text.length);
          const avgLength = userMessages.length > 0 ? totalChars / userMessages.length : 0;
          
          let computedScore = 65; // Base score
          if (avgLength > 150) computedScore = 88;
          else if (avgLength > 80) computedScore = 78;
          else if (avgLength > 20) computedScore = 68;

          // Add random jitter to metrics
          const communication = Math.min(100, Math.max(50, Math.round(computedScore + (Math.random() * 8 - 4))));
          const technical = Math.min(100, Math.max(50, Math.round(computedScore + (Math.random() * 10 - 5))));
          const solving = Math.min(100, Math.max(50, Math.round(computedScore + (Math.random() * 12 - 6))));
          const structure = Math.min(100, Math.max(50, Math.round(computedScore + (Math.random() * 8 - 4))));
          
          const overallScore = Math.round((communication + technical + solving + structure) / 4);

          // Build dynamic mock scorecard
          const evalu = {
            overallScore: overallScore,
            metrics: {
              communication: communication,
              technical: technical,
              solving: solving,
              structure: structure
            },
            strengths: [
              "Exhibited excellent clarity when discussing high-level technical architecture concepts.",
              "Communicated in a structured and concise manner, keeping explanations relevant to the questions.",
              "Structured answers logically, showing a step-by-step approach to problem solving."
            ],
            weaknesses: [
              "Could benefit from detailing edge cases when designing distributed caches or databases.",
              "More practical coding examples would strengthen explanations of prototype chains.",
              "Make greater use of the STAR method (Situation, Task, Action, Result) in behavioral scenarios."
            ],
            questions: []
          };

          // Map the Q&A from history
          let userIndex = 0;
          for (let i = 0; i < sessionState.history.length; i++) {
            const msg = sessionState.history[i];
            if (msg.sender === 'ai' && sessionState.history[i+1]?.sender === 'user') {
              const q = msg.text;
              const a = sessionState.history[i+1].text;
              const qScore = Math.min(10, Math.max(5, Math.round((overallScore / 10) + (Math.random() * 2 - 1))));
              
              evalu.questions.push({
                question: q,
                answer: a,
                score: qScore,
                feedback: `Your response was direct and showed clear foundational knowledge. However, to achieve a higher score, you should include specific details about performance tradeoffs and metrics from your past projects.`,
                idealAnswer: `[Ideal Response] A perfect answer would structure the concepts systematically. Begin with a concise overview (e.g. defining core terms), explain the architectural implementation details, list the operational trade-offs (CPU vs memory vs latency), and conclude with a concrete production example showing your mastery.`
              });
              userIndex++;
            }
          }
          
          resolve(evalu);
        }, 2000); // Simulate API latency
      });
    }
  };

  // Expose to window global context
  window.InterviewAPI = InterviewAPI;
})();
