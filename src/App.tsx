import React, {useCallback, useEffect, useRef, useState} from 'react';
import {
  Bell,
  CalendarDays,
  CloudDownload,
  Database,
  FileUp,
  Moon,
  RefreshCw,
  Search,
  Sun,
  WifiOff,
} from 'lucide-react';
import type {
  AppTab,
  OfflineDataset,
  RawAnnouncement,
  SyncProgress,
  ViewMode,
} from './types/schedule';
import {
  clearOfflineDatabase,
  loadOfflineAnnouncements,
  loadOfflineDataset,
  loadPreferences,
  saveOfflineAnnouncements,
  savePreferences,
  type UserPreferences,
} from './lib/offlineDb';
import {
  downloadAnnouncementsJson,
  importAnnouncementJsonFile,
  importScheduleJsonFile,
  syncFromRepository,
} from './lib/syncService';
import {IPE_AUDITORIES} from './lib/scheduleEngine';
import {useOnlineStatus} from './hooks/useOnlineStatus';
import {usePWAInstall} from './hooks/usePWAInstall';
import {PWAInstallButton} from './components/PWAInstallButton';
import {ScheduleView} from './components/ScheduleView';
import {SearchView} from './components/SearchView';
import {AnnouncementsView} from './components/AnnouncementsView';
import {OfflineManagerView} from './components/OfflineManagerView';
import {AnnouncementModal} from './components/AnnouncementModal';

const NAV_ITEMS: {id: AppTab; label: string; icon: React.ComponentType<{className?: string}>}[] = [
  {id: 'schedule', label: 'Кабинеты', icon: CalendarDays},
  {id: 'search', label: 'Поиск', icon: Search},
  {id: 'announcements', label: 'Объявления', icon: Bell},
  {id: 'offline', label: 'Офлайн', icon: Database},
];

