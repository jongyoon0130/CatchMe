import { cp, realpath, rm } from 'node:fs/promises'
import { resolve } from 'node:path'

const source = resolve('plugins/catchme-alarm')
const target = resolve('node_modules/catchme-alarm')
// A linked installation already reads the sources directly.
const installed = await realpath(target)
if (installed !== await realpath(source)) {
  if (installed !== resolve(await realpath('node_modules'), 'catchme-alarm')) throw new Error('Unexpected alarm plugin path')
  await rm(target, { recursive: true })
  await cp(source, target, { recursive: true })
}
