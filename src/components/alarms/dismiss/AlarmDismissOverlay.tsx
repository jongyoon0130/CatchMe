import { useCallback, useEffect, useRef, useState } from 'react'
import { formatAlarmClockTime } from '../../../lib/alarms/userAlarms'
import { isDismissPhraseComplete } from '../../../lib/alarms/dismiss/alarmDismissPhrase'
import {
  dismissMatchProgress,
  hasWrongInput,
  isAwaitingNextLine,
  phraseMatchStates,
  type PhraseCharState,
} from '../../../lib/alarms/dismiss/alarmDismissMatch'
import { stopAlarmSoundLoop } from '../../../lib/alarms/alarmSound'
import { loadAlarmSettings } from '../../../lib/alarms/alarmStore'
import { stopNativeActiveAlarm, autoSyncAlarmsToNative } from '../../../lib/alarms/nativeAlarm'
import { stopRingingAlarm, markPhraseSessionDone, type RingingAlarm } from '../../../lib/alarms/alarmRingingStore'

const PHRASE_CLASS =
  'font-serif text-[18px] leading-[1.9] whitespace-pre-wrap break-words tracking-[0.01em]'

function TypingCursor() {
  return (
    <span
      aria-hidden
      className="inline-block w-[2px] h-[1.05em] bg-glow align-[-0.12em] mx-[1px] animate-pulse rounded-full"
    />
  )
}

function ghostChar(ch: string) {
  return ch === ' ' ? '\u00A0' : ch
}

/** 한 글자 칸 — 회색(목표)과 입력을 같은 격자 셀에 포개서 베이스라인·자리가 맞게 */
const CHAR_CELL =
  'inline-grid align-baseline [grid-template-areas:"stack"] [grid-template-columns:1fr] [grid-template-rows:1fr]'

function CharStack({
  expected,
  overlay,
  overlayClass,
}: {
  expected: string
  overlay?: string
  overlayClass?: string
}) {
  const ghost = ghostChar(expected)
  return (
    <span className={CHAR_CELL}>
      <span className="text-muted/28 [grid-area:stack] col-start-1 row-start-1 font-[inherit] leading-[inherit] tracking-[inherit]">
        {ghost}
      </span>
      {overlay ? (
        <span
          className={`[grid-area:stack] col-start-1 row-start-1 font-[inherit] leading-[inherit] tracking-[inherit] ${overlayClass ?? 'text-ink'}`}
        >
          {overlay}
        </span>
      ) : null}
    </span>
  )
}

/** 회색 목표 글자는 항상 아래에 두고, 친 글자만 위에 겹쳐 그린다 */
function renderCharState(state: PhraseCharState, key: string) {
  if (state.kind === 'extra') {
    return (
      <span key={key} className="text-status-error">
        {ghostChar(state.char)}
      </span>
    )
  }
  if (state.char === '\n') return <br key={key} />

  if (state.kind === 'pending') {
    return <CharStack key={key} expected={state.char} />
  }

  if (state.kind === 'wrong') {
    return (
      <CharStack
        key={key}
        expected={state.char}
        overlay={ghostChar(state.typed)}
        overlayClass="text-status-error"
      />
    )
  }

  return (
    <CharStack
      key={key}
      expected={state.char}
      overlay={ghostChar(state.char)}
      overlayClass="text-ink"
    />
  )
}

function PhraseDisplay({ phrase, typed }: { phrase: string; typed: string }) {
  const states = phraseMatchStates(phrase, typed)
  // 커서 = 입력이 실제로 멈춘 자리: 첫 pending 앞, pending이 없으면 맨 끝
  const cursorAt = states.findIndex((s) => s.kind === 'pending')

  return (
    <div className={`${PHRASE_CLASS} select-none pointer-events-none`} aria-hidden>
      {states.map((state, i) => {
        const key = `${i}-${state.kind}`
        const showCursor = cursorAt === i
        if (state.kind !== 'wrong' && state.kind !== 'extra' && state.char === '\n') {
          return (
            <span key={key}>
              <br />
              {showCursor ? <TypingCursor /> : null}
            </span>
          )
        }
        return (
          <span key={key}>
            {showCursor ? <TypingCursor /> : null}
            {renderCharState(state, `${key}-c`)}
          </span>
        )
      })}
      {cursorAt === -1 && states.length > 0 ? <TypingCursor /> : null}
    </div>
  )
}

