import React, {useState} from 'react';
import {Download, Share, Smartphone, X} from 'lucide-react';
import {usePWAInstall} from '../hooks/usePWAInstall';

interface PWAInstallButtonProps {
  variant?: 'primary' | 'compact' | 'card';
}

export const PWAInstallButton: React.FC<PWAInstallButtonProps> = ({variant = 'primary'}) => {
  const {isInstallable, isInstalled, isIOS, isAndroid, install} = usePWAInstall();
  const [showGuide, setShowGuide] = useState(false);

  if (isInstalled) {
    return null;
  }

  const handleClick = async () => {
    if (isInstallable) {
      await install();
    } else {
      setShowGuide(true);
    }
  };

  return (
    <>
      {variant === 'card' ? (
        <button
          type="button"
          onClick={handleClick}
          className="w-full min-h-[48px] flex items-center justify-center gap-2 rounded-xl bg-blue-700 hover:bg-blue-800 active:scale-[0.99] text-white font-semibold text-sm px-5 py-3 transition-all whitespace-nowrap cursor-pointer"
        >
          <Smartphone className="w-4 h-4 shrink-0" />
          <span>{isInstallable ? 'Установить на Android' : 'Как установить на телефон'}</span>
        </button>
      ) : variant === 'compact' ? (
        <button
          type="button"
          onClick={handleClick}
          aria-label="Установить приложение"
          className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl text-blue-700 dark:text-blue-400 hover:bg-blue-50 dark:hover:bg-blue-950/50 transition-colors cursor-pointer"
          title="Установить приложение на устройство"
        >
          <Download className="w-5 h-5" />
        </button>
      ) : (
        <button
          type="button"
          onClick={handleClick}
          className="min-h-[40px] flex items-center gap-2 rounded-lg bg-blue-700 hover:bg-blue-800 text-white text-sm font-medium px-4 py-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          <Download className="w-4 h-4 shrink-0" />
          <span>Установить</span>
        </button>
      )}

      {showGuide && (
        <div
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-slate-950/50 backdrop-blur-xs p-0 sm:p-4"
          onClick={() => setShowGuide(false)}
        >
          <div
            className="w-full sm:max-w-md rounded-t-3xl sm:rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-6 shadow-xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="w-10 h-1.5 bg-slate-300 dark:bg-slate-700 rounded-full mx-auto mb-4 sm:hidden" />
            <div className="flex items-start justify-between gap-4">
              <div>
                <h3 className="text-lg font-bold text-slate-900 dark:text-white">
                  Установка на {isIOS ? 'iPhone / iPad' : 'Android'}
                </h3>
                <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
                  Приложение будет запускаться с рабочего стола как нативное и работать без интернета.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowGuide(false)}
                aria-label="Закрыть"
                className="min-h-[44px] min-w-[44px] -mt-2 -mr-2 flex items-center justify-center rounded-xl text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {isIOS ? (
              <ol className="mt-5 space-y-3 text-sm text-slate-700 dark:text-slate-300">
                <li className="flex items-start gap-3">
                  <span className="font-mono-tabular font-semibold text-blue-700 dark:text-blue-400">1.</span>
                  <span>
                    Нажмите кнопку <Share className="inline w-4 h-4 mx-0.5 align-text-bottom" />{' '}
                    <strong>Поделиться</strong> на нижней панели Safari.
                  </span>
                </li>
                <li className="flex items-start gap-3">
                  <span className="font-mono-tabular font-semibold text-blue-700 dark:text-blue-400">2.</span>
                  <span>
                    Выберите пункт <strong>На экран «Домой»</strong>.
                  </span>
                </li>
                <li className="flex items-start gap-3">
                  <span className="font-mono-tabular font-semibold text-blue-700 dark:text-blue-400">3.</span>
                  <span>
                    Нажмите <strong>Добавить</strong> — иконка «Расписание» появится на главном экране.
                  </span>
                </li>
              </ol>
            ) : (
              <ol className="mt-5 space-y-3 text-sm text-slate-700 dark:text-slate-300">
                <li className="flex items-start gap-3">
                  <span className="font-mono-tabular font-semibold text-blue-700 dark:text-blue-400">1.</span>
                  <span>
                    Откройте эту страницу в <strong>Google Chrome</strong> на Android
                    {isAndroid ? '' : ' (или в Chrome / Edge на компьютере)'}.
                  </span>
                </li>
                <li className="flex items-start gap-3">
                  <span className="font-mono-tabular font-semibold text-blue-700 dark:text-blue-400">2.</span>
                  <span>
                    Нажмите меню <strong>⋮</strong> в правом верхнем углу браузера.
                  </span>
                </li>
                <li className="flex items-start gap-3">
                  <span className="font-mono-tabular font-semibold text-blue-700 dark:text-blue-400">3.</span>
                  <span>
                    Выберите <strong>Установить приложение</strong> или{' '}
                    <strong>Добавить на главный экран</strong>.
                  </span>
                </li>
              </ol>
            )}

            <button
              type="button"
              onClick={() => setShowGuide(false)}
              className="mt-6 w-full min-h-[44px] rounded-xl bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-900 text-sm font-semibold hover:opacity-90 transition-opacity cursor-pointer"
            >
              Понятно
            </button>
          </div>
        </div>
      )}
    </>
  );
};
