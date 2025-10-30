// ==================== 导入Socket.IO ====================
import { io } from "https://cdn.socket.io/4.7.5/socket.io.esm.min.js";

// ==================== 配置项 ====================
const CONFIG = {
    // 聊天图标SVG（可配置）
    chatIconSvg: `<svg viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
         <path d="M20 2H4c-1.1 0-2 .9-2 2v18l4-4h14c1.1 0 2-.9 2-2V4c0-1.1-.9-2-2-2zm0 14H6l-2 2V4h16v12z"/>
         <circle cx="8" cy="10" r="1.5"/>
         <circle cx="12" cy="10" r="1.5"/>
         <circle cx="16" cy="10" r="1.5"/>
     </svg>`,

    // 关闭图标SVG（可配置）
    closeIconSvg: `<svg viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
         <path d="M19 6.41L17.59 5 12 10.59 6.41 5 5 6.41 10.59 12 5 17.59 6.41 19 12 13.41 17.59 19 19 17.59 13.41 12z"/>
     </svg>`,

    // baseurl
    baseUrl: 'http://localhost:3000',

    // 获取国家列表的API接口
    countryListApi: `/api/countries`,
    // 根据IP获取国家的API接口
    ipLocationApi: `/api/ip-location`,
    // 发送聊天配置信息到服务端的API接口
    chatConfigApi: `/api/chat/config`,
};

// ==================== 全局状态 ====================
let isOpen = false; // 国家下拉框面板是否展开
let countries = []; // 国家列表
let selectedCountry = ''; // 选中的国家
let socket = null;
let isInChatSession = false; // 是否在聊天会话中
let isAIGenerating = false; // 是否在生成AI回复
let isWaitingForReply = false; // 是否在等待回复
let chatMessages = []; // 聊天消息
let sessionId = null; // 会话ID

