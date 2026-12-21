class LibraryView {
  constructor(e, t) {
    defineField(this, 'el');
    defineField(this, 'trackListEl');
    defineField(this, 'headerTitleEl');
    defineField(this, 'bottomNavEl');
    defineField(this, 'tracks', []);
    defineField(this, 'playlists', []);
    defineField(this, 'folders', []);
    defineField(
      this,
      'currentMenuTab',
      localStorage.getItem('cm_active_tab') === 'folders'
        ? 'tracks'
        : localStorage.getItem('cm_active_tab') || 'tracks',
    );
    defineField(this, 'activeDetailView', null);
    defineField(this, 'activeSubFolder', null);
    defineField(this, 'searchQuery', '');
    defineField(this, 'draggedIndex', null);
    defineField(this, 'prevMenuTab', '');
    defineField(this, 'prevDetailViewName', '');
    defineField(this, 'prevSubFolder', '');
    defineField(
      this,
      'artObserver',
      new IntersectionObserver(
        (e) => {
          e.forEach((t) => {
            if (t.isIntersecting) {
              const s = t.target,
                i = s.getAttribute('data-art-url');
              i &&
                ((s.style.backgroundImage = `url("${i}")`),
                (s.style.backgroundSize = 'cover'),
                (s.style.backgroundPosition = 'center'),
                (s.innerHTML = ''),
                s.removeAttribute('data-art-url'));
              this.artObserver.unobserve(s);
            }
          });
        },
        { rootMargin: '200px' },
      ),
    );
    var o, l, c, f;
    this.onPlayTrack = t;
    this.el = document.createElement('div');
    this.el.className = 'view library-view';
    this.el.innerHTML = `
      <div class="library-fixed-header">
        <div class="library-header">
          <div style="display: flex; align-items: center; gap: 10px; min-width: 0; flex: 1;">
            <button class="btn-icon" id="lib-back-btn" style="display: none;" title="뒤로가기">
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><polyline points="15 18 9 12 15 6"></polyline></svg>
              <span class="lib-back-label">보관함</span>
            </button>
            <h2 id="lib-header-title" style="white-space: nowrap; overflow: hidden; text-overflow: ellipsis; margin: 0;">보관함</h2>
          </div>
          <div style="display: flex; gap: 8px; align-items: center; flex-shrink: 0;" id="lib-action-area">
            <button class="btn-icon" id="search-toggle-btn" title="검색" style="display: none;">
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="11" cy="11" r="8"></circle><line x1="21" y1="21" x2="16.65" y2="16.65"></line></svg>
            </button>
            <button class="btn" id="create-playlist-btn" style="display: none;">+ 새로운 재생목록</button>
            <button class="btn-icon" id="quick-upload-btn" title="음악 업로드" aria-label="음악 업로드" style="display: flex; align-items: center; justify-content: center;">
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"></path><polyline points="17 8 12 3 7 8"></polyline><line x1="12" y1="3" x2="12" y2="15"></line></svg>
            </button>

            <div style="position: relative; display: flex; align-items: center;">
              <button class="btn-icon" id="settings-toggle-btn" title="더보기" aria-label="더보기" style="display: flex; align-items: center; justify-content: center;">
                <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor"><circle cx="5" cy="12" r="1.9"></circle><circle cx="12" cy="12" r="1.9"></circle><circle cx="19" cy="12" r="1.9"></circle></svg>
              </button>
              <div class="settings-dropdown glass" id="settings-dropdown" style="display: none;">
                <button class="dropdown-item" id="upload-menu-btn">음악 업로드</button>
                <button class="dropdown-item" id="scan-menu-btn">라이브러리 스캔</button>
                <button class="dropdown-item" id="logout-menu-btn" style="color: #ff453a;">로그아웃</button>
              </div>
            </div>
          </div>
        </div>
        <input type="text" id="search-input" placeholder="보관함에서 검색" class="glass" />
        <!-- Permanent View Mode Toggle Bar (No Emojis, Clean Text: 앨범 | 폴더) -->
        <div class="ui-view-mode-bar" id="lib-view-mode-bar">
          <div class="ui-view-mode-title" id="lib-view-mode-title">앨범 컬렉션</div>
          <div class="ui-segmented-control" id="lib-segmented-control">
            <button class="ui-segment-btn active" data-mode="albums">앨범</button>
            <button class="ui-segment-btn" data-mode="folders">폴더</button>
          </div>
        </div>
      </div>

      <!-- Isolated Scrolling Area -->
      <div class="library-scroll-container" id="lib-scroll-container">
        <div class="track-list" id="track-list"></div>
      </div>

      <!-- Bottom Navigation Bar -->
      <div class="bottom-nav" id="lib-bottom-nav">
        <button class="nav-btn active" data-tab="tracks">
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M9 18V5l12-2v13"></path><circle cx="6" cy="18" r="3"></circle><circle cx="18" cy="16" r="3"></circle></svg>
          <span>보관함</span>
        </button>
        <button class="nav-btn" data-tab="playlists">
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><line x1="8" y1="6" x2="21" y2="6"></line><line x1="8" y1="12" x2="21" y2="12"></line><line x1="8" y1="18" x2="21" y2="18"></line><line x1="3" y1="6" x2="3.01" y2="6"></line><line x1="3" y1="12" x2="3.01" y2="12"></line><line x1="3" y1="18" x2="3.01" y2="18"></line></svg>
          <span>재생목록</span>
        </button>
        <button class="nav-btn" data-tab="offline">
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"></path><polyline points="7 10 12 15 17 10"></polyline><line x1="12" y1="15" x2="12" y2="3"></line></svg>
          <span>저장됨</span>
        </button>
      </div>
    `;
    this.trackListEl = this.el.querySelector('#track-list');
    this.headerTitleEl = this.el.querySelector('#lib-header-title');
    this.bottomNavEl = this.el.querySelector('#lib-bottom-nav');
    this.bottomNavEl.querySelectorAll('.nav-btn').forEach((d) => {
      d.getAttribute('data-tab') === this.currentMenuTab
        ? d.classList.add('active')
        : d.classList.remove('active');
    });
    e.appendChild(this.el);
    const s = this.el.querySelector('#search-input'),
      i = this.el.querySelector('#search-toggle-btn');
    i == null ||
      i.addEventListener('click', () => {
        s.style.display === 'none'
          ? ((s.style.display = 'block'), s.focus())
          : ((s.style.display = 'none'), (s.value = ''), (this.searchQuery = ''), this.render());
      });
    s == null ||
      s.addEventListener('input', (d) => {
        ((this.searchQuery = d.target.value.toLowerCase()), this.render());
      });
    const r = this.el.querySelector('#settings-toggle-btn'),
      a = this.el.querySelector('#settings-dropdown');
    r == null ||
      r.addEventListener('click', (d) => {
        (d.stopPropagation(), (a.style.display = a.style.display === 'none' ? 'block' : 'none'));
      });
    window.addEventListener('click', () => {
      a && (a.style.display = 'none');
    });
    (o = this.el.querySelector('#upload-menu-btn')) == null ||
      o.addEventListener('click', (d) => {
        (d.stopPropagation(), (a.style.display = 'none'), this.showUploadModal());
      });
    const quickUpload = this.el.querySelector('#quick-upload-btn');
    quickUpload == null ||
      quickUpload.addEventListener('click', (d) => {
        (d.stopPropagation(), a && (a.style.display = 'none'), this.showUploadModal());
      });
    const n = this.el.querySelector('#scan-menu-btn');
    n == null ||
      n.addEventListener('click', async (d) => {
        (d.stopPropagation(), (a.style.display = 'none'), this.startLibraryScan());
      });
    (l = this.el.querySelector('#logout-menu-btn')) == null ||
      l.addEventListener('click', (d) => {
        (d.stopPropagation(), w.logout(), window.location.reload());
      });
    (c = this.el.querySelector('#create-playlist-btn')) == null ||
      c.addEventListener('click', () => {
        this.promptCreatePlaylist();
      });
    (f = this.el.querySelector('#lib-back-btn')) == null ||
      f.addEventListener('click', () => {
        this.activeSubFolder
          ? ((this.activeSubFolder = null),
            history.pushState(
              {
                view: 'library-detail',
                tab: this.currentMenuTab,
                detail: this.activeDetailView,
                subFolder: null,
              },
              '',
            ),
            this.render())
          : this.activeDetailView &&
            ((this.activeDetailView = null),
            history.pushState({ view: 'library', tab: this.currentMenuTab }, ''),
            this.render());
      });
    this.bottomNavEl.querySelectorAll('.nav-btn').forEach((d) => {
      d.addEventListener('click', () => {
        ((this.currentMenuTab = d.getAttribute('data-tab')),
          localStorage.setItem('cm_active_tab', this.currentMenuTab),
          this.bottomNavEl
            .querySelectorAll('.nav-btn')
            .forEach((g) => g.classList.remove('active')),
          d.classList.add('active'),
          (this.activeDetailView = null),
          (this.activeSubFolder = null),
          history.replaceState({ view: 'library', tab: this.currentMenuTab }, ''),
          this.render());
      });
    });
    this.loadPlaylists();
    window.addEventListener('offline:downloaded', () => this.render());
    window.addEventListener('offline:removed', () => this.render());
  }
  observeArtworks(e) {
    e.querySelectorAll('.track-art[data-art-url]').forEach((t) => this.artObserver.observe(t));
  }
  scrollToTop() {
    const e = this.el.querySelector('#lib-scroll-container');
    e && (e.scrollTop = 0);
  }
  updateDragAutoScroll(clientY) {
    if (!Number.isFinite(clientY)) return;
    this._dragScrollY = clientY;
    if (this._dragScrollRaf) return;
    const step = () => {
      this._dragScrollRaf = 0;
      const scroller = this.el.querySelector('#lib-scroll-container');
      if (!scroller || !Number.isFinite(this._dragScrollY)) return;
      const rect = scroller.getBoundingClientRect();
      if (!rect || rect.height <= 0) return;
      const edge = Math.min(88, Math.max(48, rect.height * 0.14));
      let delta = 0;
      if (this._dragScrollY < rect.top + edge) {
        const ratio = Math.min(1, Math.max(0.15, (rect.top + edge - this._dragScrollY) / edge));
        delta = -Math.ceil(ratio * 18);
      } else if (this._dragScrollY > rect.bottom - edge) {
        const ratio = Math.min(1, Math.max(0.15, (this._dragScrollY - (rect.bottom - edge)) / edge));
        delta = Math.ceil(ratio * 18);
      }
      if (delta !== 0) {
        const before = scroller.scrollTop;
        scroller.scrollTop += delta;
        if (scroller.scrollTop !== before) {
          this._dragScrollRaf = requestAnimationFrame(step);
        }
      }
    };
    this._dragScrollRaf = requestAnimationFrame(step);
  }
  stopDragAutoScroll() {
    this._dragScrollY = null;
    if (this._dragScrollRaf) {
      cancelAnimationFrame(this._dragScrollRaf);
      this._dragScrollRaf = 0;
    }
  }
  show() {
    this.el.classList.add('active');
    this.loadTracks();
    uiResumeLibraryScan(this);
  }
  hide() {
    this.el.classList.remove('active');
  }
  closeDetailView(e) {
    this.activeDetailView = null;
    this.activeSubFolder = null;
    e && e.tab && (this.currentMenuTab = e.tab);
    localStorage.setItem('cm_active_tab', this.currentMenuTab);
    this.bottomNavEl.querySelectorAll('.nav-btn').forEach((t) => {
      t.getAttribute('data-tab') === this.currentMenuTab
        ? t.classList.add('active')
        : t.classList.remove('active');
    });
    this.render();
  }
  restoreDetailState(e) {
    this.currentMenuTab = e.tab || 'tracks';
    localStorage.setItem('cm_active_tab', this.currentMenuTab);
    this.activeDetailView = e.detail || null;
    this.activeSubFolder = e.subFolder || null;
    this.bottomNavEl.querySelectorAll('.nav-btn').forEach((t) => {
      t.getAttribute('data-tab') === this.currentMenuTab
        ? t.classList.add('active')
        : t.classList.remove('active');
    });
    this.render();
  }
  loadPlaylists() {
    this.playlists = uiLoadPlaylists();
  }
  savePlaylists() {
    localStorage.setItem('cm_playlists', JSON.stringify(this.playlists));
  }
  promptCreatePlaylist(trackId) {
    return uiCreatePlaylist(this, trackId);
  }
  confirmDeletePlaylist(playlist) {
    return uiDeletePlaylist(this, playlist);
  }
  startLibraryScan() {
    return uiStartLibraryScan(this);
  }
  async loadTracks() {
    return uiLoadTracks(this);
  }
  getTrackLocation(e) {
    let t = '',
      s = '';
    const i = e.filePath.split(/[/\\]/);
    let r = i.indexOf('음악 앨범');
    return (
      r === -1 && (r = i.indexOf('music')),
      r !== -1
        ? (i.length > r + 1 && (t = i[r + 1]),
          i.length > r + 2 && r + 2 < i.length - 1 && (s = i[r + 2]))
        : i.length > 2
          ? ((t = i[i.length - 3]), (s = i[i.length - 2]))
          : i.length > 1 && (t = i[i.length - 2]),
      { category: t, album: s }
    );
  }
  sortBySavedOrder(storageKey, items, getName = (item) => item) {
    const compare = (a, b) =>
      String(getName(a)).localeCompare(String(getName(b)), 'ko', {
        numeric: true,
        sensitivity: 'base',
      });
    let saved = null;
    try {
      const raw = localStorage.getItem(storageKey);
      saved = raw ? JSON.parse(raw) : null;
    } catch {
      saved = null;
    }
    if (!Array.isArray(saved) || !saved.length) return items.sort(compare);
    return items.sort((a, b) => {
      const ia = saved.indexOf(getName(a));
      const ib = saved.indexOf(getName(b));
      if (ia !== -1 && ib !== -1) return ia - ib;
      if (ia !== -1) return -1;
      if (ib !== -1) return 1;
      return compare(a, b);
    });
  }
  sortByFolderOrder(items, getName = (item) => item) {
    return this.sortBySavedOrder('cm_folder_order', items, getName);
  }
  reorderAlbums(category, albumNames, fromIndex, toIndex) {
    const list = [...albumNames];
    if (
      fromIndex === toIndex ||
      fromIndex < 0 ||
      toIndex < 0 ||
      fromIndex >= list.length ||
      toIndex >= list.length
    )
      return;
    const [moved] = list.splice(fromIndex, 1);
    if (!moved) return;
    list.splice(toIndex, 0, moved);
    localStorage.setItem(`cm_album_order_${category}`, JSON.stringify(list));
    this.lastMovedAlbumKey = `${category}///${moved}`;
    this.render();
  }
  reorderCategories(categoryNames, fromIndex, toIndex) {
    const list = [...categoryNames];
    if (
      fromIndex === toIndex ||
      fromIndex < 0 ||
      toIndex < 0 ||
      fromIndex >= list.length ||
      toIndex >= list.length
    )
      return;
    const [moved] = list.splice(fromIndex, 1);
    if (!moved) return;
    list.splice(toIndex, 0, moved);
    localStorage.setItem('cm_folder_order', JSON.stringify(list));
    this.folders = list;
    this.lastMovedCategory = moved;
    this.render();
  }
  extractFolders() {
    const e = new Set();
    this.tracks.forEach((i) => {
      const { category: r } = this.getTrackLocation(i);
      r && e.add(r);
    });
    this.folders = this.sortByFolderOrder(Array.from(e));
  }
  render() {
    this.trackRenderVersion = (this.trackRenderVersion || 0) + 1;
    if (!this.searchConfigured) {
      const search = this.el.querySelector('#search-input');
      search.type = 'search';
      search.placeholder = '보관함에서 검색';
      search.setAttribute('aria-label', '곡, 아티스트, 앨범 검색');
      search.style.maxWidth = 'none';
      this.searchConfigured = true;
    }
    const isDetail = !!this.activeDetailView;
    this.el.classList.toggle('is-detail-view', isDetail);
    const isSearch = !!this.searchQuery;
    const isLibTab = this.currentMenuTab === 'tracks' || this.currentMenuTab === 'folders';
    if (this.currentMenuTab === 'folders') this.currentMenuTab = 'tracks';

    // State change check for scroll reset
    const detailKey = this.activeDetailView
      ? `${this.activeDetailView.type}:${this.activeDetailView.name}`
      : '';
    const subKey = this.activeSubFolder || '';
    if (
      this.currentMenuTab !== this.prevMenuTab ||
      detailKey !== this.prevDetailViewName ||
      subKey !== this.prevSubFolder
    ) {
      this.prevMenuTab = this.currentMenuTab;
      this.prevDetailViewName = detailKey;
      this.prevSubFolder = subKey;
      this.scrollToTop();
    }

    const backBtn = this.el.querySelector('#lib-back-btn');
    const backLabel = this.el.querySelector('.lib-back-label');
    const plBtn = this.el.querySelector('#create-playlist-btn');
    const quickUploadBtn = this.el.querySelector('#quick-upload-btn');

    // Setup modeBar elements if not cached
    if (!this.modeBarEl) {
      this.modeBarEl = this.el.querySelector('#lib-view-mode-bar');
      this.modeTitleEl = this.el.querySelector('#lib-view-mode-title');
      const segBtns = this.el.querySelectorAll('#lib-segmented-control .ui-segment-btn');
      segBtns.forEach((btn) => {
        btn.addEventListener('click', () => {
          const mode = btn.getAttribute('data-mode');
          this.libraryViewMode = mode;
          localStorage.setItem('cm_lib_view_mode', mode);
          this.activeDetailView = null;
          this.activeSubFolder = null;
          this.scrollToTop();
          this.render();
        });
      });
    }

    // Active View Mode: 'albums' (default) or 'folders'
    const savedMode = localStorage.getItem('cm_lib_view_mode');
    this.libraryViewMode = savedMode === 'folders' ? 'folders' : 'albums';

    // Toggle View Mode Bar (Visible only in top-level library tab when not searching)
    if (this.modeBarEl) {
      if (isLibTab && !isDetail && !isSearch) {
        this.modeBarEl.style.display = 'flex';
        if (this.modeTitleEl) {
          this.modeTitleEl.textContent =
            this.libraryViewMode === 'folders' ? '폴더 탐색' : '앨범 컬렉션';
        }
        const segBtns = this.el.querySelectorAll('#lib-segmented-control .ui-segment-btn');
        segBtns.forEach((b) => {
          b.classList.toggle('active', b.getAttribute('data-mode') === this.libraryViewMode);
        });
      } else {
        this.modeBarEl.style.display = 'none';
      }
    }

    // Render view content
    if (isDetail) {
      if (backBtn) backBtn.style.display = 'inline-flex';
      if (backLabel) {
        backLabel.textContent =
          this.currentMenuTab === 'playlists'
            ? '재생목록'
            : this.activeSubFolder
              ? this.activeDetailView.name
              : '보관함';
      }
      if (plBtn) plBtn.style.display = 'none';
      if (quickUploadBtn) quickUploadBtn.style.display = 'flex';
      this.headerTitleEl.textContent = this.activeSubFolder
        ? this.activeSubFolder
        : this.activeDetailView.name;
      this.renderDetailViewTracks();
    } else {
      if (backBtn) backBtn.style.display = 'none';
      if (this.currentMenuTab === 'playlists') {
        this.headerTitleEl.textContent = '재생목록';
        if (plBtn) plBtn.style.display = 'inline-flex';
        if (quickUploadBtn) quickUploadBtn.style.display = 'none';
        this.renderPlaylistsGrid();
      } else if (this.currentMenuTab === 'offline') {
        this.headerTitleEl.textContent = '저장됨';
        if (plBtn) plBtn.style.display = 'none';
        if (quickUploadBtn) quickUploadBtn.style.display = 'none';
        this.renderOfflineList();
      } else {
        // Main Library Tab ("tracks")
        this.headerTitleEl.textContent = '보관함';
        if (plBtn) plBtn.style.display = 'none';
        if (quickUploadBtn) quickUploadBtn.style.display = 'flex';
        this.renderAllTracksList();
      }
    }
  }
  renderPlaylistsGrid() {
    if (((this.trackListEl.innerHTML = ''), this.playlists.length === 0)) {
      this.trackListEl.innerHTML = `
        <div class="ui-empty-library">
          <svg width="44" height="44" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" style="margin: 0 auto 14px; display: block; opacity: 0.45;"><line x1="8" y1="6" x2="21" y2="6"></line><line x1="8" y1="12" x2="21" y2="12"></line><line x1="8" y1="18" x2="21" y2="18"></line><line x1="3" y1="6" x2="3.01" y2="6"></line><line x1="3" y1="12" x2="3.01" y2="12"></line><line x1="3" y1="18" x2="3.01" y2="18"></line></svg>
          <p style="margin: 0; font-size: 14px;">생성된 재생목록이 없습니다.</p>
        </div>
      `;
      return;
    }
    const e = document.createElement('div');
    e.className = 'ui-playlist-list';
    this.playlists.forEach((t, idx) => {
      var n;
      const grads = [
        'linear-gradient(135deg, #0a84ff, #1d4ed8)',
        'linear-gradient(135deg, #0ea5e9, #0284c7)',
        'linear-gradient(135deg, #38bdf8, #2563eb)',
      ];
      const i = t.trackIds
          .map((o) => this.tracks.find((l) => l.id === o))
          .filter((o) => !!o)
          .find((o) => o.hasArtwork),
        r = i
          ? `<div class="ui-playlist-thumb" data-art-url="${uiEscapeHtml(w.getArtworkUrl(i.id))}" style="background: ${grads[idx % grads.length]};"></div>`
          : `<div class="ui-playlist-thumb" style="background: ${grads[idx % grads.length]};">
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="rgba(255,255,255,0.85)" stroke-width="1.9"><line x1="8" y1="6" x2="21" y2="6"></line><line x1="8" y1="12" x2="21" y2="12"></line><line x1="8" y1="18" x2="21" y2="18"></line><line x1="3" y1="6" x2="3.01" y2="6"></line><line x1="3" y1="12" x2="3.01" y2="12"></line><line x1="3" y1="18" x2="3.01" y2="18"></line></svg>
          </div>`,
        a = document.createElement('div');
      ((a.className = 'ui-playlist-row'),
        (a.innerHTML = `
        ${r}
        <div class="track-info">
          <div class="track-title">${uiEscapeHtml(t.name)}</div>
          <div class="track-artist">${t.trackIds.length}곡</div>
        </div>
        <div class="ui-playlist-row-actions">
          <button class="btn-icon delete-playlist-btn" title="재생목록 삭제" aria-label="재생목록 삭제">
            <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9"><polyline points="3 6 5 6 21 6"></polyline><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"></path></svg>
          </button>
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" style="color: rgba(235,235,245,0.34);"><polyline points="9 18 15 12 9 6"></polyline></svg>
        </div>
      `),
        (n = a.querySelector('.delete-playlist-btn')) == null ||
          n.addEventListener('click', (o) => {
            (o.stopPropagation(), this.confirmDeletePlaylist(t));
          }),
        a.addEventListener('click', () => {
          ((this.activeDetailView = { type: 'playlist', name: t.name }),
            history.pushState(
              {
                view: 'library-detail',
                tab: this.currentMenuTab,
                detail: this.activeDetailView,
                subFolder: null,
              },
              '',
            ),
            this.render());
        }),
        e.appendChild(a));
    });
    this.trackListEl.appendChild(e);
    this.observeArtworks(this.trackListEl);
  }
  renderFoldersGrid() {
    this.trackListEl.replaceChildren();
    if (!this.folders || this.folders.length === 0) {
      this.trackListEl.innerHTML =
        '<div style="text-align:center; padding: 60px 20px; color: var(--text-secondary);">감지된 폴더가 없습니다.</div>';
      return;
    }
    const heading = uiText('div', 'ui-collection-heading', '');
    heading.append(uiText('h2', '', '폴더'), uiText('span', '', `${this.folders.length}개의 폴더`));
    this.trackListEl.append(heading);
    const container = uiText('div', 'ui-folder-list', '');
    const folderNames = [...this.folders];
    let draggedFolderIndex = null;
    const clearFolderDragClasses = () => {
      container
        .querySelectorAll('.ui-folder-card.drag-over,.ui-folder-card.drag-over-after')
        .forEach((el) => el.classList.remove('drag-over', 'drag-over-after'));
    };
    folderNames.forEach((folderName, index) => {
      const folderTracks = this.tracks.filter((t) =>
        t.filePath.split(/[/\\]/).includes(folderName),
      );
      const count = folderTracks.length;
      const item = uiText('div', 'ui-folder-card', '');
      item.setAttribute('role', 'button');
      item.tabIndex = 0;
      item.setAttribute('draggable', 'true');
      item.dataset.category = folderName;
      let suppressClick = false;
      if (this.lastMovedCategory === folderName) {
        this.lastMovedCategory = null;
        item.classList.add('ui-track-moved');
        setTimeout(() => item.classList.remove('ui-track-moved'), 700);
      }
      const handle = uiText('span', 'ui-folder-drag-handle', '');
      handle.setAttribute('aria-label', `${folderName} 순서 변경`);
      handle.title = '드래그해서 순서 변경';
      handle.innerHTML =
        '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><line x1="5" y1="9" x2="19" y2="9"></line><line x1="5" y1="15" x2="19" y2="15"></line></svg>';
      let touchDrag = null;
      handle.addEventListener('click', (event) => event.stopPropagation());
      handle.addEventListener('pointerdown', (event) => {
        if (event.pointerType === 'mouse') return;
        event.preventDefault();
        event.stopPropagation();
        touchDrag = { pointerId: event.pointerId, from: index, to: index };
        handle.setPointerCapture?.(event.pointerId);
        item.classList.add('dragging');
      });
      handle.addEventListener('pointermove', (event) => {
        if (!touchDrag || touchDrag.pointerId !== event.pointerId) return;
        event.preventDefault();
        this.updateDragAutoScroll(event.clientY);
        const over = document
          .elementFromPoint(event.clientX, event.clientY)
          ?.closest('.ui-folder-card[data-category]');
        if (!over || over.parentElement !== container) return;
        clearFolderDragClasses();
        const toIndex = [...container.querySelectorAll('.ui-folder-card[data-category]')].indexOf(
          over,
        );
        if (toIndex !== touchDrag.from && toIndex >= 0) {
          over.classList.add(toIndex > touchDrag.from ? 'drag-over-after' : 'drag-over');
        }
        touchDrag.to = toIndex;
      });
      const finishTouchDrag = (event, commit) => {
        if (!touchDrag || touchDrag.pointerId !== event.pointerId) return;
        event.preventDefault();
        event.stopPropagation();
        const { from, to } = touchDrag;
        touchDrag = null;
        this.stopDragAutoScroll();
        item.classList.remove('dragging');
        clearFolderDragClasses();
        if (commit && from !== to && to >= 0) {
          suppressClick = true;
          this.reorderCategories(folderNames, from, to);
        }
      };
      handle.addEventListener('pointerup', (event) => finishTouchDrag(event, true));
      handle.addEventListener('pointercancel', (event) => finishTouchDrag(event, false));
      const folderIcon = uiText('div', 'ui-folder-icon', '');
      folderIcon.innerHTML =
        '<svg width="23" height="23" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M22 19a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h5l2 3h9a2 2 0 0 1 2 2z"></path></svg>';
      const info = uiText('div', 'ui-folder-info', '');
      info.append(uiText('strong', '', folderName), uiText('span', '', `${count}곡`));
      const arrow = uiText('div', 'ui-folder-arrow', '');
      arrow.innerHTML =
        '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="9 18 15 12 9 6"></polyline></svg>';
      item.append(handle, folderIcon, info, arrow);
      item.addEventListener('dragstart', (event) => {
        draggedFolderIndex = index;
        item.classList.add('dragging');
        if (event.dataTransfer) {
          event.dataTransfer.effectAllowed = 'move';
          event.dataTransfer.setData('text/plain', folderName);
        }
      });
      item.addEventListener('dragend', () => {
        draggedFolderIndex = null;
        this.stopDragAutoScroll();
        item.classList.remove('dragging');
        clearFolderDragClasses();
      });
      item.addEventListener('dragover', (event) => {
        if (draggedFolderIndex === null) return;
        event.preventDefault();
        this.updateDragAutoScroll(event.clientY);
        clearFolderDragClasses();
        if (index !== draggedFolderIndex) {
          item.classList.add(index > draggedFolderIndex ? 'drag-over-after' : 'drag-over');
        }
      });
      item.addEventListener('dragleave', () => {
        item.classList.remove('drag-over', 'drag-over-after');
      });
      item.addEventListener('drop', (event) => {
        event.preventDefault();
        clearFolderDragClasses();
        const from =
          draggedFolderIndex !== null
            ? draggedFolderIndex
            : folderNames.indexOf(event.dataTransfer?.getData('text/plain') || '');
        if (from !== -1 && from !== index) {
          this.reorderCategories(folderNames, from, index);
        }
      });
      const openFolder = () => {
        if (suppressClick) {
          suppressClick = false;
          return;
        }
        this.activeDetailView = { type: 'folder', name: folderName };
        history.pushState(
          {
            view: 'library-detail',
            tab: this.currentMenuTab,
            detail: this.activeDetailView,
            subFolder: null,
          },
          '',
        );
        this.render();
      };
      item.addEventListener('click', openFolder);
      item.addEventListener('keydown', (event) => {
        if (event.key === 'Enter' || event.key === ' ') {
          event.preventDefault();
          openFolder();
        }
      });
      container.appendChild(item);
    });
    this.trackListEl.appendChild(container);
  }
  renderAllTracksList() {
    this.trackListEl.replaceChildren();

    // Search Results
    if (this.searchQuery) {
      const q = this.searchQuery.toLowerCase();
      const filtered = this.tracks.filter(
        (t) =>
          (t.title && t.title.toLowerCase().includes(q)) ||
          (t.artist && t.artist.toLowerCase().includes(q)) ||
          (t.album && t.album.toLowerCase().includes(q)),
      );
      if (filtered.length === 0) {
        this.trackListEl.innerHTML =
          '<div style="text-align:center; padding: 60px 20px; color: var(--text-secondary);">검색 결과가 없습니다.</div>';
        return;
      }
      this.trackListEl.appendChild(this.createDetailActionBar(filtered));
      const list = uiText('div', 'track-list', '');
      this.trackListEl.appendChild(list);
      this.renderTrackItemsList(filtered, list);
      return;
    }

    // Loading state (Clean spinner, NEVER flash raw flat tracks)
    if (this.tracks.length === 0) {
      if (this.libraryLoaded) {
        const empty = uiText('div', 'ui-empty-library');
        empty.append(
          uiText('p', 'ui-sheet-description', '아직 등록된 곡이 없습니다.'),
          uiButton('음악 업로드', 'ui-action-primary', () => this.showUploadModal()),
        );
        this.trackListEl.append(empty);
        return;
      }
      this.trackListEl.innerHTML = `
      <div style="text-align:center; padding: 60px 20px; color: var(--text-secondary);">
        <svg class="spinner" width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" style="margin-bottom: 12px;">
          <circle cx="12" cy="12" r="10" stroke="rgba(255,255,255,0.1)"></circle>
          <path d="M12 2a10 10 0 0 1 10 10" stroke="#0a84ff"></path>
        </svg>
        <p style="margin: 0; font-size: 0.9rem;">라이브러리를 불러오는 중...</p>
      </div>`;
      return;
    }

    // View modes: 'folders' or 'albums' (default)
    if (this.libraryViewMode === 'folders') {
      this.renderFoldersGrid();
    } else {
      this.renderAlbumsGrid();
    }
  }
  renderDetailViewTracks() {
    if (this.activeDetailView?.type === 'folder' && this.activeSubFolder) {
      const category = this.activeDetailView.name;
      const tracks = uiApplySavedTrackOrder(
        this,
        this.tracks.filter((track) => {
          const location = this.getTrackLocation(track);
          return location.category === category && location.album === this.activeSubFolder;
        }),
      );

      this.trackListEl.replaceChildren();
      if (!tracks.length) {
        this.trackListEl.append(uiText('p', 'ui-empty', '이 폴더에는 재생할 곡이 없습니다.'));
        return;
      }

      const sourceCover = tracks.find((track) => track.hasArtwork) || tracks[0];
      const cover = sourceCover ? { ...sourceCover, album: this.activeSubFolder } : sourceCover;
      const mins = Math.round(tracks.reduce((sum, track) => sum + (track.duration || 0), 0) / 60);
      const hero = uiText('section', 'ui-album-hero', '');
      const info = uiText('div', 'ui-album-info', '');
      info.append(
        uiText('h1', '', this.activeSubFolder),
        uiText('p', 'ui-album-artist', tracks[0]?.artist || '아티스트 미상'),
        uiText('p', 'ui-muted', `${category} · ${tracks.length}곡`),
      );
      const playBtn = uiButton('', 'ui-primary', () => {
        p.setShuffle(false);
        this.onPlayTrack(tracks[0], tracks);
      });
      playBtn.innerHTML = '<svg width="17" height="17" viewBox="0 0 24 24" fill="currentColor"><path d="M8 5.14v14l11-7-11-7z"/></svg><span>재생</span>';
      const shuffleBtn = uiButton('', 'ui-secondary', () => {
        const pick = tracks[Math.floor(Math.random() * tracks.length)];
        p.setShuffle(true);
        this.onPlayTrack(pick, tracks);
      });
      shuffleBtn.innerHTML = '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><polyline points="16 3 21 3 21 8"/><line x1="4" y1="20" x2="21" y2="3"/><polyline points="21 16 21 21 16 21"/><line x1="15" y1="15" x2="21" y2="21"/><line x1="4" y1="4" x2="9" y2="9"/></svg><span>셔플</span>';
      const actions = uiText('div', 'ui-album-actions', '');
      actions.append(playBtn, shuffleBtn);
      info.append(actions);
      hero.append(uiCover(cover, 'ui-hero-cover'), info);
      this.trackListEl.append(hero);

      const list = uiText('div', 'ui-album-tracks', '');
      this.trackListEl.append(list);
      this.renderTrackItemsList(tracks, list);
      this.trackListEl.append(uiText('div', 'ui-album-footer', `${tracks.length}곡 · 약 ${mins}분 · 폴더: ${category} / ${this.activeSubFolder}`));
      requestAnimationFrame(() => this.scrollToTop());
      return;
    }

    if (this.activeDetailView?.type !== 'album') {
      return this.renderFolderPlaylistDetail();
    }

    let targetAlbum = null;
    const catData = this.categoryAlbumMap();
    for (const { albums } of catData) {
      const found = albums.find((a) => a.key === this.activeDetailView.key);
      if (found) {
        targetAlbum = found;
        break;
      }
    }

    this.trackListEl.replaceChildren();
    if (!targetAlbum) {
      this.trackListEl.append(uiText('p', 'ui-empty', '앨범을 찾을 수 없습니다.'));
      return;
    }

    // NOTE: Redundant '← 앨범 목록으로' chip button removed as requested by user!
    // Back navigation is handled by top-left #lib-back-btn.

    const tracks = uiApplySavedTrackOrder(this, targetAlbum.tracks);
    const sourceCover = tracks.find((t) => t.hasArtwork) || tracks[0];
    const cover = sourceCover ? { ...sourceCover, album: targetAlbum.title } : sourceCover;
    const mins = Math.round(tracks.reduce((sum, t) => sum + (t.duration || 0), 0) / 60);

    const hero = uiText('section', 'ui-album-hero', '');
    const info = uiText('div', 'ui-album-info', '');
    info.append(
      uiText('h1', '', targetAlbum.title),
      uiText('p', 'ui-album-artist', tracks[0]?.artist || '아티스트 미상'),
      uiText('p', 'ui-muted', `${targetAlbum.category || '앨범'} · ${tracks.length}곡`),
    );

    const playBtn = uiButton('', 'ui-primary', () => {
      p.setShuffle(false);
      this.onPlayTrack(tracks[0], tracks);
    });
    playBtn.innerHTML = '<svg width="17" height="17" viewBox="0 0 24 24" fill="currentColor"><path d="M8 5.14v14l11-7-11-7z"/></svg><span>재생</span>';
    const shuffleBtn = uiButton('', 'ui-secondary', () => {
      const pick = tracks[Math.floor(Math.random() * tracks.length)];
      p.setShuffle(true);
      this.onPlayTrack(pick, tracks);
    });
    shuffleBtn.innerHTML = '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><polyline points="16 3 21 3 21 8"/><line x1="4" y1="20" x2="21" y2="3"/><polyline points="21 16 21 21 16 21"/><line x1="15" y1="15" x2="21" y2="21"/><line x1="4" y1="4" x2="9" y2="9"/></svg><span>셔플</span>';
    const actions = uiText('div', 'ui-album-actions', '');
    actions.append(playBtn, shuffleBtn);
    info.append(actions);
    hero.append(uiCover(cover, 'ui-hero-cover'), info);
    this.trackListEl.append(hero);

    const list = uiText('div', 'ui-album-tracks', '');
    this.trackListEl.append(list);
    this.renderTrackItemsList(tracks, list);
    this.trackListEl.append(uiText('div', 'ui-album-footer', `${tracks.length}곡 · 약 ${mins}분 · 폴더: ${targetAlbum.category || '기타'} / ${targetAlbum.title}`));
  }
  createDetailActionBar(e) {
    var s, i;
    const t = document.createElement('div');
    return (
      (t.className = 'ui-album-actions ui-list-actions'),
      (t.innerHTML = `
      <button class="ui-primary" id="act-play-all">
        <svg width="17" height="17" viewBox="0 0 24 24" fill="currentColor"><path d="M8 5.14v14l11-7-11-7z"/></svg>
        <span>재생</span>
      </button>
      <button class="ui-secondary" id="act-shuffle-all">
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><polyline points="16 3 21 3 21 8"/><line x1="4" y1="20" x2="21" y2="3"/><polyline points="21 16 21 21 16 21"/><line x1="15" y1="15" x2="21" y2="21"/><line x1="4" y1="4" x2="9" y2="9"/></svg>
        <span>셔플</span>
      </button>
    `),
      (s = t.querySelector('#act-play-all')) == null ||
        s.addEventListener('click', () => {
          e.length !== 0 && (p.setShuffle(false), this.onPlayTrack(e[0], e));
        }),
      (i = t.querySelector('#act-shuffle-all')) == null ||
        i.addEventListener('click', () => {
          if (e.length !== 0) {
            const pick = e[Math.floor(Math.random() * e.length)];
            p.setShuffle(true);
            this.onPlayTrack(pick, e);
          }
        }),
      t
    );
  }
  async renderTrackItemsList(tracks, target) {
    if (this.searchQuery) {
      tracks = tracks.filter(track => uiTrackMatchesSearch(track, this.searchQuery));
      if (!tracks.length) {
        (target || this.trackListEl).replaceChildren(uiText('p', 'ui-empty', '검색 결과가 없습니다.'));
        return;
      }
    }
    if ((await this.renderTrackRows(tracks, target)) === false) return;
    const list = target || this.trackListEl;
    const isReorderableDetail =
      !!uiTrackOrderContext(this) && !this.searchQuery && this.currentMenuTab !== 'offline';
    list.classList.add('ui-track-list');
    list.classList.toggle('ui-restored-album-list', isReorderableDetail);
    list.querySelectorAll('.track-item[data-id]').forEach((row, index) => {
      if (this.searchQuery || this.currentMenuTab === 'offline')
        row.setAttribute('draggable', 'false');
      if (row.querySelector('.ui-more')) return;
      const drag = row.querySelector('.drag-handle');
      if (drag) {
        drag.replaceChildren();
        drag.classList.add('ui-track-number');
        drag.innerHTML = `<span class="ui-track-idx">${index + 1}</span><span class="ui-eq-bars" aria-hidden="true"><i></i><i></i><i></i></span>`;
        drag.setAttribute(
          'aria-label',
          `${index + 1}번 곡${isReorderableDetail || (this.activeDetailView?.type === 'playlist' && !this.searchQuery) ? ' 순서 변경' : ''}`,
        );
        drag.addEventListener('click', (event) => event.stopPropagation());

        if (isReorderableDetail) {
          let touchDrag = null;
          drag.addEventListener('pointerdown', (event) => {
            if (event.pointerType === 'mouse') return;
            event.preventDefault();
            event.stopPropagation();
            touchDrag = { pointerId: event.pointerId, from: index, to: index };
            drag.setPointerCapture?.(event.pointerId);
            row.classList.add('dragging');
          });
          drag.addEventListener('pointermove', (event) => {
            if (!touchDrag || touchDrag.pointerId !== event.pointerId) return;
            event.preventDefault();
            this.updateDragAutoScroll(event.clientY);
            const over = document
              .elementFromPoint(event.clientX, event.clientY)
              ?.closest('.track-item[data-id]');
            if (!over || over.parentElement !== row.parentElement) return;
            list
              .querySelectorAll('.track-item.drag-over,.track-item.drag-over-after')
              .forEach((item) => item.classList.remove('drag-over', 'drag-over-after'));
            const toIndex = [...list.querySelectorAll('.track-item[data-id]')].indexOf(over);
            if (toIndex !== touchDrag.from && toIndex >= 0) {
              over.classList.add(toIndex > touchDrag.from ? 'drag-over-after' : 'drag-over');
            }
            touchDrag.to = toIndex;
          });
          const finishTouchDrag = (event, commit) => {
            if (!touchDrag || touchDrag.pointerId !== event.pointerId) return;
            event.preventDefault();
            event.stopPropagation();
            const { from, to } = touchDrag;
            touchDrag = null;
            this.stopDragAutoScroll();
            row.classList.remove('dragging');
            list
              .querySelectorAll('.track-item.drag-over,.track-item.drag-over-after')
              .forEach((item) => item.classList.remove('drag-over', 'drag-over-after'));
            if (commit && from !== to && to >= 0) this.reorderTracks(tracks, from, to);
          };
          drag.addEventListener('pointerup', (event) => finishTouchDrag(event, true));
          drag.addEventListener('pointercancel', (event) => finishTouchDrag(event, false));
        }
      }
      const actions = [
        ...row.querySelectorAll('.track-queue-btn,.playlist-action-btn,.download-btn'),
      ];
      actions.forEach((b) => (b.hidden = true));
      const durEl = row.querySelector('.track-duration');
      if (durEl && !row.querySelector('.ui-offline-badge')) {
        const badge = uiText('span', 'ui-offline-badge', '');
        badge.innerHTML = '<svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm-1 14.5l-4-4 1.41-1.41L11 13.67l5.59-5.59L18 9.5l-7 7z"/></svg>';
        badge.title = '오프라인 저장됨';
        badge.hidden = true;
        durEl.before(badge);
      }
      uiRefreshOfflineBadge(row);
      const more = uiButton('···', 'ui-more', async (e) => {
        e.stopPropagation();
        await uiRefreshOfflineBadge(row);
        const track = tracks.find((t) => String(t.id) === String(row.dataset.id));
        const d = uiDialog(track?.title || '곡 메뉴');
        const menu = uiText('div', 'ui-menu', '');
        for (const original of actions) {
          const label = original.matches('.track-queue-btn')
            ? '대기열에 추가'
            : original.matches('.playlist-action-btn')
              ? this.activeDetailView?.type === 'playlist'
                ? '재생목록에서 제거'
                : '재생목록에 추가'
              : row.dataset.offlineSaved === 'true'
                ? '오프라인 저장 삭제'
                : '오프라인으로 저장';
          menu.append(
            uiButton(label, 'ui-menu-item', () => {
              d.close();
              original.click();
            }),
          );
        }
        d.append(menu);
        d.showModal();
      });
      more.setAttribute('aria-label', '곡 메뉴');
      row.append(more);
      if (this.lastMovedTrackId && String(row.dataset.id) === String(this.lastMovedTrackId)) {
        this.lastMovedTrackId = null;
        row.classList.add('ui-track-moved');
        setTimeout(() => row.classList.remove('ui-track-moved'), 700);
      }
      const rowTrack = tracks.find((track) => String(track.id) === String(row.dataset.id));
      const rowArtwork = row.querySelector('.track-art');
      if (rowTrack && rowArtwork) {
        rowArtwork.dataset.artworkProbe = String(rowTrack.id);
        uiUpgradeArtworkBackground(rowArtwork, rowTrack);
      }
    });
  }
  reorderTracks(tracks, fromIndex, toIndex) {
    if (this.searchQuery || this.currentMenuTab === 'offline') return;
    const context = uiTrackOrderContext(this);
    if (!context) return this.reorderLibraryTracks(tracks, fromIndex, toIndex);
    const moved = tracks.splice(fromIndex, 1)[0];
    if (!moved) return;
    tracks.splice(toIndex, 0, moved);
    this.lastMovedTrackId = moved.id;
    localStorage.setItem(
      uiTrackOrderStorageKey(context),
      JSON.stringify(tracks.map((track) => track.id)),
    );
    this.render();
  }
  async addToPlaylist(e) {
    return uiAddToPlaylist(this, e);
  }
  removeFromPlaylist(e) {
    if (!this.activeDetailView || this.activeDetailView.type !== 'playlist') return;
    const t = this.playlists.find((s) => s.name === this.activeDetailView.name);
    t && ((t.trackIds = t.trackIds.filter((s) => s !== e)), this.savePlaylists(), this.render());
  }
  async toggleCache(e, t) {
    return uiToggleCache(this, e, t);
  }
  showUploadModal() {
    return showUploadDialog(this);
  }
  categoryAlbumMap() {
    const catMap = new Map();
    for (const track of this.tracks) {
      const loc = this.getTrackLocation(track);
      const cat = loc.category || '기타';
      const albumName = loc.album || track.album || '단일 곡';
      const key = `${cat}///${albumName}`;

      if (!catMap.has(cat)) catMap.set(cat, new Map());
      const albumMap = catMap.get(cat);
      if (!albumMap.has(key)) {
        albumMap.set(key, { key, category: cat, title: albumName, tracks: [], hasArtwork: false });
      }
      const album = albumMap.get(key);
      album.tracks.push(track);
      if (track.hasArtwork) album.hasArtwork = true;
    }

    const result = [];
    for (const [category, albumMap] of catMap.entries()) {
      const albums = [...albumMap.values()];
      this.sortBySavedOrder(`cm_album_order_${category}`, albums, (item) => item.title);
      result.push({ category, albums });
    }
    this.sortByFolderOrder(result, (item) => item.category);
    return result;
  }
  renderAlbumsGrid() {
    const catData = this.categoryAlbumMap();
    const albumCount = catData.reduce((sum, group) => sum + group.albums.length, 0);

    if (!albumCount) {
      this.trackListEl.append(uiText('p', 'ui-empty', '아직 등록된 앨범이 없습니다.'));
      return;
    }

    const categoryNames = catData.map((group) => group.category);
    const savedCategory = localStorage.getItem('cm_album_category_filter') || 'all';
    const selectedCategory =
      savedCategory === 'all' || categoryNames.includes(savedCategory) ? savedCategory : 'all';
    if (selectedCategory !== savedCategory)
      localStorage.setItem('cm_album_category_filter', selectedCategory);

    const categoryFilter = uiText('div', 'ui-category-chips-wrapper', '');
    const filterOptions = [
      { value: 'all', label: '전체' },
      ...categoryNames.map((name) => ({ value: name, label: name })),
    ];
    let draggedChipIndex = null;
    const clearChipDragClasses = () => {
      categoryFilter
        .querySelectorAll('.ui-chip-btn.drag-over-left,.ui-chip-btn.drag-over-right')
        .forEach((el) => el.classList.remove('drag-over-left', 'drag-over-right'));
    };
    filterOptions.forEach((option) => {
      const button = uiButton(
        option.label,
        `ui-chip-btn${option.value === selectedCategory ? ' active' : ''}`,
        () => {
          if (option.value === selectedCategory) return;
          localStorage.setItem('cm_album_category_filter', option.value);
          this.scrollToTop();
          this.render();
        },
      );
      button.setAttribute('aria-pressed', String(option.value === selectedCategory));
      if (option.value !== 'all' && categoryNames.length > 1) {
        const catIdx = categoryNames.indexOf(option.value);
        button.setAttribute('draggable', 'true');
        button.title = '드래그해서 대분류 순서 변경';
        button.addEventListener('dragstart', (event) => {
          draggedChipIndex = catIdx;
          button.classList.add('dragging');
          if (event.dataTransfer) {
            event.dataTransfer.effectAllowed = 'move';
            event.dataTransfer.setData('text/plain', option.value);
          }
        });
        button.addEventListener('dragend', () => {
          draggedChipIndex = null;
          button.classList.remove('dragging');
          clearChipDragClasses();
        });
        button.addEventListener('dragover', (event) => {
          if (draggedChipIndex === null) return;
          event.preventDefault();
          clearChipDragClasses();
          if (catIdx !== draggedChipIndex) {
            button.classList.add(catIdx > draggedChipIndex ? 'drag-over-right' : 'drag-over-left');
          }
        });
        button.addEventListener('dragleave', () => {
          button.classList.remove('drag-over-left', 'drag-over-right');
        });
        button.addEventListener('drop', (event) => {
          event.preventDefault();
          clearChipDragClasses();
          const from =
            draggedChipIndex !== null
              ? draggedChipIndex
              : categoryNames.indexOf(event.dataTransfer?.getData('text/plain') || '');
          if (from !== -1 && from !== catIdx) {
            this.reorderCategories(categoryNames, from, catIdx);
          }
        });
      }
      categoryFilter.append(button);
    });
    this.trackListEl.append(categoryFilter);

    const createAlbumCard = (album) => {
      const sourceCover = album.tracks.find((t) => t.hasArtwork) || album.tracks[0];
      const cover = sourceCover ? { ...sourceCover, album: album.title } : sourceCover;
      const artist = album.tracks[0]?.artist || '아티스트 미상';
      let suppressAlbumClick = false;
      const openAlbum = () => {
        if (suppressAlbumClick) {
          suppressAlbumClick = false;
          return;
        }
        this.scrollToTop();
        this.activeDetailView = {
          type: 'album',
          name: album.title,
          key: album.key,
          category: album.category,
        };
        this.activeSubFolder = null;
        history.pushState(
          { view: 'library-detail', tab: this.currentMenuTab, detail: this.activeDetailView },
          '',
        );
        this.render();
        requestAnimationFrame(() => this.scrollToTop());
      };
      const card = uiText('div', 'ui-album-card', '');
      card.setAttribute('role', 'button');
      card.tabIndex = 0;
      card.addEventListener('click', openAlbum);
      card.addEventListener('keydown', (event) => {
        if (event.key === 'Enter' || event.key === ' ') {
          event.preventDefault();
          openAlbum();
        }
      });
      card._setSuppressClick = (value) => {
        suppressAlbumClick = value;
      };
      card.append(
        uiCover(cover, 'ui-album-cover'),
        uiText('span', 'ui-album-title', album.title),
        uiText('span', 'ui-album-sub', artist),
      );
      return card;
    };

    const visibleGroups =
      selectedCategory === 'all'
        ? catData
        : catData.filter((group) => group.category === selectedCategory);
    visibleGroups.forEach((group, groupIndex) => {
      const heading = uiText('div', 'ui-collection-heading', '');
      if (this.lastMovedCategory === group.category) {
        this.lastMovedCategory = null;
        heading.classList.add('ui-track-moved');
        setTimeout(() => heading.classList.remove('ui-track-moved'), 700);
      }
      const meta = uiText('div', 'ui-category-heading-meta', '');
      meta.append(uiText('span', '', `앨범 ${group.albums.length}개`));
      if (selectedCategory === 'all' && visibleGroups.length > 1) {
        const moveControls = uiText('div', 'ui-category-move-controls', '');
        const upBtn = uiButton('↑', 'ui-category-move-btn', () =>
          this.reorderCategories(categoryNames, groupIndex, groupIndex - 1),
        );
        upBtn.disabled = groupIndex === 0;
        upBtn.setAttribute('aria-label', `${group.category} 위로 이동`);
        const downBtn = uiButton('↓', 'ui-category-move-btn', () =>
          this.reorderCategories(categoryNames, groupIndex, groupIndex + 1),
        );
        downBtn.disabled = groupIndex === visibleGroups.length - 1;
        downBtn.setAttribute('aria-label', `${group.category} 아래로 이동`);
        moveControls.append(upBtn, downBtn);
        meta.append(moveControls);
      }
      heading.append(uiText('h2', '', group.category), meta);
      const grid = uiText('div', 'ui-album-grid', '');
      const albumNames = group.albums.map((album) => album.title);
      let draggedAlbumIndex = null;
      const clearAlbumDragClasses = () => {
        grid
          .querySelectorAll('.ui-album-card.drag-over-left,.ui-album-card.drag-over-right')
          .forEach((el) => el.classList.remove('drag-over-left', 'drag-over-right'));
      };
      group.albums.forEach((album, albumIndex) => {
        const card = createAlbumCard(album);
        if (this.lastMovedAlbumKey === album.key) {
          this.lastMovedAlbumKey = null;
          card.classList.add('ui-track-moved');
          setTimeout(() => card.classList.remove('ui-track-moved'), 700);
        }
        if (group.albums.length > 1) {
          card.setAttribute('draggable', 'true');
          card.dataset.albumKey = album.key;
          let longPressTimer = null;
          let albumTouchDrag = null;
          let startX = 0;
          let startY = 0;
          const cancelLongPress = () => {
            if (longPressTimer) {
              clearTimeout(longPressTimer);
              longPressTimer = null;
            }
          };
          card.addEventListener('pointerdown', (event) => {
            if (event.pointerType === 'mouse') return;
            startX = event.clientX;
            startY = event.clientY;
            cancelLongPress();
            longPressTimer = setTimeout(() => {
              longPressTimer = null;
              albumTouchDrag = { pointerId: event.pointerId, from: albumIndex, to: albumIndex };
              card.setPointerCapture?.(event.pointerId);
              card.classList.add('dragging');
              navigator.vibrate?.(15);
            }, 220);
          });
          card.addEventListener('pointermove', (event) => {
            if (longPressTimer) {
              if (Math.hypot(event.clientX - startX, event.clientY - startY) > 8) {
                cancelLongPress();
              }
              return;
            }
            if (!albumTouchDrag || albumTouchDrag.pointerId !== event.pointerId) return;
            event.preventDefault();
            this.updateDragAutoScroll(event.clientY);
            const over = document
              .elementFromPoint(event.clientX, event.clientY)
              ?.closest('.ui-album-card[data-album-key]');
            if (!over || over.parentElement !== grid) return;
            clearAlbumDragClasses();
            const toIdx = [...grid.querySelectorAll('.ui-album-card[data-album-key]')].indexOf(over);
            if (toIdx !== albumTouchDrag.from && toIdx >= 0) {
              over.classList.add(toIdx > albumTouchDrag.from ? 'drag-over-right' : 'drag-over-left');
            }
            albumTouchDrag.to = toIdx;
          });
          const finishAlbumTouch = (event, commit) => {
            cancelLongPress();
            if (!albumTouchDrag || albumTouchDrag.pointerId !== event.pointerId) return;
            event.preventDefault();
            const { from, to } = albumTouchDrag;
            albumTouchDrag = null;
            this.stopDragAutoScroll();
            card.classList.remove('dragging');
            clearAlbumDragClasses();
            card._setSuppressClick?.(true);
            if (commit && from !== to && to >= 0) {
              this.reorderAlbums(group.category, albumNames, from, to);
            }
          };
          card.addEventListener('pointerup', (event) => finishAlbumTouch(event, true));
          card.addEventListener('pointercancel', (event) => finishAlbumTouch(event, false));
          card.addEventListener('dragstart', (event) => {
            draggedAlbumIndex = albumIndex;
            card.classList.add('dragging');
            if (event.dataTransfer) {
              event.dataTransfer.effectAllowed = 'move';
              event.dataTransfer.setData('text/plain', album.key);
            }
          });
          card.addEventListener('dragend', () => {
            draggedAlbumIndex = null;
            this.stopDragAutoScroll();
            card.classList.remove('dragging');
            clearAlbumDragClasses();
          });
          card.addEventListener('dragover', (event) => {
            if (draggedAlbumIndex === null) return;
            event.preventDefault();
            this.updateDragAutoScroll(event.clientY);
            clearAlbumDragClasses();
            if (albumIndex !== draggedAlbumIndex) {
              card.classList.add(
                albumIndex > draggedAlbumIndex ? 'drag-over-right' : 'drag-over-left',
              );
            }
          });
          card.addEventListener('dragleave', () => {
            card.classList.remove('drag-over-left', 'drag-over-right');
          });
          card.addEventListener('drop', (event) => {
            event.preventDefault();
            clearAlbumDragClasses();
            const rawKey = event.dataTransfer?.getData('text/plain') || '';
            const from =
              draggedAlbumIndex !== null
                ? draggedAlbumIndex
                : group.albums.findIndex((item) => item.key === rawKey);
            if (from !== -1 && from !== albumIndex) {
              this.reorderAlbums(group.category, albumNames, from, albumIndex);
            }
          });
        }
        grid.append(card);
      });
      this.trackListEl.append(heading, grid);
    });
  }
  renderFolderPlaylistDetail() {
    if (this.activeDetailView) {
      if (this.activeDetailView.type === 'playlist') {
        const e = [],
          t = this.playlists.find((i) => i.name === this.activeDetailView.name);
        t &&
          t.trackIds.forEach((i) => {
            const r = this.tracks.find((a) => a.id === i);
            r && e.push(r);
          });
        const s = e.filter(
          (i) =>
            i.title.toLowerCase().includes(this.searchQuery) ||
            (i.artist && i.artist.toLowerCase().includes(this.searchQuery)),
        );
        this.trackListEl.innerHTML = '';
        s.length > 0 && this.trackListEl.appendChild(this.createDetailActionBar(s));
        this.renderTrackItemsList(s, this.trackListEl);
        return;
      }
      if (this.activeDetailView.type === 'folder') {
        const e = this.activeDetailView.name;
        if (this.activeSubFolder) {
          const t = this.tracks.filter((i) => {
            const { category: r, album: a } = this.getTrackLocation(i);
            return r === e && a === this.activeSubFolder;
          });
          t.sort(_trackSorter);
          const s = t.filter(
            (i) =>
              i.title.toLowerCase().includes(this.searchQuery) ||
              (i.artist && i.artist.toLowerCase().includes(this.searchQuery)),
          );
          this.trackListEl.innerHTML = '';
          s.length > 0 && this.trackListEl.appendChild(this.createDetailActionBar(s));
          this.renderTrackItemsList(s, this.trackListEl);
        } else {
          const t = new Set(),
            s = [];
          this.tracks.forEach((n) => {
            const { category: o, album: l } = this.getTrackLocation(n);
            o === e && (l ? t.add(l) : s.push(n));
          });
          const i = this.sortBySavedOrder(`cm_album_order_${e}`, Array.from(t));
          if (i.length === 0 && s.length === 0) {
            this.trackListEl.innerHTML =
              '<div style="text-align:center; padding: 40px; color: var(--text-secondary);">수록곡이나 앨범이 없습니다.</div>';
            return;
          }
          this.trackListEl.innerHTML = '';
          const a = document.createElement('div');
          if (
            ((a.className = 'track-list'),
            i.forEach((n) => {
              var g;
              const o = this.tracks.filter((h) => {
                  const { category: k, album: L } = this.getTrackLocation(h);
                  return k === e && L === n;
                }),
                l = o.length,
                c = o.find((h) => h.hasArtwork),
                f = c
                  ? `<div class="track-art" data-art-url="${uiEscapeHtml(w.getArtworkUrl(c.id))}" style="background: rgba(255,255,255,0.05); border: 1px solid rgba(255,255,255,0.1);"></div>`
                  : `<div class="track-art" style="background: rgba(255,255,255,0.05); border: 1px solid rgba(255,255,255,0.1);">
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="var(--text-secondary)" stroke-width="2"><path d="M22 19a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h5l2 3h9a2 2 0 0 1 2 2z"></path></svg>
              </div>`,
                d = document.createElement('div');
              d.className = 'track-item glass';
              d.setAttribute('draggable', 'true');
              d.setAttribute('data-album', n);
              d.style.gridTemplateColumns = '32px 44px minmax(0,1fr) auto';
              d.style.cursor = 'pointer';
              d.innerHTML = `
            <div class="drag-handle" style="width: 32px; height: 40px; color: rgba(235,235,245,0.45); cursor: grab; display: flex; align-items: center; justify-content: center; touch-action: none;">
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><line x1="3" y1="12" x2="21" y2="12"></line><line x1="3" y1="6" x2="21" y2="6"></line><line x1="3" y1="18" x2="21" y2="18"></line></svg>
            </div>
            ${f}
            <div class="track-info">
              <div class="track-title" style="font-weight: 600; font-size: 0.95rem; color: white;">${uiEscapeHtml(n)}</div>
              <div class="track-artist" style="font-size: 0.8rem; color: var(--text-secondary);">앨범 • ${l}곡</div>
            </div>
            <div style="color: var(--text-secondary); display: flex; align-items: center; gap: 6px; padding-right: 5px;">
              <button class="album-queue-btn" title="대기열에 추가" style="color: var(--text-secondary); background: none; border: none; cursor: pointer; padding: 4px; display: flex; align-items: center;">
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><line x1="12" y1="5" x2="12" y2="19"></line><line x1="5" y1="12" x2="19" y2="12"></line></svg>
              </button>
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="9 18 15 12 9 6"></polyline></svg>
            </div>
          `;
              (g = d.querySelector('.album-queue-btn')) == null ||
                g.addEventListener('click', (h) => {
                  (h.stopPropagation(),
                    p.addToQueue(o),
                    P(`"${n}" ${o.length}곡이 대기열에 추가되었습니다.`));
                });
              d.addEventListener('click', (h) => {
                const k = h.target;
                k.closest('.drag-handle') ||
                  k.closest('.album-queue-btn') ||
                  ((this.activeSubFolder = n),
                  history.pushState(
                    {
                      view: 'library-detail',
                      tab: this.currentMenuTab,
                      detail: this.activeDetailView,
                      subFolder: n,
                    },
                    '',
                  ),
                  this.render());
              });
              if (this.lastMovedAlbumKey === `${e}///${n}`) {
                this.lastMovedAlbumKey = null;
                d.classList.add('ui-track-moved');
                setTimeout(() => d.classList.remove('ui-track-moved'), 700);
              }
              const subHandle = d.querySelector('.drag-handle');
              if (subHandle) {
                let touchDrag = null;
                const clearSubDrag = () =>
                  a
                    .querySelectorAll('.track-item.drag-over,.track-item.drag-over-after')
                    .forEach((el) => el.classList.remove('drag-over', 'drag-over-after'));
                subHandle.addEventListener('click', (ev) => ev.stopPropagation());
                subHandle.addEventListener('pointerdown', (ev) => {
                  if (ev.pointerType === 'mouse') return;
                  ev.preventDefault();
                  ev.stopPropagation();
                  const fromIdx = i.indexOf(n);
                  touchDrag = { pointerId: ev.pointerId, from: fromIdx, to: fromIdx };
                  subHandle.setPointerCapture?.(ev.pointerId);
                  d.classList.add('dragging');
                });
                subHandle.addEventListener('pointermove', (ev) => {
                  if (!touchDrag || touchDrag.pointerId !== ev.pointerId) return;
                  ev.preventDefault();
                  this.updateDragAutoScroll(ev.clientY);
                  const over = document
                    .elementFromPoint(ev.clientX, ev.clientY)
                    ?.closest('.track-item[data-album]');
                  if (!over || over.parentElement !== a) return;
                  clearSubDrag();
                  const toIdx = i.indexOf(over.dataset.album);
                  if (toIdx !== touchDrag.from && toIdx >= 0) {
                    over.classList.add(toIdx > touchDrag.from ? 'drag-over-after' : 'drag-over');
                  }
                  touchDrag.to = toIdx;
                });
                const finishSubTouch = (ev, commit) => {
                  if (!touchDrag || touchDrag.pointerId !== ev.pointerId) return;
                  ev.preventDefault();
                  ev.stopPropagation();
                  const { from, to } = touchDrag;
                  touchDrag = null;
                  this.stopDragAutoScroll();
                  d.classList.remove('dragging');
                  clearSubDrag();
                  if (commit && from !== to && to >= 0) this.reorderAlbums(e, i, from, to);
                };
                subHandle.addEventListener('pointerup', (ev) => finishSubTouch(ev, true));
                subHandle.addEventListener('pointercancel', (ev) => finishSubTouch(ev, false));
              }
              d.addEventListener('dragstart', (h) => {
                ((this.draggedIndex = i.indexOf(n)),
                  d.classList.add('dragging'),
                  h.dataTransfer &&
                    ((h.dataTransfer.effectAllowed = 'move'),
                    h.dataTransfer.setData('text/plain', n)));
              });
              d.addEventListener('dragend', () => {
                (d.classList.remove('dragging'),
                  this.stopDragAutoScroll(),
                  a.querySelectorAll('.track-item').forEach((h) => {
                    h.classList.remove('drag-over', 'drag-over-after');
                  }),
                  (this.draggedIndex = null));
              });
              d.addEventListener('dragover', (h) => {
                h.preventDefault();
                this.updateDragAutoScroll(h.clientY);
                const targetIdx = i.indexOf(n);
                d.classList.remove('drag-over', 'drag-over-after');
                if (this.draggedIndex !== null && targetIdx !== this.draggedIndex) {
                  d.classList.add(targetIdx > this.draggedIndex ? 'drag-over-after' : 'drag-over');
                }
              });
              d.addEventListener('dragleave', () => {
                d.classList.remove('drag-over', 'drag-over-after');
              });
              d.addEventListener('drop', (h) => {
                var E;
                (h.preventDefault(), d.classList.remove('drag-over', 'drag-over-after'));
                const k = n,
                  L = (E = h.dataTransfer) == null ? void 0 : E.getData('text/plain');
                if (!L || L === k) return;
                const S = this.draggedIndex !== null ? this.draggedIndex : i.indexOf(L),
                  T = i.indexOf(k);
                if (S !== -1 && T !== -1) this.reorderAlbums(e, i, S, T);
              });
              a.appendChild(d);
            }),
            this.trackListEl.appendChild(a),
            this.observeArtworks(this.trackListEl),
            s.length > 0)
          ) {
            const n = document.createElement('div');
            n.style.padding = '20px 10px 8px 10px';
            n.style.fontSize = '0.9rem';
            n.style.color = 'var(--text-secondary)';
            n.style.fontWeight = '600';
            n.textContent = '수록곡';
            this.trackListEl.appendChild(n);
            s.sort(_trackSorter);
            const o = s.filter(
              (l) =>
                l.title.toLowerCase().includes(this.searchQuery) ||
                (l.artist && l.artist.toLowerCase().includes(this.searchQuery)),
            );
            this.renderTrackItemsList(o, this.trackListEl);
          }
        }
      }
    }
  }
  async renderOfflineList() {
    const version = this.trackRenderVersion;
    this.trackListEl.replaceChildren();
    const cached = [];
    for (const t of this.tracks) {
      const saved = await A.isTrackCached(t.id);
      if (version !== this.trackRenderVersion) return;
      const query = this.searchQuery;
      if (
        saved &&
        (!query ||
          [t.title, t.artist, t.album].some((value) => value?.toLowerCase().includes(query)))
      )
        cached.push(t);
    }
    if (version !== this.trackRenderVersion) return;
    if (cached.length === 0) {
      this.trackListEl.innerHTML = `
      <div style="text-align:center; padding: 60px 20px; color: var(--text-secondary);">
        <svg width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" style="margin-bottom: 15px; opacity: 0.5;">
          <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"></path>
          <polyline points="7 10 12 15 17 10"></polyline>
          <line x1="12" y1="15" x2="12" y2="3"></line>
        </svg>
        <p>${this.searchQuery ? '저장된 곡 중 검색 결과가 없습니다.' : '오프라인으로 저장된 곡이 없습니다.'}</p>
      </div>`;
      return;
    }
    this.trackListEl.appendChild(this.createDetailActionBar(cached));
    const list = uiText('div', 'track-list', '');
    this.trackListEl.appendChild(list);
    this.renderTrackItemsList(cached, list);
  }
  async renderTrackRows(e, t) {
    const version = this.trackRenderVersion;
    const s = t || this.trackListEl;
    t || (s.innerHTML = '');
    const i = [];
    if (this.currentMenuTab === 'offline' && !this.activeDetailView) {
      for (const r of e) {
        const cached = await A.isTrackCached(r.id);
        if (version !== this.trackRenderVersion) return false;
        if (cached) i.push(r);
      }
    } else i.push(...e);
    if (version !== this.trackRenderVersion) return false;
    if (i.length === 0 && !t) {
      s.innerHTML =
        '<div style="text-align:center; padding: 40px; color: var(--text-secondary);">이 항목에 곡이 없습니다.</div>';
      return;
    }
    i.forEach((r) => {
      const a = document.createElement('div');
      ((a.className = 'track-item glass'),
        a.setAttribute('draggable', 'true'),
        a.setAttribute('data-id', r.id),
        A.isTrackCached(r.id).then((l) => {
          const c = a.querySelector('.download-btn');
          l &&
            c &&
            ((c.style.color = '#0a84ff'),
            c.setAttribute('title', 'Delete cache'),
            (c.innerHTML =
              '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3.5"><path d="M20 6L9 17l-5-5"></path></svg>'));
        }));
      const n = this.activeDetailView && this.activeDetailView.type === 'playlist',
        o = n
          ? '<button class="btn-icon playlist-action-btn" title="Remove from playlist" style="color: #ff4b4b; background:none; border:none; cursor:pointer;"><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><line x1="5" y1="12" x2="19" y2="12"></line></svg></button>'
          : '<button class="btn-icon playlist-action-btn" title="Add to playlist" style="color: var(--text-secondary); background:none; border:none; cursor:pointer;"><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><line x1="12" y1="5" x2="12" y2="19"></line><line x1="5" y1="12" x2="19" y2="12"></line></svg></button>';
      if (
        ((a.innerHTML = `
        <div class="drag-handle" style="margin-right: 5px; color: rgba(255,255,255,0.2); cursor: grab; display: flex; align-items: center;">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><line x1="3" y1="12" x2="21" y2="12"></line><line x1="3" y1="6" x2="21" y2="6"></line><line x1="3" y1="18" x2="21" y2="18"></line></svg>
        </div>
        <div class="track-art">
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="white" stroke-width="2"><path d="M9 18V5l12-2v13"></path><circle cx="6" cy="18" r="3"></circle><circle cx="18" cy="16" r="3"></circle></svg>
        </div>
        <div class="track-info" style="flex: 1;">
          <div class="track-title" style="font-weight: 500; font-size: 0.95rem;">${uiEscapeHtml(r.title)}</div>
          <div class="track-artist" style="font-size: 0.8rem; color: var(--text-secondary);">${uiEscapeHtml(r.artist || 'Unknown Artist')}</div>
        </div>
        <div class="track-duration" style="margin-right: 10px; font-size: 0.85rem; color: var(--text-secondary);">${p.formatTime(r.duration || 0)}</div>
        <div style="display: flex; gap: 4px; align-items: center;">
          <button class="btn-icon track-queue-btn" title="대기열에 추가" style="color: var(--text-secondary); background:none; border:none; cursor:pointer; padding: 4px; display: flex; align-items: center;">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><line x1="12" y1="5" x2="12" y2="19"></line><line x1="5" y1="12" x2="19" y2="12"></line></svg>
          </button>
          ${o}
          <button class="btn-icon download-btn" title="Download Offline" style="background:none; border:none; cursor:pointer; color: var(--text-secondary); padding: 4px; display: flex; align-items: center;">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"></path><polyline points="7 10 12 15 17 10"></polyline><line x1="12" y1="15" x2="12" y2="3"></line></svg>
          </button>
        </div>
      `),
        r.hasArtwork)
      ) {
        const l = a.querySelector('.track-art');
        l && l.setAttribute('data-art-url', w.getArtworkUrl(r.id));
      }
      (a.addEventListener('click', (l) => {
        const c = l.target;
        if (c.closest('.track-queue-btn')) {
          (l.stopPropagation(), p.addToQueue(r), P(`"${r.title}" 대기열에 추가되었습니다.`));
          return;
        }
        if (c.closest('.download-btn')) {
          (l.stopPropagation(), this.toggleCache(r, a));
          return;
        }
        if (c.closest('.playlist-action-btn')) {
          (l.stopPropagation(), n ? this.removeFromPlaylist(r.id) : this.addToPlaylist(r.id));
          return;
        }
        this.onPlayTrack(r, i);
      }),
        a.addEventListener('dragstart', (l) => {
          ((this.draggedIndex = i.findIndex((c) => c.id === r.id)),
            a.classList.add('dragging'),
            l.dataTransfer &&
              ((l.dataTransfer.effectAllowed = 'move'),
              l.dataTransfer.setData('text/plain', r.id)));
        }),
        a.addEventListener('dragend', () => {
          (a.classList.remove('dragging'),
            this.stopDragAutoScroll(),
            this.el.querySelectorAll('.track-item').forEach((l) => {
              l.classList.remove('drag-over', 'drag-over-after');
            }),
            (this.draggedIndex = null));
        }),
        a.addEventListener('dragover', (l) => {
          l.preventDefault();
          this.updateDragAutoScroll(l.clientY);
          const targetIndex = i.findIndex((c) => c.id === r.id);
          a.classList.remove('drag-over', 'drag-over-after');
          if (this.draggedIndex !== null && targetIndex !== this.draggedIndex) {
            a.classList.add(targetIndex > this.draggedIndex ? 'drag-over-after' : 'drag-over');
          }
        }),
        a.addEventListener('dragleave', () => {
          a.classList.remove('drag-over', 'drag-over-after');
        }),
        a.addEventListener('drop', (l) => {
          var h;
          (l.preventDefault(), a.classList.remove('drag-over', 'drag-over-after'));
          const c = r.id,
            f = (h = l.dataTransfer) == null ? void 0 : h.getData('text/plain');
          if (!f || f === c) return;
          const d = this.draggedIndex !== null ? this.draggedIndex : i.findIndex((k) => k.id === f),
            g = i.findIndex((k) => k.id === c);
          d !== -1 && g !== -1 && this.reorderTracks(i, d, g);
        }),
        s.appendChild(a));
    });
    this.observeArtworks(s);
  }
  reorderLibraryTracks(e, t, s) {
    const i = e.splice(t, 1)[0];
    if ((e.splice(s, 0, i), this.activeDetailView && this.activeDetailView.type === 'playlist')) {
      const r = this.playlists.find((a) => a.name === this.activeDetailView.name);
      r && ((r.trackIds = e.map((a) => a.id)), this.savePlaylists());
    } else {
      const r = e.map((a) => a.id);
      localStorage.setItem('cm_global_sequence', JSON.stringify(r));
      this.tracks = e;
    }
    this.render();
  }
}
