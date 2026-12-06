export type ConsoLang = 'fr' | 'en' | 'es' | 'de' | 'it' | 'pt'

export type ConsoLimit = { percent: number; resetsAt?: string }

export type ConsoSnapshot = {
  fiveHour: ConsoLimit | null
  weekly: ConsoLimit | null
  contextPercent: number | null
  isCacheWarm: boolean | null
}

export type ConsoSettings = {
  timeZone: string
  lang: ConsoLang
}

declare module 'claude-code' {
  interface PluginState {
    'conso-bar': { snapshot: Shaped<ConsoSnapshot | null>; settings: Shaped<ConsoSettings> }
  }
}