// ==================== 创建样式 ====================
function injectStyles() {
    const styleEl = document.createElement('style');
    styleEl.textContent = `
         .customer-service-widget * {
             box-sizing: border-box;
             margin: 0;
             padding: 0;
         }

         .customer-service-icon {
             position: fixed;
             bottom: 20px;
             right: 20px;
             width: 60px;
             height: 60px;
             border-radius: 50%;
             background: #4a5f8f;
             box-shadow: 0 4px 12px rgba(0, 0, 0, 0.15);
             cursor: pointer;
             z-index: 9998;
             display: flex;
             align-items: center;
             justify-content: center;
             transition: transform 0.3s ease, box-shadow 0.3s ease;
         }

         .customer-service-icon:hover {
             transform: scale(1.05);
             box-shadow: 0 6px 16px rgba(0, 0, 0, 0.2);
         }

         .customer-service-icon svg {
             width: 32px;
             height: 32px;
             fill: white;
             pointer-events: none;
         }

         .customer-service-panel {
             position: fixed;
             bottom: 90px;
             right: 20px;
             width: 380px;
             height: 600px;
             background: white;
             border-radius: 12px;
             box-shadow: 0 8px 32px rgba(0, 0, 0, 0.2);
             z-index: 9999;
             display: none;
             flex-direction: column;
             overflow: hidden;
             opacity: 0;
             transform: translateY(20px);
             transition: opacity 0.3s ease, transform 0.3s ease;
         }

         .customer-service-panel.show {
             display: flex;
             opacity: 1;
             transform: translateY(0);
         }

         .panel-header {
             background: #4a5f8f;
             color: white;
             padding: 20px;
             font-size: 18px;
             font-weight: 600;
             text-align: center;
             font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif;
         }

         .panel-body {
             flex: 1;
             padding: 24px;
             overflow-y: auto;
             font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif;
         }

         .panel-body.chat-mode {
             padding: 0;
             overflow: hidden;
         }

         .panel-body::-webkit-scrollbar {
             width: 6px;
         }

         .panel-body::-webkit-scrollbar-track {
             background: #f1f1f1;
         }

         .panel-body::-webkit-scrollbar-thumb {
             background: #888;
             border-radius: 3px;
         }

         .panel-body::-webkit-scrollbar-thumb:hover {
             background: #555;
         }

         .info-title {
             font-size: 16px;
             color: #333;
             margin-bottom: 20px;
             font-weight: 500;
         }

         .form-group {
             margin-bottom: 16px;
             display: flex;
         }

         .form-input {
             width: 100%;
             padding: 12px;
             border: 1px solid #ddd;
             border-radius: 8px;
             font-size: 14px;
             color: #333;
             outline: none;
             transition: border-color 0.3s ease;
             font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif;
         }

         .form-input::placeholder {
             color: #aaa;
         }

         .form-input:focus {
             border-color: #4a5f8f;
         }

         .form-input.error {
             border-color: #e74c3c;
         }

         .country-select-wrapper {
             position: relative;
             flex: 1;
         }

         .country-select {
             position: relative;
             cursor: pointer;
             display: flex;
         }

         .country-dropdown-icon {
             position: absolute;
             right: 12px;
             top: 50%;
             transform: translateY(-50%);
             width: 0;
             height: 0;
             border-left: 5px solid transparent;
             border-right: 5px solid transparent;
             border-top: 5px solid #666;
             pointer-events: none;
             transition: transform 0.3s ease;
         }

         .country-select-wrapper.open .country-dropdown-icon {
             transform: translateY(-50%) rotate(180deg);
         }

         .country-dropdown {
             position: absolute;
             top: 100%;
             left: 0;
             right: 0;
             max-height: 200px;
             background: white;
             border: 1px solid #ddd;
             border-radius: 8px;
             margin-top: 4px;
             overflow-y: auto;
             z-index: 10;
             display: none;
             box-shadow: 0 4px 12px rgba(0, 0, 0, 0.1);
         }

         .country-dropdown.show {
             display: block;
         }

         .country-option {
             padding: 10px 12px;
             cursor: pointer;
             font-size: 14px;
             color: #333;
             transition: background-color 0.2s ease;
         }

         .country-option:hover {
             background-color: #f5f5f5;
         }

         .country-option.selected {
             background-color: #e8eef7;
             color: #4a5f8f;
         }

         .country-dropdown::-webkit-scrollbar {
             width: 6px;
         }

         .country-dropdown::-webkit-scrollbar-track {
             background: #f1f1f1;
         }

         .country-dropdown::-webkit-scrollbar-thumb {
             background: #888;
             border-radius: 3px;
         }

         .error-message {
             color: #e74c3c;
             font-size: 12px;
             margin-top: 8px;
             display: none;
         }

         .error-message.show {
             display: block;
         }

         .chat-button {
             width: 100%;
             padding: 14px;
             background: #e8eef7;
             color: #999;
             border: none;
             border-radius: 8px;
             font-size: 16px;
             font-weight: 500;
             cursor: pointer;
             margin-top: 24px;
             transition: background-color 0.3s ease;
             font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif;
         }

         .chat-button:hover {
             background: #d5e0f0;
         }

         /* ==================== 会话页面样式 ==================== */
         .chat-session-container {
             display: flex;
             flex-direction: column;
             height: 100%;
         }

         .chat-messages {
             flex: 1;
             overflow-y: auto;
             padding: 16px;
             display: flex;
             flex-direction: column;
             gap: 12px;
         }

         .chat-messages::-webkit-scrollbar {
             width: 6px;
         }

         .chat-messages::-webkit-scrollbar-track {
             background: #f1f1f1;
         }

         .chat-messages::-webkit-scrollbar-thumb {
             background: #888;
             border-radius: 3px;
         }

         .chat-messages::-webkit-scrollbar-thumb:hover {
             background: #555;
         }

         .message-item {
             display: flex;
             gap: 10px;
             max-width: 85%;
             animation: messageSlideIn 0.3s ease;
         }

         @keyframes messageSlideIn {
             from {
                 opacity: 0;
                 transform: translateY(10px);
             }
             to {
                 opacity: 1;
                 transform: translateY(0);
             }
         }

         .message-item.user {
             align-self: flex-end;
             flex-direction: row-reverse;
         }

         .message-item.assistant {
             align-self: flex-start;
         }

         .message-avatar {
             width: 36px;
             height: 36px;
             border-radius: 50%;
             background: #4a5f8f;
             display: flex;
             align-items: center;
             justify-content: center;
             flex-shrink: 0;
         }

         .message-avatar svg {
             width: 20px;
             height: 20px;
             fill: white;
         }

         .message-content-wrapper {
             display: flex;
             flex-direction: column;
             gap: 4px;
         }

         .message-item.user .message-content-wrapper {
             align-items: flex-end;
         }

         .message-item.assistant .message-content-wrapper {
             align-items: flex-start;
         }

         .message-bubble {
             padding: 12px 16px;
             border-radius: 16px;
             font-size: 14px;
             line-height: 1.5;
             word-wrap: break-word;
             font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif;
         }

         .message-item.user .message-bubble {
             background: #4a5f8f;
             color: white;
             border-bottom-right-radius: 4px;
         }

         .message-item.assistant .message-bubble {
             background: #e8e8e8;
             color: #333;
             border-bottom-left-radius: 4px;
         }

         .message-timestamp {
             font-size: 11px;
             color: #999;
             padding: 0 8px;
             font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif;
         }


         .chat-input-container {
             padding: 16px;
             border-top: 1px solid #e8e8e8;
             display: flex;
             gap: 12px;
             align-items: center;
         }

         .message-input-wrapper {
             flex: 1;
             position: relative;
         }

         .message-input {
             width: -webkit-fill-available;
             min-height: 44px;
             padding: 12px 16px;
             border: 1px solid #ddd;
             border-radius: 12px;
             font-size: 14px;
             color: #333;
             outline: none;
             resize: none;
             overflow-y: auto;
             font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif;
             line-height: 1.5;
         }

         .message-input::placeholder {
             color: #aaa;
         }

         .message-input:focus {
             border-color: #4a5f8f;
         }

         .message-input::-webkit-scrollbar {
             width: 4px;
         }

         .message-input::-webkit-scrollbar-track {
             background: transparent;
         }

         .message-input::-webkit-scrollbar-thumb {
             background: #ccc;
             border-radius: 2px;
         }

         .send-button {
             width: 44px;
             height: 44px;
             border-radius: 50%;
             border: none;
             background: #e8eef7;
             color: #999;
             cursor: not-allowed;
             display: flex;
             align-items: center;
             justify-content: center;
             flex-shrink: 0;
             transition: background-color 0.3s ease;
         }

         .send-button.active {
             background: #4a5f8f;
             color: white;
             cursor: pointer;
         }

         .send-button.active:hover {
             background: #3d4f7a;
         }

         .send-button svg {
             width: 20px;
             height: 20px;
             transform: rotate(0deg);
         }

         .typing-indicator {
             display: flex;
             gap: 4px;
             padding: 12px 16px;
         }

         .typing-dot {
             width: 8px;
             height: 8px;
             border-radius: 50%;
             background: #999;
             animation: typingAnimation 1.4s infinite;
         }

         .typing-dot:nth-child(2) {
             animation-delay: 0.2s;
         }

         .typing-dot:nth-child(3) {
             animation-delay: 0.4s;
         }

         @keyframes typingAnimation {
             0%, 60%, 100% {
                 transform: translateY(0);
                 opacity: 0.7;
             }
             30% {
                 transform: translateY(-10px);
                 opacity: 1;
             }
         }
     `;
    document.head.appendChild(styleEl);
}

