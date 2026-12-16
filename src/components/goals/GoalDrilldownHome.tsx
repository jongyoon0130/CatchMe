import { useCallback, useEffect, useMemo, useState, type ReactNode } from 'react'
import {
  MISC_PLAN_ID,
  loadMiscTodos,
  miscAggregatedForDate,
  moveMiscTodoDate,
  removeMiscTodo,
  removeMiscTodos,
  toggleMiscTodo,
  updateMiscTodoLabel,
  updateMiscTodoTime,
  type MiscTodoItem,
} from '../../lib/goals/goalMiscTodos'
import { compareTaskTime, formatTaskTimeRange } from '../../lib/goals/goalTaskTime'
import {
  describeRoutineDays,
  endRoutine,
  futureRoutineItemIds,
  loadRoutines,
  materializeRoutines,
  skipRoutineOn,
  type MiscRoutine,
} from '../../lib/goals/goalRoutines'
import type { SelfProfile } from '../../types/self'
import type { GoalPlan } from '../../types/goalPlan'
import { daysUntilDeadline, planProgress } from '../../lib/chat/goalPlanBridge'
import {
  aggregateForDate,
  countItems,
  getCurrentWeek,
  isDayToday,
  itemsPreview,
  pctItems,
  planSummaryFromHierarchy,
  plansForDate,
  resolveHorizon,
  resolveDateSlots,
  weeksForMonth,
  type AggregatedItem,
} from '../../lib/goals/goalHierarchyEngine'
import { rootScreenTier } from '../../lib/goals/planning/goalHorizon'
import {
  addDayItem,
  addMonthItem,
  addWeekItem,
  removeDayItem,
  removeMonthItem,
  removeWeekItem,
  removeAggregatedItem,
  toggleAggregatedItem,
  updateAggregatedItemLabel,
  updateAggregatedItemTime,
  moveAggregatedDailyItemDate,
  toggleDayItem,
  toggleMonthNodeItem,
  toggleWeekItemH,
  upsertDayItemLabel,
  upsertMonthItemLabel,
  upsertWeekItemLabel,
} from '../../lib/goals/goalHierarchyMutations'
import { touchGoalPlan, deleteGoalPlan } from '../../lib/goals/goalPlanStore'
import { homeCategoryOptionsForTier, moveHomeAggregatedItem } from '../../lib/goals/goalHomeCategoryMove'
import { GOAL_DATA_SYNC_EVENT } from '../../lib/sync/goalDataSync'
import { APP_NAME } from '../../lib/shared/brand'
import { BrandMark } from '../ui/BrandMark'
import { SettingsGearButton } from '../settings/SettingsGearButton'
import { getRoutineWeekProgress, isRoutinePlan } from '../../lib/goals/goalRoutineEngine'
import { GoalEditPlanForm } from './planning/GoalEditPlanForm'
import { GoalHierarchyTree } from './tasks/GoalHierarchyTree'
import { GoalHomeTierAddRow } from './tasks/GoalHomeTierAddRow'
import { GoalMotivationCard, GoalMotivationForm } from './planning/GoalMotivationForm'
import { GoalRoutineDashboard } from './routines/GoalRoutineDashboard'
import { GoalTaskTimeSheet } from './tasks/GoalTaskTimeSheet'
import { GoalTodoActionSheet } from './tasks/GoalTodoActionSheet'
import { GoalChangeDateSheet } from './tasks/GoalChangeDateSheet'
import { GoalSwipeDelete } from './shared/GoalSwipeDelete'
import { goalPlanIconKind } from './shared/GoalBranchIcons'
import { EditableChecklist } from './tasks/GoalEditableChecklist'
import {
  GoalBranch,
  GoalCheckRow,
  GoalHero,
  GoalNav,
  GoalStack,
  MiniCalendar,
  SecLabel,
} from './shared/GoalShell'

type Screen = 'home' | 'root' | 'month' | 'week' | 'day' | 'edit' | 'motivation'

type TimeEditTarget = {
  planId: string
  itemId: string
  label: string
  timeStart?: string
  timeEnd?: string
}

type TodoMenuTarget = {
  item: AggregatedItem
  tier: 'daily' | 'weekly' | 'monthly'
}

