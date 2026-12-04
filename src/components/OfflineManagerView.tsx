import React, {useRef, useState} from 'react';
import {
  CheckCircle2,
  Database,
  ExternalLink,
  FileUp,
  RefreshCw,
  Smartphone,
  Trash2,
  Wifi,
  WifiOff,
} from 'lucide-react';
import type {OfflineMeta, SyncProgress} from '../types/schedule';
import {REPO_BASE_URL} from '../lib/scheduleEngine';
import {PWAInstallButton} from './PWAInstallButton';

interface OfflineManagerViewProps {
  meta: OfflineMeta | null;
  isOnline: boolean;
  syncProgress: SyncProgress;
  onSyncNow: () => void;
  onImportScheduleFile: (file: File) => void;
  onClearCache: () => void;
}

export const OfflineManagerView: React.FC<OfflineManagerViewProps> = ({
  meta,
  isOnline,
  syncProgress,
  onSyncNow,
  onImportScheduleFile,
  onClearCache,
}) => {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [confirmClear, setConfirmClear] = useState(false);

  const isSyncing =
    syncProgress.stage === 'downloading' ||
    syncProgress.stage === 'decrypting' ||
    syncProgress.stage === 'indexing';

  const formatDateTime = (iso: string | null | undefined) => {
    if (!iso) return '—';
    const d = new Date(iso);
    if (Number.isNaN(d.getTime())) return iso;
    return d.toLocaleString('ru-RU', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  };

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        {/* Main Offline Sync Card */}
        <section className="lg:col-span-7 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 sm:p-6 space-y-5">
          <div className="flex items-start justify-between gap-4">
            <div>
              <h1 className="text-xl font-bold text-slate-900 dark:text-white">
                Автономная база расписания
              </h1>
              <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
                После загрузки вся база сохраняется в IndexedDB устройства и открывается мгновенно в авиарежиме.
              </p>
            </div>
            <div className="shrink-0 flex items-center gap-1.5 text-xs font-semibold">
              {isOnline ? (
                <span className="inline-flex items-center gap-1.5 text-emerald-700 dark:text-emerald-400">
                  <Wifi className="w-4 h-4" />
                  <span>В сети</span>
                </span>
              ) : (
                <span className="inline-flex items-center gap-1.5 text-amber-700 dark:text-amber-400">
                  <WifiOff className="w-4 h-4" />
                  <span>Офлайн</span>
                </span>
              )}
            </div>
          </div>

          {/* Sync status banner */}
          {meta ? (
            <div className="rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200/80 dark:border-slate-800 p-4 space-y-3">
              <div className="flex items-center gap-2 text-sm font-semibold text-emerald-700 dark:text-emerald-400">
                <CheckCircle2 className="w-4 h-4 shrink-0" />
                <span>База сохранена на устройстве — интернет не требуется</span>
              </div>

              <dl className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-1 text-xs">
                <div>
                  <dt className="text-slate-500 dark:text-slate-400">Занятий</dt>
                  <dd className="mt-0.5 text-base font-bold font-mono-tabular text-slate-900 dark:text-white">
                    {meta.lessonCount.toLocaleString('ru-RU')}
                  </dd>
                </div>
                <div>
                  <dt className="text-slate-500 dark:text-slate-400">Аудиторий</dt>
                  <dd className="mt-0.5 text-base font-bold font-mono-tabular text-slate-900 dark:text-white">
                    {meta.auditoryCount}
                  </dd>
                </div>
                <div>
                  <dt className="text-slate-500 dark:text-slate-400">Преподавателей</dt>
                  <dd className="mt-0.5 text-base font-bold font-mono-tabular text-slate-900 dark:text-white">
                    {meta.teacherCount}
                  </dd>
                </div>
                <div>
                  <dt className="text-slate-500 dark:text-slate-400">Объявлений</dt>
                  <dd className="mt-0.5 text-base font-bold font-mono-tabular text-slate-900 dark:text-white">
                    {meta.announcementCount}
                  </dd>
                </div>
              </dl>

              <div className="pt-3 border-t border-slate-200/70 dark:border-slate-800 text-xs text-slate-500 dark:text-slate-400 space-y-1">
                <div>
                  Выгрузка ИИС (schedules.json):{' '}
                  <strong className="font-mono-tabular text-slate-700 dark:text-slate-300">
                    {formatDateTime(meta.generatedAt)}
                  </strong>
                </div>
                <div>
                  Синхронизация на устройстве:{' '}
                  <strong className="font-mono-tabular text-slate-700 dark:text-slate-300">
                    {formatDateTime(meta.syncedAt)}
                  </strong>
                </div>
              </div>
            </div>
          ) : (
            <div className="rounded-xl bg-amber-50/70 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800/60 p-4 text-sm text-amber-800 dark:text-amber-300">
              Локальная база ещё не загружена. Нажмите «Обновить базу» при подключении к интернету или выберите файл schedules.json с телефона.
            </div>
          )}

          {/* Live sync progress bar */}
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

          {/* Action buttons */}
          <div className="flex flex-col sm:flex-row gap-2.5">
            <button
              type="button"
              disabled={isSyncing || !isOnline}
              onClick={onSyncNow}
              className="flex-1 min-h-[48px] px-5 rounded-xl bg-blue-700 hover:bg-blue-800 disabled:opacity-50 disabled:cursor-not-allowed text-white text-sm font-semibold inline-flex items-center justify-center gap-2 transition-colors cursor-pointer"
            >
              <RefreshCw className={`w-4 h-4 ${isSyncing ? 'animate-spin' : ''}`} />
              <span>
                {isSyncing
                  ? 'Синхронизация...'
                  : isOnline
                    ? 'Обновить базу с bzrkr.github.io'
                    : 'Нет интернета для обновления'}
              </span>
            </button>

            <input
              ref={fileInputRef}
              type="file"
              accept="application/json,.json"
              className="hidden"
              onChange={(e) => {
                const f = e.target.files?.[0];
                if (f) onImportScheduleFile(f);
                e.target.value = '';
              }}
            />
            <button
              type="button"
              disabled={isSyncing}
              onClick={() => fileInputRef.current?.click()}
              className="min-h-[48px] px-4 rounded-xl border border-slate-200 dark:border-slate-700 text-slate-800 dark:text-slate-100 hover:bg-slate-50 dark:hover:bg-slate-800 text-sm font-semibold inline-flex items-center justify-center gap-2 transition-colors whitespace-nowrap cursor-pointer"
            >
              <FileUp className="w-4 h-4" />
              <span>Загрузить schedules.json</span>
            </button>
          </div>

          <div className="pt-3 border-t border-slate-100 dark:border-slate-800 flex flex-wrap items-center justify-between gap-3 text-xs text-slate-500 dark:text-slate-400">
            <a
              href={REPO_BASE_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 hover:text-blue-700 dark:hover:text-blue-400 transition-colors"
            >
              <Database className="w-3.5 h-3.5" />
              <span>Источник: bzrkr.github.io/raspisanieoffline</span>
              <ExternalLink className="w-3 h-3" />
            </a>

            {meta && (
              confirmClear ? (
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      setConfirmClear(false);
                      onClearCache();
                    }}
                    className="min-h-[36px] px-3 rounded-lg bg-rose-600 text-white font-semibold cursor-pointer"
                  >
                    Подтвердить очистку
                  </button>
                  <button
                    type="button"
                    onClick={() => setConfirmClear(false)}
                    className="min-h-[36px] px-2.5 text-slate-500 hover:text-slate-800 dark:hover:text-slate-200 cursor-pointer"
                  >
                    Отмена
                  </button>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => setConfirmClear(true)}
                  className="inline-flex items-center gap-1 text-rose-600 dark:text-rose-400 hover:underline cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  <span>Очистить локальный кэш</span>
                </button>
              )
            )}
          </div>
        </section>

        {/* Android Install & Offline How-To Card */}
        <section className="lg:col-span-5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 sm:p-6 flex flex-col justify-between gap-5">
          <div className="space-y-4">
            <div className="flex items-center gap-2.5">
              <Smartphone className="w-5 h-5 text-blue-700 dark:text-blue-400" />
              <h2 className="text-lg font-bold text-slate-900 dark:text-white">
                Установка на Android
              </h2>
            </div>

            <p className="text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
              Приложение работает как полноценный автономный Android-клиент (PWA): запускается на весь экран с рабочего стола и открывает расписание даже в корпусах без связи.
            </p>

            <ol className="space-y-3 text-sm text-slate-700 dark:text-slate-300">
              <li className="flex items-start gap-2.5">
                <span className="font-mono-tabular font-bold text-blue-700 dark:text-blue-400">01.</span>
                <span>Один раз синхронизируйте базу расписания по Wi-Fi или мобильной сети.</span>
              </li>
              <li className="flex items-start gap-2.5">
                <span className="font-mono-tabular font-bold text-blue-700 dark:text-blue-400">02.</span>
                <span>Нажмите кнопку установки ниже или «Установить приложение» в меню Chrome.</span>
              </li>
              <li className="flex items-start gap-2.5">
                <span className="font-mono-tabular font-bold text-blue-700 dark:text-blue-400">03.</span>
                <span>Пользуйтесь расписанием, поиском и объявлениями полностью без интернета.</span>
              </li>
            </ol>
          </div>

          <PWAInstallButton variant="card" />
        </section>
      </div>
    </div>
  );
};
