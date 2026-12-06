import { atom, read, update } from 'claude-code'
import type { EngineInterface, Register, SessionRateLimit, SessionUsage, Timer } from 'claude-code'

import type { ConsoLang, ConsoLimit, ConsoSettings, ConsoSnapshot } from '../types'

// Couleurs de l'écran « Limites d'utilisation du forfait ».
const BLUE = '#2F80DE'
const AMBER = '#E8A23B'
const RED = '#E5484D'
const TRACK = '#3A3A3C'
const WARM = '#E5534B'

const DEFAULTS: ConsoSettings = {
  timeZone: 'Europe/Paris',
  lang: 'fr',
}

type Strings = {
  locale: string
  fiveHour: string
  weekly: string
  context: string
  warm: string
  reset: string
  percentSpace: boolean
  commandDescription: string
  help: string
  updated: string
  unknownZone: string
  unknownLang: string
}

const LANGS: Record<ConsoLang, Strings> = {
  fr: {
    locale: 'fr-FR',
    fiveHour: '5 heures',
    weekly: 'Hebdo',
    context: 'Contexte',
    warm: 'Warm',
    reset: 'Reset',
    percentSpace: true,
    commandDescription: 'Réglages de Conso Bar : langue et fuseau horaire',
    help: [
      'Usage :',
      '  /conso-bar lang <fr|en|es|de|it|pt>   ex. /conso-bar lang en',
      '  /conso-bar tz <fuseau IANA>           ex. /conso-bar tz Europe/Paris',
    ].join('\n'),
    updated: 'Conso Bar mis à jour.',
    unknownZone: 'Fuseau inconnu :',
    unknownLang: 'Langue inconnue :',
  },
  en: {
    locale: 'en-GB',
    fiveHour: '5 hours',
    weekly: 'Weekly',
    context: 'Context',
    warm: 'Warm',
    reset: 'Resets',
    percentSpace: false,
    commandDescription: 'Conso Bar settings: language and time zone',
    help: [
      'Usage:',
      '  /conso-bar lang <fr|en|es|de|it|pt>   e.g. /conso-bar lang fr',
      '  /conso-bar tz <IANA time zone>        e.g. /conso-bar tz Europe/London',
    ].join('\n'),
    updated: 'Conso Bar updated.',
    unknownZone: 'Unknown time zone:',
    unknownLang: 'Unknown language:',
  },
  es: {
    locale: 'es-ES',
    fiveHour: '5 horas',
    weekly: 'Semanal',
    context: 'Contexto',
    warm: 'Warm',
    reset: 'Reinicio',
    percentSpace: true,
    commandDescription: 'Ajustes de Conso Bar: idioma y zona horaria',
    help: [
      'Uso:',
      '  /conso-bar lang <fr|en|es|de|it|pt>   p. ej. /conso-bar lang es',
      '  /conso-bar tz <zona IANA>             p. ej. /conso-bar tz Europe/Madrid',
    ].join('\n'),
    updated: 'Conso Bar actualizado.',
    unknownZone: 'Zona horaria desconocida:',
    unknownLang: 'Idioma desconocido:',
  },
  de: {
    locale: 'de-DE',
    fiveHour: '5 Stunden',
    weekly: 'Woche',
    context: 'Kontext',
    warm: 'Warm',
    reset: 'Reset',
    percentSpace: true,
    commandDescription: 'Conso Bar-Einstellungen: Sprache und Zeitzone',
    help: [
      'Verwendung:',
      '  /conso-bar lang <fr|en|es|de|it|pt>   z. B. /conso-bar lang de',
      '  /conso-bar tz <IANA-Zeitzone>         z. B. /conso-bar tz Europe/Berlin',
    ].join('\n'),
    updated: 'Conso Bar aktualisiert.',
    unknownZone: 'Unbekannte Zeitzone:',
    unknownLang: 'Unbekannte Sprache:',
  },
  it: {
    locale: 'it-IT',
    fiveHour: '5 ore',
    weekly: 'Settimanale',
    context: 'Contesto',
    warm: 'Warm',
    reset: 'Reset',
    percentSpace: false,
    commandDescription: 'Impostazioni di Conso Bar: lingua e fuso orario',
    help: [
      'Uso:',
      '  /conso-bar lang <fr|en|es|de|it|pt>   es. /conso-bar lang it',
      '  /conso-bar tz <fuso IANA>             es. /conso-bar tz Europe/Rome',
    ].join('\n'),
    updated: 'Conso Bar aggiornato.',
    unknownZone: 'Fuso orario sconosciuto:',
    unknownLang: 'Lingua sconosciuta:',
  },
  pt: {
    locale: 'pt-PT',
    fiveHour: '5 horas',
    weekly: 'Semanal',
    context: 'Contexto',
    warm: 'Warm',
    reset: 'Reinício',
    percentSpace: false,
    commandDescription: 'Definições do Conso Bar: idioma e fuso horário',
    help: [
      'Uso:',
      '  /conso-bar lang <fr|en|es|de|it|pt>   ex. /conso-bar lang pt',
      '  /conso-bar tz <fuso IANA>             ex. /conso-bar tz Europe/Lisbon',
    ].join('\n'),
    updated: 'Conso Bar atualizado.',
    unknownZone: 'Fuso horário desconhecido:',
    unknownLang: 'Idioma desconhecido:',
  },
}