// ==================== 创建HTML结构 ====================
function createWidget() {
    // 创建图标按钮
    const icon = document.createElement('div');
    icon.className = 'customer-service-icon';
    icon.id = 'customerServiceIcon';
    icon.innerHTML = CONFIG.chatIconSvg;

    // 创建聊天面板
    const panel = document.createElement('div');
    panel.className = 'customer-service-panel';
    panel.id = 'customerServicePanel';
    panel.innerHTML = `
         <div class="panel-header">Customer Service</div>
         <div class="panel-body">
             <div class="info-title">Please provide your information.</div>
             <div class="form-group">
                 <input autocomplete="off" type="text" class="form-input" id="nameInput" placeholder="Name" maxlength="50">
             </div>
             <div class="form-group">
                 <input autocomplete type="email" class="form-input" id="emailInput" placeholder="Email" maxlength="254">
             </div>
             <div class="form-group">
                 <input autocomplete type="text" class="form-input" id="companyInput" placeholder="Company" maxlength="150">
             </div>
             <div class="form-group">
                 <div class="country-select-wrapper" id="countrySelectWrapper">
                     <div class="country-select">
                         <input type="text" class="form-input" id="countryInput" placeholder="Country or Region" autocomplete="off">
                         <div class="country-dropdown-icon"></div>
                     </div>
                     <div class="country-dropdown" id="countryDropdown"></div>
                 </div>
             </div>
             <div class="error-message" id="errorMessage"></div>
             <button class="chat-button" id="chatButton">Chat</button>
         </div>
     `;

    document.body.appendChild(icon);
    document.body.appendChild(panel);
}

