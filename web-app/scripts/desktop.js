function uiBrowserShortcut(event, state) {
  if (event.ctrlKey && !event.altKey && !event.shiftKey && event.key.toLowerCase() === 'k') return 'search';
  if (event.altKey || event.ctrlKey || event.metaKey || event.shiftKey || event.repeat) return null;
  if (event.target?.closest?.('input, textarea, select, button, a, [contenteditable], [role="slider"], dialog[open]')) return null;
  if (!state.currentTrack) return null;
  return { ' ': 'toggle', ArrowLeft: 'backward', ArrowRight: 'forward', n: 'next', p: 'previous', m: 'mute' }[event.key] || null;
}

function uiSetupBrowser(app) {
  const nav = document.querySelector('#lib-bottom-nav');
  const brand = document.createElement('div');
  brand.className = 'web-brand';
  brand.innerHTML = '<span class="web-brand-badge" aria-hidden="true">♪</span><span>WavCloud</span>';
  const navSection = uiText('div', 'web-nav-section', '보관함');
  nav.prepend(brand, navSection);
  nav.setAttribute('role', 'navigation');
  nav.setAttribute('aria-label', '라이브러리 메뉴');

  // Enhance mini-player with desktop transport (prev + queue/player button) for macOS Apple Music top bar
  const bar = document.querySelector('.now-playing-bar');
  const playBtn = bar?.querySelector('#np-play-btn');
  const nextBtn = bar?.querySelector('#np-next-btn');
  const controls = bar?.querySelector('.np-controls');
  if (bar && playBtn && nextBtn && controls) {
    const prevBtn = document.createElement('button');
    prevBtn.type = 'button';
    prevBtn.id = 'np-prev-btn';
    prevBtn.className = 'btn-icon np-prev-btn web-desktop-only';
    prevBtn.title = '이전 곡 (P)';
    prevBtn.setAttribute('aria-label', '이전 곡');
    prevBtn.innerHTML = '<svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M6 5h2v14H6zm3.5 7L19 19V5l-9.5 7z"/></svg>';
    prevBtn.addEventListener('click', (event) => {
      event.stopPropagation();
      app.playPrev();
    });

    const transport = document.createElement('div');
    transport.className = 'np-transport';
    playBtn.before(transport);
    transport.append(prevBtn, playBtn, nextBtn);

    const queueBtn = document.createElement('button');
    queueBtn.type = 'button';
    queueBtn.id = 'np-queue-btn';
    queueBtn.className = 'btn-icon np-queue-btn web-desktop-only';
    queueBtn.title = '재생 대기열 / 전체 화면';
    queueBtn.setAttribute('aria-label', '재생 대기열 열기');
    queueBtn.innerHTML = '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><line x1="8" y1="6" x2="21" y2="6"/><line x1="8" y1="12" x2="21" y2="12"/><line x1="8" y1="18" x2="17" y2="18"/><circle cx="4" cy="6" r="1" fill="currentColor"/><circle cx="4" cy="12" r="1" fill="currentColor"/><circle cx="4" cy="18" r="1" fill="currentColor"/></svg>';
    queueBtn.addEventListener('click', (event) => {
      event.stopPropagation();
      if (p.getState().currentTrack) app.showPlayer();
    });
    controls.append(queueBtn);

    const lcd = bar.querySelector('#np-expand-area');
    const prog = bar.querySelector('.np-progress');
    if (lcd && prog) lcd.append(prog);

    const syncIdlePlaceholder = (state) => {
      const title = bar.querySelector('#np-title');
      const artist = bar.querySelector('#np-artist');
      bar.classList.toggle('is-idle', !state.currentTrack);
      if (!state.currentTrack) {
        if (title) title.textContent = 'WavCloud';
        if (artist) artist.textContent = '재생할 곡을 선택하세요';
      }
    };
    p.subscribe(syncIdlePlaceholder);
    syncIdlePlaceholder(p.getState());
  }

  const search = document.querySelector('#search-input');
  search.setAttribute('aria-label', '곡, 아티스트, 앨범 검색');
  search.placeholder = '검색 · Ctrl+K';
  document.querySelector('#search-toggle-btn').title = '검색 (Ctrl+K)';
  for (const id of ['np-volume-slider', 'player-volume-slider']) {
    document.getElementById(id).setAttribute('aria-label', '음량');
  }
  for (const id of ['full-progress-bar']) {
    const barEl = document.getElementById(id);
    barEl.tabIndex = 0;
    barEl.setAttribute('role', 'slider');
    barEl.setAttribute('aria-label', '재생 위치');
    barEl.setAttribute('aria-valuemin', '0');
    barEl.addEventListener('keydown', event => {
      const state = p.getState();
      const value = event.key === 'Home' ? 0 : event.key === 'End' ? state.duration
        : event.key === 'ArrowLeft' ? state.currentTime - 5 : event.key === 'ArrowRight' ? state.currentTime + 5 : null;
      if (value === null || !state.duration) return;
      event.preventDefault();
      event.stopPropagation();
      p.seek(Math.max(0, Math.min(state.duration, value)));
    });
    p.subscribe(state => {
      barEl.setAttribute('aria-valuemax', String(state.duration || 0));
      barEl.setAttribute('aria-valuenow', String(Math.round(state.currentTime || 0)));
    });
  }
  const wide = window.matchMedia('(min-width: 900px)');
  // The PC layout keeps the real queue visible alongside the artwork and places search in the sidebar.
  const syncDesktopLayout = () => {
    app.playerView.queueAlwaysVisible = wide.matches;
    app.playerView.renderQueue();
    if (wide.matches) {
      brand.after(search);
    } else {
      const header = document.querySelector('.library-header');
      if (header) header.after(search);
    }
  };
  wide.addEventListener('change', syncDesktopLayout);
  syncDesktopLayout();
  let unmutedVolume = p.getState().volume || .5;
  window.addEventListener('keydown', event => {
    if (document.querySelector('dialog[open]')) return;
    const state = p.getState();
    const action = uiBrowserShortcut(event, state);
    if (!action) return;
    event.preventDefault();
    if (action === 'search') {
      app.hidePlayer();
      search.style.display = 'block';
      search.focus();
    } else if (action === 'toggle') state.isPlaying ? p.pause() : p.resume();
    else if (action === 'next') app.playNext();
    else if (action === 'previous') app.playPrev();
    else if (action === 'backward' || action === 'forward') p.seek(Math.max(0, Math.min(state.duration, state.currentTime + (action === 'forward' ? 5 : -5))));
    else if (action === 'mute') {
      if (state.volume > 0) { unmutedVolume = state.volume; p.setVolume(0); }
      else p.setVolume(unmutedVolume);
    }
  });
  const help = uiText('button', 'dropdown-item', '키보드 단축키');
  help.type = 'button';
  document.querySelector('#settings-dropdown').append(help);
  help.addEventListener('click', () => {
    const dialog = document.createElement('dialog');
    dialog.className = 'ui-sheet web-shortcut-dialog';
    dialog.setAttribute('aria-label', '키보드 단축키');
    dialog.innerHTML = '<div class="ui-sheet-heading"><h2>키보드 단축키</h2><button class="ui-close">닫기</button></div><dl><dt>검색</dt><dd>Ctrl+K</dd><dt>재생 / 일시정지</dt><dd>Space</dd><dt>5초 이동</dt><dd>← / →</dd><dt>다음 / 이전 곡</dt><dd>N / P</dd><dt>음소거</dt><dd>M</dd></dl>';
    document.body.append(dialog);
    dialog.querySelector('button').addEventListener('click', () => dialog.close());
    dialog.addEventListener('close', () => dialog.remove(), { once: true });
    dialog.showModal();
  });
}
