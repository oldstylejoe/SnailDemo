// Data Models and State
const USERS = [
    { id: 'alice', address: 'alice@snail.local', name: 'Alice', color: '#ec4899' },
    { id: 'bob', address: 'bob@snail.local', name: 'Bob', color: '#3b82f6' },
    { id: 'charlie', address: 'charlie@snail.local', name: 'Charlie', color: '#10b981' },
    { id: 'diana', address: 'diana@snail.local', name: 'Diana', color: '#f59e0b' }
];

let state = {
    currentUser: null,
    currentFolder: 'inbox', // 'inbox', 'sent'
    currentView: 'list', // 'list', 'read', 'compose'
    viewingMessageId: null,
    simulatedTime: Date.now(),
    // msg status: 'in_transit' | 'delivered' | 'returned' | 'bounced'
    messages: [], 
    config: {
        appName: 'Snail Mail',
        themeColor: '#4f46e5',
        misdeliveryRate: 5,
        minDelayDays: 2,
        maxDelayDays: 5
    }
};

// DOM Elements
const els = {
    appName: document.getElementById('app-name-display'),
    currentUserList: document.getElementById('current-user-list'),
    
    // Nav
    fabComposeBtn: document.getElementById('fab-compose-btn'),
    
    // Header
    viewTitle: document.getElementById('view-title'),
    statusIndicator: document.getElementById('status-indicator'),
    
    // Views
    listView: document.getElementById('list-view'),
    emailList: document.getElementById('email-list'),
    
    readView: document.getElementById('read-view'),
    readBackBtn: document.getElementById('read-back-btn'),
    readExtraActions: document.getElementById('read-extra-actions'),
    readAvatar: document.getElementById('read-avatar'),
    readSender: document.getElementById('read-sender'),
    readAddressMeta: document.getElementById('read-address-meta'),
    readDate: document.getElementById('read-date'),
    misdeliveryBanner: document.getElementById('misdelivery-banner'),
    readBody: document.getElementById('read-body'),
    
    composeView: document.getElementById('compose-view'),
    composeTo: document.getElementById('compose-to'),
    composeBody: document.getElementById('compose-body'),
    composeCancelBtn: document.getElementById('compose-cancel-btn'),
    sendBtn: document.getElementById('send-btn'),
    formatBtns: document.querySelectorAll('.format-btn'),
    deliveryEstimate: document.getElementById('delivery-estimate'),
    
    // Settings
    openSettingsBtn: document.getElementById('open-settings-btn'),
    closeSettingsBtn: document.getElementById('close-settings-btn'),
    settingsModal: document.getElementById('settings-modal'),
    settingAppName: document.getElementById('setting-app-name'),
    settingThemeColor: document.getElementById('setting-theme-color'),
    settingMisdeliveryRate: document.getElementById('setting-misdelivery-rate'),
    misdeliveryRateVal: document.getElementById('misdelivery-rate-val'),
    settingMinDelay: document.getElementById('setting-min-delay'),
    settingMaxDelay: document.getElementById('setting-max-delay'),
    simulatedTimeDisplay: document.getElementById('simulated-time-display'),
    timeBtns: document.querySelectorAll('.time-btn[data-days]'),
    resetTimeBtn: document.getElementById('reset-time-btn')
};

// Initialization
function init() {
    loadState();
    setupEventListeners();
    applyTheme();
    updateSimulatedTimeDisplay();
    
    if (!state.currentUser) {
        selectCurrentUser(USERS[0].id);
    } else {
        selectCurrentUser(state.currentUser);
    }
}

function loadState() {
    const saved = localStorage.getItem('snailMailStateV2');
    if (saved) {
        const parsed = JSON.parse(saved);
        state.messages = parsed.messages || [];
        state.simulatedTime = parsed.simulatedTime || Date.now();
        if (parsed.config) {
            state.config = { ...state.config, ...parsed.config };
        }
        state.currentUser = parsed.currentUser || null;
    }
    syncSettingsToUI();
}

function saveState() {
    const toSave = {
        messages: state.messages,
        simulatedTime: state.simulatedTime,
        config: state.config,
        currentUser: state.currentUser
    };
    localStorage.setItem('snailMailStateV2', JSON.stringify(toSave));
}

