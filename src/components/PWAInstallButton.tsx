import React, { useState } from 'react';
import { Download, Smartphone, X } from 'lucide-react';
import { usePWAInstall } from '../hooks/usePWAInstall';

interface PWAInstallButtonProps {
  variant?: 'compact' | 'card';
}

export const PWAInstallButton: React.FC<PWAInstallButtonProps> = ({
  variant = 'compact',
}) => {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showIOSGuide, setShowIOSGuide] = useState(false);

  if (isInstalled) {
    return null;
  }

  if (isInstallable) {
    if (variant === 'card') {
      return (
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 py-4 border-t border-line">
          <div className="flex items-start gap-3">
            <div className="mt-0.5 text-accent shrink-0">
              <Smartphone className="w-5 h-5" />
            </div>
            <div>
              <p className="text-sm font-semibold text-ink">
                Встановити як додаток на телефон
              </p>
              <p className="text-xs text-ink-muted mt-0.5">
                Працюватиме офлайн із запуском з головного екрана Android, як звичайний додаток.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={install}
            className="min-h-[44px] inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl bg-accent text-accent-ink text-sm font-semibold hover:bg-accent-hover transition-colors whitespace-nowrap shrink-0 cursor-pointer active:scale-[0.98]"
          >
            <Download className="w-4 h-4" />
            Встановити
          </button>
        </div>
      );
    }

    return (
      <button
        type="button"
        onClick={install}
        className="min-h-[40px] inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-accent-soft text-accent text-xs font-semibold hover:opacity-90 transition-opacity whitespace-nowrap shrink-0 cursor-pointer"
      >
        <Download className="w-3.5 h-3.5" />
        Встановити
      </button>
    );
  }

  if (isIOS) {
    return (
      <>
        {variant === 'card' ? (
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 py-4 border-t border-line">
            <div>
              <p className="text-sm font-semibold text-ink">
                Додати на головний екран iPhone / iPad
              </p>
              <p className="text-xs text-ink-muted mt-0.5">
                Відкривайте трекер швидко без адресного рядка браузера.
              </p>
            </div>
            <button
              type="button"
              onClick={() => setShowIOSGuide(true)}
              className="min-h-[44px] inline-flex items-center justify-center gap-2 px-4 py-2 rounded-xl border border-line text-ink text-sm font-medium hover:bg-surface-subtle transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              Інструкція
            </button>
          </div>
        ) : (
          <button
            type="button"
            onClick={() => setShowIOSGuide(true)}
            className="min-h-[40px] inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-line text-ink text-xs font-medium hover:bg-surface-subtle transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Smartphone className="w-3.5 h-3.5" />
            Додати на екран
          </button>
        )}

        {showIOSGuide && (
          <div
            className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/50 backdrop-blur-xs p-0 sm:p-4"
            onClick={() => setShowIOSGuide(false)}
          >
            <div
              className="w-full sm:max-w-sm rounded-t-3xl sm:rounded-2xl bg-surface p-6 border border-line shadow-xl"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="w-10 h-1 bg-line rounded-full mx-auto mb-4 sm:hidden" />
              <div className="flex items-center justify-between mb-3">
                <h3 className="text-base font-semibold text-ink">
                  Встановлення на iOS
                </h3>
                <button
                  type="button"
                  onClick={() => setShowIOSGuide(false)}
                  className="min-h-[44px] min-w-[44px] -mr-2 flex items-center justify-center rounded-xl text-ink-muted hover:text-ink hover:bg-surface-subtle cursor-pointer"
                  aria-label="Закрити"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
              <ol className="space-y-2 text-sm text-ink-muted leading-relaxed list-decimal list-inside">
                <li>
                  Натисніть кнопку <strong className="text-ink">Поділитися</strong> у нижній панелі Safari.
                </li>
                <li>
                  Прокрутіть список і виберіть{' '}
                  <strong className="text-ink">На початковий екран</strong>.
                </li>
                <li>
                  Підтвердіть дію, натиснувши <strong className="text-ink">Додати</strong>.
                </li>
              </ol>
              <button
                type="button"
                onClick={() => setShowIOSGuide(false)}
                className="mt-5 w-full min-h-[44px] rounded-xl bg-accent text-accent-ink text-sm font-semibold hover:bg-accent-hover transition-colors cursor-pointer"
              >
                Зрозуміло
              </button>
            </div>
          </div>
        )}
      </>
    );
  }

  return null;
};