type ChangeDateTarget = TodoMenuTarget & { fromDate: Date }

function sortDailyByTime(list: AggregatedItem[]): AggregatedItem[] {
  return [...list].sort((a, b) => {
    const aHas = !!(a.timeStart || a.timeEnd)
    const bHas = !!(b.timeStart || b.timeEnd)
    if (aHas && !bHas) return -1
    if (!aHas && bHas) return 1
    if (aHas && bHas) {
      const byStart = compareTaskTime(a.timeStart, b.timeStart)
      if (byStart !== 0) return byStart
      return compareTaskTime(a.timeEnd, b.timeEnd)
    }
    return 0
  })
}

interface Props {
  plans: GoalPlan[]
  profile: SelfProfile
  onPlansChange: (plans: GoalPlan[]) => void
  onOpenPlan?: (planId: string) => void
  onBack?: () => void
  initialPlanId?: string | null
}

export function GoalDrilldownHome({
  plans,
  profile,
  onPlansChange,
  onOpenPlan,
  onBack,
  initialPlanId = null,
}: Props) {
  const [stack, setStack] = useState<Screen[]>(initialPlanId ? ['root'] : ['home'])
  const [planId, setPlanId] = useState<string | null>(initialPlanId)
  const [monthId, setMonthId] = useState<string | null>(null)
  const [weekId, setWeekId] = useState<string | null>(null)
  const [dayId, setDayId] = useState<string | null>(null)
  const [selectedDay, setSelectedDay] = useState<number>(() => new Date().getDate())
  const [calYear, setCalYear] = useState<number>(() => new Date().getFullYear())
  const [calMonth, setCalMonth] = useState<number>(() => new Date().getMonth())
  const [addingTier, setAddingTier] = useState<'daily' | 'weekly' | 'monthly' | null>(null)
  const [miscTodos, setMiscTodos] = useState<MiscTodoItem[]>(() => loadMiscTodos(profile.id))
  const [timeEdit, setTimeEdit] = useState<TimeEditTarget | null>(null)
  const [routines, setRoutines] = useState<MiscRoutine[]>(() => loadRoutines(profile.id))
  /** 반복 일정 지우기 — "이 날만"인지 "반복 전체"인지 물어본다 */
  const [routineDelete, setRoutineDelete] = useState<{
    item: MiscTodoItem
    routine: MiscRoutine
  } | null>(null)
  const [todoMenu, setTodoMenu] = useState<TodoMenuTarget | null>(null)
  const [changeDateTarget, setChangeDateTarget] = useState<ChangeDateTarget | null>(null)
  const [inlineEditId, setInlineEditId] = useState<string | null>(null)

  useEffect(() => {
    const onSynced = () => {
      setMiscTodos(loadMiscTodos(profile.id))
      setRoutines(loadRoutines(profile.id))
    }
    window.addEventListener(GOAL_DATA_SYNC_EVENT, onSynced)
    return () => window.removeEventListener(GOAL_DATA_SYNC_EVENT, onSynced)
  }, [profile.id])

  // 앞으로 2주치 반복 일정을 채워둔다 (앱을 열 때마다 한 번씩 앞으로 밀린다)
  useEffect(() => {
    if (!routines.length) return
    setMiscTodos((items) => materializeRoutines(profile.id, items, routines))
  }, [profile.id, routines])

  const now = new Date()
  const selectedDate = useMemo(() => {
    return new Date(calYear, calMonth, selectedDay, 12, 0, 0, 0)
  }, [selectedDay, calYear, calMonth])

  const handleMonthChange = (year: number, month: number) => {
    setCalYear(year)
    setCalMonth(month)
    const dim = new Date(year, month + 1, 0).getDate()
    setSelectedDay((d) => Math.min(d, dim))
    setAddingTier(null)
  }

  const jumpToToday = () => {
    setCalYear(now.getFullYear())
    setCalMonth(now.getMonth())
    setSelectedDay(now.getDate())
    setAddingTier(null)
  }

  const aggregated = useMemo(() => aggregateForDate(plans, selectedDate), [plans, selectedDate])
  const eligiblePlans = useMemo(() => plansForDate(plans, selectedDate), [plans, selectedDate])
  const miscAgg = useMemo(() => miscAggregatedForDate(miscTodos, selectedDate), [miscTodos, selectedDate])

  const tierSections = useMemo(() => {
    const weekLabel = eligiblePlans.find((e) => e.slots.weekLabel)?.slots.weekLabel
    const monthLabel = eligiblePlans.find((e) => e.slots.monthLabel)?.slots.monthLabel

    return [
      {
        key: 'daily' as const,
        list: sortDailyByTime([...aggregated.daily, ...miscAgg.daily]),
        tierLabel: '일간',
        placeholder: '할 일 입력',
      },
      {
        key: 'weekly' as const,
        list: [...aggregated.weekly, ...miscAgg.weekly],
        tierLabel: '주간',
        placeholder: weekLabel ? `${weekLabel} 목표` : '이번 주 목표',
      },
      {
        key: 'monthly' as const,
        list: [...aggregated.monthly, ...miscAgg.monthly],
        tierLabel: '월간',
        placeholder: monthLabel ? `${monthLabel} 목표` : '이번 달 목표',
      },
    ]
  }, [aggregated, miscAgg, eligiblePlans, selectedDate])

  const plan = plans.find((p) => p.id === planId) ?? null
  const h = plan?.hierarchy
  const horizon = h ? resolveHorizon(h) : undefined
  const month = h?.months.find((m) => m.id === monthId)
  const week = h?.weeks.find((w) => w.id === weekId) ?? (h ? getCurrentWeek(h) : undefined)
  const day =
    h?.horizon === 'day-only'
      ? h.days.find((d) => d.id === dayId)
      : week?.days.find((d) => d.id === dayId)

  const screen = stack[stack.length - 1]

  const handleDeletePlan = (id: string) => {
    const p = plans.find((x) => x.id === id)
    if (!p) return
    if (!window.confirm(`'${p.title}' 목표를 삭제할까요?`)) return
    deleteGoalPlan(p.profileId, id)
    const next = plans.filter((x) => x.id !== id)
    onPlansChange(next)
    if (planId === id) {
      setPlanId(null)
      setStack(['home'])
    }
  }

  const persist = (next: GoalPlan) => {
    touchGoalPlan(next.profileId, next)
    onPlansChange(plans.map((p) => (p.id === next.id ? next : p)))
  }

  const persistAll = (nextPlans: GoalPlan[]) => {
    for (const p of nextPlans) touchGoalPlan(p.profileId, p)
    onPlansChange(nextPlans)
  }

  const handleCategoryChange = (
    it: (typeof tierSections)[number]['list'][number],
    tier: 'daily' | 'weekly' | 'monthly',
    targetPlanId: string,
  ) => {
    const moved = moveHomeAggregatedItem({
      plans,
      miscTodos,
      profileId: profile.id,
      item: it,
      tier,
      date: selectedDate,
      targetPlanId,
    })
    if (!moved) return
    persistAll(moved.plans)
    setMiscTodos(moved.miscTodos)
  }

  const handleTimeSave = (next: { timeStart?: string; timeEnd?: string }) => {
    if (!timeEdit) return
    if (timeEdit.planId === MISC_PLAN_ID) {
      setMiscTodos(updateMiscTodoTime(profile.id, miscTodos, timeEdit.itemId, next.timeStart, next.timeEnd))
    } else {
      const u = updateAggregatedItemTime(plans, timeEdit.planId, timeEdit.itemId, 'daily', next.timeStart, next.timeEnd, selectedDate)
      if (u) persist(u)
    }
    setTimeEdit(null)
  }

  const openTimeEdit = (it: AggregatedItem) => {
    setTimeEdit({
      planId: it.planId,
      itemId: it.id,
      label: it.label,
      timeStart: it.timeStart,
      timeEnd: it.timeEnd,
    })
  }

  const deleteHomeTodo = (it: AggregatedItem, tier: 'daily' | 'weekly' | 'monthly') => {
    if (it.planId === MISC_PLAN_ID) {
      const routine = it.routineId ? routines.find((r) => r.id === it.routineId) : undefined
      const row = routine ? miscTodos.find((m) => m.id === it.id) : undefined
      if (routine && row) {
        setRoutineDelete({ item: row, routine })
        return
      }
      setMiscTodos(removeMiscTodo(profile.id, miscTodos, it.id))
      return
    }
    const u = removeAggregatedItem(plans, it.planId, it.id, tier, tier === 'daily' ? selectedDate : undefined)
    if (u) persist(u)
  }

  const handleChangeDateConfirm = (newDate: Date) => {
    if (!changeDateTarget) return
    const { item, tier } = changeDateTarget
    if (tier !== 'daily') {
      setChangeDateTarget(null)
      return
    }
    if (item.planId === MISC_PLAN_ID) {
      setMiscTodos(moveMiscTodoDate(profile.id, miscTodos, item.id, newDate))
    } else {
      const u = moveAggregatedDailyItemDate(plans, item.planId, item.id, changeDateTarget.fromDate, newDate)
      if (u) persist(u)
    }
    setChangeDateTarget(null)
    setCalYear(newDate.getFullYear())
    setCalMonth(newDate.getMonth())
    setSelectedDay(newDate.getDate())
  }

  const pop = () => {
    if (stack.length <= 1) {
      onBack?.()
      return
    }
    setStack((st) => st.slice(0, -1))
    if (stack.length === 2) {
      setPlanId(null)
      setMonthId(null)
      setWeekId(null)
      setDayId(null)
    }
  }

  const openRoot = (id: string) => {
    setPlanId(id)
    setMonthId(null)
    setWeekId(null)
    setDayId(null)
    onOpenPlan?.(id)
    setStack(['home', 'root'])
  }

  const openTierFromHome = (id: string, tier: 'daily' | 'weekly' | 'monthly') => {
    const p = plans.find((x) => x.id === id)
    if (!p?.hierarchy) return
    const slots = resolveDateSlots(p.hierarchy, selectedDate)
    setPlanId(id)
    onOpenPlan?.(id)

    if (tier === 'monthly' && slots.monthId) {
      setMonthId(slots.monthId)
      setStack((st) => [...st, 'month'])
    } else if (tier === 'weekly' && slots.weekId) {
      setWeekId(slots.weekId)
      setStack((st) => [...st, 'week'])
    } else if (tier === 'daily' && slots.dayId) {
      if (slots.dayWeekId) setWeekId(slots.dayWeekId)
      setDayId(slots.dayId)
      setStack((st) => [...st, 'day'])
    }
  }

  const openWeek = (wid: string) => {
    setWeekId(wid)
    setStack((st) => [...st, 'week'])
  }

  const openEdit = () => {
    setStack((st) => [...st, 'edit'])
  }

  const openMotivation = () => {
    setStack((st) => [...st, 'motivation'])
  }

  const handleMotivationSave = (next: GoalPlan) => {
    persist(next)
    setStack((st) => st.slice(0, -1))
  }

  const handleEditSave = (next: GoalPlan) => {
    persist(next)
    setStack((st) => st.slice(0, -1))
    const nh = next.hierarchy
    if (nh && monthId && !nh.months.some((m) => m.id === monthId)) setMonthId(null)
    if (nh && weekId && !nh.weeks.some((w) => w.id === weekId)) setWeekId(null)
    if (nh && dayId) {
      const dayExists =
        nh.horizon === 'day-only'
          ? nh.days.some((d) => d.id === dayId)
          : nh.weeks.some((w) => w.days.some((d) => d.id === dayId))
      if (!dayExists) setDayId(null)
    }
  }
  const openDay = (did: string, wid?: string) => {
    if (wid) setWeekId(wid)
    setDayId(did)
    setStack((st) => [...st, 'day'])
  }

  const dateLabel = `${selectedDate.getMonth() + 1}월 ${selectedDate.getDate()}일`
  // 배터리·날짜 옆 진행률 = "오늘 할 일"만 (목표 일간 + 일상 투두)
  const dailyCount = countItems([...aggregated.daily, ...miscAgg.daily])
  // 타임캡슐 — 목표를 만들 때 쓴 "이뤘을 때" 답변이, 다 이뤘거나 마감일이 온 날 편지로 도착
  const timeCapsules = plans.filter((p) => {
    const letter = p.motivation?.['success-both']?.trim()
    if (!letter) return false
    const prog = planProgress(p)
    const achieved = prog.total > 0 && prog.done === prog.total
    const dday = p.intake?.deadline ? daysUntilDeadline(p.intake.deadline, now) : null
    return achieved || (dday != null && dday <= 0)
  })

  const repeatLabelOf = (routineId?: string): string | undefined => {
    if (!routineId) return undefined
    const r = routines.find((x) => x.id === routineId)
    return r ? describeRoutineDays(r.days) : undefined
  }

  /** 이 날 하루만 빼기 — 반복은 계속된다 */
  const skipThisDay = () => {
    if (!routineDelete) return
    const { item, routine } = routineDelete
    setRoutines(skipRoutineOn(profile.id, routines, routine.id, item.periodKey))
    setMiscTodos(removeMiscTodo(profile.id, miscTodos, item.id))
    setRoutineDelete(null)
  }

  /** 반복 끝내기 — 지난 기록은 남기고, 오늘부터의 예정만 지운다 */
  const stopRoutine = () => {
    if (!routineDelete) return
    const { routine } = routineDelete
    const from = new Date()
    setRoutines(endRoutine(profile.id, routines, routine.id, from))
    setMiscTodos(removeMiscTodos(profile.id, miscTodos, futureRoutineItemIds(miscTodos, routine.id, from)))
    setRoutineDelete(null)
  }

  const getDailyStats = useCallback(
    (day: number) => {
      const date = new Date(calYear, calMonth, day, 12, 0, 0, 0)
      const goalAgg = aggregateForDate(plans, date)
      const miscAggForDay = miscAggregatedForDate(miscTodos, date)
      const dailyOnly = [...goalAgg.daily, ...miscAggForDay.daily]
      const { done, total } = countItems(dailyOnly)
      const inRange =
        plans.some((p) => p.hierarchy && resolveDateSlots(p.hierarchy, date).inRange) || total > 0
      if (!total) return { done: 0, total: 0, pct: 0, inRange }
      return { done, total, pct: Math.round((done / total) * 100), inRange }
    },
    [plans, miscTodos, calYear, calMonth],
  )

  const homeScreen = (
    <>
      <header className="goal-nav sticky top-0 z-10">
        <BrandMark />
        <div className="goal-crumb min-w-0 flex-1">
          <p className="goal-crumb-lv f">홈</p>
          <h1>{APP_NAME}</h1>
        </div>
        <SettingsGearButton />
      </header>
      <div className="goal-scroll">
        <p className="goal-home-title">{dateLabel}</p>
        <p className="goal-home-sub">
          {dailyCount.done}/{dailyCount.total}
        </p>
        <MiniCalendar
          year={calYear}
          month={calMonth}
          selectedDay={selectedDay}
          onSelectDay={(d) => {
            setSelectedDay(d)
            setAddingTier(null)
          }}
          onMonthChange={handleMonthChange}
          onJumpToday={jumpToToday}
          getDailyStats={getDailyStats}
        />
        {tierSections.map(({ key, list, tierLabel, placeholder }) => (
          <section key={key} className="goal-sec">
            <div className="goal-sec-head">
              <span className="goal-badge">{tierLabel}</span>
              <div className="goal-sec-actions">
                <button
                  type="button"
                  className={`goal-sec-add ${addingTier === key ? 'on' : ''}`}
                  onClick={() => setAddingTier((t) => (t === key ? null : key))}
                  aria-label={`${tierLabel} 추가`}
                >
                  +
                </button>
                <span className="goal-count">
                  {countItems(list).done}/{countItems(list).total}
                </span>
              </div>
            </div>
            {addingTier === key ? (
              <GoalHomeTierAddRow
                tier={key}
                date={selectedDate}
                goalOptions={eligiblePlans}
                profileId={profile.id}
                miscTodos={miscTodos}
                onMiscChange={setMiscTodos}
                routines={routines}
                onRoutinesChange={setRoutines}
                placeholder={placeholder}
                onGoalSave={persist}
                onCancel={() => setAddingTier(null)}
              />
            ) : null}
            {list.map((it) => (
              <GoalCheckRow
                key={`${it.planId}-${it.id}`}
                done={it.done}
                goalName={it.planTitle}
                text={it.label}
                timeRange={key === 'daily' ? formatTaskTimeRange(it.timeStart, it.timeEnd) : null}
                drillLabel={key === 'daily' ? '시간 설정' : '상세 보기'}
                categoryOptions={homeCategoryOptionsForTier(eligiblePlans, key)}
                categoryId={it.planId}
                onCategoryChange={(targetPlanId) => handleCategoryChange(it, key, targetPlanId)}
                onOpenMenu={() => setTodoMenu({ item: it, tier: key })}
                editingRequested={inlineEditId === it.id}
                onEditingStarted={() => setInlineEditId(null)}
                onToggle={() => {
                  if (it.planId === MISC_PLAN_ID) {
                    setMiscTodos(toggleMiscTodo(profile.id, miscTodos, it.id))
                    return
                  }
                  const u = toggleAggregatedItem(plans, it.planId, it.id, key, key === 'daily' ? selectedDate : undefined)
                  if (u) persist(u)
                }}
                onLabelChange={(label) => {
                  if (it.planId === MISC_PLAN_ID) {
                    setMiscTodos(updateMiscTodoLabel(profile.id, miscTodos, it.id, label))
                    return
                  }
                  const u = updateAggregatedItemLabel(plans, it.planId, it.id, key, label, key === 'daily' ? selectedDate : undefined)
                  if (u) persist(u)
                }}
                repeatLabel={repeatLabelOf(it.routineId)}
                onLabelCommit={(label) => {
                  if (label.trim()) return
                  if (it.planId === MISC_PLAN_ID) {
                    // 반복에서 나온 할 일은 "이 날만"인지 "반복 전체"인지 먼저 묻는다
                    const routine = it.routineId ? routines.find((r) => r.id === it.routineId) : undefined
                    const row = routine ? miscTodos.find((m) => m.id === it.id) : undefined
                    if (routine && row) {
                      setRoutineDelete({ item: row, routine })
                      return
                    }
                    setMiscTodos(removeMiscTodo(profile.id, miscTodos, it.id))
                    return
                  }
                  const u = removeAggregatedItem(plans, it.planId, it.id, key, key === 'daily' ? selectedDate : undefined)
                  if (u) persist(u)
                }}
                onDrill={
                  key === 'daily'
                    ? () => openTimeEdit(it)
                    : it.planId === MISC_PLAN_ID
                      ? undefined
                      : () => openTierFromHome(it.planId, key)
                }
              />
            ))}
          </section>
        ))}
        {!plans.length ? (
          <p className="goal-empty">+ 로 최종 목표를 만들면 기간별 계획도 함께 관리할 수 있어요</p>
        ) : null}
        {timeCapsules.map((p) => {
          const prog = planProgress(p)
          const achieved = prog.total > 0 && prog.done === prog.total
          return (
            <section key={`letter-${p.id}`} className="goal-letter">
              <p className="goal-letter-tag">📮 과거의 네가 보낸 편지 · “{p.title}”을 시작하던 날</p>
              <p className="goal-letter-body">“{p.motivation?.['success-both']?.trim()}”</p>
              <p className="goal-letter-foot">
                {achieved
                  ? '그때 상상한 오늘에 진짜로 도착했어.'
                  : '마감일이 왔어. 그날의 상상과 지금을 비교해봐 — 거기까지의 거리가 다음 목표가 돼.'}
              </p>
            </section>
          )
        })}
        <SecLabel>최종 목표</SecLabel>
        {plans.map((p) => (
          <GoalSwipeDelete key={p.id} onDelete={() => handleDeletePlan(p.id)}>
            <GoalBranch
              tone="g"
              icon={goalPlanIconKind(isRoutinePlan(p))}
              title={p.title}
              sub={planSummaryFromHierarchy(p)}
              onClick={() => openRoot(p.id)}
            />
          </GoalSwipeDelete>
        ))}
      </div>
    </>
  )

  let rootScreen = null
  let monthScreen = null
  let weekScreen = null
  let dayScreen = null

  if (plan && h && horizon) {
    const routine = isRoutinePlan(plan)
    rootScreen = (
      <>
        <GoalNav tier={rootScreenTier(horizon)} tierClass="f" title={plan.title.slice(0, 20)} onBack={pop} action={{ label: '편집', onClick: openEdit }} />
        <div className="goal-scroll">
          <GoalHero tag="최종 목표" tagClass="f" title={plan.title} sub={h.rangeLabel} />
          <GoalMotivationCard plan={plan} onEdit={openMotivation} />
          {routine ? (
            <GoalRoutineDashboard
              plan={plan}
              onOpenWeek={openWeek}
              onOpenDay={(did, wid) => openDay(did, wid)}
            />
          ) : (
            <GoalHierarchyTree plan={plan} horizon={horizon} onPersist={persist} />
          )}
        </div>
      </>
    )
  }

  if (month && h && plan) {
    const monthWeeks = weeksForMonth(h, month.key)
    monthScreen = (
      <>
        <GoalNav tier="월간" tierClass="m" title={month.label} onBack={pop} />
        <div className="goal-scroll">
          <SecLabel>목표 체크리스트</SecLabel>
          <EditableChecklist
            items={month.items}
            placeholder="이번 달 목표"
            onToggle={(id) => persist(toggleMonthNodeItem(plan, month.id, id))}
            onLabelChange={(id, label) => persist(upsertMonthItemLabel(plan, month.id, id, label))}
            onAdd={() => persist(addMonthItem(plan, month.id))}
            onRemove={(id) => persist(removeMonthItem(plan, month.id, id))}
          />
          <SecLabel>주간 · 탭하면 이번 주 목표</SecLabel>
          {monthWeeks.map((w) => (
            <GoalBranch
              key={w.id}
              tone="w"
              icon={String(w.globalIndex)}
              title={`${w.label} · ${w.dateLabel}`}
              sub={itemsPreview(w.items)}
              pct={pctItems(w.items)}
              onClick={() => openWeek(w.id)}
            />
          ))}
        </div>
      </>
    )
  }

  if (week && h && plan) {
    const routineWeek = isRoutinePlan(plan) ? getRoutineWeekProgress(plan, week) : null
    weekScreen = (
      <>
        <GoalNav tier="주간" tierClass="w" title={`${week.label} · ${week.dateLabel}`} onBack={pop} />
        <div className="goal-scroll">
          {routineWeek ? (
            <div className="goal-routine-week-banner">
              <span className="goal-routine-badge">이번 주 루틴</span>
              <strong>
                {routineWeek.done}/{routineWeek.target}회
              </strong>
              <div className="goal-routine-history-bar wide">
                <i style={{ width: `${routineWeek.pct}%` }} />
              </div>
            </div>
          ) : null}
          <SecLabel>목표 체크리스트</SecLabel>
          <EditableChecklist
            items={week.items}
            placeholder="이번 주 목표"
            onToggle={(id) => persist(toggleWeekItemH(plan, week.id, id))}
            onLabelChange={(id, label) => persist(upsertWeekItemLabel(plan, week.id, id, label))}
            onAdd={() => persist(addWeekItem(plan, week.id))}
            onRemove={(id) => persist(removeWeekItem(plan, week.id, id))}
          />
          <SecLabel>일간 · 탭하면 오늘 할 일</SecLabel>
          {week.days.map((d) => (
            <GoalBranch
              key={d.id}
              tone="d"
              icon={d.dateLabel.split('/')[1] ?? '·'}
              title={`${d.dayOfWeek} · ${d.dateLabel}`}
              sub={`${itemsPreview(d.items)}${isDayToday(d) ? ' · 오늘' : ''}`}
              onClick={() => openDay(d.id, week.id)}
            />
          ))}
        </div>
      </>
    )
  }

  if (day && h && plan) {
    const wid = h.horizon === 'day-only' ? null : week?.id ?? null
    dayScreen = (
      <>
        <GoalNav tier="일간" tierClass="d" title={`${day.dateLabel} · ${day.dayOfWeek}`} onBack={pop} />
        <div className="goal-scroll">
          <SecLabel>{isDayToday(day) ? '오늘 목표 체크리스트' : '목표 체크리스트'}</SecLabel>
          <EditableChecklist
            items={day.items}
            placeholder="오늘 이룰 목표"
            onToggle={(id) => persist(toggleDayItem(plan, wid, day.id, id))}
            onLabelChange={(id, label) => persist(upsertDayItemLabel(plan, wid, day.id, id, label))}
            onAdd={() => persist(addDayItem(plan, wid, day.id))}
            onRemove={(id) => persist(removeDayItem(plan, wid, day.id, id))}
          />
        </div>
      </>
    )
  }

  let editScreen = null
  if (plan?.hierarchy) {
    editScreen = <GoalEditPlanForm plan={plan} onSave={handleEditSave} onCancel={pop} />
  }

  let motivationScreen = null
  if (plan) {
    motivationScreen = (
      <GoalMotivationForm plan={plan} onSave={handleMotivationSave} onCancel={pop} />
    )
  }

  const screens: Record<string, ReactNode> = { home: homeScreen }
  if (rootScreen) screens.root = rootScreen
  if (monthScreen) screens.month = monthScreen
  if (weekScreen) screens.week = weekScreen
  if (dayScreen) screens.day = dayScreen
  if (editScreen) screens.edit = editScreen
  if (motivationScreen) screens.motivation = motivationScreen

  const activeScreen = screens[screen] != null ? screen : 'home'

  return (
    <>
      <GoalStack active={activeScreen} stack={stack} screens={screens} />
      {timeEdit ? (
        <GoalTaskTimeSheet
          taskLabel={timeEdit.label}
          timeStart={timeEdit.timeStart}
          timeEnd={timeEdit.timeEnd}
          onSave={handleTimeSave}
          onClose={() => setTimeEdit(null)}
        />
      ) : null}
      {todoMenu ? (
        <GoalTodoActionSheet
          label={todoMenu.item.label}
          tier={todoMenu.tier}
          onEdit={() => {
            setInlineEditId(todoMenu.item.id)
            setTodoMenu(null)
          }}
          onDelete={() => {
            const target = todoMenu
            setTodoMenu(null)
            deleteHomeTodo(target.item, target.tier)
          }}
          onSetTime={
            todoMenu.tier === 'daily'
              ? () => {
                  openTimeEdit(todoMenu.item)
                  setTodoMenu(null)
                }
              : undefined
          }
          onChangeDate={
            todoMenu.tier === 'daily'
              ? () => {
                  setChangeDateTarget({ ...todoMenu, fromDate: selectedDate })
                  setTodoMenu(null)
                }
              : undefined
          }
          onClose={() => setTodoMenu(null)}
        />
      ) : null}
      {changeDateTarget ? (
        <GoalChangeDateSheet
          initialDate={changeDateTarget.fromDate}
          onConfirm={handleChangeDateConfirm}
          onClose={() => setChangeDateTarget(null)}
        />
      ) : null}
      {routineDelete ? (
        <div
          className="goal-cal-picker-backdrop"
          role="dialog"
          aria-modal="true"
          onClick={() => setRoutineDelete(null)}
        >
          <div className="goal-cal-picker" onClick={(e) => e.stopPropagation()}>
            <p className="goal-routine-choice-title">
              "{routineDelete.item.label}"은 {describeRoutineDays(routineDelete.routine.days)} 반복이에요
            </p>
            <p className="goal-routine-choice-sub">어디까지 지울까요?</p>
            <div className="goal-routine-choice">
              <button type="button" className="goal-routine-choice-btn" onClick={skipThisDay}>
                이 날만 빼기
              </button>
              <button type="button" className="goal-routine-choice-btn danger" onClick={stopRoutine}>
                반복 끝내기
              </button>
              <button
                type="button"
                className="goal-routine-choice-btn ghost"
                onClick={() => setRoutineDelete(null)}
              >
                그대로 두기
              </button>
            </div>
            <p className="goal-routine-choice-note">반복을 끝내도 지난 기록은 그대로 남아요.</p>
          </div>
        </div>
      ) : null}
    </>
  )
}