export default function App() {
  const isOnline = useOnlineStatus();
  const {isInstalled} = usePWAInstall();

  const [activeTab, setActiveTab] = useState<AppTab>('schedule');
  const [prefs, setPrefs] = useState<UserPreferences>(() => loadPreferences());
  const [selectedDate, setSelectedDate] = useState<Date>(() => {
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    return today;
  });

  const [dataset, setDataset] = useState<OfflineDataset | null>(null);
  const [announcements, setAnnouncements] = useState<RawAnnouncement[]>([]);
  const [isBooting, setIsBooting] = useState(true);
  const [syncProgress, setSyncProgress] = useState<SyncProgress>({
    stage: 'idle',
    percent: 0,
    detail: '',
  });
  const [toast, setToast] = useState<string | null>(null);

  // Announcement modal state
  const [annModalOpen, setAnnModalOpen] = useState(false);
  const [editingAnn, setEditingAnn] = useState<RawAnnouncement | null>(null);
  const [annDefaults, setAnnDefaults] = useState({
    auditory: IPE_AUDITORIES[0] as string,
    start: '08:30',
    end: '09:55',
  });

  const initialFileInputRef = useRef<HTMLInputElement | null>(null);
  const syncStartedRef = useRef(false);

  const showToast = useCallback((message: string) => {
    setToast(message);
    window.setTimeout(() => {
      setToast((curr) => (curr === message ? null : curr));
    }, 3600);
  }, []);

  // Sync dark mode class on <html>
  useEffect(() => {
    const root = document.documentElement;
    if (prefs.theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    savePreferences(prefs);
  }, [prefs]);

  const handleSync = useCallback(async () => {
    try {
      const result = await syncFromRepository((progress) => {
        setSyncProgress(progress);
      });
      setDataset(result.dataset);
      setAnnouncements(result.announcements);
      showToast('Расписание обновлено и сохранено офлайн');
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Не удалось загрузить базу';
      setSyncProgress({
        stage: 'error',
        percent: 0,
        detail: msg,
      });
    }
  }, [showToast]);

  // Boot: load instantly from IndexedDB; if empty & online, auto-sync once
  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const [cachedDataset, cachedAnns] = await Promise.all([
          loadOfflineDataset(),
          loadOfflineAnnouncements(),
        ]);
        if (!active) return;

        if (cachedDataset) {
          setDataset(cachedDataset);
          setAnnouncements(cachedAnns);
          setIsBooting(false);
        } else {
          setIsBooting(false);
          if (navigator.onLine && !syncStartedRef.current) {
            syncStartedRef.current = true;
            await handleSync();
          }
        }
      } catch {
        if (active) setIsBooting(false);
      }
    })();
    return () => {
      active = false;
    };
  }, [handleSync]);

  const handleImportScheduleFile = async (file: File) => {
    try {
      const imported = await importScheduleJsonFile(file, (p) => setSyncProgress(p));
      setDataset(imported);
      showToast(`Файл ${file.name} сохранён в офлайн-хранилище`);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Ошибка чтения файла';
      setSyncProgress({stage: 'error', percent: 0, detail: msg});
    }
  };

  const handleImportAnnouncementsFile = async (file: File) => {
    try {
      const {merged, addedCount} = await importAnnouncementJsonFile(file, announcements);
      setAnnouncements(merged);
      showToast(`Импорт завершён: добавлено ${addedCount} объявлений`);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Ошибка импорта объявлений';
      showToast(msg);
    }
  };

  const handleSaveAnnouncement = async (item: RawAnnouncement, isEdit: boolean) => {
    const next = isEdit
      ? announcements.map((a) => (a._id === item._id ? item : a))
      : [item, ...announcements];
    setAnnouncements(next);
    await saveOfflineAnnouncements(next);
    setAnnModalOpen(false);
    setEditingAnn(null);
    showToast(isEdit ? 'Объявление обновлено' : 'Объявление добавлено локально');
  };

  const handleDeleteAnnouncement = async (id: string) => {
    const next = announcements.filter((a) => a._id !== id);
    setAnnouncements(next);
    await saveOfflineAnnouncements(next);
    setAnnModalOpen(false);
    setEditingAnn(null);
    showToast('Объявление удалено');
  };

  const handleClearCache = async () => {
    await clearOfflineDatabase();
    setDataset(null);
    setAnnouncements([]);
    setSyncProgress({stage: 'idle', percent: 0, detail: ''});
    showToast('Локальный кэш очищен');
  };

  const toggleTheme = () => {
    setPrefs((p) => ({...p, theme: p.theme === 'dark' ? 'light' : 'dark'}));
  };

  const togglePinAuditory = (auditory: string) => {
    setPrefs((p) => {
      const exists = p.pinnedAuditories.includes(auditory);
      return {
        ...p,
        pinnedAuditories: exists
          ? p.pinnedAuditories.filter((a) => a !== auditory)
          : [...p.pinnedAuditories, auditory],
      };
    });
  };

  const isSyncing =
    syncProgress.stage === 'downloading' ||
    syncProgress.stage === 'decrypting' ||
    syncProgress.stage === 'indexing';

  return (
    <div className="min-h-screen flex flex-col bg-[#F5F7FA] dark:bg-[#0B1120] text-slate-900 dark:text-slate-100">
      {/* DESKTOP TOP BAR: Strict 3-zone contract */}
      <header className="hidden md:block sticky top-0 z-30 bg-white/90 dark:bg-slate-950/90 backdrop-blur-md border-b border-slate-200 dark:border-slate-800">
        <div className="max-w-7xl mx-auto px-6 h-16 flex items-center justify-between gap-8">
          {/* Zone 1: Single text wordmark */}
          <button
            type="button"
            onClick={() => setActiveTab('schedule')}
            className="font-display text-lg font-bold tracking-tight text-slate-900 dark:text-white whitespace-nowrap shrink-0 cursor-pointer"
          >
            Расписание Кабинетов
          </button>

          {/* Zone 2: 4 clean single-line text nav links */}
          <nav className="flex items-center gap-6 text-sm font-medium" aria-label="Основная навигация">
            {NAV_ITEMS.map((item) => {
              const active = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setActiveTab(item.id)}
                  className={`py-1 transition-colors whitespace-nowrap shrink-0 border-b-2 cursor-pointer ${
                    active
                      ? 'text-blue-700 dark:text-blue-400 border-blue-700 dark:border-blue-400 font-semibold'
                      : 'text-slate-600 dark:text-slate-400 border-transparent hover:text-slate-900 dark:hover:text-white'
                  }`}
                >
                  {item.label}
                </button>
              );
            })}
          </nav>

          {/* Zone 3: 1 primary action */}
          <div className="flex items-center gap-3 shrink-0">
            {!isInstalled ? (
              <PWAInstallButton variant="primary" />
            ) : (
              <button
                type="button"
                disabled={isSyncing || !isOnline}
                onClick={handleSync}
                className="min-h-[40px] px-4 rounded-lg bg-blue-700 hover:bg-blue-800 disabled:opacity-50 text-white text-sm font-medium inline-flex items-center gap-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <RefreshCw className={`w-4 h-4 ${isSyncing ? 'animate-spin' : ''}`} />
                <span>Обновить</span>
              </button>
            )}
          </div>
        </div>
      </header>

      {/* MOBILE TOP APP BAR (52px compact height) */}
      <header className="md:hidden sticky top-0 z-30 h-[52px] px-4 bg-white/90 dark:bg-slate-950/90 backdrop-blur-md border-b border-slate-200 dark:border-slate-800 flex items-center justify-between gap-3">
        <span className="font-display text-base font-bold tracking-tight text-slate-900 dark:text-white truncate">
          Расписание
        </span>
        <div className="flex items-center gap-0.5 shrink-0">
          <PWAInstallButton variant="compact" />
          <button
            type="button"
            onClick={toggleTheme}
            aria-label={prefs.theme === 'dark' ? 'Включить светлую тему' : 'Включить тёмную тему'}
            className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
          >
            {prefs.theme === 'dark' ? <Sun className="w-5 h-5" /> : <Moon className="w-5 h-5" />}
          </button>
        </div>
      </header>

      {/* MAIN CONTENT */}
      <main className="flex-1 w-full max-w-7xl mx-auto px-4 sm:px-6 pt-4 sm:pt-6 pb-24 md:pb-12">
        {/* Desktop subtle utility bar for theme & offline status (below top bar) */}
        <div className="hidden md:flex items-center justify-between gap-4 mb-4 text-xs text-slate-500 dark:text-slate-400">
          <div className="flex items-center gap-2">
            <span>Источник: bzrkr.github.io/raspisanieoffline</span>
            {dataset?.meta.generatedAt && (
              <>
                <span aria-hidden="true">·</span>
                <span className="font-mono-tabular">
                  Выгрузка от{' '}
                  {new Date(dataset.meta.generatedAt).toLocaleDateString('ru-RU')}
                </span>
              </>
            )}
          </div>
          <button
            type="button"
            onClick={toggleTheme}
            className="inline-flex items-center gap-1.5 text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white transition-colors cursor-pointer"
          >
            {prefs.theme === 'dark' ? (
              <>
                <Sun className="w-3.5 h-3.5" />
                <span>Светлая тема</span>
              </>
            ) : (
              <>
                <Moon className="w-3.5 h-3.5" />
                <span>Тёмная тема</span>
              </>
            )}
          </button>
        </div>

        {/* Boot / First-sync state when database is not yet cached */}
        {isBooting ? (
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-10 text-center space-y-3">
            <RefreshCw className="w-6 h-6 mx-auto text-blue-700 dark:text-blue-400 animate-spin" />
            <p className="text-sm font-medium text-slate-600 dark:text-slate-300">
              Открытие локальной базы расписания...
            </p>
          </div>
        ) : !dataset && activeTab !== 'offline' ? (
          <section className="max-w-xl mx-auto bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 sm:p-8 space-y-5">
            <div className="space-y-2">
              <h1 className="text-2xl font-bold text-slate-900 dark:text-white">
                Загрузка расписания для работы офлайн
              </h1>
              <p className="text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
                База скачивается один раз из репозитория{' '}
                <strong className="font-mono-tabular text-slate-800 dark:text-slate-200">
                  bzrkr.github.io/raspisanieoffline
                </strong>{' '}
                и сохраняется в памяти телефона. После этого интернет больше не нужен.
              </p>
            </div>

            {isSyncing && (
              <div className="space-y-2">
                <div className="flex items-center justify-between text-xs font-medium text-slate-700 dark:text-slate-300">
                  <span>{syncProgress.detail}</span>
                  <span className="font-mono-tabular font-bold">{syncProgress.percent}%</span>
                </div>
                <div className="w-full h-2.5 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                  <div
                    className="h-full bg-blue-700 dark:bg-blue-500 rounded-full transition-all duration-200"
                    style={{width: `${syncProgress.percent}%`}}
                  />
                </div>
              </div>
            )}

            {syncProgress.stage === 'error' && (
              <div className="rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800/60 p-3.5 text-xs text-rose-700 dark:text-rose-300">
                {syncProgress.detail}
              </div>
            )}

            <div className="flex flex-col sm:flex-row gap-2.5">
              <button
                type="button"
                disabled={isSyncing || !isOnline}
                onClick={handleSync}
                className="flex-1 min-h-[48px] px-5 rounded-xl bg-blue-700 hover:bg-blue-800 disabled:opacity-50 text-white text-sm font-semibold inline-flex items-center justify-center gap-2 transition-colors cursor-pointer"
              >
                <CloudDownload className="w-4 h-4" />
                <span>{isSyncing ? 'Загрузка...' : 'Скачать базу сейчас'}</span>
              </button>

              <input
                ref={initialFileInputRef}
                type="file"
                accept="application/json,.json"
                className="hidden"
                onChange={(e) => {
                  const f = e.target.files?.[0];
                  if (f) handleImportScheduleFile(f);
                  e.target.value = '';
                }}
              />
              <button
                type="button"
                disabled={isSyncing}
                onClick={() => initialFileInputRef.current?.click()}
                className="min-h-[48px] px-4 rounded-xl border border-slate-200 dark:border-slate-700 text-slate-800 dark:text-slate-100 hover:bg-slate-50 dark:hover:bg-slate-800 text-sm font-semibold inline-flex items-center justify-center gap-2 transition-colors cursor-pointer"
              >
                <FileUp className="w-4 h-4" />
                <span>Открыть schedules.json</span>
              </button>
            </div>
          </section>
        ) : (
          <>
            {activeTab === 'schedule' && dataset && (
              <ScheduleView
                dataset={dataset}
                announcements={announcements}
                selectedDate={selectedDate}
                onChangeDate={setSelectedDate}
                show602={prefs.show602}
                onToggle602={() => setPrefs((p) => ({...p, show602: !p.show602}))}
                showAllAuditories={prefs.showAllAuditories}
                onToggleAllAuditories={() =>
                  setPrefs((p) => ({...p, showAllAuditories: !p.showAllAuditories}))
                }
                showScheduleAnnouncements={prefs.showScheduleAnnouncements}
                onToggleScheduleAnnouncements={() =>
                  setPrefs((p) => ({
                    ...p,
                    showScheduleAnnouncements: !p.showScheduleAnnouncements,
                  }))
                }
                pinnedAuditories={prefs.pinnedAuditories}
                viewMode={prefs.viewMode}
                onChangeViewMode={(mode: ViewMode) => setPrefs((p) => ({...p, viewMode: mode}))}
                onOpenNewAnnouncement={(auditory, start, end) => {
                  setEditingAnn(null);
                  setAnnDefaults({auditory, start, end});
                  setAnnModalOpen(true);
                }}
                onEditAnnouncement={(annId) => {
                  const found = announcements.find((a) => a._id === annId) || null;
                  if (found) {
                    setEditingAnn(found);
                    setAnnModalOpen(true);
                  }
                }}
              />
            )}

            {activeTab === 'search' && dataset && (
              <SearchView
                dataset={dataset}
                selectedDate={selectedDate}
                pinnedAuditories={prefs.pinnedAuditories}
                onTogglePinAuditory={togglePinAuditory}
              />
            )}

            {activeTab === 'announcements' && (
              <AnnouncementsView
                announcements={announcements}
                selectedDate={selectedDate}
                onAddNew={() => {
                  setEditingAnn(null);
                  setAnnDefaults({
                    auditory: IPE_AUDITORIES[0],
                    start: '08:30',
                    end: '09:55',
                  });
                  setAnnModalOpen(true);
                }}
                onEdit={(ann) => {
                  setEditingAnn(ann);
                  setAnnModalOpen(true);
                }}
                onImportFile={handleImportAnnouncementsFile}
                onExportFile={(encrypted) => downloadAnnouncementsJson(announcements, encrypted)}
              />
            )}

            {activeTab === 'offline' && (
              <OfflineManagerView
                meta={dataset?.meta || null}
                isOnline={isOnline}
                syncProgress={syncProgress}
                onSyncNow={handleSync}
                onImportScheduleFile={handleImportScheduleFile}
                onClearCache={handleClearCache}
              />
            )}
          </>
        )}
      </main>

      {/* REAL CONNECTIVITY OFFLINE INDICATOR (non-intrusive, only when offline) */}
      {!isOnline && (
        <div
          role="status"
          className="fixed bottom-20 md:bottom-4 left-4 z-40 flex items-center gap-2 rounded-xl bg-amber-600 text-white px-3.5 py-2 text-xs font-semibold shadow-lg"
        >
          <WifiOff className="w-3.5 h-3.5 shrink-0" />
          <span>Офлайн-режим — используется локальная база</span>
        </div>
      )}

      {/* INLINE TOAST FEEDBACK */}
      {toast && (
        <div
          role="status"
          className="fixed bottom-20 md:bottom-5 right-4 z-50 max-w-xs rounded-xl bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-900 px-4 py-2.5 text-xs font-semibold shadow-lg"
        >
          {toast}
        </div>
      )}

      {/* MOBILE BOTTOM NAVIGATION BAR (Thumb-Zone Anchor) */}
      <nav
        aria-label="Мобильная навигация"
        className="md:hidden fixed bottom-0 left-0 right-0 z-40 bg-white/95 dark:bg-slate-950/95 backdrop-blur-md border-t border-slate-200 dark:border-slate-800 pb-safe"
      >
        <div className="grid grid-cols-4 h-16 items-center">
          {NAV_ITEMS.map(({id, label, icon: Icon}) => {
            const active = activeTab === id;
            return (
              <button
                key={id}
                type="button"
                onClick={() => setActiveTab(id)}
                className={`min-h-[48px] flex flex-col items-center justify-center gap-1 transition-colors cursor-pointer ${
                  active
                    ? 'text-blue-700 dark:text-blue-400'
                    : 'text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
                }`}
              >
                <Icon className="w-[22px] h-[22px]" />
                <span className="text-[11px] font-medium tracking-tight leading-none">
                  {label}
                </span>
              </button>
            );
          })}
        </div>
      </nav>

      {/* ADD / EDIT ANNOUNCEMENT MODAL */}
      <AnnouncementModal
        isOpen={annModalOpen}
        editingAnnouncement={editingAnn}
        defaultAuditory={annDefaults.auditory}
        defaultDate={selectedDate}
        defaultStart={annDefaults.start}
        defaultEnd={annDefaults.end}
        allAuditories={dataset?.allAuditories || [...IPE_AUDITORIES]}
        teachers={dataset?.teachers || []}
        allGroups={dataset?.allGroups || []}
        onSave={handleSaveAnnouncement}
        onDelete={handleDeleteAnnouncement}
        onClose={() => {
          setAnnModalOpen(false);
          setEditingAnn(null);
        }}
      />
    </div>
  );
}
