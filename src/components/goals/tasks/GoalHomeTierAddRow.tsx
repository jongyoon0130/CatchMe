import { useEffect, useMemo, useRef, useState } from 'react'
import type { GoalPlan } from '../../../types/goalPlan'
import type { DateSlots } from '../../../lib/goals/goalHierarchyEngine'
import { horizonShowsMonth, horizonShowsWeek } from '../../../lib/goals/goalHierarchyEngine'
import { insertTierGoalAtDate } from '../../../lib/goals/goalHierarchyMutations'
import {
  MISC_PLAN_ID,
  MISC_PLAN_TITLE,
  addMiscTodo,
  type MiscTodoItem,
} from '../../../lib/goals/goalMiscTodos'
import {
  EVERYDAY,
  WEEKDAYS_ONLY,
  WEEKDAY_LABELS,
  addRoutine,
  materializeRoutines,
  type MiscRoutine,
} from '../../../lib/goals/goalRoutines'

interface Props {
  tier: 'daily' | 'weekly' | 'monthly'
  date: Date
  goalOptions: { plan: GoalPlan; slots: DateSlots }[]
  profileId: string
  miscTodos: MiscTodoItem[]
  onMiscChange: (items: MiscTodoItem[]) => void
  routines: MiscRoutine[]
  onRoutinesChange: (routines: MiscRoutine[]) => void
  placeholder?: string
  onGoalSave: (plan: GoalPlan) => void
  onCancel: () => void
}

function sameDays(a: number[], b: number[]): boolean {
  return a.length === b.length && a.every((d) => b.includes(d))
}

type PickerOption = { id: string; label: string; kind: 'misc' | 'goal'; entry?: Props['goalOptions'][number] }

function goalOptionsForTier(goalOptions: Props['goalOptions'], tier: Props['tier']) {
  return goalOptions.filter(({ plan, slots }) => {
    const h = plan.hierarchy
    if (!h) return false
    if (tier === 'daily') return !!slots.dayId
    if (tier === 'weekly') return !!slots.weekId && horizonShowsWeek(h)
    return !!slots.monthId && horizonShowsMonth(h)
  })
}

