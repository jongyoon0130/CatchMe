// The public deployment is independent of the private Capacitor web bundle.
import { copyFile, mkdir, rm } from 'node:fs/promises'
const out = 'dist-support'
await rm(out, { recursive: true, force: true })
await mkdir(out)
for (const file of ['support.html', 'privacy.html', 'favicon.png']) {
  await copyFile('public/' + file, out + '/' + file)
}
