import { tableNames } from '../../../supabase/functions/_shared/tables'
export const cloudTable = tableNames(import.meta.env.VITE_CATCHME_VIEWS === 'true')
