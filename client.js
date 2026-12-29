/**
 * Learning Companion — Client half (stage 3).
 *
 * A quiet pill under the composer opens a compact, theme-aware settings dialog.
 * Everything here is a normal DSH Client contribution: no DOM mounting, no
 * document-level styling and no imports of Harness client internals.
 */
window.__ModuleLoader__.load({
  id: '@local/learning-companion',
  factory(require) {
    const React = require('react')
    const h = React.createElement
    const API = '/learning-companion/api'
    const REQUEST_TIMEOUT_MS = 8000

    const DEFAULTS = {
      teachingEnabled: true,
      style: 'natural',
      visualizationEnabled: true,
      interactiveEnabled: true,
      updatedAt: 0,
    }
    const STYLES = [
      { key: 'natural', name: 'styleNatural', desc: 'styleNaturalDesc' },
      { key: 'concise', name: 'styleConcise', desc: 'styleConciseDesc' },
      { key: 'strict', name: 'styleStrict', desc: 'styleStrictDesc' },
    ]

    const zh = {
      brand: '学习伴侣',
      dockSettings: '打开学习伴侣设置',
      dockOn: '教学已开启',
      dockOff: '教学已关闭',
      dockLoading: '正在读取…',
      dockError: '设置不可用',
      dialogIntro: '把讲解的节奏、图示和练习调到适合你的样子。',
      close: '关闭设置',
      loading: '正在读取本地设置…',
      loadFailedTitle: '暂时读不到设置',
      loadFailedDesc: '本地存储还没有准备好。你的聊天不受影响，稍后再试一次。',
      retry: '重试',
      masterTitle: '教学模式',
      masterDesc: '让学习伴侣在对话里陪你理解知识，而不是直接甩出答案。',
      stateOn: '已开启',
      stateOff: '已关闭',
      stylesTitle: '讲解方式',
      stylesHint: '选择你更舒服的节奏',
      styleNatural: '自然引导',
      styleNaturalDesc: '先问清卡在哪里，再顺着你的理解讲。',
      styleConcise: '简明直接',
      styleConciseDesc: '少一些铺垫，先抓住关键结论和步骤。',
      styleStrict: '严格循序',
      styleStrictDesc: '一次只推进一个知识点，确认后再继续。',
      toolsTitle: '课堂工具',
      toolsHint: '这两项将在后续阶段接入',
      vizTitle: '可视化讲解',
      vizDesc: '在需要时用矩阵、图像和关系图把抽象知识展开。',
      practiceTitle: '互动练习',
      practiceDesc: '把知识点变成能作答、能订正的小练习。',
      laterNote: '教学模式与讲解方式已接入对话，更改从下一次请求起生效；可视化与互动练习将在后续阶段接入。',
      localOnly: '仅保存在本机',
      saving: '正在保存…',
      saveFailed: '保存失败，请再试一次',
      reset: '恢复默认',
      done: '完成',
    }

    const en = {
      brand: 'Learning Companion',
      dockSettings: 'Open Learning Companion settings',
      dockOn: 'Teaching on',
      dockOff: 'Teaching off',
      dockLoading: 'Loading…',
      dockError: 'Settings unavailable',
      dialogIntro: 'Tune the pace, visuals, and practice to fit how you learn.',
      close: 'Close settings',
      loading: 'Loading local settings…',
      loadFailedTitle: 'Settings are not available yet',
      loadFailedDesc: 'Local storage is not ready. Your chats are unaffected—try again in a moment.',
      retry: 'Try again',
      masterTitle: 'Teaching mode',
      masterDesc: 'Let Learning Companion guide you through ideas instead of handing over answers.',
      stateOn: 'On',
      stateOff: 'Off',
      stylesTitle: 'Teaching style',
      stylesHint: 'Choose the pace that suits you',
      styleNatural: 'Guided',
      styleNaturalDesc: 'Find the sticking point first, then explain from where you are.',
      styleConcise: 'Concise',
      styleConciseDesc: 'Less warm-up; lead with the key idea and steps.',
      styleStrict: 'Step by step',
      styleStrictDesc: 'One idea at a time, moving on after a check.',
      toolsTitle: 'Classroom tools',
      toolsHint: 'These two arrive in later stages',
      vizTitle: 'Visual explanations',
      vizDesc: 'Open up abstract ideas with matrices, graphs, and diagrams when they help.',
      practiceTitle: 'Interactive practice',
      practiceDesc: 'Turn ideas into exercises you can answer and correct.',
      laterNote: 'Teaching mode and style now shape replies, starting with your next request. Visuals and interactive practice arrive in later stages.',
      localOnly: 'Stored only on this computer',
      saving: 'Saving…',
      saveFailed: 'Couldn’t save. Please try again.',
      reset: 'Reset to defaults',
      done: 'Done',
    }

    const CSS = `
.lc-dock { display: flex; flex-wrap: wrap; align-items: center; gap: 4px; padding: 5px 2px 0; }
.lc-dockButton { appearance: none; display: inline-flex; align-items: center; gap: 6px; max-width: 100%; min-height: 26px; padding: 3px 10px; border: 1px solid var(--dsw-alias-border-l2); border-radius: 999px; background: color-mix(in srgb, var(--dsw-alias-bg-layer-1) 82%, transparent); color: var(--dsw-alias-label-secondary); font: inherit; font-size: 12px; line-height: 18px; cursor: pointer; transition: background-color 120ms ease, color 120ms ease, border-color 120ms ease; }
.lc-dockButton:hover { background: var(--dsw-alias-interactive-bg-hover); color: var(--dsw-alias-label-primary); border-color: var(--dsw-alias-border-l3); }
.lc-dockButton:focus-visible { outline: 2px solid var(--dsw-focus-ring-color, var(--dsw-alias-state-business-primary)); outline-offset: 2px; }
.lc-dockName { font-weight: 600; color: var(--dsw-alias-label-primary); white-space: nowrap; }
.lc-dockDivider { flex: none; width: 1px; height: 10px; background: var(--dsw-alias-border-l3); }
.lc-dockState { white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.lc-dot { flex: none; width: 6px; height: 6px; border-radius: 50%; background: var(--dsw-alias-label-tertiary); }
.lc-dot[data-state="on"] { background: var(--dsw-alias-state-success-primary); }
.lc-dot[data-state="off"] { background: var(--dsw-alias-label-tertiary); }
.lc-dot[data-state="loading"] { background: var(--dsw-alias-state-warn-primary); animation: lcPulse 1.2s ease-in-out infinite; }
.lc-dot[data-state="error"] { background: var(--dsw-alias-state-error-primary); }

.lc-scrim { box-sizing: border-box; position: fixed; inset: 0; z-index: 5000; display: flex; align-items: center; justify-content: center; padding: 24px; overflow-y: auto; pointer-events: auto; background: var(--dsw-alias-bg-mask-1); animation: lcFade 130ms ease-out; }
.lc-dialog, .lc-dialog * { box-sizing: border-box; }
.lc-dialog { width: min(468px, 100%); max-height: calc(100vh - 48px); overflow-y: auto; padding: 22px 22px 18px; border: 1px solid var(--dsw-alias-border-l2); border-radius: 18px; background: var(--dsw-alias-bg-overlay); color: var(--dsw-alias-label-primary); box-shadow: 0 22px 64px rgba(0, 0, 0, 0.24), 0 2px 8px rgba(0, 0, 0, 0.08); font: inherit; animation: lcRise 160ms ease-out; outline: none; }
.lc-header { display: flex; align-items: flex-start; gap: 12px; }
.lc-logo { flex: none; display: grid; place-items: center; width: 38px; height: 38px; border-radius: 12px; background: var(--dsw-alias-brand-primary); color: var(--dsw-alias-label-primary-foreground); }
.lc-heading { flex: 1; min-width: 0; padding-top: 1px; }
.lc-title { margin: 0; font-size: 17px; line-height: 24px; font-weight: 650; letter-spacing: -0.01em; }
.lc-intro { margin: 4px 0 0; font-size: 12.5px; line-height: 1.55; color: var(--dsw-alias-label-secondary); }
.lc-close { appearance: none; flex: none; display: grid; place-items: center; width: 30px; height: 30px; margin: -3px -6px 0 0; padding: 0; border: 0; border-radius: 8px; background: transparent; color: var(--dsw-alias-label-secondary); font: inherit; font-size: 20px; line-height: 1; cursor: pointer; }
.lc-close:hover { background: var(--dsw-alias-interactive-bg-hover); color: var(--dsw-alias-label-primary); }
.lc-close:focus-visible { outline: 2px solid var(--dsw-focus-ring-color, var(--dsw-alias-state-business-primary)); outline-offset: 1px; }
.lc-body { display: flex; flex-direction: column; gap: 18px; margin-top: 20px; }
.lc-row { display: flex; align-items: flex-start; gap: 14px; padding: 13px 14px; border: 1px solid var(--dsw-alias-border-l1); border-radius: 13px; background: var(--dsw-alias-bg-layer-1); }
.lc-rowCopy { flex: 1; min-width: 0; }
.lc-rowTitle { display: flex; align-items: center; flex-wrap: wrap; gap: 8px; margin: 0; font-size: 13.5px; line-height: 1.4; font-weight: 600; color: var(--dsw-alias-label-primary); }
.lc-rowDesc { margin: 3px 0 0; font-size: 12px; line-height: 1.55; color: var(--dsw-alias-label-secondary); }
.lc-badge { display: inline-flex; align-items: center; padding: 1px 7px; border-radius: 999px; font-size: 11px; line-height: 17px; font-weight: 500; color: var(--dsw-alias-label-secondary); background: color-mix(in srgb, var(--dsw-alias-label-secondary) 10%, transparent); }
.lc-badge[data-on="true"] { color: var(--dsw-alias-state-success-primary); background: color-mix(in srgb, var(--dsw-alias-state-success-primary) 12%, transparent); }

.lc-switch { appearance: none; position: relative; flex: 0 0 auto; width: 36px; height: 20px; margin-top: 1px; padding: 2px; border: 0; border-radius: 999px; background: var(--dsw-alias-border-l3); cursor: pointer; transition: background-color 140ms ease; }
.lc-switch[aria-checked="true"] { background: var(--dsw-alias-brand-primary); }
.lc-switch:disabled { cursor: default; opacity: 0.5; }
.lc-switch:focus-visible { outline: var(--dsw-focus-ring-width, 2px) solid var(--dsw-focus-ring-color, var(--dsw-alias-state-business-primary)); outline-offset: 2px; }
.lc-switchThumb { display: block; width: 16px; height: 16px; border-radius: 50%; background: var(--dsw-alias-switch-thumb); transition: transform 140ms ease; }
.lc-switch[aria-checked="true"] .lc-switchThumb { background: var(--dsw-alias-label-primary-foreground); transform: translateX(16px); }

.lc-sectionHead { display: flex; align-items: baseline; justify-content: space-between; gap: 12px; margin: 0 0 8px; }
.lc-sectionTitle { margin: 0; font-size: 12px; line-height: 18px; font-weight: 600; color: var(--dsw-alias-label-primary); }
.lc-sectionHint { font-size: 11.5px; line-height: 18px; color: var(--dsw-alias-label-secondary); text-align: right; }
.lc-styleList { display: flex; flex-direction: column; gap: 6px; }
.lc-styleCard { position: relative; display: flex; align-items: flex-start; gap: 10px; padding: 9px 12px; border: 1px solid var(--dsw-alias-border-l1); border-radius: 11px; background: transparent; cursor: pointer; transition: border-color 120ms ease, background-color 120ms ease; }
.lc-styleCard:hover { background: var(--dsw-alias-bg-layer-1); }
.lc-styleCard:has(input:checked) { border-color: var(--dsw-alias-brand-primary); background: color-mix(in srgb, var(--dsw-alias-brand-primary) 7%, transparent); }
.lc-styleCard:has(input:focus-visible) { outline: 2px solid var(--dsw-focus-ring-color, var(--dsw-alias-state-business-primary)); outline-offset: 2px; }
.lc-styleCard[data-disabled="true"] { cursor: default; opacity: 0.55; }
.lc-sr { position: absolute; width: 1px; height: 1px; margin: -1px; padding: 0; overflow: hidden; clip: rect(0 0 0 0); white-space: nowrap; border: 0; }
.lc-radio { flex: none; display: grid; place-items: center; width: 16px; height: 16px; margin-top: 1px; border: 1.5px solid var(--dsw-alias-border-l3); border-radius: 50%; background: var(--dsw-alias-bg-layer-1); transition: border-color 120ms ease; }
.lc-styleCard input:checked ~ .lc-radio { border-color: var(--dsw-alias-brand-primary); }
.lc-styleCard input:checked ~ .lc-radio::after { content: ''; width: 8px; height: 8px; border-radius: 50%; background: var(--dsw-alias-brand-primary); }
.lc-styleCopy { display: flex; flex-direction: column; gap: 2px; min-width: 0; }
.lc-styleName { font-size: 13px; line-height: 18px; font-weight: 600; color: var(--dsw-alias-label-primary); }
.lc-styleDesc { font-size: 11.5px; line-height: 1.5; color: var(--dsw-alias-label-secondary); }
.lc-tools { display: flex; flex-direction: column; gap: 6px; }
.lc-note { display: flex; gap: 8px; margin: 0; padding: 10px 12px; border-radius: 10px; background: color-mix(in srgb, var(--dsw-alias-bg-layer-1) 72%, transparent); font-size: 11.5px; line-height: 1.6; color: var(--dsw-alias-label-secondary); }
.lc-noteMark { flex: none; color: var(--dsw-alias-label-tertiary); font-weight: 600; }
.lc-state { display: flex; flex-direction: column; align-items: center; gap: 10px; padding: 26px 16px 22px; text-align: center; }
.lc-stateTitle { margin: 0; font-size: 14px; font-weight: 600; color: var(--dsw-alias-label-primary); }
.lc-stateDesc { max-width: 300px; margin: 0; font-size: 12px; line-height: 1.6; color: var(--dsw-alias-label-secondary); }
.lc-spinner { width: 18px; height: 18px; border: 2px solid var(--dsw-alias-border-l2); border-top-color: var(--dsw-alias-brand-primary); border-radius: 50%; animation: lcSpin 800ms linear infinite; }
.lc-footer { display: flex; flex-wrap: wrap; align-items: center; gap: 8px; margin-top: 18px; padding-top: 14px; border-top: 1px solid var(--dsw-alias-border-l1); }
.lc-status { display: inline-flex; align-items: center; gap: 6px; margin-right: auto; font-size: 11.5px; line-height: 18px; color: var(--dsw-alias-label-secondary); }
.lc-statusMark { flex: none; width: 6px; height: 6px; border-radius: 50%; background: var(--dsw-alias-label-tertiary); }
.lc-status[data-state="ok"] .lc-statusMark { background: var(--dsw-alias-state-success-primary); }
.lc-status[data-state="saving"] .lc-statusMark { background: var(--dsw-alias-state-warn-primary); }
.lc-status[data-state="error"] { color: var(--dsw-alias-state-error-primary); }
.lc-status[data-state="error"] .lc-statusMark { background: var(--dsw-alias-state-error-primary); }
.lc-btn { appearance: none; display: inline-flex; align-items: center; justify-content: center; min-height: 28px; padding: 0 11px; border: 0; border-radius: 8px; background: transparent; color: var(--dsw-alias-label-secondary); font: inherit; font-size: 12px; line-height: 18px; cursor: pointer; transition: background-color 120ms ease, color 120ms ease; }
.lc-btn:hover:not(:disabled) { background: var(--dsw-alias-interactive-bg-hover); color: var(--dsw-alias-label-primary); }
.lc-btn:focus-visible { outline: 2px solid var(--dsw-focus-ring-color, var(--dsw-alias-state-business-primary)); outline-offset: 2px; }
.lc-btn:disabled { cursor: default; opacity: 0.45; }
.lc-btnPrimary { background: var(--dsw-alias-button-primary-fill); color: var(--dsw-alias-label-primary-foreground); font-weight: 500; }
.lc-btnPrimary:hover:not(:disabled) { background: var(--dsw-alias-button-primary-hover); color: var(--dsw-alias-label-primary-foreground); }

@keyframes lcFade { from { opacity: 0; } to { opacity: 1; } }
@keyframes lcRise { from { opacity: 0; transform: translateY(6px) scale(0.99); } to { opacity: 1; transform: translateY(0) scale(1); } }
@keyframes lcPulse { 0%, 100% { opacity: 0.45; } 50% { opacity: 1; } }
@keyframes lcSpin { to { transform: rotate(360deg); } }
@media (max-width: 560px) {
  .lc-scrim { align-items: flex-end; padding: 0; }
  .lc-dialog { width: 100%; max-height: 90vh; border-radius: 18px 18px 0 0; padding: 20px 18px 16px; }
}
@media (prefers-reduced-motion: reduce) {
  .lc-scrim, .lc-dialog, .lc-dot, .lc-spinner { animation: none; }
  .lc-dockButton, .lc-switch, .lc-switchThumb, .lc-radio, .lc-btn, .lc-styleCard { transition: none; }
}
`

    function normalizeSettings(raw) {
      const out = { ...DEFAULTS }
      if (!raw || typeof raw !== 'object') return out
      for (const key of ['teachingEnabled', 'visualizationEnabled', 'interactiveEnabled']) {
        if (typeof raw[key] === 'boolean') out[key] = raw[key]
      }
      if (raw.style === 'natural' || raw.style === 'concise' || raw.style === 'strict') out.style = raw.style
      if (typeof raw.updatedAt === 'number' && Number.isFinite(raw.updatedAt)) out.updatedAt = raw.updatedAt
      return out
    }

    function asError(error, fallback) {
      if (error && typeof error.code === 'string') return error
      const wrapped = new Error(fallback)
      wrapped.code = fallback
      return wrapped
    }

    async function request(method, body) {
      const abort = new AbortController()
      const timer = setTimeout(() => abort.abort(), REQUEST_TIMEOUT_MS)
      try {
        const response = await fetch(API, {
          method,
          credentials: 'same-origin',
          cache: 'no-store',
          headers: body === undefined
            ? { Accept: 'application/json' }
            : { Accept: 'application/json', 'Content-Type': 'application/json' },
          body: body === undefined ? undefined : JSON.stringify(body),
          signal: abort.signal,
        })
        let payload = null
        try {
          payload = await response.json()
        } catch {
          payload = null
        }
        if (!response.ok || !payload || payload.ok !== true) {
          throw asError(payload && { code: payload.error }, 'request-failed')
        }
        return payload
      } catch (error) {
        if (error && error.name === 'AbortError') {
          const timedOut = new Error('timeout')
          timedOut.code = 'timeout'
          throw timedOut
        }
        throw asError(error, 'request-failed')
      } finally {
        clearTimeout(timer)
      }
    }

    function createController() {
      let state = {
        phase: 'loading',
        settings: null,
        saving: false,
        saveError: null,
        open: false,
        error: null,
      }
      let loadPromise = null
      let mutationSeq = 0
      let disposed = false
      const listeners = new Set()

      const emit = () => {
        for (const listener of [...listeners]) {
          try {
            listener()
          } catch {
            // A subscriber must never break the controller.
          }
        }
      }
      const setState = (patch) => {
        state = { ...state, ...patch }
        emit()
      }
      const subscribe = (listener) => {
        listeners.add(listener)
        return () => listeners.delete(listener)
      }
      const getSnapshot = () => state

      const load = () => {
        if (loadPromise) return loadPromise
        setState({ phase: 'loading', error: null })
        loadPromise = request('GET')
          .then((payload) => {
            if (disposed) return
            mutationSeq += 1
            setState({ phase: 'ready', settings: normalizeSettings(payload.settings), error: null })
          })
          .catch((error) => {
            if (disposed) return
            setState({ phase: 'error', error: error.code || 'request-failed' })
          })
          .finally(() => {
            loadPromise = null
          })
        return loadPromise
      }

      const sync = async () => {
        if (disposed || state.phase !== 'ready' || state.saving) return
        const seq = mutationSeq
        try {
          const payload = await request('GET')
          if (!disposed && !state.saving && seq === mutationSeq) {
            setState({ settings: normalizeSettings(payload.settings), error: null })
          }
        } catch {
          // Keep the already-loaded settings. A later open or retry can sync again.
        }
      }

      const openSettings = () => {
        if (disposed) return
        setState({ open: true, saveError: null })
        if (state.phase === 'error') load()
        else if (state.phase === 'ready') sync()
      }
      const closeSettings = () => {
        if (disposed) return
        setState({ open: false })
      }

      const update = async (patch) => {
        if (disposed || state.phase !== 'ready' || state.saving || !state.settings) return false
        mutationSeq += 1
        const previous = state.settings
        setState({ saving: true, saveError: null, settings: { ...previous, ...patch } })
        try {
          const payload = await request('POST', { action: 'update', patch })
          if (disposed) return true
          setState({ saving: false, saveError: null, settings: normalizeSettings(payload.settings) })
          return true
        } catch (error) {
          if (disposed) return false
          setState({ saving: false, saveError: error.code || 'save-failed', settings: previous })
          return false
        }
      }

      const reset = async () => {
        if (disposed || state.phase !== 'ready' || state.saving || !state.settings) return false
        mutationSeq += 1
        const previous = state.settings
        setState({ saving: true, saveError: null, settings: { ...DEFAULTS, updatedAt: Date.now() } })
        try {
          const payload = await request('POST', { action: 'reset' })
          if (disposed) return true
          setState({ saving: false, saveError: null, settings: normalizeSettings(payload.settings) })
          return true
        } catch (error) {
          if (disposed) return false
          setState({ saving: false, saveError: error.code || 'save-failed', settings: previous })
          return false
        }
      }

      const dispose = () => {
        disposed = true
        listeners.clear()
      }

      return { subscribe, getSnapshot, load, sync, openSettings, closeSettings, update, reset, dispose }
    }

    function useSnapshot(controller) {
      return React.useSyncExternalStore(controller.subscribe, controller.getSnapshot, controller.getSnapshot)
    }

    function BookIcon({ size = 14 }) {
      return h(
        'svg',
        {
          width: size,
          height: size,
          viewBox: '0 0 24 24',
          fill: 'none',
          'aria-hidden': 'true',
          focusable: 'false',
          style: { display: 'block', flex: 'none' },
        },
        h('path', {
          d: 'M12 6.8C10.4 5.5 8.2 4.8 4.5 5v13.2c3.7-.2 5.9.5 7.5 1.9 1.6-1.4 3.8-2.1 7.5-1.9V5c-3.7-.2-5.9.5-7.5 1.8Z',
          stroke: 'currentColor',
          strokeWidth: 1.7,
          strokeLinecap: 'round',
          strokeLinejoin: 'round',
        }),
        h('path', {
          d: 'M12 6.8v13.3',
          stroke: 'currentColor',
          strokeWidth: 1.7,
          strokeLinecap: 'round',
        }),
        h('path', {
          d: 'M8 9.3c1 .1 1.8.3 2.4.6M8 12.2c1 .1 1.8.3 2.4.6',
          stroke: 'currentColor',
          strokeWidth: 1.4,
          strokeLinecap: 'round',
          opacity: 0.55,
        }),
      )
    }

    function Styles() {
      return h('style', { 'data-learning-companion': 'styles' }, CSS)
    }

    function Dock({ t, controller }) {
      const state = useSnapshot(controller)
      React.useEffect(() => {
        controller.load()
      }, [controller])
      const ready = state.phase === 'ready' && state.settings
      const on = ready && state.settings.teachingEnabled
      const detail = state.phase === 'loading'
        ? t('dockLoading')
        : state.phase === 'error'
          ? t('dockError')
          : on ? t('dockOn') : t('dockOff')
      const dotState = state.phase === 'loading' ? 'loading' : state.phase === 'error' ? 'error' : on ? 'on' : 'off'
      return h(
        React.Fragment,
        null,
        h(Styles),
        h(
          'div',
          { className: 'lc-dock' },
          h(
            'button',
            {
              type: 'button',
              className: 'lc-dockButton',
              'aria-label': `${t('dockSettings')} — ${t('brand')}, ${detail}`,
              title: t('dockSettings'),
              onClick: () => controller.openSettings(),
            },
            h(BookIcon, { size: 14 }),
            h('span', { className: 'lc-dockName' }, t('brand')),
            h('span', { className: 'lc-dockDivider', 'aria-hidden': 'true' }),
            h('span', { className: 'lc-dot', 'data-state': dotState, 'aria-hidden': 'true' }),
            h('span', { className: 'lc-dockState' }, detail),
          ),
        ),
      )
    }

    function SwitchRow({ t, labelId, descId, title, description, checked, disabled, onChange, badge, autofocus, variant }) {
      return h(
        'div',
        { className: variant === 'tool' ? 'lc-row lc-toolRow' : 'lc-row lc-masterRow' },
        h(
          'div',
          { className: 'lc-rowCopy' },
          h(
            'div',
            { className: 'lc-rowTitle' },
            h('span', { id: labelId }, title),
            badge === undefined ? null : h('span', { className: 'lc-badge', 'data-on': checked ? 'true' : 'false' }, badge),
          ),
          h('p', { className: 'lc-rowDesc', id: descId }, description),
        ),
        h(
          'button',
          {
            type: 'button',
            role: 'switch',
            className: 'lc-switch',
            'aria-checked': checked,
            'aria-labelledby': labelId,
            'aria-describedby': descId,
            disabled: disabled,
            'data-lc-autofocus': autofocus ? '' : undefined,
            onClick: () => onChange(!checked),
          },
          h('span', { className: 'lc-switchThumb', 'aria-hidden': 'true' }),
        ),
      )
    }

    function StylePicker({ t, value, disabled, onChange }) {
      return h(
        'div',
        null,
        h(
          'div',
          { className: 'lc-sectionHead' },
          h('h3', { className: 'lc-sectionTitle', id: 'lc-style-title' }, t('stylesTitle')),
          h('span', { className: 'lc-sectionHint' }, t('stylesHint')),
        ),
        h(
          'div',
          { className: 'lc-styleList', role: 'radiogroup', 'aria-labelledby': 'lc-style-title' },
          STYLES.map((item) =>
            h(
              'label',
              { key: item.key, className: 'lc-styleCard', 'data-disabled': disabled ? 'true' : 'false' },
              h('input', {
                type: 'radio',
                className: 'lc-sr',
                name: 'lc-teaching-style',
                value: item.key,
                checked: value === item.key,
                disabled: disabled,
                onChange: () => {
                  if (!disabled) onChange(item.key)
                },
              }),
              h('span', { className: 'lc-radio', 'aria-hidden': 'true' }),
              h(
                'span',
                { className: 'lc-styleCopy' },
                h('span', { className: 'lc-styleName' }, t(item.name)),
                h('span', { className: 'lc-styleDesc' }, t(item.desc)),
              ),
            ),
          ),
        ),
      )
    }

    function getFocusable(container) {
      if (!container) return []
      return [...container.querySelectorAll(
        'button:not([disabled]), a[href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])',
      )].filter((node) => node.getAttribute('aria-hidden') !== 'true' && node.getClientRects().length > 0)
    }

    function Overlay({ t, controller }) {
      const state = useSnapshot(controller)
      const dialogRef = React.useRef(null)
      const previousFocusRef = React.useRef(null)
      const open = state.open

      React.useEffect(() => {
        controller.load()
      }, [controller])

      React.useEffect(() => {
        if (!open) return undefined
        previousFocusRef.current = document.activeElement
        const dialog = dialogRef.current
        const preferred = dialog?.querySelector('[data-lc-autofocus]')
        const target = preferred || getFocusable(dialog)[0] || dialog
        if (target) {
          try {
            target.focus({ preventScroll: true })
          } catch {
            // Focus is best-effort on unusual embedded surfaces.
          }
        }
        const onKeyDown = (event) => {
          if (event.key === 'Escape') {
            if (event.defaultPrevented) return
            event.preventDefault()
            event.stopPropagation()
            controller.closeSettings()
            return
          }
          if (event.key !== 'Tab' || !dialog) return
          const items = getFocusable(dialog)
          if (items.length === 0) {
            event.preventDefault()
            try {
              dialog.focus()
            } catch {
              // Ignore.
            }
            return
          }
          const first = items[0]
          const last = items[items.length - 1]
          const active = document.activeElement
          if (event.shiftKey) {
            if (active === first || !dialog.contains(active)) {
              event.preventDefault()
              last.focus()
            }
          } else if (active === last || !dialog.contains(active)) {
            event.preventDefault()
            first.focus()
          }
        }
        document.addEventListener('keydown', onKeyDown, true)
        return () => {
          document.removeEventListener('keydown', onKeyDown, true)
          const previous = previousFocusRef.current
          if (previous && typeof previous.focus === 'function') {
            try {
              previous.focus({ preventScroll: true })
            } catch {
              // The opener may have disappeared during the dialog lifetime.
            }
          }
        }
      }, [open, controller])

      if (!open) return h(Styles)

      const phase = state.phase
      const ready = phase === 'ready' && !!state.settings
      const settings = state.settings || DEFAULTS
      const saving = state.saving
      const disabled = saving || !ready
      const status = saving
        ? { text: t('saving'), kind: 'saving' }
        : state.saveError
          ? { text: t('saveFailed'), kind: 'error' }
          : { text: t('localOnly'), kind: 'ok' }

      const body = ready
        ? h(
            React.Fragment,
            null,
            h(
              'div',
              { className: 'lc-body' },
              h(SwitchRow, {
                t,
                labelId: 'lc-teaching-label',
                descId: 'lc-teaching-desc',
                title: t('masterTitle'),
                description: t('masterDesc'),
                checked: settings.teachingEnabled,
                disabled,
                badge: settings.teachingEnabled ? t('stateOn') : t('stateOff'),
                autofocus: true,
                variant: 'master',
                onChange: (next) => controller.update({ teachingEnabled: next }),
              }),
              h(StylePicker, {
                t,
                value: settings.style,
                disabled,
                onChange: (next) => controller.update({ style: next }),
              }),
              h(
                'div',
                null,
                h(
                  'div',
                  { className: 'lc-sectionHead' },
                  h('h3', { className: 'lc-sectionTitle' }, t('toolsTitle')),
                  h('span', { className: 'lc-sectionHint' }, t('toolsHint')),
                ),
                h(
                  'div',
                  { className: 'lc-tools' },
                  h(SwitchRow, {
                    t,
                    labelId: 'lc-viz-label',
                    descId: 'lc-viz-desc',
                    title: t('vizTitle'),
                    description: t('vizDesc'),
                    checked: settings.visualizationEnabled,
                    disabled,
                    variant: 'tool',
                    onChange: (next) => controller.update({ visualizationEnabled: next }),
                  }),
                  h(SwitchRow, {
                    t,
                    labelId: 'lc-practice-label',
                    descId: 'lc-practice-desc',
                    title: t('practiceTitle'),
                    description: t('practiceDesc'),
                    checked: settings.interactiveEnabled,
                    disabled,
                    variant: 'tool',
                    onChange: (next) => controller.update({ interactiveEnabled: next }),
                  }),
                ),
              ),
              h(
                'p',
                { className: 'lc-note' },
                h('span', { className: 'lc-noteMark', 'aria-hidden': 'true' }, 'i'),
                h('span', null, t('laterNote')),
              ),
            ),
            h(
              'div',
              { className: 'lc-footer' },
              h(
                'span',
                { className: 'lc-status', 'data-state': status.kind, role: 'status', 'aria-live': 'polite' },
                h('span', { className: 'lc-statusMark', 'aria-hidden': 'true' }),
                h('span', null, status.text),
              ),
              h(
                'button',
                {
                  type: 'button',
                  className: 'lc-btn',
                  disabled: saving,
                  onClick: () => controller.reset(),
                },
                t('reset'),
              ),
              h(
                'button',
                {
                  type: 'button',
                  className: 'lc-btn lc-btnPrimary',
                  disabled: saving,
                  onClick: () => controller.closeSettings(),
                },
                t('done'),
              ),
            ),
          )
        : phase === 'error'
          ? h(
              'div',
              { className: 'lc-body' },
              h(
                'div',
                { className: 'lc-state', role: 'alert' },
                h('p', { className: 'lc-stateTitle' }, t('loadFailedTitle')),
                h('p', { className: 'lc-stateDesc' }, t('loadFailedDesc')),
                h(
                  'button',
                  { type: 'button', className: 'lc-btn lc-btnPrimary', onClick: () => controller.load() },
                  t('retry'),
                ),
              ),
            )
          : h(
              'div',
              { className: 'lc-body' },
              h(
                'div',
                { className: 'lc-state', role: 'status', 'aria-live': 'polite' },
                h('span', { className: 'lc-spinner', 'aria-hidden': 'true' }),
                h('p', { className: 'lc-stateDesc' }, t('loading')),
              ),
            )

      return h(
        React.Fragment,
        null,
        h(Styles),
        h(
          'div',
          {
            className: 'lc-scrim',
            onMouseDown: (event) => {
              if (event.target === event.currentTarget) controller.closeSettings()
            },
          },
          h(
            'section',
            {
              ref: dialogRef,
              className: 'lc-dialog',
              role: 'dialog',
              'aria-modal': 'true',
              'aria-labelledby': 'lc-dialog-title',
              'aria-describedby': 'lc-dialog-desc',
              'aria-busy': saving || !ready,
              tabIndex: -1,
            },
            h(
              'div',
              { className: 'lc-header' },
              h('div', { className: 'lc-logo', 'aria-hidden': 'true' }, h(BookIcon, { size: 21 })),
              h(
                'div',
                { className: 'lc-heading' },
                h('h2', { className: 'lc-title', id: 'lc-dialog-title' }, t('brand')),
                h('p', { className: 'lc-intro', id: 'lc-dialog-desc' }, t('dialogIntro')),
              ),
              h(
                'button',
                {
                  type: 'button',
                  className: 'lc-close',
                  'aria-label': t('close'),
                  title: t('close'),
                  onClick: () => controller.closeSettings(),
                },
                '×',
              ),
            ),
            body,
          ),
        ),
      )
    }

    return {
      inject: ['slots', 'locale'],
      apply(ctx) {
        const NS = 'learningCompanion'
        ctx.effect(
          () => ctx.locale.register(NS, { zh, en }),
          'learning-companion: locale',
        )
        const controller = createController()
        ctx.effect(
          () => () => controller.dispose(),
          'learning-companion: controller',
        )
        ctx.slots.inject('conversation.composer.dock', () =>
          ctx.slots.register(
            {
              name: 'conversation.composer.dock',
              id: 'learning-companion',
              order: 40,
              locale: NS,
              inject: () => ({ controller }),
            },
            Dock,
          ),
        )
        ctx.slots.inject('shell.overlay', () =>
          ctx.slots.register(
            {
              name: 'shell.overlay',
              id: 'learning-companion-settings',
              order: 90,
              locale: NS,
              inject: () => ({ controller }),
            },
            Overlay,
          ),
        )
      },
    }
  },
})
