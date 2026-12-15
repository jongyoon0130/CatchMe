import { syncSession } from '../lib/storage/deviceStorage'
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react'
import type { Session, User } from '@supabase/supabase-js'
import { isAppleSignInCancelled, signInWithApple as performAppleSignIn } from '../lib/auth/appleAuth'
import { attachNativeOAuthListener, isNativeApp, signInWithOAuthNative } from '../lib/auth/nativeOAuth'
import { getOAuthRedirectUrl } from '../lib/auth/oauthRedirect'
import { isSupabaseConfigured, supabase } from '../lib/shared/supabase'
import { setActiveSyncUser } from '../lib/sync/cloudSync'
import { syncOnLogin, uploadLocalWithConfirm, type SyncResult } from '../lib/sync/syncOrchestrator'
import { pullRemoteGoalDataOnce } from '../lib/sync/goalDataSync'
import { startGoalDataRealtime, stopGoalDataRealtime } from '../lib/sync/goalDataRealtime'

type AuthContextValue = {
  configured: boolean
  loading: boolean
  syncing: boolean
  session: Session | null
  user: User | null
  signInWithGoogle: () => Promise<void>
  signInWithApple: () => Promise<void>
  signOut: () => Promise<void>
  uploadLocalData: () => Promise<SyncResult | null>
  lastSync: SyncResult | null
}

const SYNC_MIN_INTERVAL_MS = 5 * 60 * 1000 // 자동 전체 동기화 최소 간격 (5분)

function lastSyncKey(userId: string): string {
  return `catchme_last_full_sync_${userId}`
}

function getLastFullSyncAt(userId: string): number {
  try {
    return Number(syncSession.getItem(lastSyncKey(userId)) || 0)
  } catch {
    return 0
  }
}

function markFullSyncAt(userId: string): void {
  try {
    syncSession.setItem(lastSyncKey(userId), String(Date.now()))
  } catch {
    /* ignore */
  }
}

const AuthContext = createContext<AuthContextValue | null>(null)

export function AuthProvider({ children }: { children: ReactNode }) {
  const configured = isSupabaseConfigured()
  const [loading, setLoading] = useState(configured)
  const [syncing, setSyncing] = useState(false)
  const [session, setSession] = useState<Session | null>(null)
  const [lastSync, setLastSync] = useState<SyncResult | null>(null)

  const runSync = useCallback(async (userId: string, opts?: { force?: boolean }) => {
    if (!opts?.force) {
      const elapsed = Date.now() - getLastFullSyncAt(userId)
      if (elapsed < SYNC_MIN_INTERVAL_MS) return null
    }
    setSyncing(true)
    try {
      const result = await syncOnLogin(userId)
      markFullSyncAt(userId)
      setLastSync(result)
      return result
    } finally {
      setSyncing(false)
    }
  }, [])

  useEffect(() => {
    if (!configured || !supabase) {
      setLoading(false)
      return
    }

    let cancelled = false

    const detachOAuth = isNativeApp() && supabase ? attachNativeOAuthListener(supabase) : () => {}

    supabase.auth.getSession().then(({ data }) => {
      if (cancelled) return
      setSession(data.session)
      setLoading(false)
      if (data.session?.user) {
        setActiveSyncUser(data.session.user.id)
        startGoalDataRealtime(data.session.user.id) // 다른 기기 변경을 실시간으로 받는다
        void runSync(data.session.user.id)
        void import('../lib/alarms/alarmBootstrap').then(({ bootstrapAlarmDelivery }) =>
          bootstrapAlarmDelivery({ askPermission: false }),
        )
      }
    })

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange(async (event, nextSession) => {
      setSession(nextSession)
      if (event === 'SIGNED_IN' && nextSession?.user) {
        setActiveSyncUser(nextSession.user.id)
        startGoalDataRealtime(nextSession.user.id)
        await runSync(nextSession.user.id, { force: true })
        void import('../lib/alarms/alarmBootstrap').then(({ bootstrapAlarmDelivery }) =>
          bootstrapAlarmDelivery({ askPermission: false }),
        )
      } else if (!nextSession) {
        setActiveSyncUser(null)
        stopGoalDataRealtime()
        setLastSync(null)
      }
    })


    const resyncOnReturn = () => {
      if (document.visibilityState === 'hidden') return
      // 백그라운드 동안 실시간 소켓이 잠들었을 수 있으니, 돌아오면 스로틀 없이 한 번 당겨
      // 놓친 변경을 즉시 따라잡는다 (전체 동기화 runSync는 5분 스로틀이라 별도).
      void pullRemoteGoalDataOnce()
      void supabase?.auth.getSession().then(({ data }) => {
        if (!cancelled && data.session?.user) void runSync(data.session.user.id)
      })
    }
    window.addEventListener('focus', resyncOnReturn)
    document.addEventListener('visibilitychange', resyncOnReturn)

    return () => {
      cancelled = true
      detachOAuth()
      subscription.unsubscribe()
      stopGoalDataRealtime()
      window.removeEventListener('focus', resyncOnReturn)
      document.removeEventListener('visibilitychange', resyncOnReturn)
    }
  }, [configured, runSync])

  const signInWithGoogle = useCallback(async () => {
    if (!supabase) return
    if (isNativeApp()) {
      await signInWithOAuthNative(supabase, 'google')
      return
    }
    const { error } = await supabase.auth.signInWithOAuth({
      provider: 'google',
      options: {
        redirectTo: getOAuthRedirectUrl(),
        queryParams: { prompt: 'select_account' },
      },
    })
    if (error) throw error
  }, [])

  const signInWithApple = useCallback(async () => {
    if (!supabase) return
    try {
      await performAppleSignIn(supabase)
    } catch (error) {
      if (isAppleSignInCancelled(error)) return
      throw error
    }
  }, [])

  const signOut = useCallback(async () => {
    if (!supabase) return
    setActiveSyncUser(null)
    stopGoalDataRealtime()
    await supabase.auth.signOut({ scope: 'global' })
  }, [])

  const uploadLocalData = useCallback(async () => {
    if (!session?.user) return null
    setSyncing(true)
    try {
      const result = await uploadLocalWithConfirm()
      if (result) {
        markFullSyncAt(session.user.id)
        setLastSync(result)
      }
      return result
    } finally {
      setSyncing(false)
    }
  }, [session?.user])

  const value = useMemo(
    () => ({
      configured,
      loading,
      syncing,
      session,
      user: session?.user ?? null,
      signInWithGoogle,
      signInWithApple,
      signOut,
      uploadLocalData,
      lastSync,
    }),
    [configured, loading, syncing, session, signInWithGoogle, signInWithApple, signOut, uploadLocalData, lastSync],
  )

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext)
  if (!ctx) throw new Error('useAuth must be used within AuthProvider')
  return ctx
}
