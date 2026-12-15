// Use one schema contract in the iOS client and Deno functions. The original
// physical table is also the Realtime publication target for older releases.
type Table =
  | 'profiles' | 'chats' | 'settings' | 'profile_photos' | 'goal_data'
  | 'alarm_data' | 'push_subscriptions' | 'alarm_push_sent'
  | 'alarm_cron_heartbeat' | 'reminders' | 'push_sent' | 'ai_usage'

export function tableNames(viewsEnabled: boolean) {
  return (name: Table) => viewsEnabled ? `catchme_${name}` : `futureme_${name}`
}

export const goalRealtimeTable = tableNames(false)('goal_data')
