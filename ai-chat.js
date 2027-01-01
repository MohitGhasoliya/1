(() => {
  const boardHeader = document.querySelector('#sharedBoard .board-head-actions');
  const labHeader = document.querySelector('#labWorkspace .lab-head-actions');
  if (!boardHeader || !labHeader) return;

  const providers = {
    chatgpt: { label: 'ChatGPT', url: 'https://chatgpt.com/', blocksEmbed: true },
    gemini: { label: 'Gemini', url: 'https://gemini.google.com/app', blocksEmbed: true },
    website: { label: 'Website', url: 'https://mohitghasoliya.github.io/A.V.M.-Sr.-Sec.-School-/', blocksEmbed: false }
  };
  const icon = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 5.5A2.5 2.5 0 0 1 6.5 3h11A2.5 2.5 0 0 1 20 5.5v8a2.5 2.5 0 0 1-2.5 2.5H10l-5.5 4v-4.8A2.5 2.5 0 0 1 4 13.5z"/><path d="M8 8h8M8 11.5h5"/></svg>';
  const launchers = [];

  function addLauncher(header, id, context, contextKey, beforeId) {
    if (document.getElementById(id)) return;
    const button = document.createElement('button');
    button.type = 'button';
    button.id = id;
    button.className = 'secondary ai-chat-launcher';
    button.setAttribute('aria-haspopup', 'dialog');
    button.setAttribute('aria-label', 'Open AI chat tools from ' + context);
    button.title = 'ChatGPT and Gemini';
    button.innerHTML = icon;
    button.addEventListener('click', () => window.mpOpenAIChat(undefined, contextKey));
    const before = beforeId && document.getElementById(beforeId);
    if (before && before.parentElement === header) header.insertBefore(button, before);
    else header.append(button);
    launchers.push(button);
  }

  addLauncher(boardHeader, 'boardAIChat', 'whiteboard', 'board', 'boardClose');
  addLauncher(labHeader, 'labAIChat', '3D Lab', 'lab', 'labBackToBoard');

  const floating = document.createElement('button');
  floating.type = 'button';
  floating.className = 'ai-chat-floating';
  floating.id = 'aiChatFloating';
  floating.setAttribute('aria-haspopup', 'dialog');
  floating.setAttribute('aria-label', 'Open AI chat');
  floating.innerHTML = icon + '<span>Chat</span>';
  floating.addEventListener('click', () => window.mpOpenAIChat());
  floating.hidden = true;
  document.body.append(floating);

  const root = document.createElement('div');
  root.className = 'ai-chat-root';
  root.id = 'aiChatRoot';
  root.setAttribute('aria-hidden', 'true');
  root.innerHTML = `
    <button class="ai-chat-scrim" id="aiChatScrim" type="button" aria-label="Close chat and return to workspace" tabindex="-1"></button>
    <section class="ai-chat-panel" id="aiChatPanel" role="dialog" aria-modal="false" aria-labelledby="aiChatTitle" tabindex="-1">
      <header class="ai-chat-header">
        <div class="ai-chat-brand"><span class="ai-chat-mark" aria-hidden="true"><svg viewBox="0 0 24 24"><path d="M12 3.5 14 9l5.5 2-5.5 2-2 5.5-2-5.5L4.5 11 10 9l2-5.5Z"/></svg></span><div><strong id="aiChatTitle">AI chat</strong><small>Choose ChatGPT or Gemini</small></div></div>
        <div class="ai-chat-header-actions">
          <button class="ai-chat-icon" id="aiChatExpand" type="button" aria-label="Expand chat to full screen" aria-pressed="false" title="Expand to full screen"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 4H4v4m12-4h4v4M20 16v4h-4M4 16v4h4"/></svg></button>
          <button class="ai-chat-icon" id="aiChatClose" type="button" aria-label="Close AI chat" title="Close">×</button>
        </div>
      </header>
      <div class="ai-chat-provider-tabs" role="tablist" aria-label="Choose an AI assistant">
        <button type="button" role="tab" data-provider="chatgpt" aria-selected="false">ChatGPT</button>
        <button type="button" role="tab" data-provider="gemini" aria-selected="false">Gemini</button>
        <button type="button" role="tab" data-provider="website" aria-selected="false">Website</button>
      </div>
      <div class="ai-chat-welcome" id="aiChatWelcome">
        <p class="ai-chat-eyebrow">YOUR AI ASSISTANT</p>
        <h2>Pick a chat tool</h2>
        <p>Choose one below. Sign in with that provider to start a private conversation.</p>
        <div class="ai-chat-choices">
          <button type="button" data-provider="chatgpt"><b>ChatGPT</b><span>Open ChatGPT</span></button>
          <button type="button" data-provider="gemini"><b>Gemini</b><span>Open Gemini</span></button>
        </div>
      </div>
      <div class="ai-chat-view" id="aiChatView" hidden>
        <div class="ai-chat-view-actions">
          <span id="aiChatProviderName">Select a provider</span>
          <button type="button" id="aiChatSide" class="ai-chat-primary" title="Opens the chat in a window docked to the right edge of your screen">Side window ↗</button>
          <a id="aiChatOpenExternal" href="https://chatgpt.com/" target="_blank" rel="noopener noreferrer">New tab ↗</a>
        </div>
        <form class="ai-chat-urlbar" id="aiChatUrlForm" autocomplete="off">
          <input id="aiChatUrl" type="text" inputmode="url" placeholder="https://… website ka link" aria-label="Chat website URL" autocomplete="off" autocapitalize="off" spellcheck="false">
          <button type="submit" id="aiChatGo">Go</button>
          <button type="button" id="aiChatReload" aria-label="Reload" title="Reload"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M20 7v5h-5M4 17v-5h5M5 10a7 7 0 0 1 12-3l3 5M4 12l3 5a7 7 0 0 0 12-3"/></svg></button>
        </form>
        <div class="ai-chat-fallback" id="aiChatFallback">
          <strong id="aiChatFbTitle">Side window mein kholein</strong>
          <p id="aiChatFbText">ChatGPT aur Gemini apni site ko dusri website ke andar khulne se rokte hain, isliye yahan khali dikhta. “Side window” se chat screen ke right side mein alag window mein khulti hai, aapke login ke saath, board ke bagal mein.</p>
          <button type="button" class="ai-chat-primary" id="aiChatSideBig">Side window kholo</button>
          <button type="button" class="secondary" id="aiChatTryEmbed">Is panel mein try karein</button>
        </div>
        <iframe hidden id="aiChatFrame" title="AI assistant" loading="eager" referrerpolicy="strict-origin-when-cross-origin" allow="clipboard-read; clipboard-write; microphone"></iframe>
        <div class="ai-chat-blockhint" id="aiChatBlockHint" hidden>Agar page khali dikhe, site embedding block kar sakti hai. <button type="button" id="aiChatBlockSide">Side window kholo</button></div>
      </div>
      <p class="ai-chat-note" id="aiChatNote" role="note">Tip: ChatGPT / Gemini ke liye <b>Side window</b> sabse sahi chalta hai. Koi bhi doosri site ka link upar daal kar bhi load kar sakte hain.</p>
    </section>`;
  document.body.append(root);

  const panel = document.getElementById('aiChatPanel');
  const welcome = document.getElementById('aiChatWelcome');
  const view = document.getElementById('aiChatView');
  const frame = document.getElementById('aiChatFrame');
  const external = document.getElementById('aiChatOpenExternal');
  const providerName = document.getElementById('aiChatProviderName');
  const expand = document.getElementById('aiChatExpand');
  let selected = '';
  let chatContext = 'board';
  let sideWin = null;
  function currentWorkspaceContext() {
    return document.getElementById('labWorkspace')?.classList.contains('open') ? 'lab' : 'board';
  }
  function updateChatContext(key) {
    chatContext = key === 'lab' ? 'lab' : 'board';
    root.dataset.workspace = chatContext;
    const label = chatContext === 'lab' ? '3D Lab' : 'Board';
    const providerLabel = selected ? providers[selected]?.label : 'Choose a tool';
    document.querySelector('.ai-chat-brand small').textContent = label + ' · ' + providerLabel;
  }
  const urlInput = document.getElementById('aiChatUrl');
  const blockHint = document.getElementById('aiChatBlockHint');
  let hintTimer = 0;
  const isNarrow = () => window.matchMedia('(max-width: 700px)').matches;
  function normalizeUrl(v) {
    v = String(v || '').trim();
    if (!v) return '';
    if (!/^[a-z][a-z0-9+.-]*:/i.test(v)) v = 'https://' + v;
    try { const u = new URL(v); return /^https?:$/.test(u.protocol) ? u.href : ''; } catch (_) { return ''; }
  }
  function syncExternalLink() {
    const url = normalizeUrl(urlInput.value) || (providers[selected] || {}).url || '';
    external.href = url || 'about:blank';
    external.setAttribute('aria-disabled', String(!url));
  }
  function openSide(url) {
    url = url || normalizeUrl(urlInput.value) || (providers[selected] || {}).url;
    if (!url) return;
    const w = Math.max(380, Math.min(520, Math.round(screen.availWidth * 0.34)));
    const h = screen.availHeight;
    const left = (screen.availLeft || 0) + screen.availWidth - w;
    const top = screen.availTop || 0;
    try {
      if (sideWin && !sideWin.closed) { sideWin.location.href = url; sideWin.focus(); }
      else sideWin = window.open(url, 'mobipc-ai-side', 'popup=yes,width=' + w + ',height=' + h + ',left=' + left + ',top=' + top + ',resizable=yes,scrollbars=yes');
    } catch (_) { sideWin = null; }
    if (!sideWin) { window.open(url, '_blank', 'noopener'); }
    else { try { sideWin.focus(); } catch (_) {} document.getElementById('aiChatFbText').textContent = 'Side window khul gayi hai (screen ke right side). Window band ho jaye ya peeche chali jaye to dobara button dabayein. Board is window ke bagal mein use karein.'; }
  }
  function loadEmbedded(url) {
    url = normalizeUrl(url);
    if (!url) { urlInput.focus(); urlInput.setCustomValidity('Sahi link daalein'); urlInput.reportValidity(); setTimeout(() => urlInput.setCustomValidity(''), 1500); return; }
    urlInput.value = url;
    syncExternalLink();
    frame.hidden = false;
    document.getElementById('aiChatFallback').hidden = true;
    blockHint.hidden = true;
    frame.src = url;
    clearTimeout(hintTimer);
    hintTimer = setTimeout(() => { blockHint.hidden = false; }, 4500);
    try { localStorage.setItem('mobipc-ai-url', url); } catch (_) {}
  }
  frame.addEventListener('load', () => { clearTimeout(hintTimer); blockHint.hidden = false; });

  function chooseProvider(key) {
    const provider = providers[key];
    if (!provider) return;
    selected = key;
    root.dataset.provider = key;
    root.querySelectorAll('[data-provider]').forEach(button => {
      const active = button.dataset.provider === key;
      if (button.getAttribute('role') === 'tab') button.setAttribute('aria-selected', String(active));
      else button.setAttribute('aria-pressed', String(active));
    });
    document.getElementById('aiChatTitle').textContent = provider.label;
    document.querySelector('.ai-chat-brand small').textContent = (chatContext === 'lab' ? '3D Lab' : 'Board') + ' · ' + provider.label;
    providerName.textContent = provider.label;
    external.href = provider.url;
    document.getElementById('aiChatSideBig').textContent = provider.label + ' side window kholo';
    document.getElementById('aiChatFbTitle').textContent = key === 'website' ? 'Website ka link daalein' : 'Side window mein kholein';
    document.getElementById('aiChatFbText').textContent = key === 'website' ? 'Upar link likhkar Go dabayein. Sirf embedding allow karne wali websites yahan khulengi; baaki New tab mein kholein.' : 'ChatGPT aur Gemini apni site ko dusri website mein khulne se rokte hain. Side window ya New tab mein apne login ke saath kholein.';
    document.getElementById('aiChatSideBig').hidden = key === 'website';
    document.getElementById('aiChatTryEmbed').hidden = key === 'website';
    frame.title = provider.label + ' chat';
    frame.removeAttribute('src'); frame.removeAttribute('data-loaded'); frame.hidden = true;
    blockHint.hidden = true; clearTimeout(hintTimer);
    urlInput.value = provider.url;
    syncExternalLink();
    document.getElementById('aiChatFallback').hidden = false;
    welcome.hidden = true;
    view.hidden = false;
  }

  function openChat(provider, contextKey) {
    updateChatContext(contextKey || currentWorkspaceContext());
    floating.hidden = true;
    root.classList.add('is-open');
    document.body.classList.add('ai-chat-docked');
    requestAnimationFrame(() => window.dispatchEvent(new Event('resize')));
    root.setAttribute('aria-hidden', 'false');
    if (provider && providers[provider]) chooseProvider(provider);
    else if (!selected) {
      welcome.hidden = false;
      view.hidden = true;
      document.getElementById('aiChatTitle').textContent = 'AI chat';
    }
    requestAnimationFrame(() => panel.focus({ preventScroll: true }));
  }

  function closeChat() {
    floating.hidden = false;
    root.classList.remove('is-open', 'is-expanded');
    document.body.classList.remove('ai-chat-docked');
    requestAnimationFrame(() => window.dispatchEvent(new Event('resize')));
    root.setAttribute('aria-hidden', 'true');
    expand.setAttribute('aria-pressed', 'false');
    expand.setAttribute('aria-label', 'Expand chat to full screen');
    expand.title = 'Expand to full screen';
    (launchers.find(button => button.isConnected && button.getClientRects().length) || launchers[0])?.focus({ preventScroll: true });
  }

  root.addEventListener('click', event => {
    const choice = event.target.closest('button[data-provider]');
    if (choice) chooseProvider(choice.dataset.provider);
  });
  document.getElementById('aiChatTryEmbed').addEventListener('click', () => { if (selected) loadEmbedded(providers[selected].url); });
  urlInput.addEventListener('input', syncExternalLink);
  document.getElementById('aiChatUrlForm').addEventListener('submit', event => { event.preventDefault(); loadEmbedded(urlInput.value); });
  document.getElementById('aiChatReload').addEventListener('click', () => { if (frame.src && !frame.hidden) loadEmbedded(frame.src); else loadEmbedded(urlInput.value); });
  document.getElementById('aiChatSide').addEventListener('click', () => openSide());
  document.getElementById('aiChatSideBig').addEventListener('click', () => openSide(providers[selected] && providers[selected].url));
  document.getElementById('aiChatBlockSide').addEventListener('click', () => openSide());
  document.getElementById('aiChatClose').addEventListener('click', closeChat);
  document.getElementById('aiChatScrim').addEventListener('click', closeChat);
  expand.addEventListener('click', () => {
    const isExpanded = root.classList.toggle('is-expanded');
    document.body.classList.toggle('ai-chat-docked', !isExpanded);
    requestAnimationFrame(() => window.dispatchEvent(new Event('resize')));
    expand.setAttribute('aria-pressed', String(isExpanded));
    expand.setAttribute('aria-label', isExpanded ? 'Restore chat panel size' : 'Expand chat to full screen');
    expand.title = isExpanded ? 'Restore panel size' : 'Expand to full screen';
  });
  document.addEventListener('keydown', event => {
    if (event.key === 'Escape' && root.classList.contains('is-open')) closeChat();
  });

  window.mpOpenAIChat = (provider, contextKey) => openChat(provider, contextKey);
  window.addEventListener('mobipc-open-ai-chat', event => openChat(event.detail?.provider, event.detail?.workspace));
  const board = document.getElementById('sharedBoard');
  const lab = document.getElementById('labWorkspace');
  const viewer = document.getElementById('remoteViewerOverlay');
  const workspaces = [board, lab].filter(Boolean);
  function syncFloatingVisibility() {
    const workspaceOpen = workspaces.some(node => node.classList.contains('open'));
    const viewerOpen = viewer?.classList.contains('open');
    floating.hidden = !workspaceOpen || Boolean(viewerOpen) || root.classList.contains('is-open');
    if (viewerOpen && root.classList.contains('is-open')) closeChat();
  }
  syncFloatingVisibility();
  if (workspaces.length) {
    new MutationObserver(() => {
      if (root.classList.contains('is-open') && !workspaces.some(node => node.classList.contains('open'))) closeChat();
      syncFloatingVisibility();
    }).observe(document.body, { subtree: true, attributes: true, attributeFilter: ['class'] });
  }
})();
