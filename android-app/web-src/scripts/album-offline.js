// Saves a whole album or playlist one song at a time. Only one batch runs at once.
const uiOfflineBatch = { job: null, buttons: new Set() };

function uiUpdateOfflineButtons() {
  for (const button of uiOfflineBatch.buttons) {
    if (button.isConnected) button.uiUpdate();
    else uiOfflineBatch.buttons.delete(button);
  }
}

async function uiSaveTracksOffline(key, tracks) {
  if (uiOfflineBatch.job) return;
  const job = { key, done: 0, total: tracks.length, failed: 0, cancelled: false };
  uiOfflineBatch.job = job;
  uiUpdateOfflineButtons();
  let failedInRow = 0;
  try {
    for (const track of tracks) {
      if (job.cancelled) break;
      try {
        if (!(await A.isTrackCached(track.id))) await A.downloadTrack(track);
        failedInRow = 0;
      } catch (error) {
        console.warn('[OfflineBatch] Could not save track:', error);
        job.failed++;
        // Lost connection or full storage: later songs would fail as well.
        if (++failedInRow >= 3) break;
      }
      job.done++;
      uiUpdateOfflineButtons();
    }
  } finally {
    uiOfflineBatch.job = null;
    uiUpdateOfflineButtons();
  }
  const saved = job.done - job.failed;
  if (job.cancelled) P(`저장을 멈췄습니다. ${Math.max(0, saved)}곡이 저장되어 있습니다.`);
  else if (failedInRow >= 3) P('오프라인 저장을 중단했습니다. 연결과 저장 공간을 확인해 주세요.');
  else if (job.failed) P(`${saved}곡을 저장했고 ${job.failed}곡은 저장하지 못했습니다.`);
  else P(`${job.total}곡을 오프라인으로 저장했습니다.`);
}

function uiOfflineAllButton(tracks) {
  const key = tracks.map((track) => track.id).join();
  const button = uiButton('', 'ui-secondary ui-offline-all', () => {
    const { job } = uiOfflineBatch;
    if (job?.key === key) {
      job.cancelled = true;
      button.uiUpdate();
    } else if (!job) void uiSaveTracksOffline(key, tracks);
    else P('다른 목록을 저장하고 있습니다. 끝난 뒤 다시 시도해 주세요.');
  });
  button.type = 'button';
  button.uiUpdate = () => {
    const { job } = uiOfflineBatch;
    const mine = job?.key === key;
    button.disabled = mine && job.cancelled;
    button.textContent = !mine
      ? '모두 저장'
      : job.cancelled
        ? '멈추는 중…'
        : `${job.done}/${job.total} · 취소`;
    button.setAttribute(
      'aria-label',
      mine ? `오프라인 저장 중, ${job.total}곡 중 ${job.done}곡 완료. 누르면 취소` : '모든 곡을 오프라인으로 저장',
    );
  };
  button.uiUpdate();
  uiOfflineBatch.buttons.add(button);
  return button;
}