function isLang(value: string): value is ConsoLang {
  return Object.prototype.hasOwnProperty.call(LANGS, value)
}

function stringsFor(lang: string): Strings {
  return isLang(lang) ? LANGS[lang] : LANGS.fr
}

const snapshot = atom({ plugin: 'conso-bar', key: 'snapshot' } as const, null, {
  shape: 'snapshot-1',
})
const settings = atom({ plugin: 'conso-bar', key: 'settings' } as const, DEFAULTS, {
  shape: 'settings-1',
})

// Bleu sous 80 %, ambre de 80 à 94 %, rouge à partir de 95 %.
function colorFor(percent: number): string {
  if (percent >= 95) return RED
  if (percent >= 80) return AMBER
  return BLUE
}

function clamp(percent: number): number {
  return Math.max(0, Math.min(100, percent))
}

function pct(percent: number, t: Strings): string {
  return `${Math.round(percent)}${t.percentSpace ? ' ' : ''}%`
}

function resetLabel(iso: string | undefined, timeZone: string, withDay: boolean, t: Strings): string {
  if (!iso) return ''
  const date = new Date(iso)
  if (Number.isNaN(date.getTime())) return ''
  try {
    const time = date.toLocaleTimeString(t.locale, { hour: '2-digit', minute: '2-digit', timeZone })
    if (!withDay) return `${t.reset} ${time}`
    const day = date.toLocaleDateString(t.locale, { weekday: 'short', timeZone })
    return `${t.reset} ${day} ${time}`
  } catch {
    return ''
  }
}

function toLimit(limits: readonly SessionRateLimit[], kind: string): ConsoLimit | null {
  const one = limits.find(l => l.kind === kind)
  return one ? { percent: one.percentUsed, resetsAt: one.resetsAt } : null
}

function toSnapshot(u: Pick<SessionUsage, 'rateLimits' | 'context' | 'promptCache'>): ConsoSnapshot {
  return {
    fiveHour: toLimit(u.rateLimits, 'five_hour'),
    weekly: toLimit(u.rateLimits, 'seven_day'),
    contextPercent: u.context.percent ?? null,
    isCacheWarm: u.promptCache ? u.promptCache.isWarm : null,
  }
}

let cacheTimer: Timer | undefined

async function refresh($: EngineInterface): Promise<void> {
  const usage = await $.session.usage()
  await update($, snapshot, () => toSnapshot(usage))

  // Retire « Warm » quand le cache expire, sans attendre le tour suivant.
  cacheTimer?.cancel()
  const at = usage.promptCache?.expiresAt
  if (at !== undefined) {
    const left = at - (await $.clock.now())
    if (left > 0) cacheTimer = $.clock.after(left + 500, () => void refresh($))
  }
}

