// ==UserScript==
// @name         Domain Auto Extract + Gemini Structured Output
// @namespace    https://chatgptbox.local/
// @version      1.1.0
// @description  Automatically extract page content by domain and send it to Gemini with strict structured output.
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

  // Embedded Bash companion helper preserved as exact text.
  // This is enclosed within the userscript for reference/export/debugging.
  // It is not executable by Tampermonkey.
  const EMBEDDED_BASH_GEMINI_HELPER = [
    '#!/usr/bin/env bash',
    'set -euo pipefail',
    '',
    '# SECURITY WARNING: Hardcoding API keys is not recommended for production.',
    '# Consider exporting this as an environment variable in your terminal instead: ',
    '# export GEMINI_API_KEY="your_key_here"',
    'GEMINI_API_KEY="placeholder"',
    '',
    ': "${GEMINI_API_KEY:?GEMINI_API_KEY is required}"',
    '',
    'MODEL_ID="gemini-3.1-flash-lite-preview"',
    'API_METHOD="streamGenerateContent"',
    'PROMPT="${1:?Pass the input text as the first argument}"',
    '',
    '# Construct the JSON payload using jq',
    'jq -n --arg prompt "$PROMPT" \'{',
    '  contents: [',
    '    {',
    '      role: "user",',
    '      parts: [',
    '        { text: $prompt }',
    '      ]',
    '    }',
    '  ],',
    '  generationConfig: {',
    '    thinkingConfig: {',
    '      thinkingLevel: "MINIMAL"',
    '    },',
    '    candidateCount: 1,',
    '    maxOutputTokens: 24,',
    '    responseMimeType: "application/json",',
    '    responseSchema: {',
    '      type: "array",',
    '      items: {',
    '        type: "string"',
    '      }',
    '    }',
    '  }',
    '}\' > request.json',
    '',
    '# Execute the cURL request to the Gemini API',
    'curl -N -sS \\',
    '  -X POST \\',
    '  -H "x-goog-api-key: ${GEMINI_API_KEY}" \\',
    '  -H "Content-Type: application/json" \\',
    '  "https://generativelanguage.googleapis.com/v1beta/models/${MODEL_ID}:${API_METHOD}" \\',
    '  -d @request.json',
  ].join('\n')

  const defaultConfig = {
    llm: {
      endpoint:
        'https://generativelanguage.googleapis.com/v1beta/models/gemini-3.1-flash-lite-preview:streamGenerateContent',
      apiKey: 'placeholder',
      model: 'gemini-3.1-flash-lite-preview',
      timeoutMs: 90000,
    },
    rules: [],
    cache: {},
    outputs: {},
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

  function extractByArticle(excludeSelectors) {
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
      if (s) {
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
      return { content: '', metadata: { ...metadata, method: 'selectors-failed' } }
    }

    if (method === 'largest') {
      const l = extractByLargest(excludeSelectors)
      return { content: l.content, metadata: { ...metadata, method: l.method } }
    }

    if (selectors) {
      const s = extractBySelectors(selectors, excludeSelectors)
      if (s) {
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
    }

    const a = extractByArticle(excludeSelectors)
    if (a) {
      return {
        content: a.content,
        metadata: { ...metadata, method: a.method, selector: a.selector },
      }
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

  function safeJsonParse(raw) {
    try {
      return JSON.parse(raw)
    } catch (_) {
      return null
    }
  }

  function parseGeminiStreamPayload(payloadText) {
    const trimmed = payloadText.trim()
    if (!trimmed) throw new Error('Empty Gemini response payload')

    const lines = trimmed
      .split('\n')
      .map((line) => line.trim())
      .filter(Boolean)

    const packets = []
    for (const line of lines) {
      const parsed = safeJsonParse(line)
      if (parsed) {
        if (Array.isArray(parsed)) packets.push(...parsed)
        else packets.push(parsed)
      }
    }

    if (!packets.length) {
      const parsedWhole = safeJsonParse(trimmed)
      if (Array.isArray(parsedWhole)) packets.push(...parsedWhole)
      else if (parsedWhole) packets.push(parsedWhole)
    }

    if (!packets.length) throw new Error('Unable to parse Gemini stream packets')

    const textChunks = []
    for (const packet of packets) {
      const parts = packet?.candidates?.[0]?.content?.parts
      if (!Array.isArray(parts)) continue
      for (const part of parts) {
        if (typeof part?.text === 'string' && part.text.trim()) textChunks.push(part.text)
      }
    }

    const merged = textChunks.join('\n').trim()
    if (!merged) throw new Error('Gemini response has no text parts')

    const structured = safeJsonParse(merged)
    if (!structured || typeof structured.response !== 'string') {
      throw new Error('Gemini response is not valid structured JSON with {"response": string}')
    }
    return { response: structured.response }
  }

  async function callGeminiStructured(config, prompt, signal) {
    const body = {
      contents: [
        {
          role: 'user',
          parts: [{ text: prompt }],
        },
      ],
      generationConfig: {
        thinkingConfig: {
          thinkingLevel: 'MINIMAL',
        },
        candidateCount: 1,
        maxOutputTokens: 24,
        responseMimeType: 'application/json',
        responseJsonSchema: {
          type: 'object',
          properties: {
            response: { type: 'string' },
          },
          required: ['response'],
          propertyOrdering: ['response'],
        },
      },
    }

    const resp = await fetch(config.llm.endpoint, {
      method: 'POST',
      headers: {
        'x-goog-api-key': config.llm.apiKey,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(body),
      signal,
    })

    if (!resp.ok) {
      const txt = await resp.text().catch(() => '')
      throw new Error(`Gemini HTTP ${resp.status}: ${txt || resp.statusText}`)
    }

    const raw = await resp.text()
    return parseGeminiStreamPayload(raw)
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
      name: `${location.hostname} auto structured summary`,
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
          'Return valid JSON only. Required schema: {"response":"string"}. Keep response concise and factual.',
        userTemplate:
          'URL: {{url}}\nTitle: {{title}}\nMethod: {{extractionMethod}}\n\nAnalyze the full page content and return a concise result in JSON schema.\n\n{{content}}',
      },
      output: {
        surface: 'structuredOutputOnly',
      },
      limits: {
        maxChars: 50000,
        minRerunIntervalMs: 30000,
        rerunOnSpaNavigation: true,
      },
    })

    saveConfig(cfg)
    alert(`Rule created and enabled for ${location.hostname}`)
  }

  function configureGemini() {
    const cfg = loadConfig()
    const endpoint = prompt('Gemini endpoint', cfg.llm.endpoint)
    if (!endpoint) return
    const apiKey = prompt('Gemini API key (stored locally)', cfg.llm.apiKey)
    if (apiKey === null) return
    cfg.llm.endpoint = endpoint.trim()
    cfg.llm.apiKey = apiKey.trim()
    saveConfig(cfg)
    alert('Gemini settings saved')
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

  function printLatestOutput() {
    const cfg = loadConfig()
    const rule = cfg.rules.find((r) => matchRule(r))
    if (!rule) {
      console.warn('[domain-auto-extract] No matching rule')
      return
    }
    const out = cfg.outputs?.[rule.id]?.[location.href]
    if (!out) {
      console.warn('[domain-auto-extract] No structured output for current URL')
      return
    }
    console.log('[domain-auto-extract] Structured output:', out)
  }

  function printEmbeddedBashHelper() {
    console.log('[domain-auto-extract] Embedded Bash Gemini helper:\n' + EMBEDDED_BASH_GEMINI_HELPER)
    alert('Embedded Bash helper printed to the console.')
  }

  async function runAutomation() {
    const cfg = loadConfig()
    const rule = cfg.rules.find((r) => matchRule(r))
    if (!rule) return
    if (!cfg.llm.apiKey) return

    const runMode = rule.runMode || 'autoOnLoad'
    if (runMode !== 'autoOnLoad') return

    const { content, metadata } = extractContent(rule)
    if (!content) {
      console.warn('[domain-auto-extract] No extractable content', {
        method: metadata.method,
        url: location.href,
      })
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
    const mergedPrompt = [systemPrompt, userPrompt].filter(Boolean).join('\n\n')

    const signature = hashString(`${location.href}\n${mergedPrompt}`)
    const last = cfg.cache?.[rule.id]
    const now = Date.now()
    const minRerun = Number(rule.limits?.minRerunIntervalMs) || 30000

    if (last && last.signature === signature && now - last.at < minRerun) {
      const cached = cfg.outputs?.[rule.id]?.[location.href]
      if (cached) console.log('[domain-auto-extract] Structured output (cached):', cached)
      return
    }

    const controller = new AbortController()
    const timeout = setTimeout(() => controller.abort(), Number(cfg.llm.timeoutMs) || 90000)

    try {
      const structured = await callGeminiStructured(cfg, mergedPrompt, controller.signal)
      cfg.cache[rule.id] = { at: now, signature }
      if (!cfg.outputs[rule.id]) cfg.outputs[rule.id] = {}
      cfg.outputs[rule.id][location.href] = structured
      saveConfig(cfg)
      console.log('[domain-auto-extract] Structured output:', structured)
    } catch (e) {
      console.error('[domain-auto-extract] Error:', e)
    } finally {
      clearTimeout(timeout)
    }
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

  function installMenu() {
    if (typeof GM_registerMenuCommand !== 'function') return
    GM_registerMenuCommand('Enable/Disable current domain rule', upsertRuleForCurrentDomain)
    GM_registerMenuCommand('Configure Gemini endpoint/key', configureGemini)
    GM_registerMenuCommand('Edit rules JSON', editRulesJson)
    GM_registerMenuCommand('Run now', () => void runAutomation())
    GM_registerMenuCommand('Print latest structured output', printLatestOutput)
    GM_registerMenuCommand('Print embedded Bash Gemini helper', printEmbeddedBashHelper)
  }

  installMenu()
  await runAutomation()
  setupSpaObserver(runAutomation)
}

void main()