function PhraseTypeMatch({
  phrase,
  value,
  onChange,
}: {
  phrase: string
  value: string
  onChange: (next: string) => void
}) {
  const inputRef = useRef<HTMLTextAreaElement>(null)
  const composing = useRef(false)
  const awaitingNextLine = isAwaitingNextLine(phrase, value)
  const wrong = hasWrongInput(phrase, value)
  const lineCount = Math.max(3, phrase.split('\n').length)

  useEffect(() => {
    const el = inputRef.current
    if (!el) return
    const timer = window.setTimeout(() => {
      el.focus({ preventScroll: true })
    }, 280)
    return () => window.clearTimeout(timer)
  }, [])

  const focusInput = () => {
    inputRef.current?.focus({ preventScroll: true })
  }

  /**
   * 커서는 항상 입력의 맨 끝 — 화면을 잘못 탭해 textarea 캐럿이 중간으로 가면
   * 다음 글자가 중간에 끼어들어 "커서가 꼬이는" 문제가 생긴다.
   * 단, 한글 조합 중에는 selection을 건드리면 조합이 깨지므로 건드리지 않는다.
   */
  const pinCaretToEnd = () => {
    const el = inputRef.current
    if (!el || composing.current) return
    const end = el.value.length
    if (el.selectionStart !== end || el.selectionEnd !== end) {
      el.setSelectionRange(end, end)
    }
  }

  const hint = !value.length
    ? '회색 글자는 그대로 두고, 그 위에 따라 치세요 · 줄바꿈은 자동으로 넘어가요'
    : wrong
      ? '빨간 글자는 내가 친 글자예요 — 지우고(⌫) 다시 치면 돼요'
      : awaitingNextLine
        ? '이어서 다음 줄을 치면 돼요 — Enter는 안 눌러도 돼요'
        : '맞으면 검정, 틀리면 빨간색으로 내가 친 글자가 보여요'

  return (
    <div>
      <div
        className="relative rounded-2xl border border-border/70 bg-surface-2/60 px-4 py-4 min-h-[9rem] cursor-text touch-manipulation"
        onClick={focusInput}
        role="group"
        aria-label="다짐 따라 입력"
      >
        <PhraseDisplay phrase={phrase} typed={value} />

        {/*
          핵심: 이 textarea의 value는 사용자가 친 그대로(raw)이며, 코드가 절대
          잘라서 되돌려 쓰지 않는다. 한글 IME는 조합 중간 상태("ㅇ"→"안")를
          거치는데, 그때 값을 재작성하면 React가 DOM을 리셋해 조합이 파괴되고
          아무것도 안 쳐지는 것처럼 보인다. 표시는 PhraseDisplay가 맡고,
          여기는 투명 입력층 역할만 한다.
        */}
        <textarea
          ref={inputRef}
          value={value}
          lang="ko"
          inputMode="text"
          spellCheck={false}
          autoComplete="off"
          autoCorrect="off"
          autoCapitalize="off"
          enterKeyHint="next"
          aria-label="다짐 문장 따라 입력"
          rows={lineCount}
          className={`absolute inset-0 w-full h-full resize-none bg-transparent text-transparent caret-transparent outline-none ${PHRASE_CLASS} z-10 px-4 py-4 [-webkit-text-fill-color:transparent]`}
          autoFocus
          onChange={(e) => {
            onChange(e.target.value)
          }}
          onCompositionStart={() => {
            composing.current = true
          }}
          onCompositionEnd={() => {
            composing.current = false
            pinCaretToEnd()
          }}
          onSelect={pinCaretToEnd}
          onFocus={pinCaretToEnd}
          onPaste={(e) => {
            // 붙여넣기로 통과하는 건 따라치기가 아니다
            e.preventDefault()
          }}
        />
      </div>

      {/* 안내는 입력 상자 밖 — 따라치는 글과 절대 겹치지 않는다 */}
      <p
        className={`mt-2 px-1 text-[11px] leading-relaxed ${
          wrong ? 'text-status-error font-medium' : awaitingNextLine ? 'text-glow font-medium' : 'text-muted/70'
        }`}
      >
        {hint}
      </p>
    </div>
  )
}

