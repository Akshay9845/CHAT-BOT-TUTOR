class ChatApp {
    constructor() {
        this.isTyping = false;
        this.chatHistory = [];
        this.init();
    }

    init() {
        this.bindEvents();
        this.loadTheme();
        this.autoResize();
    }

    bindEvents() {
        document.getElementById('fileInput').addEventListener('change', () => this.uploadFile());
        document.getElementById('messageInput').addEventListener('keydown', (e) => this.handleKeyPress(e));
        document.getElementById('sendBtn').addEventListener('click', () => this.sendMessage());
        document.getElementById('themeToggle').addEventListener('click', () => this.toggleTheme());
        document.getElementById('menuToggle').addEventListener('click', () => this.toggleSidebar());
        document.getElementById('sidebarToggle').addEventListener('click', () => this.toggleSidebar());
        document.getElementById('newChatBtn').addEventListener('click', () => this.newChat());
    }

    handleKeyPress(event) {
        if (event.key === 'Enter' && !event.shiftKey) {
            event.preventDefault();
            this.sendMessage();
        }
    }

    autoResize() {
        const input = document.getElementById('messageInput');
        input.addEventListener('input', () => {
            input.style.height = 'auto';
            input.style.height = Math.min(input.scrollHeight, 120) + 'px';
        });
    }

    async uploadFile() {
        const fileInput = document.getElementById('fileInput');
        const file = fileInput.files[0];
        
        if (!file) return;

        const formData = new FormData();
        formData.append('file', file);

        this.addMessage(`📎 Uploading ${file.name}...`, 'user');
        this.showStatus('Uploading file...', 'info');

        try {
            const response = await fetch('/upload', {
                method: 'POST',
                body: formData
            });
            const data = await response.json();
            
            if (data.success) {
                this.addMessage(`✅ **File Processed: ${data.filename}**\n\n${data.preview}`, 'ai');
                this.showStatus('File processed successfully!', 'success');
            } else {
                this.addMessage(`❌ Error: ${data.error}`, 'ai');
                this.showStatus('Upload failed', 'error');
            }
        } catch (error) {
            this.addMessage(`❌ Upload failed: ${error.message}`, 'ai');
            this.showStatus('Upload failed', 'error');
        }

        fileInput.value = '';
    }

    async sendMessage() {
        const input = document.getElementById('messageInput');
        const message = input.value.trim();
        
        if (!message || this.isTyping) return;

        this.addMessage(message, 'user');
        this.chatHistory.push({role: 'user', content: message});
        input.value = '';
        input.style.height = 'auto';
        
        // Update history sidebar
        const shortTitle = message.length > 30 ? message.substring(0, 30) + '...' : message;
        this.addHistoryItem(shortTitle, new Date().toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'}));
        
        this.showTyping();
        document.getElementById('sendBtn').disabled = true;

        try {
            const response = await fetch('/chat', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ message: message })
            });
            const data = await response.json();
            
            this.hideTyping();
            this.addMessage(data.response, 'ai', data.timestamp, data.conversion_urls);
            this.chatHistory.push({role: 'assistant', content: data.response});
            
            // Close sidebar on mobile
            if (window.innerWidth <= 768) {
                document.getElementById('sidebar').classList.remove('open');
            }
        } catch (error) {
            this.hideTyping();
            this.addMessage(`Error: ${error.message}`, 'ai');
            this.showStatus('Message failed to send', 'error');
        }

        document.getElementById('sendBtn').disabled = false;
    }

    addMessage(content, sender, timestamp = null, conversionUrls = null) {
        const chatContainer = document.getElementById('chatContainer');
        const messageDiv = document.createElement('div');
        messageDiv.className = `message ${sender}-message`;
        
        const contentDiv = document.createElement('div');
        contentDiv.className = 'message-content';
        
        // Handle markdown-style links in content
        const processedContent = content.replace(/\[([^\]]+)\]\(([^)]+)\)/g, '<a href="$2" target="_blank" style="color: #007aff; text-decoration: underline;">$1</a>');
        contentDiv.innerHTML = processedContent.replace(/\n/g, '<br>');
        
        messageDiv.appendChild(contentDiv);
        
        if (timestamp) {
            const timeDiv = document.createElement('div');
            timeDiv.className = 'timestamp';
            timeDiv.textContent = timestamp;
            messageDiv.appendChild(timeDiv);
        }

        // Add conversion buttons for long AI responses or if conversion URLs provided
        if (sender === 'ai' && (content.length > 100 || conversionUrls)) {
            const convertDiv = document.createElement('div');
            convertDiv.className = 'convert-options';
            
            if (conversionUrls) {
                let buttons = '';
                if (conversionUrls.pdf) {
                    buttons += `<a href="${conversionUrls.pdf}" target="_blank" class="convert-btn">📄 Download PDF</a>`;
                }
                if (conversionUrls.docx) {
                    buttons += `<a href="${conversionUrls.docx}" target="_blank" class="convert-btn">📝 Download Word</a>`;
                }
                convertDiv.innerHTML = buttons;
            } else {
                // Create buttons with proper event listeners
                const pdfBtn = document.createElement('button');
                pdfBtn.className = 'convert-btn';
                pdfBtn.innerHTML = '📄 Export PDF';
                pdfBtn.onclick = () => this.convertResponse(encodeURIComponent(content), 'pdf');
                
                const wordBtn = document.createElement('button');
                wordBtn.className = 'convert-btn';
                wordBtn.innerHTML = '📝 Export Word';
                wordBtn.onclick = () => this.convertResponse(encodeURIComponent(content), 'docx');
                
                convertDiv.appendChild(pdfBtn);
                convertDiv.appendChild(wordBtn);
            }
            messageDiv.appendChild(convertDiv);
        }
        
        chatContainer.appendChild(messageDiv);
        chatContainer.scrollTop = chatContainer.scrollHeight;
    }

    showTyping() {
        this.isTyping = true;
        const chatContainer = document.getElementById('chatContainer');
        const typingDiv = document.createElement('div');
        typingDiv.id = 'typing';
        typingDiv.className = 'message ai-message';
        typingDiv.innerHTML = '<div class="message-content typing">Tutor is thinking...</div>';
        chatContainer.appendChild(typingDiv);
        chatContainer.scrollTop = chatContainer.scrollHeight;
    }

    hideTyping() {
        this.isTyping = false;
        const typingDiv = document.getElementById('typing');
        if (typingDiv) typingDiv.remove();
    }

    async convertResponse(content, format) {
        console.log('Converting to:', format);
        try {
            this.showStatus(`Preparing ${format.toUpperCase()} export...`, 'info');
            
            const response = await fetch('/convert', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ 
                    text: decodeURIComponent(content), 
                    format: format 
                })
            });
            
            if (!response.ok) {
                throw new Error(`HTTP error! status: ${response.status}`);
            }
            
            const data = await response.json();
            console.log('Convert response:', data);
            
            if (data.success) {
                // Direct window.open for download
                window.open(data.download_url, '_blank');
                this.showStatus(`${format.toUpperCase()} exported successfully!`, 'success');
            } else {
                console.error('Export failed:', data.error);
                this.showStatus(`Export failed: ${data.error || 'Unknown error'}`, 'error');
            }
        } catch (error) {
            console.error('Export error:', error);
            this.showStatus(`Export error: ${error.message}`, 'error');
        }
    }

    toggleSidebar() {
        const sidebar = document.getElementById('sidebar');
        sidebar.classList.toggle('open');
    }

    async newChat() {
        try {
            await fetch('/clear');
            this.chatHistory = [];
            document.getElementById('chatContainer').innerHTML = `
                <div class="message ai-message">
                    <div class="message-content">
                        Hello! I'm your AI tutor. Ready to help with your studies!
                    </div>
                </div>
            `;
            this.addHistoryItem('New Session', 'Now');
            this.showStatus('New chat started', 'success');
        } catch (error) {
            this.showStatus('Failed to start new chat', 'error');
        }
    }

    addHistoryItem(title, time) {
        const historyContainer = document.getElementById('chatHistory');
        
        // Remove active class from all items
        historyContainer.querySelectorAll('.history-item').forEach(item => {
            item.classList.remove('active');
        });
        
        // Create new history item
        const historyItem = document.createElement('div');
        historyItem.className = 'history-item active';
        historyItem.innerHTML = `
            <span class="history-title">${title}</span>
            <span class="history-time">${time}</span>
        `;
        
        // Add to top of history
        historyContainer.insertBefore(historyItem, historyContainer.firstChild);
    }

    toggleTheme() {
        const body = document.body;
        const currentTheme = body.getAttribute('data-theme');
        const newTheme = currentTheme === 'dark' ? 'light' : 'dark';
        
        body.setAttribute('data-theme', newTheme);
        localStorage.setItem('theme', newTheme);
        
        const toggle = document.getElementById('themeToggle');
        toggle.textContent = newTheme === 'dark' ? '☀️' : '🌙';
    }

    loadTheme() {
        const savedTheme = localStorage.getItem('theme') || 'dark';
        document.body.setAttribute('data-theme', savedTheme);
        
        const toggle = document.getElementById('themeToggle');
        toggle.textContent = savedTheme === 'dark' ? '☀️' : '🌙';
    }

    showStatus(message, type) {
        const existing = document.querySelector('.status');
        if (existing) existing.remove();

        const status = document.createElement('div');
        status.className = `status ${type}`;
        status.textContent = message;
        document.body.appendChild(status);

        setTimeout(() => status.remove(), 3000);
    }

    async exportHistory() {
        try {
            const response = await fetch('/export_chat');
            const data = await response.json();
            
            if (data.success) {
                window.open(data.download_url, '_blank');
                this.showStatus('Study history exported!', 'success');
            } else {
                this.showStatus('Export failed: ' + data.error, 'error');
            }
        } catch (error) {
            this.showStatus('Export error', 'error');
        }
    }
}

const app = new ChatApp();