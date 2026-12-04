import type {
  OfflineDataset,
  RawAnnouncement,
  RawAnnouncementsPayload,
  RawSchedulesPayload,
  SyncProgress,
} from '../types/schedule';
import {
  decryptWrapper,
  encryptObject,
  isEncryptedWrapper,
  REPO_ARCHIVE_PASSPHRASE,
} from './crypto';
import {
  loadOfflineAnnouncements,
  saveOfflineAnnouncements,
  saveOfflineDataset,
} from './offlineDb';
import {generateAnnouncementId, normalizePayload, REPO_BASE_URL} from './scheduleEngine';

async function fetchJsonWithProgress(
  url: string,
  onProgress?: (loaded: number, total: number) => void
): Promise<{json: unknown; sizeBytes: number}> {
  const response = await fetch(url, {cache: 'no-store'});
  if (!response.ok) {
    throw new Error(`Ошибка загрузки (${response.status}): ${url}`);
  }

  const contentLengthHeader = response.headers.get('content-length');
  const totalBytes = contentLengthHeader ? parseInt(contentLengthHeader, 10) : 0;

  if (!response.body) {
    const text = await response.text();
    return {json: JSON.parse(text), sizeBytes: text.length};
  }

  const reader = response.body.getReader();
  const chunks: Uint8Array[] = [];
  let loadedBytes = 0;

  while (true) {
    const {done, value} = await reader.read();
    if (done) break;
    if (value) {
      chunks.push(value);
      loadedBytes += value.byteLength;
      onProgress?.(loadedBytes, totalBytes);
    }
  }

  const combined = new Uint8Array(loadedBytes);
  let offset = 0;
  for (const chunk of chunks) {
    combined.set(chunk, offset);
    offset += chunk.byteLength;
  }

  const text = new TextDecoder('utf-8').decode(combined);
  return {json: JSON.parse(text), sizeBytes: loadedBytes};
}

function mergeAnnouncements(
  existing: RawAnnouncement[],
  incoming: RawAnnouncement[]
): RawAnnouncement[] {
  const localOnly = existing.filter((a) => a.isLocalOnly);
  const result: RawAnnouncement[] = [];
  const seenKey = new Set<string>();

  const makeKey = (a: RawAnnouncement) =>
    [
      a.startLessonDate || '',
      a.startLessonTime || '',
      JSON.stringify((a.auditories || []).slice().sort()),
      (a.note || '').trim(),
    ].join('||');

  for (const raw of incoming) {
    const item: RawAnnouncement = {
      ...raw,
      _id: raw._id || generateAnnouncementId(),
      announcement: true,
    };
    const key = makeKey(item);
    if (!seenKey.has(key)) {
      seenKey.add(key);
      result.push(item);
    }
  }

  for (const local of localOnly) {
    const key = makeKey(local);
    if (!seenKey.has(key)) {
      seenKey.add(key);
      result.push(local);
    }
  }

  return result;
}

export async function syncFromRepository(
  onProgress?: (progress: SyncProgress) => void
): Promise<{dataset: OfflineDataset; announcements: RawAnnouncement[]}> {
  const schedulesUrl = `${REPO_BASE_URL}/schedules.json`;
  const announcementsUrl = `${REPO_BASE_URL}/announcement.json`;

  onProgress?.({
    stage: 'downloading',
    percent: 4,
    detail: 'Подключение к bzrkr.github.io/raspisanieoffline...',
  });

  const {json: rawSchedulesObj, sizeBytes} = await fetchJsonWithProgress(
    schedulesUrl,
    (loaded, total) => {
      const mbLoaded = (loaded / (1024 * 1024)).toFixed(1);
      const mbTotal = total > 0 ? (total / (1024 * 1024)).toFixed(1) : '?';
      const pct = total > 0 ? Math.min(68, Math.round((loaded / total) * 65) + 5) : 35;
      onProgress?.({
        stage: 'downloading',
        percent: pct,
        detail: `Загрузка расписания: ${mbLoaded} / ${mbTotal} МБ`,
        loadedBytes: loaded,
        totalBytes: total,
      });
    }
  );

  onProgress?.({
    stage: 'decrypting',
    percent: 72,
    detail: 'Расшифровка локального архива расписания...',
  });

  let schedulesPayload: RawSchedulesPayload;
  if (isEncryptedWrapper(rawSchedulesObj)) {
    schedulesPayload = await decryptWrapper<RawSchedulesPayload>(
      rawSchedulesObj,
      REPO_ARCHIVE_PASSPHRASE
    );
  } else {
    schedulesPayload = rawSchedulesObj as RawSchedulesPayload;
  }

  onProgress?.({
    stage: 'downloading',
    percent: 82,
    detail: 'Загрузка объявлений...',
  });

  let incomingAnnouncements: RawAnnouncement[] = [];
  try {
    const annRes = await fetch(announcementsUrl, {cache: 'no-store'});
    if (annRes.ok) {
      let annObj: unknown = await annRes.json();
      if (isEncryptedWrapper(annObj)) {
        annObj = await decryptWrapper<RawAnnouncementsPayload>(
          annObj,
          REPO_ARCHIVE_PASSPHRASE
        );
      }
      const typed = annObj as RawAnnouncementsPayload;
      if (Array.isArray(typed?.announcements)) {
        incomingAnnouncements = typed.announcements;
      }
    }
  } catch {
    // Keep existing announcements if announcement.json is unavailable
  }

  onProgress?.({
    stage: 'indexing',
    percent: 90,
    detail: 'Индексация расписания в офлайн-хранилище устройства...',
  });

  const normalized = normalizePayload(schedulesPayload);
  const existingAnnouncements = await loadOfflineAnnouncements();
  const mergedAnnouncements = mergeAnnouncements(existingAnnouncements, incomingAnnouncements);

  const dataset: OfflineDataset = {
    id: 'main',
    meta: {
      generatedAt: schedulesPayload.generatedAt || null,
      syncedAt: new Date().toISOString(),
      sourceUrl: REPO_BASE_URL,
      teacherCount: normalized.teachers.length,
      lessonCount: normalized.lessons.length,
      auditoryCount: normalized.allAuditories.length,
      announcementCount: mergedAnnouncements.length,
      payloadSizeBytes: sizeBytes,
    },
    teachers: normalized.teachers,
    lessons: normalized.lessons,
    allAuditories: normalized.allAuditories,
    allGroups: normalized.allGroups,
  };

  await saveOfflineDataset(dataset);
  await saveOfflineAnnouncements(mergedAnnouncements);

  onProgress?.({
    stage: 'done',
    percent: 100,
    detail: 'База готова к работе без интернета',
  });

  return {dataset, announcements: mergedAnnouncements};
}