export function AlarmDismissOverlay({
  ringing,
  onDismissed,
}: {
  ringing: RingingAlarm
  onDismissed: () => void
}) {
  const [typed, setTyped] = useState('')
  const [done, setDone] = useState(false)
  const { trigger, alarmKitId } = ringing
  const typeToDismiss = loadAlarmSettings().typeToDismissEnabled
  // 빈 문구면 영원히 해제 불가능해진다 — 마지막 방어선
  const phrase = ringing.phrase?.trim() ? ringing.phrase : '안녕'

  const performDismiss = useCallback(() => {
    if (done) return
    setDone(true)
    stopAlarmSoundLoop()
    markPhraseSessionDone(trigger)
    stopRingingAlarm()
    void (async () => {
      await stopNativeActiveAlarm({ alarmId: trigger.alarmId, alarmKitId })
      await autoSyncAlarmsToNative(true)
    })()
    window.setTimeout(onDismissed, 320)
  }, [done, onDismissed, trigger, alarmKitId])

  const handleTyped = useCallback(
    (next: string) => {
      if (done) return
      setTyped(next)
      if (isDismissPhraseComplete(phrase, next)) {
        performDismiss()
      }
    },
    [done, phrase, performDismiss],
  )

  const progress = dismissMatchProgress(phrase, typed)
  const timeLabel = formatAlarmClockTime(trigger.time)

  return (
    <div
      className="fixed inset-0 z-[100] flex flex-col bg-void overscroll-none"
      role="dialog"
      aria-modal="true"
      aria-labelledby="alarm-dismiss-title"
    >
      <div className="flex-1 flex flex-col max-w-lg w-full mx-auto px-5 pt-12 pb-10 overflow-y-auto">
        <div className="mb-8">
          <p className="text-[11px] uppercase tracking-[0.18em] text-muted mb-3">알람</p>
          <h1
            id="alarm-dismiss-title"
            className="text-[28px] font-extrabold tracking-[-0.035em] text-ink leading-tight"
          >
            {trigger.label || '알람'}
          </h1>
          <p className="text-[40px] font-light tracking-[-0.04em] text-ink tabular-nums leading-none mt-3">
            {timeLabel.replace(/^오전 |^오후 /, '')}
          </p>
          <p className="text-[12px] text-muted mt-2">
            {timeLabel.startsWith('오전') ? '오전' : '오후'}
            {typeToDismiss ? ' · 회색 위에 검정/빨강으로 따라치기' : ' · 버튼으로 알람을 끌 수 있어요'}
          </p>
        </div>

        <div className="rounded-2xl border border-border/60 bg-surface p-5 shadow-[0_8px_28px_rgba(20,22,28,0.06)] flex flex-col">
          {typeToDismiss ? (
            <>
              <p className="text-[12px] text-muted mb-4 leading-relaxed">
                어젯밤의 내가 정한 다짐이에요. 회색 글자는 그대로 두고 그 위에 따라 치면
                알람이 꺼져요. 틀린 글자는 빨간색으로 내가 친 그대로 보여요.
              </p>

              <PhraseTypeMatch phrase={phrase} value={typed} onChange={handleTyped} />

              <div className="mt-5 pt-4 border-t border-border/60">
                <div className="flex items-center justify-between text-[11px] text-muted mb-1.5">
                  <span>진행</span>
                  <span className="tabular-nums font-medium text-ink/70">{progress}%</span>
                </div>
                <div className="h-1.5 rounded-full bg-surface-2 overflow-hidden">
                  <div
                    className="h-full rounded-full bg-glow transition-[width] duration-150"
                    style={{ width: `${progress}%` }}
                  />
                </div>
              </div>
            </>
          ) : (
            <>
              <p className="text-[12px] text-muted mb-4 leading-relaxed">오늘의 다짐이에요.</p>
              <p className={`${PHRASE_CLASS} text-ink/90 mb-5`}>{phrase}</p>
              <button
                type="button"
                disabled={done}
                onClick={performDismiss}
                className="w-full rounded-xl bg-ink py-3.5 text-sm font-bold text-surface disabled:opacity-50"
              >
                알람 끄기
              </button>
            </>
          )}
        </div>

        {done ? (
          <p className="text-center text-sm text-status-ok font-medium mt-5" role="status">
            잘 했어요. 좋은 하루 시작해요.
          </p>
        ) : null}
      </div>
    </div>
  )
}
