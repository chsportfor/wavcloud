// Album, folder and playlist grids.
class LibraryCollections extends LibraryTracks {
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
  extractFolders() {
    const e = new Set();
    this.tracks.forEach((i) => {
      const { category: r } = this.getTrackLocation(i);
      r && e.add(r);
    });
    this.folders = this.sortByFolderOrder(Array.from(e));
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
}