export async function importScheduleJsonFile(
  file: File,
  onProgress?: (progress: SyncProgress) => void
): Promise<OfflineDataset> {
  onProgress?.({
    stage: 'decrypting',
    percent: 30,
    detail: `Чтение файла ${file.name}...`,
  });

  const text = await file.text();
  let parsed: unknown = JSON.parse(text);

  if (isEncryptedWrapper(parsed)) {
    onProgress?.({
      stage: 'decrypting',
      percent: 55,
      detail: 'Расшифровка файла расписания...',
    });
    parsed = await decryptWrapper<RawSchedulesPayload>(parsed, REPO_ARCHIVE_PASSPHRASE);
  }

  const payload = parsed as RawSchedulesPayload;
  if (!Array.isArray(payload?.teachers) || typeof payload?.teacherSchedules !== 'object') {
    throw new Error('Неверный формат schedules.json (нет teachers / teacherSchedules).');
  }

  onProgress?.({
    stage: 'indexing',
    percent: 80,
    detail: 'Сохранение в локальное хранилище...',
  });

  const normalized = normalizePayload(payload);
  const existingAnnouncements = await loadOfflineAnnouncements();

  const dataset: OfflineDataset = {
    id: 'main',
    meta: {
      generatedAt: payload.generatedAt || null,
      syncedAt: new Date().toISOString(),
      sourceUrl: `Локальный файл: ${file.name}`,
      teacherCount: normalized.teachers.length,
      lessonCount: normalized.lessons.length,
      auditoryCount: normalized.allAuditories.length,
      announcementCount: existingAnnouncements.length,
      payloadSizeBytes: file.size,
    },
    teachers: normalized.teachers,
    lessons: normalized.lessons,
    allAuditories: normalized.allAuditories,
    allGroups: normalized.allGroups,
  };

  await saveOfflineDataset(dataset);

  onProgress?.({
    stage: 'done',
    percent: 100,
    detail: 'Локальная база импортирована',
  });

  return dataset;
}

export async function importAnnouncementJsonFile(
  file: File,
  currentAnnouncements: RawAnnouncement[]
): Promise<{merged: RawAnnouncement[]; addedCount: number}> {
  const text = await file.text();
  let parsed: unknown = JSON.parse(text);

  if (isEncryptedWrapper(parsed)) {
    parsed = await decryptWrapper<RawAnnouncementsPayload>(parsed, REPO_ARCHIVE_PASSPHRASE);
  }

  const typed = parsed as RawAnnouncementsPayload;
  if (!Array.isArray(typed?.announcements)) {
    throw new Error('Неверный формат файла объявлений (ожидается массив announcements).');
  }

  const before = currentAnnouncements.length;
  const merged = mergeAnnouncements(currentAnnouncements, typed.announcements);
  await saveOfflineAnnouncements(merged);
  return {merged, addedCount: Math.max(0, merged.length - before)};
}

export async function downloadAnnouncementsJson(
  announcements: RawAnnouncement[],
  encrypted = true
): Promise<void> {
  const cleanPayload: RawAnnouncementsPayload = {
    announcements: announcements.map(({isLocalOnly: _ignore, ...rest}) => rest),
  };

  const output = encrypted
    ? await encryptObject(cleanPayload, REPO_ARCHIVE_PASSPHRASE)
    : cleanPayload;

  const blob = new Blob([JSON.stringify(output, null, 2)], {
    type: 'application/json',
  });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = 'announcement.json';
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}
