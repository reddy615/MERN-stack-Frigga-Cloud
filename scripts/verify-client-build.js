import { existsSync, readdirSync } from 'node:fs'
import { fileURLToPath } from 'node:url'

const clientDistPath = fileURLToPath(new URL('../client/dist/', import.meta.url))
const clientIndexPath = fileURLToPath(
  new URL('../client/dist/index.html', import.meta.url),
)

if (!existsSync(clientIndexPath)) {
  console.error(`Frontend build output is missing: ${clientIndexPath}`)
  process.exitCode = 1
} else {
  const assetDirectory = fileURLToPath(
    new URL('../client/dist/assets/', import.meta.url),
  )
  const assets = existsSync(assetDirectory) ? readdirSync(assetDirectory) : []
  const hasJavaScript = assets.some((asset) => asset.endsWith('.js'))
  const hasStylesheet = assets.some((asset) => asset.endsWith('.css'))

  if (!hasJavaScript || !hasStylesheet) {
    console.error(
      `Frontend build assets are incomplete in ${clientDistPath}; expected JavaScript and CSS bundles.`,
    )
    process.exitCode = 1
  } else {
    console.log(`Verified frontend build output: ${clientIndexPath}`)
  }
}
