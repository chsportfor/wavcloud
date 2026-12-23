// Library shell: header, tabs, navigation state and shared data. Lists live in the parent classes.
class LibraryView extends LibraryCollections {
  constructor(e, t) {
    super();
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
    // Rebuild the result list once typing pauses, not for every character.
    let searchTimer = null;
    i == null ||
      i.addEventListener('click', () => {
        s.style.display === 'none'
          ? ((s.style.display = 'block'), s.focus())
          : (clearTimeout(searchTimer),
            (s.style.display = 'none'),
            (s.value = ''),
            (this.searchQuery = ''),
            this.render());
      });
    s == null ||
      s.addEventListener('input', (d) => {
        clearTimeout(searchTimer);
        const apply = () => {
          this.searchQuery = d.target.value.toLowerCase();
          this.render();
        };
        if (d.target.value) searchTimer = setTimeout(apply, 150);
        else apply();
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
    // Other lists update their row badges in place and keep the scroll position.
    for (const name of ['offline:downloaded', 'offline:removed'])
      window.addEventListener(name, () => {
        if (this.currentMenuTab === 'offline') this.render();
      });
  }
  observeArtworks(e) {
    e.querySelectorAll('.track-art[data-art-url]').forEach((t) => this.artObserver.observe(t));
  }
  scrollToTop() {
    const e = this.el.querySelector('#lib-scroll-container');
    e && (e.scrollTop = 0);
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
    localStorage.setItem(uiPlaylistKey(), JSON.stringify(this.playlists));
    uiSchedulePlaylistSync(this);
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
  showUploadModal() {
    return showUploadDialog(this);
  }
}