// ==================== 获取用户IP对应的国家 ====================
async function fetchUserCountry() {
    try {
        const response = await fetch(CONFIG.ipLocationApi);
        const data = await response.json();
        if (data && data.country) {
            selectedCountry = data.country;
            document.getElementById('countryInput').value = data.country;
        }
    } catch (error) {
        console.warn('Failed to fetch user location:', error);
    }
}

// ==================== 获取国家列表 ====================
async function fetchCountries() {
    try {
        const response = await fetch(CONFIG.countryListApi);
        const data = await response.json();
        countries = data.countries || [];
        renderCountryOptions(countries);
    } catch (error) {
        console.warn('Failed to fetch countries:', error);
        // 如果接口失败，使用默认国家列表
        countries = [
            'Argentina', 'Australia', 'Austria', 'Belgium', 'Brazil',
            'Canada', 'China', 'France', 'Germany', 'India',
            'Italy', 'Japan', 'Mexico', 'Netherlands', 'Russia',
            'South Korea', 'Spain', 'United Kingdom', 'United States'
        ];
        renderCountryOptions(countries);
    }
}

// ==================== 渲染国家选项 ====================
function renderCountryOptions(countryList) {
    const dropdown = document.getElementById('countryDropdown');
    dropdown.innerHTML = '';

    countryList.forEach(country => {
        const option = document.createElement('div');
        option.className = 'country-option';
        option.textContent = country;
        if (country === selectedCountry) {
            option.classList.add('selected');
        }
        option.addEventListener('click', () => selectCountry(country));
        dropdown.appendChild(option);
    });
}

// ==================== 选择国家 ====================
function selectCountry(country) {
    selectedCountry = country;
    document.getElementById('countryInput').value = country;
    closeCountryDropdown();
}

// ==================== 过滤国家列表 ====================
function filterCountries(searchText) {
    const filtered = countries.filter(country =>
        country.toLowerCase().includes(searchText.toLowerCase())
    );
    renderCountryOptions(filtered);
}

// ==================== 打开/关闭国家下拉框 ====================
function toggleCountryDropdown() {
    const wrapper = document.getElementById('countrySelectWrapper');
    const dropdown = document.getElementById('countryDropdown');
    const isOpen = dropdown.classList.contains('show');

    if (isOpen) {
        closeCountryDropdown();
    } else {
        wrapper.classList.add('open');
        dropdown.classList.add('show');
        renderCountryOptions(countries);
    }
}

