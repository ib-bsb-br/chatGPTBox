# Feasibility Assessment: Domain-wide Auto Extraction + LLM Overlay

## Request assessed
For a given domain, automatically:
1. Extract the full page content for every page visited on that domain.
2. Build a deterministic system/user prompt.
3. Send to an LLM.
4. Render the output in a floating box on each matching page.

## Verdict
**Feasible with the current architecture, but not fully available as a single turnkey feature yet.**

The extension already has the core primitives required:
- page-level content scripts,
- extraction pipelines (auto/selectors/readability/largest/custom script),
- prompt-template context injection,
- floating overlay UI capable of rendering model output,
- domain matching logic and user-controlled site regex.

What is missing is mostly orchestration and productization as a dedicated "domain automation rule" flow.

## What already exists (reusable building blocks)

### 1) Content script runs on pages and can inject floating UI
- The content script mounts a floating toolbar/card and can trigger a chat request from page context.
- It already supports domain/site detection via built-in adapters and custom site regex matching.

### 2) Extraction engine can return near-full page content + metadata
- `getExtractedContentWithMetadata` supports extraction methods:
  - `auto`
  - `selectors`
  - `readability`
  - `largest`
  - `custom` script
- It supports rule matching by URL regex and per-rule include/exclude selectors.

### 3) Prompt templating already supports rich page variables
- Template variables include: `content`, `title`, `url`, `description`, `headings`, `links`,
  `interactiveElements`, `domTree`, `fullHtml`, `bodyHtml`, and others.
- This is enough to compose deterministic system/user prompts for domain automation.

### 4) Custom tools can already run without text selection
- `usePageContext` on custom tools enables operation when no text is selected.
- That proves "page content as input" is already implemented, currently under manual trigger paths.

## Current gaps to close for true domain-wide automation

1. **No first-class domain automation rule object**
   - Today there are `customContentExtractors` and `customSelectionTools`, but not a dedicated
     "for domain X, auto-run tool Y on load" entity.

2. **No explicit automatic per-navigation trigger policy**
   - Trigger behavior exists for site cards/search contexts, but not a configurable "run on every URL
     under this domain/path pattern" pipeline with debounce/rate limit semantics.

3. **Prompt role separation could be clearer in UI**
   - Existing templates generate request content, but a domain automation workflow should expose
     explicit `systemPromptTemplate` + `userPromptTemplate` fields for deterministic behavior.

4. **Operational safeguards need to be surfaced**
   - Token budget, deduping, and navigation churn control should be configurable per automation rule.

## Suggested minimal implementation

### A) Add a new persisted config section
`domainAutomationRules[]` (new key), e.g.:

```json
{
  "id": "rule_example_com",
  "name": "Example.com summarizer",
  "active": true,
  "domainPattern": "(^|\\.)example\\.com$",
  "pathPattern": "/.*",
  "runMode": "autoOnLoad",
  "extractor": {
    "method": "auto",
    "selectors": "main, article",
    "excludeSelectors": "nav, footer, .ads",
    "customScript": ""
  },
  "prompt": {
    "systemTemplate": "You are a domain analyst...",
    "userTemplate": "Summarize:\n{{content}}\nURL: {{url}}"
  },
  "output": {
    "surface": "floatingBox",
    "position": "right",
    "autoOpen": true,
    "collapsible": true
  },
  "limits": {
    "maxChars": 50000,
    "contextTokenCap": 128000,
    "debounceMs": 1500,
    "minRerunIntervalMs": 30000,
    "rerunOnSpaNavigation": true
  }
}
```

### B) Execution flow in content script
On initial page load + URL mutations (SPA):
1. Match active rule by hostname/path.
2. Extract content with the rule extractor.
3. Build prompt from templates.
4. Start session and render floating toolbar/card output.
5. Cache hash per URL+rule to avoid duplicate reruns.

### C) UI surface
- New tab/section: **Automation**
  - CRUD for domain rules
  - test/preview extraction
  - test prompt rendering
  - dry-run action

## Risks / caveats

1. **Performance**: full-page extraction on every navigation can be expensive on very large DOMs.
2. **Token cost**: sending full content for every page can be costly; budgets and truncation are mandatory.
3. **Dynamic pages**: SPAs require robust URL/content change observers.
4. **Privacy/compliance**: auto-sending domain content to remote APIs may be sensitive; domain-level consent UX is recommended.
5. **Anti-automation/security boundaries**: pages with heavy CSP/sandboxing can reduce extraction fidelity.

## Bottom line
A domain-wide automatic extraction-and-overlay workflow is **practically feasible** in this project with moderate incremental work because the hardest components already exist. The main work is creating a dedicated rule model, auto-trigger orchestration, and guardrails.
