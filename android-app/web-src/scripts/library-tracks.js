// Song rows and the pages that list songs: details, playlists and saved songs.
class LibraryTracks extends LibraryOrdering {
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
      actions.append(playBtn, shuffleBtn, uiOfflineAllButton(tracks));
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
    actions.append(playBtn, shuffleBtn, uiOfflineAllButton(tracks));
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
        if (s.length > 0) {
          const actions = this.createDetailActionBar(s);
          actions.append(uiOfflineAllButton(s));
          this.trackListEl.appendChild(actions);
        }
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
}