function closeCountryDropdown() {
    const wrapper = document.getElementById('countrySelectWrapper');
    const dropdown = document.getElementById('countryDropdown');
    wrapper.classList.remove('open');
    dropdown.classList.remove('show');
}

// ==================== 去除首尾空格 ====================
function trimInput(input) {
    input.addEventListener('blur', () => {
        input.value = input.value.trim();
    });
}

// ==================== 邮箱格式验证 ====================
function isValidEmail(email) {
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    return emailRegex.test(email);
}

// ==================== 显示错误信息 ====================
function showError(message) {
    const errorEl = document.getElementById('errorMessage');
    errorEl.textContent = message;
    errorEl.classList.add('show');
}
// ==================== 隐藏错误信息 ====================
function hideError() {
    const errorEl = document.getElementById('errorMessage');
    errorEl.classList.remove('show');
}

// ==================== 表单验证 ====================
function validateForm() {
    const name = document.getElementById('nameInput').value.trim();
    const email = document.getElementById('emailInput').value.trim();
    const country = document.getElementById('countryInput').value.trim();

    // 判断姓名是否为空
    if (!name) {
        showError('Please enter your name');
        return false;
    }

    // 判断邮箱是否为空
    if (!email) {
        showError('Please enter your email address');
        return false;
    }

    // 判断邮箱格式是否有误
    if (!isValidEmail(email)) {
        showError('The email address format is incorrect');
        return false;
    }

    // 判断国家或地区是否为空
    if (!country) {
        showError('Please select your country or region');
        return false;
    }

    return true;
}

// ==================== 处理聊天按钮点击 ====================
function handleChatClick() {
    // 校验表单是否通过
    if (validateForm()) {
        const formData = {
            name: document.getElementById('nameInput').value.trim(),
            email: document.getElementById('emailInput').value.trim(),
            company: document.getElementById('companyInput').value.trim(),
            country: document.getElementById('countryInput').value.trim()
        };

        console.log('Form data:', formData);

        sendChatMessage(formData);
    }
}

// ==================== 发送聊天信息到服务端，然后打开会话页面 ====================
async function sendChatMessage(formData) {
    try {
        // const response = await fetch(CONFIG.chatConfigApi, {
        //     method: 'POST',
        //     headers: {
        //         'Content-Type': 'application/json'
        //     },
        //     body: JSON.stringify(formData)
        // });

        // const data = await response.json();
        // if (data && data.sessionId) {
        //     sessionId = data.sessionId;
        //     // 连接socket.io
        //     connectSocket();
        //     // 打开会话页面
        //     showChatSession();
        // }
        showChatSession();
    } catch (error) {
        console.warn('Failed to send chat message:', error);
        showError('Failed to start chat session');
    }
}

// ==================== 连接Socket.IO ====================
function connectSocket() {
    socket = io(CONFIG.baseUrl, {
        query: {
            sessionId: sessionId
        }
    });

    // 监听连接成功
    socket.on('connect', () => {
        console.log('Socket connected:', socket.id);
    });

    // 监听消息接收
    socket.on('message', (data) => {
        handleReceiveMessage(data);
    });

    // 监听AI开始生成
    socket.on('ai:generating', () => {
        isAIGenerating = true;
        updateSendButtonState();
        showTypingIndicator();
    });

    // 监听AI完成生成
    socket.on('ai:complete', () => {
        isAIGenerating = false;
        hideTypingIndicator();
        updateSendButtonState();
    });

    // 监听断开连接
    socket.on('disconnect', () => {
        console.log('Socket disconnected');
    });

    // 监听错误
    socket.on('error', (error) => {
        console.error('Socket error:', error);
    });
}