function setupEventListeners() {
    // Navigation
    els.fabComposeBtn.addEventListener('click', () => {
        if (state.currentView === 'read' && state.viewingMessageId) {
            const msg = state.messages.find(m => m.id === state.viewingMessageId);
            if (msg) {
                let replyAddress = '';
                if (msg.status === 'bounced') {
                    replyAddress = msg.intendedAddress || '';
                } else {
                    const sender = USERS.find(u => u.id === msg.senderId);
                    if (sender) replyAddress = sender.address;
                }
                switchView('compose', replyAddress);
                return;
            }
        }
        switchView('compose');
    });

    els.readBackBtn.addEventListener('click', () => switchView('list'));
    els.composeCancelBtn.addEventListener('click', () => switchView('list'));
    
    // Compose
    els.sendBtn.addEventListener('click', sendMessage);
    els.formatBtns.forEach(btn => {
        btn.addEventListener('click', (e) => {
            e.preventDefault();
            const command = btn.dataset.command;
            document.execCommand(command, false, null);
            els.composeBody.focus();
        });
    });

    // Settings
    els.openSettingsBtn.addEventListener('click', () => els.settingsModal.classList.add('active'));
    els.closeSettingsBtn.addEventListener('click', () => els.settingsModal.classList.remove('active'));
    
    els.settingAppName.addEventListener('input', (e) => {
        state.config.appName = e.target.value;
        els.appName.textContent = state.config.appName;
        saveState();
    });
    
    els.settingThemeColor.addEventListener('input', (e) => {
        state.config.themeColor = e.target.value;
        applyTheme();
        saveState();
    });
    
    els.settingMisdeliveryRate.addEventListener('input', (e) => {
        state.config.misdeliveryRate = parseInt(e.target.value);
        els.misdeliveryRateVal.textContent = state.config.misdeliveryRate + '%';
        saveState();
    });
    
    els.settingMinDelay.addEventListener('change', (e) => {
        state.config.minDelayDays = parseInt(e.target.value);
        updateDeliveryEstimate();
        saveState();
    });
    
    els.settingMaxDelay.addEventListener('change', (e) => {
        state.config.maxDelayDays = parseInt(e.target.value);
        updateDeliveryEstimate();
        saveState();
    });

    // Time Travel
    els.timeBtns.forEach(btn => {
        btn.addEventListener('click', () => {
            const days = parseInt(btn.dataset.days);
            advanceTime(days);
        });
    });

    els.resetTimeBtn.addEventListener('click', () => {
        state.simulatedTime = Date.now();
        updateSimulatedTimeDisplay();
        processMessages();
        renderView();
        saveState();
    });
}

function syncSettingsToUI() {
    els.appName.textContent = state.config.appName;
    els.settingAppName.value = state.config.appName;
    els.settingThemeColor.value = state.config.themeColor;
    els.settingMisdeliveryRate.value = state.config.misdeliveryRate;
    els.misdeliveryRateVal.textContent = state.config.misdeliveryRate + '%';
    els.settingMinDelay.value = state.config.minDelayDays;
    els.settingMaxDelay.value = state.config.maxDelayDays;
    updateDeliveryEstimate();
}

function applyTheme() {
    document.documentElement.style.setProperty('--primary-color', state.config.themeColor);
    document.documentElement.style.setProperty('--primary-faded', state.config.themeColor + '15'); // 15% opacity
}

function updateDeliveryEstimate() {
    els.deliveryEstimate.innerHTML = `<i class="fa-solid fa-truck-fast"></i> Est. delivery: ${state.config.minDelayDays}-${state.config.maxDelayDays} days`;
}

function renderUserList() {
    els.currentUserList.innerHTML = '';
    USERS.forEach(user => {
        const btn = document.createElement('button');
        btn.className = `user-btn ${state.currentUser === user.id ? 'active' : ''}`;
        btn.innerHTML = `
            <div class="user-avatar" style="background-color: ${user.color}">${user.name[0]}</div>
            <div class="user-meta">
                <span>${user.name}</span>
                <span class="user-address">${user.address}</span>
            </div>
        `;
        btn.addEventListener('click', () => selectCurrentUser(user.id));
        els.currentUserList.appendChild(btn);
    });
}

function selectCurrentUser(userId) {
    state.currentUser = userId;
    saveState();
    renderUserList();
    switchView('list');
}

function switchView(view, replyAddress = null) {
    state.currentView = view;
    
    // Hide all
    els.listView.style.display = 'none';
    els.readView.style.display = 'none';
    els.composeView.style.display = 'none';
    
    if (view === 'list') {
        els.listView.style.display = 'flex';
        els.viewTitle.textContent = 'Inbox';
        els.fabComposeBtn.style.display = 'flex'; // show FAB on list
        renderList();
    } else if (view === 'compose') {
        els.composeView.style.display = 'flex';
        els.viewTitle.textContent = 'New Letter';
        els.composeTo.value = replyAddress || '';
        els.composeBody.innerHTML = '';
        els.fabComposeBtn.style.display = 'none'; // hide FAB on compose
        els.composeTo.focus();
    } else if (view === 'read') {
        els.readView.style.display = 'flex';
        els.viewTitle.textContent = 'Reading Letter';
        els.fabComposeBtn.style.display = 'flex'; // show FAB on read for replying
        renderReadView();
    }
    
    processMessages();
}

