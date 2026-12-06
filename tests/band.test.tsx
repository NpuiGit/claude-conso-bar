import { expect, test } from 'claude-code/testing'

const BAND = {
  plugin: 'conso-bar',
  component: 'AbovePrompt',
  props: {
    hasSurvey: false,
    isCollapsed: false,
    isWorking: false,
    maxRows: 10,
    bodyColumns: 120,
    scroll: { offset: 0, bodyRows: 10 },
    view: {},
  },
} as const

test('trois barres en français par défaut, puis en anglais', async ($, on) => {
  on('command.register', () => ({ value: { command: 'conso-bar' } }))
  on('store.get', () => ({ value: undefined }))
  on('store.set', () => ({ value: { isSet: true, version: 1 } }))
  on('clock.now', () => ({ value: 1_000 }))
  on('clock.after', () => ({ value: undefined }))
  on('session.usage', () => ({
    value: {
      startedAt: 0,
      context: { window: 200_000, tokens: 30_000, percent: 15 },
      rateLimits: [
        { kind: 'five_hour', percentUsed: 85, resetsAt: '2026-12-06T14:10:00Z' },
        { kind: 'seven_day', percentUsed: 9, resetsAt: '2026-12-06T23:00:00Z' },
      ],
      promptCache: { isWarm: true, ttl: '5m', expiresAt: 0 },
    },
  }))
  on('session.start', (_, e) => ({ cwd: e.cwd }))
  on('command.run', () => ({ text: '' }))

  await $.session.start({ cwd: '/', surface: 'desktop', isInteractive: true })

  for (const surface of ['terminal', 'desktop', 'vscode', 'mobile'] as const) {
    const ui = await $.ui.mount({ ...BAND, surface })
    const texts = (await ui.findAll({ type: 'Text' })).map(t => t.text)
    expect(texts).toContain('5 heures')
    expect(texts).toContain('Hebdo')
    expect(texts).toContain('85 %')
    expect(texts).toContain('Reset 15:10')
    expect(texts).toContain('Reset lun. 00:00')
    expect(texts).toContain('Contexte')
    expect(texts).toContain('Warm')
    expect(texts).toContain('15 %')
    await ui.unmount()
  }

  await $.command.run({ command: 'conso-bar', args: 'lang en' } as never)
  const ui = await $.ui.mount({ ...BAND, surface: 'desktop' })
  const texts = (await ui.findAll({ type: 'Text' })).map(t => t.text)
  expect(texts).toContain('5 hours')
  expect(texts).toContain('Weekly')
  expect(texts).toContain('85%')
  expect(texts).toContain('Resets 15:10')
  await ui.unmount()
})