// ==================== UTC时间转本地时间格式化 ====================
function formatTimestamp(utcTimestamp) {
    const date = new Date(utcTimestamp);
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');
    const hours = String(date.getHours()).padStart(2, '0');
    const minutes = String(date.getMinutes()).padStart(2, '0');
    return `${year}-${month}-${day} ${hours}:${minutes}`;
}

// ==================== 显示会话页面 ====================
function showChatSession() {
    isInChatSession = true;
    const panel = document.getElementById('customerServicePanel');
    const panelBody = panel.querySelector('.panel-body');

    // 添加聊天模式样式类
    panelBody.classList.add('chat-mode');

    // 替换面板内容为会话界面
    panelBody.innerHTML = `
         <div class="chat-session-container">
             <div class="chat-messages" id="chatMessages"></div>
             <div class="chat-input-container">
                 <div class="message-input-wrapper">
                     <textarea class="message-input" id="messageInput" placeholder="Write message" maxlength="2000" rows="1"></textarea>
                 </div>
                 <button class="send-button" id="sendMessageButton">
                     <svg viewBox="0 0 24 24" fill="currentColor">
                         <path d="M2.01 21L23 12 2.01 3 2 10l15 2-15 2z"/>
                     </svg>
                 </button>
             </div>
         </div>
     `;

    // 添加系统欢迎消息
    setTimeout(() => {
        addMessageToUI('assistant', '你好，请问有什么需要帮助？', new Date().toISOString());
    }, 300);

    // 初始化会话事件监听
    initChatSessionListeners();
}

// ==================== 初始化会话事件监听 ====================
function initChatSessionListeners() {
    const messageInput = document.getElementById('messageInput');
    const sendButton = document.getElementById('sendMessageButton');

    // 输入框自动调整高度
    messageInput.addEventListener('input', () => {
        messageInput.style.height = 'auto';
        messageInput.style.height = Math.min(messageInput.scrollHeight, 120) + 'px';

        // 首行自动去空格
        if (messageInput.value.startsWith(' ')) {
            messageInput.value = messageInput.value.trimStart();
        }

        updateSendButtonState();
    });

    // 回车发送（Shift+Enter换行）
    messageInput.addEventListener('keydown', (e) => {
        if (e.key === 'Enter' && !e.shiftKey) {
            e.preventDefault();
            if (canSendMessage()) {
                sendUserMessage();
            }
        }
    });

    // 发送按钮点击
    sendButton.addEventListener('click', () => {
        if (canSendMessage()) {
            sendUserMessage();
        }
    });
}

// ==================== 更新发送按钮状态 ====================
function updateSendButtonState() {
    const messageInput = document.getElementById('messageInput');
    const sendButton = document.getElementById('sendMessageButton');

    if (canSendMessage()) {
        sendButton.classList.add('active');
    } else {
        sendButton.classList.remove('active');
    }
}

// ==================== 判断是否可以发送消息 ====================
function canSendMessage() {
    const messageInput = document.getElementById('messageInput');
    const message = messageInput ? messageInput.value.trim() : '';
    // 只有在有内容、AI没在生成、且不在等待回复时才能发送
    return message.length > 0 && !isAIGenerating && !isWaitingForReply;
}

// ==================== 发送用户消息 ====================
function sendUserMessage() {
    const messageInput = document.getElementById('messageInput');
    const message = messageInput.value.trim();

    if (!message) return;

    // 创建消息对象
    const messageData = {
        sessionId: sessionId,
        content: message,
        timestamp: new Date().toISOString()
    };

    // 显示用户消息
    addMessageToUI('user', message, messageData.timestamp);

    // 设置等待回复状态
    isWaitingForReply = true;

    // 通过socket发送消息
    if (socket) {
        socket.emit('message', messageData);
    }

    // 清空输入框
    messageInput.value = '';
    messageInput.style.height = 'auto';
    updateSendButtonState();

    // 滚动到底部
    scrollToBottom();
}

