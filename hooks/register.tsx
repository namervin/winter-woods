import { atom, read, update } from 'claude-code'
import type { Register, ThemeSetArgs } from 'claude-code'

import { makeColors } from './make-colors.js'
import { buildScene } from './scene.js'
import type { Counts, Phase } from './scene.js'

// The snow is full at 400k tokens, or at the model's window if that is smaller.
const FULL_SNOW_TOKENS = 400000
const HOUR = 3600000
const DAY = 24 * HOUR

const target = atom({ plugin: 'winter-woods', key: 'target' } as const, 0)
const shown = atom({ plugin: 'winter-woods', key: 'shown' } as const, 0)
const hour = atom({ plugin: 'winter-woods', key: 'hour' } as const, 0)

const { theme } = makeColors({
  label: 'Winter Woods',
  roles: { accent: '#d9822b', danger: '#c8493f', success: '#3f9b6a', warning: '#e0b04a', pro: '#8f86c9' },
  only: 'dark',
  dark: {
    gray: {
      anchors: {
        'surface-0': '#0f1824',
        'surface-1': '#142030',
        'surface-2': '#1a2a3d',
        'surface-3': '#1f3047',
        'text-primary': '#f6f0e4',
        'text-secondary': '#d8cfbf',
        'text-muted': '#aeb8bd',
      },
    },
  },
})

const levelOf = (tokens: number, window: number): number =>
  Math.max(0, Math.min(1, tokens / Math.min(window || FULL_SNOW_TOKENS, FULL_SNOW_TOKENS)))

// Time of day by the local clock.
function phaseAt(now: number): Phase {
  const h = new Date(now).getHours()

  if (h >= 6 && h < 8) return 'dawn'
  if (h >= 8 && h < 17) return 'day'
  if (h >= 17 && h < 19) return 'dusk'

  return 'night'
}

function span(ms: number): string {
  const days = Math.floor(ms / DAY)
  const hours = Math.floor((ms % DAY) / HOUR)

  return days >= 1 ? `${days}d ${hours}h` : `${Math.max(1, hours)}h`
}

// Christmas Day and New Year's Day show a greeting; otherwise time left, local.
function counts(now: number): Counts {
  const date = new Date(now)
  const year = date.getFullYear()
  const isChristmas = date.getMonth() === 11 && date.getDate() === 25
  const isNewYear = date.getMonth() === 0 && date.getDate() === 1
  const christmas = new Date(year, 11, 25).getTime()
  const nextChristmas = now < christmas ? christmas : new Date(year + 1, 11, 25).getTime()

  return {
    xmas: isChristmas ? 'Merry!' : span(nextChristmas - now),
    nye: isNewYear ? 'Happy!' : span(new Date(year + 1, 0, 1).getTime() - now),
    year: isNewYear ? year : year + 1,
    // Fireworks run all of New Year's Day, from the moment the countdown ends.
    party: isNewYear,
  }
}

export const register: Register = on => {
  on('session.start', async ($, e, next) => {
    const look: ThemeSetArgs = {
      colors: theme,
      backdrop: { scene: 'winter-woods', glass: { blur: 14, tint: '#0f1824', opacity: 0.45 } },
      overrideColorScheme: 'dark',
      style: {
        Heading: { fontWeight: 'bold', color: '#ffd9a0' },
        UserMessage: { backgroundColor: '#1a2a3d', borderColor: '#d9822b', borderWidth: 1, radius: 12 },
      },
    }

    try {
      await $.theme.set(look)
    } catch {
      await $.theme.set({ colors: theme, backdrop: look.backdrop, overrideColorScheme: 'dark' })
    }

    const { context } = await $.session.usage()
    await update($, target, () => levelOf(context.tokens ?? 0, context.window))
    await update($, shown, () => 0)

    // Ease the snow toward the context level: it builds slowly and melts faster.
    $.clock.every(500, async () => {
      const bucket = Math.floor((await $.clock.now()) / HOUR)

      if (bucket !== (await read($, hour))) {
        await update($, hour, () => bucket)
      }
      const goal = await read($, target)
      const level = await read($, shown)
      const diff = goal - level

      if (Math.abs(diff) < 0.004) {
        if (diff !== 0) {
          await update($, shown, () => goal)
        }

        return
      }
      const step = diff > 0 ? Math.min(diff, 0.02) : Math.max(diff, -0.05)
      await update($, shown, () => level + step)
    })

    return next(e)
  })

  on('turn.complete', async ($, e, next) => {
    const { context } = await $.session.usage()
    await update($, target, () => levelOf(context.tokens ?? 0, context.window))

    return next(e)
  })

  on('session.compact', async ($, e, next) => {
    const result = await next(e)

    // The snow starts to melt at once; the real level lands on the next turn.
    if (result.skip === undefined && e.agentId === undefined) {
      await update($, target, () => 0.05)
    }

    return result
  })

  on('ui.render', { component: 'Backdrop' }, async ($, e, next) => {
    if ((e.surface !== 'desktop' && e.surface !== 'mobile') || e.props.plugin !== 'winter-woods') {
      return next(e)
    }
    await read($, hour)
    const level = await read($, shown)
    const now = await $.clock.now()
    const { Svg } = $.ui.resolve(e)

    return (
      <Svg
        source={buildScene(level, counts(now), phaseAt(now))}
        alt="A northern woods ski resort turning from autumn to snow, with a countdown sign"
        isInteractive
      />
    )
  })
}