export function GoalHomeTierAddRow({
  tier,
  date,
  goalOptions,
  profileId,
  miscTodos,
  onMiscChange,
  routines,
  onRoutinesChange,
  placeholder,
  onGoalSave,
  onCancel,
}: Props) {
  const eligibleGoals = useMemo(() => goalOptionsForTier(goalOptions, tier), [goalOptions, tier])
  const pickerOptions = useMemo<PickerOption[]>(
    () => [
      { id: MISC_PLAN_ID, label: MISC_PLAN_TITLE, kind: 'misc' },
      ...eligibleGoals.map(({ plan }) => ({
        id: plan.id,
        label: plan.title,
        kind: 'goal' as const,
        entry: eligibleGoals.find((e) => e.plan.id === plan.id),
      })),
    ],
    [eligibleGoals],
  )

  const [selectedId, setSelectedId] = useState(MISC_PLAN_ID)
  const [selectedLabel, setSelectedLabel] = useState(MISC_PLAN_TITLE)
  const [menuOpen, setMenuOpen] = useState(false)
  const [text, setText] = useState('')
  /** 반복 요일 — 비어 있으면 이 날 하루짜리 할 일 */
  const [repeatDays, setRepeatDays] = useState<number[]>([])
  const inputRef = useRef<HTMLInputElement>(null)
  const menuRef = useRef<HTMLDivElement>(null)
  const submitting = useRef(false)

  useEffect(() => {
    setSelectedId(MISC_PLAN_ID)
    setSelectedLabel(MISC_PLAN_TITLE)
    setText('')
    setMenuOpen(false)
    setRepeatDays([])
    inputRef.current?.focus()
  }, [tier, date])

  const pickGoal = (opt: PickerOption) => {
    setSelectedId(opt.id)
    setSelectedLabel(opt.label)
    setMenuOpen(false)
    inputRef.current?.focus()
  }

  useEffect(() => {
    if (!menuOpen) return
    const close = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) setMenuOpen(false)
    }
    document.addEventListener('mousedown', close)
    return () => document.removeEventListener('mousedown', close)
  }, [menuOpen])

  const isMisc = selectedId === MISC_PLAN_ID
  // 반복은 "일상" 일간 할 일에만 — 목표 안의 주/월 항목은 목표 자체의 리듬을 따른다
  const canRepeat = tier === 'daily' && isMisc

  const submit = () => {
    const trimmed = text.trim()
    if (!trimmed || submitting.current) return
    submitting.current = true
    try {
      if (isMisc) {
        // 반복이면 루틴으로 등록하고, 앞으로 2주치를 바로 만들어 둔다
        if (canRepeat && repeatDays.length) {
          const added = addRoutine(profileId, routines, trimmed, repeatDays, date)
          if (added) {
            // 지난 날을 보다가 등록했더라도 할 일은 오늘부터 만든다
            const now = new Date()
            const from = date.getTime() > now.getTime() ? date : now
            onRoutinesChange(added.routines)
            onMiscChange(materializeRoutines(profileId, miscTodos, added.routines, from))
            setText('')
            setRepeatDays([])
            onCancel()
            return
          }
        }
        onMiscChange(addMiscTodo(profileId, miscTodos, tier, date, trimmed))
        setText('')
        onCancel()
        return
      }
      const entry = eligibleGoals.find((e) => e.plan.id === selectedId)
      if (!entry) return
      const next = insertTierGoalAtDate(entry.plan, date, tier, trimmed)
      if (next) {
        onGoalSave(next)
        setText('')
        onCancel()
      }
    } finally {
      submitting.current = false
    }
  }

  const handleEnter = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Escape') {
      e.preventDefault()
      onCancel()
      return
    }
    if (e.key !== 'Enter' || e.nativeEvent.isComposing) return
    e.preventDefault()
    submit()
  }

  const toggleRepeatDay = (day: number) => {
    setRepeatDays((prev) => (prev.includes(day) ? prev.filter((d) => d !== day) : [...prev, day].sort()))
  }

  return (
    <div className="goal-tier-add-wrap">
    <div className="goal-tier-add">
      <div className="goal-tier-add-picker" ref={menuRef}>
        <button
          type="button"
          className="goal-tier-add-picker-btn"
          onClick={() => setMenuOpen((o) => !o)}
          aria-expanded={menuOpen}
          aria-haspopup="listbox"
        >
          <span className="goal-tier-add-picker-label">{selectedLabel}</span>
          <span className="goal-tier-add-picker-chevron" aria-hidden>
            ▾
          </span>
        </button>
        {menuOpen ? (
          <div className="goal-tier-add-menu" role="listbox">
            {pickerOptions.map((opt) => (
              <button
                key={opt.id}
                type="button"
                role="option"
                aria-selected={opt.id === selectedId}
                className={`goal-tier-add-menu-item ${opt.id === selectedId ? 'on' : ''}`}
                onClick={() => pickGoal(opt)}
              >
                {opt.label}
                {opt.id === selectedId ? <span aria-hidden>✓</span> : null}
              </button>
            ))}
          </div>
        ) : null}
      </div>
      <input
        ref={inputRef}
        type="text"
        value={text}
        placeholder={placeholder ?? '할 일 입력'}
        onChange={(e) => setText(e.target.value)}
        onKeyDown={handleEnter}
      />
      <button type="button" className="goal-tier-add-btn" onClick={submit} disabled={!text.trim()}>
        추가
      </button>
      <button type="button" className="goal-tier-add-cancel" onClick={onCancel} aria-label="취소">
        ×
      </button>
    </div>
    {canRepeat ? (
      <div className="goal-tier-repeat">
        <span className="goal-tier-repeat-label">반복</span>
        <button
          type="button"
          className={`goal-tier-repeat-chip ${!repeatDays.length ? 'on' : ''}`}
          onClick={() => setRepeatDays([])}
        >
          안 함
        </button>
        <button
          type="button"
          className={`goal-tier-repeat-chip ${sameDays(repeatDays, EVERYDAY) ? 'on' : ''}`}
          onClick={() => setRepeatDays(sameDays(repeatDays, EVERYDAY) ? [] : [...EVERYDAY])}
        >
          매일
        </button>
        <button
          type="button"
          className={`goal-tier-repeat-chip ${sameDays(repeatDays, WEEKDAYS_ONLY) ? 'on' : ''}`}
          onClick={() => setRepeatDays(sameDays(repeatDays, WEEKDAYS_ONLY) ? [] : [...WEEKDAYS_ONLY])}
        >
          평일
        </button>
        <span className="goal-tier-repeat-days">
          {WEEKDAY_LABELS.map((label, day) => (
            <button
              key={label}
              type="button"
              className={`goal-tier-repeat-day ${repeatDays.includes(day) ? 'on' : ''}`}
              onClick={() => toggleRepeatDay(day)}
              aria-pressed={repeatDays.includes(day)}
              aria-label={`${label}요일 반복`}
            >
              {label}
            </button>
          ))}
        </span>
      </div>
    ) : null}
    </div>
  )
}

/** 선택 날짜가 오늘인지 */
export function isSameCalendarDay(a: Date, b: Date): boolean {
  return a.getFullYear() === b.getFullYear() && a.getMonth() === b.getMonth() && a.getDate() === b.getDate()
}
