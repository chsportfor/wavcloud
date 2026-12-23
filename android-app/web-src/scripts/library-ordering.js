// Saved order and drag-to-reorder behavior shared by every library list.
class LibraryOrdering {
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
  reorderLibraryTracks(e, t, s) {
    const i = e.splice(t, 1)[0];
    if ((e.splice(s, 0, i), this.activeDetailView && this.activeDetailView.type === 'playlist')) {
      const r = this.playlists.find((a) => a.name === this.activeDetailView.name);
      if (r) {
        // Keep songs that are missing from the current library, such as during a scan.
        const shown = new Set(e.map((a) => a.id));
        r.trackIds = [...shown, ...r.trackIds.filter((id) => !shown.has(id))];
        this.savePlaylists();
      }
    } else {
      this.tracks = e;
    }
    this.render();
  }
}
