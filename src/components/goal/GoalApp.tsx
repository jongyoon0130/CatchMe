import { useEffect, useMemo, useState } from 'react'
import { getGoalAppProfile } from '../../lib/goals/goalAppOwner'
import { loadGoalPlans } from '../../lib/goals/goalPlanStore'
import { GoalPlanSheet } from './GoalPlanSheet'

export function GoalApp() {
  const profile = useMemo(() => getGoalAppProfile(), [])
  const [ready, setReady] = useState(false)
  useEffect(() => {
    loadGoalPlans(profile.id, profile)
    setReady(true)
  }, [profile])
  return ready ? <GoalPlanSheet profile={profile} embedded /> : null
}