function getInboxMessages() {
    return state.messages.filter(msg => 
        // Must be delivered
        (msg.status === 'delivered' || msg.status === 'returned' || msg.status === 'bounced') &&
        // Recipient is me
        msg.recipientId === state.currentUser
    ).sort((a, b) => b.deliverAt - a.deliverAt); // Newest delivered first
}

function getSentMessages() {
    return state.messages.filter(msg => 
        msg.senderId === state.currentUser
    ).sort((a, b) => b.sentAt - a.sentAt); // Newest sent first
}



function processMessages() {
    let changed = false;
    state.messages.forEach(msg => {
        if (msg.status === 'in_transit' && state.simulatedTime >= msg.deliverAt) {
            // Check if it should bounce
            if (!msg.intendedRecipientId && !msg.isMisdeliveredOverride) {
                msg.status = 'bounced';
                // A bounce returns to the sender's inbox
                msg.recipientId = msg.senderId; 
                msg.unread = true;
            } else {
                msg.status = 'delivered';
                msg.unread = true;
            }
            changed = true;
        }
    });
    if (changed) saveState();
}

function extractSnippet(html) {
    return '<span style="color: var(--text-secondary); opacity: 0.6;"><i class="fa-solid fa-envelope"></i> Sealed Letter</span>';
}

function renderList() {
    els.emailList.innerHTML = '';
    const messages = state.currentFolder === 'inbox' ? getInboxMessages() : getSentMessages();
    
    if (messages.length === 0) {
        els.emailList.innerHTML = `
            <div class="empty-state">
                <i class="fa-regular ${state.currentFolder === 'inbox' ? 'fa-envelope-open' : 'fa-paper-plane'}"></i>
                <p>No mail here yet.</p>
            </div>
        `;
        return;
    }

    messages.forEach(msg => {
        const row = document.createElement('div');
        row.className = `email-row ${state.currentFolder === 'inbox' && msg.unread ? 'unread' : ''}`;
        
        let senderText = '';
        let statusBadge = '';
        
        if (state.currentFolder === 'sent') {
            const intendedStr = msg.intendedAddress || 'Unknown';
            senderText = `To: ${intendedStr}`;
            
            if (msg.status === 'in_transit') statusBadge = `<span class="status-badge status-transit"><i class="fa-solid fa-truck"></i> In Transit</span>`;
            else if (msg.status === 'delivered') statusBadge = `<span class="status-badge status-delivered" style="background-color: var(--success-color); color: white;"><i class="fa-solid fa-check"></i> Delivered</span>`;
            else if (msg.status === 'returned' || msg.status === 'bounced') statusBadge = `<span class="status-badge status-returned"><i class="fa-solid fa-rotate-left"></i> Returned</span>`;
            
        } else {
            // Inbox
            if (msg.status === 'bounced') {
                senderText = 'Mail Delivery Subsystem';
                statusBadge = `<span class="status-badge status-bounced">Bounced</span>`;
            } else if (msg.status === 'returned') {
                senderText = 'System (Returned Mail)';
            } else {
                const sender = USERS.find(u => u.id === msg.senderId);
                senderText = sender ? sender.name : 'Unknown Sender';
            }
        }
        
        const dateStr = new Date(state.currentFolder === 'inbox' ? msg.deliverAt : msg.sentAt).toLocaleDateString(undefined, {month: 'short', day: 'numeric'});
        const snippet = extractSnippet(msg.content);

        row.innerHTML = `
            <div class="row-sender">${statusBadge}${senderText}</div>
            <div class="row-snippet">${snippet}</div>
            <div class="row-date">${dateStr}</div>
        `;
        
        row.addEventListener('click', () => openMessage(msg.id));
        els.emailList.appendChild(row);
    });
}

function openMessage(id) {
    const msg = state.messages.find(m => m.id === id);
    if (!msg) return;
    
    if (state.currentFolder === 'inbox' && msg.unread) {
        msg.unread = false;
        saveState();
    }
    
    state.viewingMessageId = id;
    switchView('read');
}