// ==================== 接收消息处理 ====================
function handleReceiveMessage(data) {
    addMessageToUI('assistant', data.content, data.timestamp);

    // 收到AI回复后，允许用户继续发送
    isWaitingForReply = false;
    updateSendButtonState();

    scrollToBottom();
}

// ==================== 添加消息到UI ====================
function addMessageToUI(type, content, timestamp) {
    const messagesContainer = document.getElementById('chatMessages');

    const messageItem = document.createElement('div');
    messageItem.className = `message-item ${type}`;

    const formattedTime = formatTimestamp(timestamp);

    messageItem.innerHTML = `
         <div class="message-avatar">
             <svg viewBox="0 0 24 24">
                 ${type === 'user' ?
            '<path d="M12 12c2.21 0 4-1.79 4-4s-1.79-4-4-4-4 1.79-4 4 1.79 4 4 4zm0 2c-2.67 0-8 1.34-8 4v2h16v-2c0-2.66-5.33-4-8-4z"/>' :
            '<path d="M20 2H4c-1.1 0-2 .9-2 2v18l4-4h14c1.1 0 2-.9 2-2V4c0-1.1-.9-2-2-2zm0 14H6l-2 2V4h16v12z"/><circle cx="8" cy="10" r="1.5"/><circle cx="12" cy="10" r="1.5"/><circle cx="16" cy="10" r="1.5"/>'
        }
             </svg>
         </div>
         <div class="message-content-wrapper">
             <div class="message-bubble">${escapeHtml(content)}</div>
             <div class="message-timestamp">${formattedTime}</div>
         </div>
     `;

    messagesContainer.appendChild(messageItem);
    chatMessages.push({ type, content, timestamp });
}

// ==================== HTML转义 ====================
function escapeHtml(text) {
    const div = document.createElement('div');
    div.textContent = text;
    return div.innerHTML;
}

// ==================== 显示正在输入指示器 ====================
function showTypingIndicator() {
    const messagesContainer = document.getElementById('chatMessages');

    // 先检查是否已存在
    if (document.getElementById('typingIndicator')) return;

    const indicator = document.createElement('div');
    indicator.className = 'message-item assistant';
    indicator.id = 'typingIndicator';
    indicator.innerHTML = `
         <div class="message-avatar">
             <svg viewBox="0 0 24 24">
                 <path d="M20 2H4c-1.1 0-2 .9-2 2v18l4-4h14c1.1 0 2-.9 2-2V4c0-1.1-.9-2-2-2zm0 14H6l-2 2V4h16v12z"/>
                 <circle cx="8" cy="10" r="1.5"/>
                 <circle cx="12" cy="10" r="1.5"/>
                 <circle cx="16" cy="10" r="1.5"/>
             </svg>
         </div>
         <div class="message-content-wrapper">
             <div class="message-bubble">
                 <div class="typing-indicator">
                     <div class="typing-dot"></div>
                     <div class="typing-dot"></div>
                     <div class="typing-dot"></div>
                 </div>
             </div>
         </div>
     `;

    messagesContainer.appendChild(indicator);
    scrollToBottom();
}

// ==================== 隐藏正在输入指示器 ====================
function hideTypingIndicator() {
    const indicator = document.getElementById('typingIndicator');
    if (indicator) {
        indicator.remove();
    }
}

// ==================== 滚动到底部 ====================
function scrollToBottom() {
    const messagesContainer = document.getElementById('chatMessages');
    if (messagesContainer) {
        setTimeout(() => {
            messagesContainer.scrollTop = messagesContainer.scrollHeight;
        }, 100);
    }
}