export const register: Register = on => {
  on('session.start', async ($, e, next) => {
    const saved = (await $.store.get('settings')) as Partial<ConsoSettings> | undefined
    const conf: ConsoSettings = { ...DEFAULTS, ...saved }
    if (saved) await update($, settings, () => conf)
    await $.command.register({
      name: 'conso-bar',
      description: stringsFor(conf.lang).commandDescription,
    })
    await refresh($)

    return next(e)
  })

  on('session.measure', async ($, e, next) => {
    await update($, snapshot, () => toSnapshot(e))
    if (e.changed.includes('promptCache')) await refresh($)

    return next(e)
  })

  on('command.run', { command: 'conso-bar' }, async ($, e) => {
    const [sub, arg] = e.args.trim().split(/\s+/).filter(Boolean)
    const current = await read($, settings)
    let t = stringsFor(current.lang)
    let next: ConsoSettings | null = null

    if (sub === 'tz' && arg) {
      try {
        new Date().toLocaleTimeString(t.locale, { timeZone: arg })
      } catch {
        return { text: `${t.unknownZone} ${arg}` }
      }
      next = { ...current, timeZone: arg }
    } else if ((sub === 'lang' || sub === 'langue') && arg) {
      const lang = arg.toLowerCase().slice(0, 2)
      if (!isLang(lang)) return { text: `${t.unknownLang} ${arg}\n${t.help}` }
      next = { ...current, lang }
      t = LANGS[lang]
    }

    if (!next) return { text: t.help }
    const saved = next
    await update($, settings, () => saved)
    await $.store.set('settings', saved)

    return { text: t.updated }
  })

  // Remplace l'ancienne bande « Ribbon » (et la version précédente de ce mod) : leurs lignes sont retirées.
  on('ui.render', { component: 'AbovePromptList' }, ($, e, next) =>
    next({
      ...e,
      props: {
        ...e.props,
        rows: e.props.rows.filter(row => !['ribbon', 'usage-ribbon'].includes(row.plugin.toLowerCase())),
      },
    }),
  )

  on('ui.render', { component: 'AbovePrompt' }, async ($, e, next) => {
    if (e.props.hasSurvey || e.props.isCollapsed) return next(e)

    const snap = await read($, snapshot)
    const conf = await read($, settings)
    const t = stringsFor(conf.lang)
    const { Box, Text } = $.ui.resolve(e)
    const isTerminal = e.surface === 'terminal'

    const bar = (percent: number | null) => {
      const value = percent === null ? 0 : Math.round(clamp(percent))
      // Sur la même ligne que le texte : elle prend la place libre, jamais moins de 4 cellules.
      return (
        <Box flexGrow={1} flexShrink={1} minWidth={4} height={isTerminal ? 1 : 0.35} backgroundColor={TRACK}>
          {value > 0 && <Box width={`${value}%`} height="100%" backgroundColor={colorFor(value)} />}
        </Box>
      )
    }

    const cell = (
      key: string,
      grow: number,
      title: string,
      badge: string,
      detail: string,
      figure: string,
      percent: number | null,
    ) => (
      // Une seule ligne par barre : titre, barre, « Reset … », Warm, pourcentage.
      <Box key={key} flexDirection="row" alignItems="center" columnGap={1} flexGrow={grow} flexShrink={1} width={0} minWidth={0}>
          {/* Le titre et le chiffre gardent leur place ; le « Reset … » se raccourcit en premier. */}
          <Box flexShrink={0}>
            <Text weight="medium">{title}</Text>
          </Box>
          {bar(percent)}
          {detail !== '' && (
            <Box flexShrink={2} minWidth={0}>
              <Text size="footnote" dimColor wrap="truncate-end">
                {detail}
              </Text>
            </Box>
          )}
          {badge !== '' && (
            <Box flexShrink={0}>
              <Text size="footnote" color={WARM}>
                {badge}
              </Text>
            </Box>
          )}
          <Box flexShrink={0}>
            <Text size="footnote" tabular>
              {figure}
            </Text>
          </Box>
      </Box>
    )

    const five = snap?.fiveHour ?? null
    const week = snap?.weekly ?? null
    const ctx = snap?.contextPercent ?? null
    const warm = snap?.isCacheWarm ?? null

    return (
      <Box flexDirection="row" width="100%" columnGap={isTerminal ? 3 : 'lg'} paddingX={isTerminal ? 0 : 'sm'}>
        {cell('five', 3, t.fiveHour, '', resetLabel(five?.resetsAt, conf.timeZone, false, t),
          five ? pct(five.percent, t) : '—', five?.percent ?? null)}
        {cell('week', 3, t.weekly, '', resetLabel(week?.resetsAt, conf.timeZone, true, t),
          week ? pct(week.percent, t) : '—', week?.percent ?? null)}
        {/* « Warm » en rouge à gauche du pourcentage tant que le cache est chaud. */}
        {cell('ctx', 2, t.context, warm ? t.warm : '', '', ctx === null ? '—' : pct(ctx, t), ctx)}
      </Box>
    )
  })
}
