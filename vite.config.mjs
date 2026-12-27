import { defineConfig } from 'vite'

// Keep the authored takes in one place. Split longer narration into individual
// cacheable MP3s on Pages, while the portable release keeps the original strings.
export default defineConfig(({ mode }) => ({
  plugins:
    mode === 'standalone'
      ? []
      : [
          {
            name: 'reef-narration',
            apply: 'build',
            enforce: 'pre',
            transform(source, id) {
              if (
                !/\/src\/(voices|biologyVoice|taleVoice|coastVoice|journeyTake[1-3]|(?:coast|trail)Take[12])\.ts$/.test(
                  id,
                )
              )
                return
              const instant = new Set([
                'hello',
                'done',
                'helloHint',
                'help',
                'paused',
                'popHint',
                'greetReplay',
                'learnInvite',
                'story0',
              ])
              return source.replace(
                /(["']?)(\w+)\1:\s*["']([A-Za-z0-9+/=]{4096,})["']/g,
                (all, _, key, data) => {
                  if (instant.has(key)) return all
                  const ref = this.emitFile({
                    type: 'asset',
                    name: key + '.mp3',
                    source: Buffer.from(data, 'base64'),
                  })
                  return JSON.stringify(key) + ':import.meta.ROLLUP_FILE_URL_' + ref
                },
              )
            },
          },
        ],
}))
