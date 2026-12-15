import { tableNames } from './tables.ts'
export const cloudTable = tableNames(Deno.env.get('CATCHME_VIEWS') === 'true')