function renderReadView() {
    const msg = state.messages.find(m => m.id === state.viewingMessageId);
    if (!msg) return;
    
    const sender = USERS.find(u => u.id === msg.senderId) || { name: 'System', color: '#64748b' };
    
    els.readAvatar.textContent = sender.name[0];
    els.readAvatar.style.backgroundColor = sender.color;
    
    if (msg.status === 'bounced') {
        els.readSender.textContent = 'Mail Delivery Subsystem';
        els.readAddressMeta.textContent = `To: ${USERS.find(u=>u.id===state.currentUser).address}`;
    } else {
        els.readSender.textContent = `${sender.name} (${sender.address || 'system'})`;
        els.readAddressMeta.textContent = `To: ${msg.intendedAddress || 'Unknown'}`;
    }
    
    const dateToUse = state.currentFolder === 'inbox' ? msg.deliverAt : msg.sentAt;
    els.readDate.textContent = new Date(dateToUse).toLocaleString(undefined, {
        month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit'
    });
    
    // Return to Sender button available for all delivered inbox messages
    els.misdeliveryBanner.style.display = 'none';
    els.readExtraActions.innerHTML = '';
    
    if (state.currentFolder === 'inbox' && msg.status === 'delivered') {
        els.readExtraActions.innerHTML = `<button class="icon-btn" onclick="returnToSender('${msg.id}')" title="Return to Sender"><i class="fa-solid fa-reply"></i> Return</button>`;
    }
    
    els.readBody.innerHTML = msg.content;
}

window.returnToSender = function(msgId) {
    const msg = state.messages.find(m => m.id === msgId);
    if (!msg) return;
    
    msg.status = 'returned';
    const delay = getSimulatedDelayMs();
    
    state.messages.push({
        id: 'msg_' + Date.now(),
        senderId: 'system', // the postal service
        recipientId: msg.senderId,
        intendedRecipientId: msg.senderId,
        intendedAddress: USERS.find(u=>u.id===msg.senderId).address,
        content: `<strong>[RETURN TO SENDER]</strong><br><br>Your letter addressed to <em>${msg.intendedAddress}</em> was misdelivered and returned by the recipient.<br><br><strong>Original Content:</strong><br><blockquote style="border-left: 3px solid #ccc; padding-left: 10px; color: #666;">${msg.content}</blockquote>`,
        sentAt: state.simulatedTime,
        deliverAt: state.simulatedTime + delay,
        status: 'in_transit',
        unread: true
    });
    
    saveState();
    switchView('list');
}

function sendMessage() {
    const toAddressRaw = els.composeTo.value.trim().toLowerCase();
    const content = els.composeBody.innerHTML.trim();
    
    if (!toAddressRaw || !content) {
        alert("Please provide an address and a message.");
        return;
    }
    
    const delayMs = getSimulatedDelayMs();
    
    // Resolve address
    let intendedUser = USERS.find(u => u.address.toLowerCase() === toAddressRaw);
    let intendedRecipientId = intendedUser ? intendedUser.id : null;
    
    let actualRecipientId = intendedRecipientId;
    let isMisdeliveredOverride = false;
    
    // Roll for misdelivery
    const isMisdelivered = Math.random() * 100 < state.config.misdeliveryRate;
    
    if (isMisdelivered) {
        // Misdeliver to a random user who is NOT the sender and NOT the intended recipient
        const possibleRecipients = USERS.filter(u => u.id !== state.currentUser && u.id !== intendedRecipientId);
        if (possibleRecipients.length > 0) {
            actualRecipientId = possibleRecipients[Math.floor(Math.random() * possibleRecipients.length)].id;
            isMisdeliveredOverride = true;
        }
    }

    const newMsg = {
        id: 'msg_' + Date.now() + Math.random().toString(36).substr(2, 5),
        senderId: state.currentUser,
        recipientId: actualRecipientId,
        intendedRecipientId: intendedRecipientId,
        intendedAddress: toAddressRaw,
        content: content,
        sentAt: state.simulatedTime,
        deliverAt: state.simulatedTime + delayMs,
        status: 'in_transit',
        isMisdeliveredOverride: isMisdeliveredOverride
    };

    state.messages.push(newMsg);
    saveState();
    
    state.currentFolder = 'inbox';
    switchView('list');
}

function getSimulatedDelayMs() {
    const minDays = state.config.minDelayDays;
    const maxDays = state.config.maxDelayDays;
    const days = minDays + Math.random() * (maxDays - minDays);
    return days * 24 * 60 * 60 * 1000;
}

function advanceTime(days) {
    state.simulatedTime += days * 24 * 60 * 60 * 1000;
    updateSimulatedTimeDisplay();
    processMessages();
    
    if (state.currentView === 'list') {
        renderList();
    } else if (state.currentView === 'read') {
        renderReadView();
    }
}

function updateSimulatedTimeDisplay() {
    const d = new Date(state.simulatedTime);
    els.simulatedTimeDisplay.textContent = d.toLocaleString(undefined, { 
        weekday: 'short', year: 'numeric', month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit'
    });
}

function renderView() {
    if (state.currentView === 'list') renderList();
    if (state.currentView === 'read') renderReadView();
}

// Start
init();
