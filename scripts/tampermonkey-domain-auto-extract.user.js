// ==UserScript==
// @name         Domain Auto Extract + LLM Overlay
// @namespace    https://chatgptbox.local/
// @version      1.0.0
// @description  Automatically extract page content by domain, send to LLM, and render floating output.
// @author       ChatGPTBox
// @match        *://*/*
// @grant        GM_getValue
// @grant        GM_setValue
// @grant        GM_registerMenuCommand
// @run-at       document-idle
// ==/UserScript==

/* global GM_getValue, GM_setValue, GM_registerMenuCommand */

async function main() {
  'use strict'

  const SCRIPT_KEY = 'tm_domain_auto_extract_v1'
  const MAX_CONTENT_CHARS = 120000

  const defaultConfig = {
    llm: {
      endpoint: 'https://api.openai.com/v1/chat/completions',
      apiKey: '',
      model: 'gpt-4.1-mini',
      temperature: 0.2,
      maxTokens: 1600,
      timeoutMs: 90000,
    },
    ui: {
      position: 'right',
      width: 420,
      height: 540,
      zIndex: 2147483647,
      autoOpen: true,
      collapsible: true,
      theme: 'dark',
    },
    rules: [],
    cache: {},
  }

  function deepMerge(base, patch) {
    if (!patch || typeof patch !== 'object') return structuredClone(base)
    const out = Array.isArray(base) ? [...base] : { ...base }
    for (const [k, v] of Object.entries(patch)) {
      if (
        v &&
        typeof v === 'object' &&
        !Array.isArray(v) &&
        base[k] &&
        typeof base[k] === 'object'
      ) {
        out[k] = deepMerge(base[k], v)
      } else {
        out[k] = v
      }
    }
    return out
  }

  function getStoreRaw() {
    try {
      if (typeof GM_getValue === 'function') return GM_getValue(SCRIPT_KEY, null)
    } catch (_) {
      console.debug('GM_getValue unavailable')
    }
    try {
      return localStorage.getItem(SCRIPT_KEY)
    } catch (_) {
      return null
    }
  }

  function setStoreRaw(v) {
    try {
      if (typeof GM_setValue === 'function') {
        GM_setValue(SCRIPT_KEY, v)
        return
      }
    } catch (_) {
      console.debug('GM_setValue unavailable')
    }
    try {
      localStorage.setItem(SCRIPT_KEY, v)
    } catch (_) {
      console.debug('localStorage unavailable')
    }
  }

  function loadConfig() {
    const raw = getStoreRaw()
    if (!raw) return structuredClone(defaultConfig)
    try {
      const parsed = typeof raw === 'string' ? JSON.parse(raw) : raw
      return deepMerge(defaultConfig, parsed)
    } catch (_) {
      return structuredClone(defaultConfig)
    }
  }

  function saveConfig(cfg) {
    setStoreRaw(JSON.stringify(cfg))
  }

  function normalizeText(text) {
    if (!text) return ''
    return String(text)
      .split('\0')
      .join('')
      .replace(/\s+\n/g, '\n')
      .replace(/\n{3,}/g, '\n\n')
      .trim()
  }

  function postProcessText(text) {
    return normalizeText(text).slice(0, MAX_CONTENT_CHARS)
  }

  function removeExcludedElements(root, excludeSelectors) {
    if (!excludeSelectors) return root
    const clone = root.cloneNode(true)
    const selectors = excludeSelectors
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean)
    for (const selector of selectors) {
      try {
        clone.querySelectorAll(selector).forEach((el) => el.remove())
      } catch (_) {
        console.debug('invalid exclude selector', selector)
      }
    }
    return clone
  }

  function textFromElement(el) {
    return normalizeText(el?.innerText || el?.textContent || '')
  }

  function findLargestElement(root) {
    if (!root) return null
    const rootRect = root.getBoundingClientRect()
    const maxAllowed = rootRect.width * rootRect.height * 0.8
    let best = null
    let bestArea = 0
    const walker = document.createTreeWalker(root, NodeFilter.SHOW_ELEMENT)
    while (walker.nextNode()) {
      const n = walker.currentNode
      const r = n.getBoundingClientRect()
      const area = r.width * r.height
      if (area > bestArea && area < maxAllowed) {
        best = n
        bestArea = area
      }
    }
    return best || root
  }

  function extractBySelectors(selectorsStr, excludeSelectors) {
    if (!selectorsStr) return null
    const selectors = selectorsStr
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean)
    for (const selector of selectors) {
      try {
        const nodes = document.querySelectorAll(selector)
        if (!nodes.length) continue
        const chunks = []
        nodes.forEach((n) => {
          const safe = removeExcludedElements(n, excludeSelectors)
          const t = textFromElement(safe)
          if (t) chunks.push(t)
        })
        if (chunks.length) {
          return {
            content: postProcessText(chunks.join('\n\n')),
            method: 'selectors',
            selector,
            matchCount: nodes.length,
          }
        }
      } catch (_) {
        console.debug('invalid selector', selector)
      }
    }
    return null
  }

  function extractByCustomScript(script) {
    if (!script) return null
    try {
      const fn = new Function('document', 'window', script)
      const result = fn(document, window)
      return typeof result === 'string' ? postProcessText(result) : null
    } catch (_) {
      return null
    }
  }

  function extractByReadabilityLike(excludeSelectors) {
    const article = document.querySelector('article')
    if (!article) return null
    const safe = removeExcludedElements(article, excludeSelectors)
    const content = textFromElement(safe)
    if (!content) return null
    return { content: postProcessText(content), method: 'article-tag', selector: 'article' }
  }

  function extractByLargest(excludeSelectors) {
    const largest = findLargestElement(document.body)
    const safe = removeExcludedElements(largest || document.body, excludeSelectors)
    return {
      content: postProcessText(textFromElement(safe)),
      method: 'largest',
      selector: null,
    }
  }

  function extractContent(rule) {
    const metadata = {
      url: location.href,
      title: document.title || '',
      method: 'auto',
      selector: null,
      matchCount: null,
    }

    const method = rule.extractor?.method || 'auto'
    const selectors = rule.extractor?.selectors || ''
    const excludeSelectors = rule.extractor?.excludeSelectors || ''
    const customScript = rule.extractor?.customScript || ''

    if (method === 'custom') {
      const out = extractByCustomScript(customScript)
      if (out) return { content: out, metadata: { ...metadata, method: 'custom-script' } }
    }

    if (method === 'selectors') {
      const s = extractBySelectors(selectors, excludeSelectors)
      if (s)
        return {
          content: s.content,
          metadata: {
            ...metadata,
            method: s.method,
            selector: s.selector,
            matchCount: s.matchCount,
          },
        }
      return { content: '', metadata: { ...metadata, method: 'selectors-failed' } }
    }

    if (method === 'readability') {
      const r = extractByReadabilityLike(excludeSelectors)
      if (r)
        return {
          content: r.content,
          metadata: { ...metadata, method: r.method, selector: r.selector },
        }
    }

    if (method === 'largest') {
      const l = extractByLargest(excludeSelectors)
      return { content: l.content, metadata: { ...metadata, method: l.method } }
    }

    if (selectors) {
      const s = extractBySelectors(selectors, excludeSelectors)
      if (s)
        return {
          content: s.content,
          metadata: {
            ...metadata,
            method: s.method,
            selector: s.selector,
            matchCount: s.matchCount,
          },
        }
    }

    const r = extractByReadabilityLike(excludeSelectors)
    if (r)
      return {
        content: r.content,
        metadata: { ...metadata, method: r.method, selector: r.selector },
      }

    const l = extractByLargest(excludeSelectors)
    return { content: l.content, metadata: { ...metadata, method: l.method } }
  }

  function renderTemplate(template, ctx) {
    return String(template || '').replace(/{{\s*([a-zA-Z0-9_.-]+)\s*}}/g, (_, k) => {
      if (k in ctx) return String(ctx[k] ?? '')
      return ''
    })
  }

  async function callLlm(config, systemPrompt, userPrompt, signal) {
    const body = {
      model: config.llm.model,
      temperature: config.llm.temperature,
      max_tokens: config.llm.maxTokens,
      messages: [
        { role: 'system', content: systemPrompt },
        { role: 'user', content: userPrompt },
      ],
    }

    const resp = await fetch(config.llm.endpoint, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${config.llm.apiKey}`,
      },
      body: JSON.stringify(body),
      signal,
    })

    if (!resp.ok) {
      const txt = await resp.text().catch(() => '')
      throw new Error(`LLM HTTP ${resp.status}: ${txt || resp.statusText}`)
    }

    const json = await resp.json()
    const content = json?.choices?.[0]?.message?.content
    if (!content) throw new Error('LLM returned empty content')
    return String(content)
  }

  function hashString(str) {
    let h = 2166136261
    for (let i = 0; i < str.length; i++) {
      h ^= str.charCodeAt(i)
      h += (h << 1) + (h << 4) + (h << 7) + (h << 8) + (h << 24)
    }
    return (h >>> 0).toString(16)
  }

  function matchRule(rule, href = location.href, host = location.hostname) {
    if (!rule.active) return false
    try {
      const d = new RegExp(rule.domainPattern, 'i')
      if (!d.test(host)) return false
    } catch (_) {
      return false
    }
    if (rule.pathPattern) {
      try {
        const p = new RegExp(rule.pathPattern)
        const path = new URL(href).pathname
        if (!p.test(path)) return false
      } catch (_) {
        return false
      }
    }
    return true
  }

  function createPanel(config) {
    const panel = document.createElement('div')
    const dark = config.ui.theme === 'dark'
    panel.id = '__tm_auto_extract_panel__'
    panel.style.cssText = [
      `position:fixed`,
      `${config.ui.position === 'left' ? 'left:16px' : 'right:16px'}`,
      `top:16px`,
      `width:${config.ui.width}px`,
      `height:${config.ui.height}px`,
      `z-index:${config.ui.zIndex}`,
      `display:flex`,
      `flex-direction:column`,
      `border-radius:12px`,
      `overflow:hidden`,
      `box-shadow:0 12px 32px rgba(0,0,0,.35)`,
      `border:1px solid ${dark ? '#374151' : '#d1d5db'}`,
      `background:${dark ? '#0f172a' : '#ffffff'}`,
      `color:${dark ? '#e5e7eb' : '#111827'}`,
      `font:13px/1.4 -apple-system,BlinkMacSystemFont,Segoe UI,Roboto,Helvetica,Arial,sans-serif`,
    ].join(';')

    const header = document.createElement('div')
    header.style.cssText = `display:flex;align-items:center;gap:8px;padding:10px 12px;background:${
      dark ? '#111827' : '#f3f4f6'
    };border-bottom:1px solid ${dark ? '#374151' : '#e5e7eb'};`

    const title = document.createElement('strong')
    title.textContent = 'Domain Auto Extract'
    title.style.flex = '1'

    const status = document.createElement('span')
    status.textContent = 'Idle'
    status.style.cssText = 'font-size:11px;opacity:.8;'

    const btnMin = document.createElement('button')
    btnMin.textContent = '—'
    btnMin.style.cssText =
      'cursor:pointer;border:0;background:transparent;color:inherit;font-size:16px;line-height:1;'

    const btnClose = document.createElement('button')
    btnClose.textContent = '✕'
    btnClose.style.cssText =
      'cursor:pointer;border:0;background:transparent;color:inherit;font-size:14px;line-height:1;'

    const body = document.createElement('div')
    body.style.cssText = 'padding:10px 12px;overflow:auto;white-space:pre-wrap;flex:1;'

    const meta = document.createElement('div')
    meta.style.cssText = `padding:8px 12px;border-top:1px solid ${
      dark ? '#374151' : '#e5e7eb'
    };font-size:11px;opacity:.8;`

    btnClose.onclick = () => panel.remove()
    btnMin.onclick = () => {
      if (body.style.display === 'none') {
        body.style.display = ''
        meta.style.display = ''
      } else {
        body.style.display = 'none'
        meta.style.display = 'none'
      }
    }

    header.append(title, status, btnMin, btnClose)
    panel.append(header, body, meta)
    document.documentElement.appendChild(panel)

    return {
      panel,
      setStatus(v) {
        status.textContent = v
      },
      setBody(v) {
        body.textContent = v
      },
      setMeta(v) {
        meta.textContent = v
      },
    }
  }

  function upsertRuleForCurrentDomain() {
    const cfg = loadConfig()
    const host = location.hostname.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
    const id = `rule_${host.replace(/\\\./g, '_')}`

    const existing = cfg.rules.find((r) => r.id === id)
    if (existing) {
      existing.active = !existing.active
      saveConfig(cfg)
      alert(`Rule ${existing.active ? 'enabled' : 'disabled'} for ${location.hostname}`)
      return
    }

    cfg.rules.push({
      id,
      name: `${location.hostname} auto analysis`,
      active: true,
      domainPattern: `(^|\\.)${host}$`,
      pathPattern: '.*',
      runMode: 'autoOnLoad',
      extractor: {
        method: 'auto',
        selectors: '',
        excludeSelectors: 'script,style,nav,footer,.ads,[role="banner"]',
        customScript: '',
      },
      prompt: {
        systemTemplate:
          'You are a precise web-page analyst. Produce concise, actionable output with sections: Summary, Key Facts, Risks, Next Actions.',
        userTemplate:
          'Analyze this page.\\nURL: {{url}}\\nTitle: {{title}}\\nExtraction Method: {{extractionMethod}}\\n\\nContent:\\n{{content}}',
      },
      output: {
        surface: 'floatingBox',
        position: cfg.ui.position,
        autoOpen: true,
        collapsible: true,
      },
      limits: {
        maxChars: 50000,
        debounceMs: 1200,
        minRerunIntervalMs: 30000,
        rerunOnSpaNavigation: true,
      },
    })

    saveConfig(cfg)
    alert(`Rule created and enabled for ${location.hostname}`)
  }

  function configureLlm() {
    const cfg = loadConfig()
    const endpoint = prompt('LLM endpoint', cfg.llm.endpoint)
    if (!endpoint) return
    const apiKey = prompt('LLM API key (stored locally)', cfg.llm.apiKey)
    if (apiKey === null) return
    const model = prompt('Model', cfg.llm.model)
    if (!model) return
    cfg.llm.endpoint = endpoint.trim()
    cfg.llm.apiKey = apiKey.trim()
    cfg.llm.model = model.trim()
    saveConfig(cfg)
    alert('LLM settings saved')
  }

  function editRulesJson() {
    const cfg = loadConfig()
    const txt = JSON.stringify(cfg.rules, null, 2)
    const next = prompt('Edit rules JSON', txt)
    if (next === null) return
    try {
      const parsed = JSON.parse(next)
      if (!Array.isArray(parsed)) throw new Error('rules must be array')
      cfg.rules = parsed
      saveConfig(cfg)
      alert('Rules updated')
    } catch (e) {
      alert(`Invalid JSON: ${e.message}`)
    }
  }

  async function runAutomation() {
    const cfg = loadConfig()
    const rule = cfg.rules.find((r) => matchRule(r))
    if (!rule) return
    if (!cfg.llm.apiKey) return

    // Respect rule.runMode for automation; default to autoOnLoad when not set
    const runMode = rule.runMode || 'autoOnLoad'
    if (runMode !== 'autoOnLoad') return

    const panel = createPanel(cfg)
    panel.setStatus('Extracting')

    const panel = createPanel(cfg)
    panel.setStatus('Extracting')

    const { content, metadata } = extractContent(rule)
    if (!content) {
      panel.setStatus('No content')
      panel.setBody('No extractable content found for this page with current rule.')
      panel.setMeta(`method=${metadata.method} url=${location.href}`)
      return
    }

    const maxChars = Number(rule.limits?.maxChars) || 50000
    const limitedContent = content.slice(0, Math.max(1000, maxChars))

    const ctx = {
      content: limitedContent,
      title: document.title || '',
      url: location.href,
      extractionMethod: metadata.method || 'auto',
    }

    const systemPrompt = renderTemplate(rule.prompt?.systemTemplate || '', ctx)
    const userPrompt = renderTemplate(rule.prompt?.userTemplate || '{{content}}', ctx)

    const signature = hashString(`${location.href}\n${systemPrompt}\n${userPrompt}`)
    const last = cfg.cache?.[rule.id]
    const now = Date.now()
    const minRerun = Number(rule.limits?.minRerunIntervalMs) || 30000
    if (last && last.signature === signature && now - last.at < minRerun) {
      panel.setStatus('Cached')
      panel.setBody(last.output || 'No cached output')
      panel.setMeta(`method=${metadata.method} cached=true`)
      return
    }

    panel.setStatus('Calling LLM')
    panel.setBody('Processing...')
    panel.setMeta(`method=${metadata.method} chars=${limitedContent.length}`)

    const controller = new AbortController()
    const timeout = setTimeout(() => controller.abort(), Number(cfg.llm.timeoutMs) || 90000)

    try {
      const output = await callLlm(cfg, systemPrompt, userPrompt, controller.signal)
      panel.setStatus('Done')
      panel.setBody(output)
      panel.setMeta(
        `model=${cfg.llm.model} method=${metadata.method} chars=${limitedContent.length}`,
      )

      cfg.cache[rule.id] = {
        at: now,
        signature,
        output,
      }
      saveConfig(cfg)
    } catch (e) {
      panel.setStatus('Error')
      panel.setBody(String(e?.message || e))
      panel.setMeta(`model=${cfg.llm.model} method=${metadata.method}`)
    } finally {
      clearTimeout(timeout)
    }
  }

  function installMenu() {
    if (typeof GM_registerMenuCommand !== 'function') return
    GM_registerMenuCommand('Enable/Disable current domain rule', upsertRuleForCurrentDomain)
    GM_registerMenuCommand('Configure LLM endpoint/key/model', configureLlm)
    GM_registerMenuCommand('Edit rules JSON', editRulesJson)
    GM_registerMenuCommand('Run now', () => void runAutomation())
  }

  function setupSpaObserver(runFn) {
    let href = location.href
    const mo = new MutationObserver(() => {
      if (location.href !== href) {
        href = location.href
        setTimeout(() => void runFn(), 800)
      }
    })
    mo.observe(document.documentElement, { childList: true, subtree: true })
    window.addEventListener('popstate', () => setTimeout(() => void runFn(), 400), true)
    window.addEventListener('hashchange', () => setTimeout(() => void runFn(), 400), true)
  }

  installMenu()
  await runAutomation()
  setupSpaObserver(runAutomation)
}

void main()