// ==================== 关闭会话 ====================
function closeChatSession() {
    if (socket) {
        socket.disconnect();
        socket = null;
    }

    // 重置所有会话相关状态
    isInChatSession = false;
    isAIGenerating = false;
    isWaitingForReply = false;
    chatMessages = [];
    sessionId = null;

    // 关闭面板
    togglePanel();

    // 重置面板内容（下次打开时重新显示表单）
    setTimeout(() => {
        const panel = document.getElementById('customerServicePanel');
        if (panel) {
            panel.remove();
        }
        const icon = document.getElementById('customerServiceIcon');
        if (icon) {
            icon.remove();
        }
        createWidget();
        initEventListeners();
    }, 300);
}

// ==================== 切换面板显示 ====================
function togglePanel() {
    const panel = document.getElementById('customerServicePanel');
    const icon = document.getElementById('customerServiceIcon');

    isOpen = !isOpen;

    if (isOpen) {
        panel.classList.add('show');
        icon.innerHTML = CONFIG.closeIconSvg;
    } else {
        panel.classList.remove('show');
        icon.innerHTML = CONFIG.chatIconSvg;
    }
}

// ==================== 点击外部关闭面板 ====================
function handleClickOutside(event) {
    // 如果在会话中，不处理点击外部事件
    if (isInChatSession) return;

    const panel = document.getElementById('customerServicePanel');
    const icon = document.getElementById('customerServiceIcon');

    // 添加null检查
    if (isOpen && panel && icon && !panel.contains(event.target) && !icon.contains(event.target)) {
        togglePanel();
    }
}

// ==================== 初始化事件监听 ====================
function initEventListeners() {
    // 图标点击事件
    document.getElementById('customerServiceIcon').addEventListener('click', togglePanel);

    // 点击外部关闭
    document.addEventListener('click', handleClickOutside);

    // 输入框去空格
    trimInput(document.getElementById('nameInput'));
    trimInput(document.getElementById('emailInput'));
    trimInput(document.getElementById('companyInput'));

    // 国家选择
    const countryInput = document.getElementById('countryInput');
    countryInput.addEventListener('focus', toggleCountryDropdown);
    countryInput.addEventListener('input', (e) => {
        const searchText = e.target.value;
        if (!document.getElementById('countryDropdown').classList.contains('show')) {
            toggleCountryDropdown();
        }
        filterCountries(searchText);
    });

    // 点击国家输入框外部关闭下拉框
    document.addEventListener('click', (e) => {
        const wrapper = document.getElementById('countrySelectWrapper');
        if (wrapper && !wrapper?.contains(e.target)) {
            closeCountryDropdown();
        }
    });

    // 聊天按钮点击
    document.getElementById('chatButton').addEventListener('click', handleChatClick);
}

// ==================== 初始化配置 ====================
async function initConfig() {
    try {
        // 初始化获取data-token data-server
        const currentScript = document.getElementById('chat-customer-service');
        if (currentScript) {
            const token = currentScript.getAttribute('data-token');
            const server = currentScript.getAttribute('data-server');

            console.log('Token:', token);
            console.log('Server:', server);

        }


        // const response = await fetch(CONFIG.baseUrl + '/api/config');
        // const data = await response.json();
        // if (data.baseUrl) CONFIG.baseUrl = data.baseUrl;
        // if (data.chatIconSvg) CONFIG.chatIconSvg = data.chatIconSvg;
        // if (data.closeIconSvg) CONFIG.closeIconSvg = data.closeIconSvg;
        // CONFIG.chatConfigApi = CONFIG.baseUrl + CONFIG.chatConfigApi;
    } catch (error) {
        console.warn('Failed to fetch config, using default config:', error);
    }
}

// ==================== 初始化 ====================
async function init() {
    // 初始化获取baseurl和图标信息
    await initConfig();
    // 创建样式
    injectStyles();
    // 创建页面html结构
    createWidget();
    // 初始化注册页面事件
    initEventListeners();
    // 获取国家列表
    fetchCountries();
    // 获取用户国家
    fetchUserCountry();
}

// 等待DOM加载完成后初始化
if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
} else {
    init();
}