// ============================================================
// English Buddy - AI English Learning PWA
// ============================================================

const App = {
  // --- State ---
  chatHistory: [],
  currentMode: 'chat', // chat | correction | scenario
  currentScenario: null,
  isLoading: false,
  streamingController: null,

  // --- Default Data ---
  defaultScenarios: [
    {
      id: 'restaurant',
      name: 'Restaurant Ordering',
      desc: 'Practice ordering food at a restaurant',
      system: 'You are a friendly waiter/waitress at a nice restaurant. The customer (the user) will practice ordering food. Stay in character, respond naturally, and gently correct any English mistakes the user makes in a [Corrections] section at the end of each reply.'
    },
    {
      id: 'airport',
      name: 'Airport Check-in',
      desc: 'Practice checking in at an airport',
      system: 'You are an airline check-in agent at an airport. The user is a passenger who needs to check in for their flight. Stay in character, respond naturally, and gently correct any English mistakes the user makes in a [Corrections] section at the end of each reply.'
    },
    {
      id: 'interview',
      name: 'Job Interview',
      desc: 'Practice for a job interview',
      system: 'You are an HR manager conducting a job interview. The user is the candidate. Ask professional interview questions one at a time. Stay in character, respond naturally, and gently correct any English mistakes the user makes in a [Corrections] section at the end of each reply.'
    },
    {
      id: 'daily',
      name: 'Daily Conversation',
      desc: 'Casual everyday chat practice',
      system: 'You are a friendly English-speaking friend. Have a casual, everyday conversation with the user. Keep the conversation natural and flowing. Gently correct any English mistakes the user makes in a [Corrections] section at the end of each reply.'
    },
    {
      id: 'shopping',
      name: 'Shopping',
      desc: 'Practice buying things at a store',
      system: 'You are a helpful shop assistant. The user is a customer who wants to buy something. Stay in character, respond naturally, and gently correct any English mistakes the user makes in a [Corrections] section at the end of each reply.'
    },
    {
      id: 'doctor',
      name: 'Doctor Visit',
      desc: 'Practice describing symptoms to a doctor',
      system: 'You are a friendly doctor. The user is a patient who needs to describe their symptoms and get medical advice. Stay in character, respond naturally, and gently correct any English mistakes the user makes in a [Corrections] section at the end of each reply.'
    }
  ],

  defaultSystemPrompt: 'You are an English learning assistant. You MUST always reply in English. Never use Chinese or any other language. The user is practicing English conversation. Help them improve by:\n- Having natural, engaging conversations\n- Using vocabulary appropriate for an intermediate English learner\n- Being encouraging and supportive\n- If the user makes a grammar or vocabulary mistake, gently incorporate the correct form in your reply',

  correctionSystemPrompt: 'You are an English learning assistant. You MUST always reply in English. Never use Chinese or any other language. The user is practicing English conversation. For each reply:\n1. First, respond naturally to what the user said\n2. Then, add a section starting with [Corrections] where you list any grammar, vocabulary, or phrasing mistakes the user made, with the correct version\n3. If there are no mistakes, say "No corrections needed! Great job!" in the [Corrections] section\nBe encouraging and supportive.',

  scenarioSystemPrompt: '',

  // --- Initialization ---
  init() {
    this.loadData();
    this.bindEvents();
    this.renderScenarios();
    this.renderVocab();
    this.loadSettings();
    this.autoResizeTextarea();
  },

  // --- Data Persistence ---
  loadData() {
    try {
      const saved = localStorage.getItem('eb_chatHistory');
      this.chatHistory = saved ? JSON.parse(saved) : [];
    } catch { this.chatHistory = []; }

    try {
      const saved = localStorage.getItem('eb_scenarios');
      this.customScenarios = saved ? JSON.parse(saved) : [];
    } catch { this.customScenarios = []; }

    try {
      const saved = localStorage.getItem('eb_vocab');
      this.vocab = saved ? JSON.parse(saved) : [];
    } catch { this.vocab = []; }

    try {
      const saved = localStorage.getItem('eb_reviewLog');
      this.reviewLog = saved ? JSON.parse(saved) : {};
    } catch { this.reviewLog = {}; }
  },

  saveChatHistory() {
    localStorage.setItem('eb_chatHistory', JSON.stringify(this.chatHistory));
  },

  saveScenarios() {
    localStorage.setItem('eb_scenarios', JSON.stringify(this.customScenarios));
  },

  saveVocab() {
    localStorage.setItem('eb_vocab', JSON.stringify(this.vocab));
  },

  saveReviewLog() {
    localStorage.setItem('eb_reviewLog', JSON.stringify(this.reviewLog));
  },

  loadSettings() {
    const apiKey = localStorage.getItem('eb_apiKey') || '';
    const apiUrl = localStorage.getItem('eb_apiUrl') || 'https://api.deepseek.com/chat/completions';
    const systemPrompt = localStorage.getItem('eb_systemPrompt') || this.defaultSystemPrompt;
    const scenarioPrompt = localStorage.getItem('eb_scenarioPrompt') || this.correctionSystemPrompt;

    document.getElementById('api-key').value = apiKey;
    document.getElementById('api-url').value = apiUrl;
    document.getElementById('system-prompt').value = systemPrompt;
    document.getElementById('scenario-prompt').value = scenarioPrompt;
  },

  saveSettings() {
    localStorage.setItem('eb_apiKey', document.getElementById('api-key').value.trim());
    localStorage.setItem('eb_apiUrl', document.getElementById('api-url').value.trim() || 'https://api.deepseek.com/chat/completions');
    localStorage.setItem('eb_systemPrompt', document.getElementById('system-prompt').value.trim());
    localStorage.setItem('eb_scenarioPrompt', document.getElementById('scenario-prompt').value.trim());
  },

  getApiKey() {
    return document.getElementById('api-key').value.trim();
  },

  getApiUrl() {
    return document.getElementById('api-url').value.trim() || 'https://api.deepseek.com/chat/completions';
  },

  getSystemPrompt() {
    return document.getElementById('system-prompt').value.trim() || this.defaultSystemPrompt;
  },

  getScenarioPrompt() {
    return document.getElementById('scenario-prompt').value.trim() || this.correctionSystemPrompt;
  },

  // --- Event Binding ---
  bindEvents() {
    // Navigation
    document.querySelectorAll('.nav-btn').forEach(btn => {
      btn.addEventListener('click', () => this.navigate(btn.dataset.page));
    });

    // Chat input
    const chatInput = document.getElementById('chat-input');
    const sendBtn = document.getElementById('send-btn');

    chatInput.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' && !e.shiftKey) {
        e.preventDefault();
        this.sendMessage();
      }
    });

    chatInput.addEventListener('input', () => this.autoResizeTextarea());

    sendBtn.addEventListener('click', () => this.sendMessage());

    // Mode selector
    document.querySelectorAll('.mode-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        document.querySelectorAll('.mode-btn').forEach(b => b.classList.remove('active'));
        btn.classList.add('active');
        this.currentMode = btn.dataset.mode;
        if (this.currentMode === 'scenario' && !this.currentScenario) {
          this.navigate('scenarios');
        }
      });
    });

    // New chat
    document.getElementById('new-chat-btn').addEventListener('click', () => {
      if (this.chatHistory.length > 0) {
        if (confirm('Start a new chat? Current conversation will be cleared.')) {
          this.chatHistory = [];
          this.saveChatHistory();
          this.renderChat();
        }
      }
    });

    // Scenarios
    document.getElementById('add-scenario-btn').addEventListener('click', () => {
      document.getElementById('scenario-modal').classList.remove('hidden');
    });

    document.getElementById('modal-cancel').addEventListener('click', () => {
      document.getElementById('scenario-modal').classList.add('hidden');
    });

    document.getElementById('modal-confirm').addEventListener('click', () => this.addCustomScenario());

    // Vocab tabs
    document.querySelectorAll('.vocab-tab').forEach(tab => {
      tab.addEventListener('click', () => {
        document.querySelectorAll('.vocab-tab').forEach(t => t.classList.remove('active'));
        document.querySelectorAll('.vocab-content').forEach(c => c.classList.remove('active'));
        tab.classList.add('active');
        document.getElementById(`vocab-${tab.dataset.tab}`).classList.add('active');
      });
    });

    // Review card
    document.getElementById('reveal-btn').addEventListener('click', () => {
      document.getElementById('review-meaning').classList.remove('hidden');
      document.getElementById('review-actions').classList.remove('hidden');
      document.getElementById('reveal-btn').classList.add('hidden');
    });

    document.querySelectorAll('.review-btn').forEach(btn => {
      btn.addEventListener('click', () => this.reviewWord(parseInt(btn.dataset.quality)));
    });

    // Settings auto-save
    ['api-key', 'api-url', 'system-prompt', 'scenario-prompt'].forEach(id => {
      document.getElementById(id).addEventListener('change', () => this.saveSettings());
    });

    // Word selection popup
    document.addEventListener('mouseup', () => this.handleTextSelection());
    document.addEventListener('touchend', () => setTimeout(() => this.handleTextSelection(), 100));

    document.getElementById('save-word-btn').addEventListener('click', () => this.saveSelectedWord());
  },

  // --- Navigation ---
  navigate(page) {
    document.querySelectorAll('.page').forEach(p => p.classList.remove('active'));
    document.querySelectorAll('.nav-btn').forEach(b => b.classList.remove('active'));
    document.getElementById(`page-${page}`).classList.add('active');
    document.querySelector(`.nav-btn[data-page="${page}"]`).classList.add('active');

    const titles = {
      chat: 'English Buddy',
      scenarios: 'Scenarios',
      vocab: 'Vocabulary',
      settings: 'Settings'
    };
    document.getElementById('page-title').textContent = titles[page] || 'English Buddy';

    // Show/hide new chat button
    const newChatBtn = document.getElementById('new-chat-btn');
    newChatBtn.style.display = page === 'chat' ? 'flex' : 'none';

    if (page === 'vocab') this.renderVocab();
    if (page === 'scenarios') this.renderScenarios();
  },

  // --- Chat ---
  renderChat() {
    const container = document.getElementById('chat-messages');
    if (this.chatHistory.length === 0) {
      container.innerHTML = `
        <div class="welcome-msg">
          <div class="welcome-icon">💬</div>
          <h2>Start chatting in English!</h2>
          <p>Type anything and practice your English. I'll help you improve.</p>
          <div class="mode-selector">
            <button class="mode-btn active" data-mode="chat">Free Chat</button>
            <button class="mode-btn" data-mode="correction">Correction Mode</button>
            <button class="mode-btn" data-mode="scenario">Scenario</button>
          </div>
        </div>`;
      // Re-bind mode buttons
      container.querySelectorAll('.mode-btn').forEach(btn => {
        btn.addEventListener('click', () => {
          container.querySelectorAll('.mode-btn').forEach(b => b.classList.remove('active'));
          btn.classList.add('active');
          this.currentMode = btn.dataset.mode;
          if (this.currentMode === 'scenario' && !this.currentScenario) {
            this.navigate('scenarios');
          }
        });
      });
      return;
    }

    container.innerHTML = this.chatHistory.map(msg => {
      if (msg.role === 'user') {
        return `<div class="message user">${this.escapeHtml(msg.content)}</div>`;
      } else {
        return `<div class="message ai">${this.formatAiMessage(msg.content)}</div>`;
      }
    }).join('');

    this.scrollToBottom();
  },

  formatAiMessage(content) {
    // Split by [Corrections] marker
    const parts = content.split('[Corrections]');
    let html = this.escapeHtml(parts[0]).replace(/\n/g, '<br>');
    if (parts.length > 1) {
      html += `<div class="correction"><div class="correction-title">Corrections:</div>${this.escapeHtml(parts[1]).replace(/\n/g, '<br')}</div>`;
    }
    return html;
  },

  escapeHtml(text) {
    const div = document.createElement('div');
    div.textContent = text;
    return div.innerHTML;
  },

  async sendMessage() {
    const input = document.getElementById('chat-input');
    const text = input.value.trim();
    if (!text || this.isLoading) return;

    const apiKey = this.getApiKey();
    if (!apiKey) {
      alert('Please set your DeepSeek API Key in Settings first.');
      this.navigate('settings');
      return;
    }

    // Hide welcome msg if present
    this.chatHistory.push({ role: 'user', content: text });
    input.value = '';
    input.style.height = 'auto';
    this.saveChatHistory();
    this.renderChat();

    this.isLoading = true;
    this.updateSendButton();

    // Build messages for API
    const systemPrompt = this.buildSystemPrompt();
    const messages = [
      { role: 'system', content: systemPrompt },
      ...this.chatHistory
    ];

    try {
      await this.callApi(messages);
    } catch (err) {
      console.error('API Error:', err);
      this.chatHistory.push({ role: 'assistant', content: `Sorry, an error occurred: ${err.message}. Please check your API key and try again.` });
      this.saveChatHistory();
      this.renderChat();
    } finally {
      this.isLoading = false;
      this.updateSendButton();
    }
  },

  buildSystemPrompt() {
    if (this.currentMode === 'scenario' && this.currentScenario) {
      const scenario = this.getScenarioById(this.currentScenario);
      if (scenario) {
        return scenario.system + '\n\nIMPORTANT: You MUST always reply in English. Never use Chinese or any other language.';
      }
    }

    if (this.currentMode === 'correction') {
      return this.getScenarioPrompt() || this.correctionSystemPrompt;
    }

    return this.getSystemPrompt() || this.defaultSystemPrompt;
  },

  getScenarioById(id) {
    return this.defaultScenarios.find(s => s.id === id) ||
           this.customScenarios.find(s => s.id === id);
  },

  async callApi(messages) {
    const url = this.getApiUrl();
    const apiKey = this.getApiKey();

    const response = await fetch(url, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${apiKey}`
      },
      body: JSON.stringify({
        model: 'deepseek-chat',
        messages: messages,
        stream: true,
        max_tokens: 1024,
        temperature: 0.7
      })
    });

    if (!response.ok) {
      const errorText = await response.text();
      throw new Error(`API returned ${response.status}: ${errorText}`);
    }

    // Stream reading
    const reader = response.body.getReader();
    const decoder = new TextDecoder();
    let aiMessage = '';
    let buffer = '';

    // Add placeholder AI message
    this.chatHistory.push({ role: 'assistant', content: '' });
    this.renderChat();

    while (true) {
      const { done, value } = await reader.read();
      if (done) break;

      buffer += decoder.decode(value, { stream: true });
      const lines = buffer.split('\n');
      buffer = lines.pop(); // Keep incomplete line

      for (const line of lines) {
        const trimmed = line.trim();
        if (!trimmed || !trimmed.startsWith('data:')) continue;
        const data = trimmed.slice(5).trim();
        if (data === '[DONE]') continue;

        try {
          const json = JSON.parse(data);
          const delta = json.choices?.[0]?.delta?.content;
          if (delta) {
            aiMessage += delta;
            this.chatHistory[this.chatHistory.length - 1].content = aiMessage;
            this.updateLastAiMessage(aiMessage);
          }
        } catch (e) {
          // Skip invalid JSON
        }
      }
    }

    this.saveChatHistory();
  },

  updateLastAiMessage(content) {
    const messages = document.querySelectorAll('.message.ai');
    const lastMsg = messages[messages.length - 1];
    if (lastMsg) {
      lastMsg.innerHTML = this.formatAiMessage(content);
      this.scrollToBottom();
    }
  },

  scrollToBottom() {
    const container = document.getElementById('chat-messages');
    requestAnimationFrame(() => {
      container.scrollTop = container.scrollHeight;
    });
  },

  updateSendButton() {
    const btn = document.getElementById('send-btn');
    btn.disabled = this.isLoading;
  },

  autoResizeTextarea() {
    const textarea = document.getElementById('chat-input');
    textarea.style.height = 'auto';
    textarea.style.height = Math.min(textarea.scrollHeight, 120) + 'px';
  },

  // --- Scenarios ---
  renderScenarios() {
    const container = document.getElementById('scenarios-list');
    const allScenarios = [...this.defaultScenarios, ...this.customScenarios];

    container.innerHTML = allScenarios.map(s => `
      <div class="scenario-card" data-id="${s.id}">
        ${this.customScenarios.some(cs => cs.id === s.id) ? `<button class="scenario-delete" data-id="${s.id}">&times;</button>` : ''}
        <div class="scenario-name">${this.escapeHtml(s.name)}</div>
        <div class="scenario-desc">${this.escapeHtml(s.desc)}</div>
      </div>
    `).join('');

    // Bind click
    container.querySelectorAll('.scenario-card').forEach(card => {
      card.addEventListener('click', (e) => {
        if (e.target.classList.contains('scenario-delete')) {
          e.stopPropagation();
          this.deleteScenario(e.target.dataset.id);
          return;
        }
        this.selectScenario(card.dataset.id);
      });
    });
  },

  selectScenario(id) {
    this.currentScenario = id;
    this.currentMode = 'scenario';
    this.navigate('chat');

    // Update mode buttons
    document.querySelectorAll('.mode-btn').forEach(b => {
      b.classList.toggle('active', b.dataset.mode === 'scenario');
    });

    const scenario = this.getScenarioById(id);
    if (scenario) {
      // Add a system message to indicate scenario started
      this.chatHistory.push({
        role: 'assistant',
        content: `🎭 Scenario: ${scenario.name}\n\n${scenario.desc}\n\nLet's begin! I'll play my role. You start the conversation.`
      });
      this.saveChatHistory();
      this.renderChat();
    }
  },

  addCustomScenario() {
    const name = document.getElementById('scenario-name').value.trim();
    const desc = document.getElementById('scenario-desc').value.trim();
    const system = document.getElementById('scenario-system').value.trim();

    if (!name || !system) {
      alert('Please fill in at least the name and system prompt.');
      return;
    }

    const scenario = {
      id: 'custom_' + Date.now(),
      name,
      desc: desc || 'Custom scenario',
      system: system + '\n\nIMPORTANT: You MUST always reply in English. Never use Chinese or any other language.'
    };

    this.customScenarios.push(scenario);
    this.saveScenarios();
    this.renderScenarios();

    // Clear modal
    document.getElementById('scenario-name').value = '';
    document.getElementById('scenario-desc').value = '';
    document.getElementById('scenario-system').value = '';
    document.getElementById('scenario-modal').classList.add('hidden');
  },

  deleteScenario(id) {
    if (!confirm('Delete this scenario?')) return;
    this.customScenarios = this.customScenarios.filter(s => s.id !== id);
    this.saveScenarios();
    this.renderScenarios();
    if (this.currentScenario === id) {
      this.currentScenario = null;
      this.currentMode = 'chat';
    }
  },

  // --- Vocabulary ---
  renderVocab() {
    const list = document.getElementById('vocab-list');
    const empty = document.getElementById('vocab-empty');

    if (this.vocab.length === 0) {
      list.innerHTML = '';
      empty.classList.remove('hidden');
      return;
    }

    empty.classList.add('hidden');
    list.innerHTML = this.vocab.map((v, i) => `
      <div class="vocab-item">
        <div class="vocab-info" data-index="${i}">
          <div class="vocab-word">${this.escapeHtml(v.word)}</div>
          <div class="vocab-meaning${v.meaning ? '' : ' empty'}">${this.escapeHtml(v.meaning || 'Tap to add meaning...')}</div>
        </div>
        <button class="vocab-delete" data-index="${i}">&times;</button>
      </div>
    `).join('');

    list.querySelectorAll('.vocab-info').forEach(info => {
      info.addEventListener('click', () => {
        const idx = parseInt(info.dataset.index);
        this.editVocabMeaning(idx);
      });
    });

    list.querySelectorAll('.vocab-delete').forEach(btn => {
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        const idx = parseInt(btn.dataset.index);
        this.vocab.splice(idx, 1);
        this.saveVocab();
        this.renderVocab();
      });
    });

    this.updateReviewQueue();
  },

  handleTextSelection() {
    const selection = window.getSelection();
    const text = selection.toString().trim();

    const popup = document.getElementById('word-popup');

    if (text && text.length > 0 && text.length < 50 && !text.includes('\n')) {
      // Check if selection is in an AI message
      const range = selection.getRangeAt(0);
      const parent = range.commonAncestorContainer.parentElement;
      if (parent && parent.closest('.message.ai')) {
        const rect = range.getBoundingClientRect();
        popup.style.left = `${rect.left + rect.width / 2 - 40}px`;
        popup.style.top = `${rect.top - 40}px`;
        popup.classList.remove('hidden');
        popup.dataset.selectedWord = text;
        return;
      }
    }
    popup.classList.add('hidden');
  },

  saveSelectedWord() {
    const popup = document.getElementById('word-popup');
    const word = popup.dataset.selectedWord;
    if (!word) return;

    // Check if already exists
    if (this.vocab.some(v => v.word.toLowerCase() === word.toLowerCase())) {
      popup.classList.add('hidden');
      return;
    }

    this.vocab.push({
      word: word,
      meaning: '',
      addedAt: Date.now(),
      nextReview: Date.now(),
      interval: 1,
      easeFactor: 2.5
    });

    this.saveVocab();
    popup.classList.add('hidden');

    // Brief feedback
    const btn = document.getElementById('save-word-btn');
    btn.textContent = '✓ Saved!';
    setTimeout(() => { btn.textContent = 'Save Word'; }, 1000);
  },

  editVocabMeaning(index) {
    const vocab = this.vocab[index];
    if (!vocab) return;
    const newMeaning = prompt(`Enter meaning for "${vocab.word}":`, vocab.meaning || '');
    if (newMeaning !== null) {
      this.vocab[index].meaning = newMeaning.trim();
      this.saveVocab();
      this.renderVocab();
    }
  },

  updateReviewQueue() {
    const now = Date.now();
    this.reviewQueue = this.vocab.filter(v => {
      const log = this.reviewLog[v.word] || {};
      return !log.nextReview || log.nextReview <= now;
    });
    this.currentReviewIndex = 0;
    this.showNextReviewCard();
  },

  showNextReviewCard() {
    const card = document.getElementById('review-card');
    const empty = document.getElementById('review-empty');

    if (!this.reviewQueue || this.reviewQueue.length === 0) {
      card.classList.add('hidden');
      empty.classList.remove('hidden');
      return;
    }

    card.classList.remove('hidden');
    empty.classList.add('hidden');

    const word = this.reviewQueue[this.currentReviewIndex];
    document.getElementById('review-word').textContent = word.word;
    document.getElementById('review-meaning').textContent = word.meaning || 'No meaning saved';
    document.getElementById('review-meaning').classList.add('hidden');
    document.getElementById('review-actions').classList.add('hidden');
    document.getElementById('reveal-btn').classList.remove('hidden');
  },

  reviewWord(quality) {
    const word = this.reviewQueue[this.currentReviewIndex];
    if (!word) return;

    // SM-2 algorithm simplified
    const log = this.reviewLog[word.word] || {
      interval: 1,
      easeFactor: 2.5,
      repetitions: 0
    };

    if (quality < 3) {
      log.repetitions = 0;
      log.interval = 1;
    } else {
      if (log.repetitions === 0) log.interval = 1;
      else if (log.repetitions === 1) log.interval = 6;
      else log.interval = Math.round(log.interval * log.easeFactor);
      log.repetitions++;
    }

    log.easeFactor = Math.max(1.3, log.easeFactor + (0.1 - (5 - quality) * (0.08 + (5 - quality) * 0.02)));
    log.nextReview = Date.now() + log.interval * 24 * 60 * 60 * 1000;
    log.lastReview = Date.now();

    this.reviewLog[word.word] = log;
    this.saveReviewLog();

    // Next card
    this.currentReviewIndex++;
    if (this.currentReviewIndex >= this.reviewQueue.length) {
      this.updateReviewQueue();
    } else {
      this.showNextReviewCard();
    }
  }
};

// Initialize
document.addEventListener('DOMContentLoaded', () => App.init());
