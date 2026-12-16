import { createPortal } from 'react-dom'
import { useBodyScrollLock } from '../../hooks/useBodyScrollLock'
import { AlarmSettingsContent } from '../settings/alarms/AlarmSettingsContent'

interface Props {
  onClose: () => void
  onChanged?: () => void
}

/** @deprecated Use GlobalSettingsSheet via SettingsGearButton */
export function AlarmSettingsSheet({ onClose, onChanged }: Props) {
  useBodyScrollLock(true)

  const sheet = (
    <div
      className="fixed inset-0 z-[200] flex items-end justify-center overscroll-none touch-none"
      onClick={onClose}
      role="presentation"
    >
      <div className="absolute inset-0 bg-ink/30" aria-hidden />
      <div
        className="relative z-10 flex w-full max-w-lg max-h-[92vh] flex-col rounded-t-[28px] bg-surface shadow-[0_-12px_40px_rgba(20,22,28,0.12)] animate-fade-up"
        onClick={(e) => e.stopPropagation()}
        role="dialog"
        aria-modal="true"
        aria-label="알람 설정"
      >
        <div className="shrink-0 px-5 pt-4 pb-3 border-b border-border/40">
          <div className="mx-auto mb-4 h-1 w-10 rounded-full bg-border" />
          <div className="flex items-center justify-between">
            <div className="w-10" />
            <h2 className="text-[15px] font-bold text-ink">알람 설정</h2>
            <button type="button" onClick={onClose} className="text-sm font-bold text-ink px-1 py-1">
              닫기
            </button>
          </div>
        </div>
        <div className="flex-1 min-h-0 overflow-y-auto overscroll-y-contain touch-pan-y px-5 py-4 pb-8">
          <AlarmSettingsContent onChanged={onChanged} />
        </div>
      </div>
    </div>
  )

  if (typeof document === 'undefined') return sheet
  return createPortal(sheet, document.body)
}
