# ChatGPTBox — Complete Configuration & Options Reference

This reference covers every option, parameter, API key, and configuration available to a user who has loaded the extension unpacked in a Chromium-based browser on a Debian 11 ARM64 Linux machine. All settings are persisted in the browser's `localStorage` extension storage.

---

## How to Access the Settings UI

There are **two access points**:

1. **Popup (Quick Settings)**: Click the extension icon in the toolbar. It opens `popup.html?popup=true` and presents **3 tabs**: `General`, `Sites`, `Advanced`. A **"Full settings"** button at the top-right opens the full workspace. [1](#0-0) 

2. **Full Settings Page** (`options.html`): Opened via the browser's extension options or the "Full settings" button. It presents a chat panel on the left and a settings panel on the right (resizable, 360–720 px), with **5 tabs**: `General`, `Features`, `Agents`, `Modules`, `Advanced`. [2](#0-1) [3](#0-2) 

---

## 1. GENERAL TAB

### 1.1 Basics Section

| Setting | Config Key | Values / Notes |
|---|---|---|
| **Trigger Mode** | `triggerMode` | `always`, `questionMark` (when query ends with `?`), `manually` |
| **Theme** | `themeMode` | `light`, `dark`, `auto` (follows system) |
| **Preferred Language** | `preferredLanguage` | `auto` + all world languages (ISO codes via `countries-list`) |
| **When Icon Clicked** | `clickIconAction` | `popup` (Open Settings), `newChat`, `summarizePage`, `openConversationPage`, `openConversationWindow`, `openSidePanel`, `closeAllChats` | [4](#0-3) [5](#0-4) [6](#0-5) 

### 1.2 Appearance Section

| Setting | Config Key | Values |
|---|---|---|
| **Accent Color (Light)** | `accentColorLight` | `teal`, `blue`, `purple`, `green`, `orange`, `rose` |
| **Accent Strength (Light)** | `accentStrengthLight` | `soft` (Light), `normal` (Normal), `vivid` (Deep) |
| **Accent Color (Dark)** | `accentColorDark` | same 6 colors as light |
| **Accent Strength (Dark)** | `accentStrengthDark` | same 3 strengths as light |
| **Code Theme (Light)** | `codeThemeLight` | `github-light`, `github-dark`, `monokai`, `dracula`, `nord` |
| **Code Theme (Dark)** | `codeThemeDark` | same 5 themes | [7](#0-6) [8](#0-7) 

### 1.3 Model Section

**API Mode** (`apiMode` / `modelName`): A searchable dropdown listing all enabled providers and their models. The complete list of all available model groups and their individual models is:

#### ChatGPT Web Models (`chatgptWebModelKeys`):
`chatgptWeb54Thinking`, `chatgptWeb54Auto`, `chatgptWeb54Instant`, `chatgptWeb54Pro`, `chatgptWeb53Thinking`, `chatgptWeb53Auto`, `chatgptWeb53Instant`, `chatgptWeb52Thinking`, `chatgptWeb52Auto`, `chatgptWeb52Instant`, `chatgptWeb52Pro`, `chatgptWeb51Thinking`, `chatgptWeb51Auto`, `chatgptWeb51Instant`, `chatgptWeb51Pro` [9](#0-8) 

#### ChatGPT API Models (`chatgptApiModelKeys`):
`chatgptApi4_1`, `chatgptApi4_1_mini`, `chatgptApi4_1_nano`, `chatgptApiO4Mini`, `chatgptApiGpt5`, `chatgptApiGpt5Mini`, `chatgptApiGpt5Nano`, `chatgptApi5_1Latest`, `chatgptApi5_1`, `chatgptApi5_2Latest`, `chatgptApi5_2`, `chatgptApi5_3Latest`, `chatgptApi5_4`, `chatgptApi5Latest` (plus many deprecated legacy ones) [10](#0-9) 

#### Other API/Web Provider Groups:

| Group Key | Description | Models |
|---|---|---|
| `claudeApiModelKeys` | Claude.ai (API) | claude-3-haiku, sonnet, opus, 3.5, 3.7, opus-4, opus-4.1, sonnet-4, sonnet-4.5, haiku-4.5, opus-4.5, opus-4.6 |
| `claudeWebModelKeys` | Claude.ai (Web) | `claude2WebFree` |
| `moonshotApiModelKeys` | Kimi.Moonshot (API) | k2, kimi-latest, v1-8k, v1-32k, v1-128k |
| `moonshotWebModelKeys` | Kimi.Moonshot (Web) | k2, k1.5, k1.5-thinking |
| `openRouterApiModelKeys` | OpenRouter (API) | Claude Sonnet 4/4.5, Claude Haiku 4.5, Claude 3.7 Sonnet, Gemini 2.5 Pro/Flash, GPT-o3, GPT-4.1 Mini, DeepSeek Chat v3 free, Claude Opus 4.5/4.6, Gemini 3 Pro/Flash/3.1 Pro |
| `aimlApiModelKeys` | AI/ML (API) | Claude Opus 4/4.1, Sonnet 4/4.5, Claude 3.7 Sonnet, Gemini 2.5 Pro/Flash, GPT-o3, GPT-4.1, DeepSeek Chat, Kimi K2 |
| `deepSeekApiModelKeys` | DeepSeek (API) | `deepseek-chat`, `deepseek-reasoner` |
| `chatglmApiModelKeys` | ChatGLM (API) | GLM-4-Air, GLM-4-0520, Emohaa, CharGLM-3 |
| `ollamaApiModelKeys` | Ollama (API) | `ollamaModel` (configurable) |
| `azureOpenAiApiModelKeys` | Azure OpenAI (API) | `azureOpenAi` (configurable) |
| `customApiModelKeys` | Custom Model | `customModel` (fully configurable endpoint) |
| `bingWebModelKeys` | Bing (Web) | GPT-4, GPT-4 Sydney |
| `bardWebModelKeys` | Gemini (Web) | `bardWebFree` |
| `gptApiModelKeys` | GPT Completion (API) | gpt-3.5-turbo-instruct, text-davinci-003 |
| `githubThirdPartyApiModelKeys` | Waylaidwanderer (API) | `waylaidwandererApi` |
| `poeWebModelKeys` | Poe AI (Web) | Assistant, GPT-4, GPT-4-32k, Claude+, Claude, Claude-100k, Google-PaLM, Llama-2 7b/13b/70b, ChatGPT, ChatGPT-16k, Custom | [11](#0-10) [12](#0-11) 

**Model Mode** (only for Bing multi-mode models) — `modelMode`: `balanced`, `creative`, `precise`, `fast` [13](#0-12) 

**Manual Model ID**: Free-text field to directly specify any ChatGPT Web slug (e.g. `gpt-5-2-thinking`) or OpenAI API model name, for use when the dynamic model list refresh fails. [14](#0-13) 

### 1.4 Provider Credentials (Full Settings only — shown contextually based on selected model)

| Provider | Setting Name | Config Key | Notes |
|---|---|---|---|
| OpenAI API | **OpenAI API Key** | `apiKey` | Starts with `sk-` |
| OpenAI API | **OpenAI Base URL** | `customOpenAiApiUrl` | Default: `https://api.openai.com` |
| Azure OpenAI | **Azure Endpoint** | `azureEndpoint` | e.g. `https://xxx.openai.azure.com` |
| Azure OpenAI | **Azure Deployment Name** | `azureDeploymentName` | Used to build the model ID |
| Azure OpenAI | **Azure API Key** | `azureApiKey` | |
| OpenRouter | **OpenRouter API Key** | `openRouterApiKey` | |
| AI/ML | **AIML API Key** | `aimlApiKey` | |
| Anthropic (Claude) | **Claude API Key** | `claudeApiKey` | |
| Anthropic (Claude) | **Claude Base URL** | `customClaudeApiUrl` | Default: `https://api.anthropic.com` |
| Moonshot | **Moonshot API Key** | `moonshotApiKey` | |
| DeepSeek | **DeepSeek API Key** | `deepSeekApiKey` | |
| ChatGLM | **ChatGLM API Key** | `chatglmApiKey` | |
| Ollama | **Ollama Endpoint** | `ollamaEndpoint` | Default: `http://127.0.0.1:11434` |
| Ollama | **Ollama Model Name** | `ollamaModelName` | Default: `llama4` |
| Ollama | **Ollama API Key** | `ollamaApiKey` | Optional, for proxies |
| Ollama | **Keep Alive** | `ollamaKeepAliveTime` | `5m`, `30m`, `-1` (Forever) |
| Custom Model | **Custom API URL** | `customModelApiUrl` | Default: `http://localhost:8000/v1/chat/completions` |
| Custom Model | **Custom API Key** | `customApiKey` | Optional |
| Custom Model | **Custom Model Name** | `customModelName` | Sent as model field, default `gpt-4.1` |
| Waylaidwanderer | **API URL** | `githubThirdPartyUrl` | Default: `http://127.0.0.1:3000/conversation` |
| Poe (Web) | **Custom Bot Name** | `poeCustomBotName` | For `poeAiWebCustom` only | [15](#0-14) [16](#0-15) 

### 1.5 Agent Runtime Section

| Setting | Config Key | Values / Notes |
|---|---|---|
| **Runtime Mode** | `runtimeMode` | `safe` (default), `developer` (more permissive for MCP HTTP endpoints) |
| **Default Assistant** | `defaultAssistantId` | `''` (None) or any assistant ID from the Assistants list |

The following are available in Full Settings only:

| Setting | Config Key | Range / Default |
|---|---|---|
| **Agent Protocol** | `agentProtocol` | `auto` (Recommended), `openai_chat_completions_v1`, `openai_responses_v1` |
| **Preload Context Cap** | `agentPreloadContextTokenCap` | 1,000–256,000 tokens, default `64000` |
| **Default Context Cap** | `agentContextTokenCap` | 1,000–256,000 tokens, default `128000` |
| **Agent Max Steps** | `agentMaxSteps` | 1–32, default `8` |
| **No-Progress Limit** | `agentNoProgressLimit` | 1–10, default `2` |
| **Tool Trace Limit** | `agentToolEventLimit` | 10–300, default `50` | [17](#0-16) [18](#0-17) [19](#0-18) [20](#0-19) 

### 1.6 Options (Toggles)

| Toggle Label | Config Key | Default |
|---|---|---|
| Insert ChatGPT at the top of search results | `insertAtTop` | `false` (unless mobile) |
| Always display floating window, disable sidebar for all site adapters | `alwaysFloatingSidebar` | `false` |
| Lock scrollbar while answering | `lockWhenAnswer` | `true` |
| Focus input after answer | `focusAfterAnswer` | `true` |
| Allow ESC to close all floating windows | `allowEscToCloseAll` | `false` |
| Always pin the floating window | `alwaysPinWindow` | `false` |
| Display selection tools next to input box (avoid blocking) | `selectionToolsNextToInputBox` | `false` |
| Regenerate the answer after switching model | `autoRegenAfterSwitchModel` | `false` |
| Crop Text (ensure input tokens don't exceed model limit) | `cropText` | `true` | [21](#0-20) [22](#0-21) 

---

## 2. FEATURES TAB

### 2.1 Site Integrations (Toggles stored in `activeSiteAdapters` array)

All built-in site adapters can be individually enabled or disabled:

| Site | Adapter Key |
|---|---|
| Google Search | `google` |
| GitHub | `github` |
| YouTube | `youtube` |
| Reddit | `reddit` |
| Stack Overflow | `stackoverflow` |
| arXiv | `arxiv` |
| Bilibili | `bilibili` |
| Zhihu | `zhihu` |
| GitLab | `gitlab` |
| Quora | `quora` |
| Juejin | `juejin` |
| WeChat MP | `mp.weixin.qq` |
| Followin | `followin` | [23](#0-22) [24](#0-23) 

### 2.2 Keyboard Shortcuts (Chromium-specific)

Configurable at `chrome://extensions/shortcuts`. The extension registers the following commands:

| Action | Default Shortcut | Description |
|---|---|---|
| New Chat | `Ctrl+B` | Opens a floating chat |
| Summarize Page | `Alt+B` | Summarizes current page |
| Open Conversation Page | `Ctrl+Shift+H` | Opens the independent panel |
| Open Conversation Window | *(unbound)* | Opens a popup window |
| Open Side Panel | *(unbound)* | Opens the browser side panel |
| Close All Chats | *(unbound)* | Closes all floating windows | [25](#0-24) 

### 2.3 Window/Panel Controls (in legacy popup Features tab)

- **Open Conversation Page**: Opens `IndependentPanel.html`
- **Open Conversation Window**: Opens a popup window
- **Keep Conversation Window in Background**: Toggle for the optional `background` permission (Chromium only)
- **Always Create New Conversation Window** (`alwaysCreateNewConversationWindow`): Always spawn a fresh window instead of reusing one [26](#0-25) 

---

## 3. AGENTS TAB (Full Settings only)

This tab has three sub-tabs: **Assistants**, **Skills**, **MCP**.

### 3.1 Assistants Sub-tab

Create, edit, clone, and delete custom assistants. Each assistant has:

| Field | Notes |
|---|---|
| **Name** *(required)* | Display name |
| **System Prompt** | Custom system-level instruction for this assistant |
| **Default Skills** | Multi-select from installed skills |
| **Default MCP Servers** | Multi-select from configured MCP servers |
| **Active** toggle | Whether the assistant is active |
| **Default Assistant** radio button | Sets `defaultAssistantId` |

Two **built-in** assistants are pre-loaded (e.g. "Design Pattern Analyst") and cannot be deleted, only toggled active. [27](#0-26) [28](#0-27) 

### 3.2 Skills Sub-tab

- **Import ZIP**: Loads a skill package from a `.zip` file that must contain a `SKILL.md` entry
- Each installed skill shows: Name, Version, Description, Source, Entry Path, Resource count
- Toggle each skill's **Active** state, or **Delete** it (unlinks from all assistants)
- Built-in skill pre-loaded: *"Analyze Current Web Design Patterns"* [29](#0-28) [30](#0-29) 

### 3.3 MCP Servers Sub-tab

Create, edit, and delete MCP (Model Context Protocol) server entries. Each server has:

| Field | Notes |
|---|---|
| **Name** *(required)* | Display name |
| **Transport** | `builtin` (no URL needed) or `http`/`sse` (HTTP/SSE JSON-RPC) |
| **Server URL** *(required for non-builtin)* | e.g. `https://example.com/mcp` |
| **API Key** | Optional credential for the MCP endpoint |
| **Active** toggle | Whether this server is active |

Two **built-in** MCP servers are pre-loaded:
- `Skill Library (Built-in)` — active by default
- `Browser Context Toolkit (Built-in)` — inactive by default

In `safe` runtime mode, MCP HTTP endpoints are expected to use HTTPS. In `developer` mode this is relaxed. [31](#0-30) [32](#0-31) 

---

## 4. MODULES TAB (Full Settings only)

This tab has four sub-tabs: **API Modes**, **Selection Tools**, **Sites**, **Extractor**.

### 4.1 API Modes Sub-tab

Manages the list of modes shown in the General tab's "API Mode" dropdown. For each mode entry:

| Field | Notes |
|---|---|
| **Type** | Provider group (e.g. `chatgptWebModelKeys`, `claudeApiModelKeys`, etc.) |
| **Mode** | Specific model within the group, or `custom` to type a model ID |
| **Display Name** | Optional human-readable override shown in the dropdown |
| **Custom Name** | Model name sent to the API (for custom/Azure/Ollama groups) |
| **Custom URL** | API endpoint URL (for `customApiModelKeys` group) |
| **API Key** | Credential (for `customApiModelKeys` group) |
| **Active** checkbox | Whether this entry appears in the dropdown |

Actions: **Clone** (duplicate an entry), **Edit**, **Delete**, **New** (add a new entry).

Note: Only providers enabled in the Advanced tab's provider toggles are shown when adding/editing. [33](#0-32) [34](#0-33) 

### 4.2 Selection Tools Sub-tab

**Built-in Tools** (toggle active via `activeSelectionTools` array):

| Tool Key | Label |
|---|---|
| `explain` | Explain |
| `translate` | Translate |
| `translateToEn` | Translate (To English) |
| `summary` | Summary |
| `polish` | Polish |
| `sentiment` | Sentiment Analysis |
| `divide` | Divide Paragraphs |
| `code` | Code Explain |
| `ask` | Ask | [35](#0-34) 

**Custom Tools** (`customSelectionTools` array). Each custom tool has:

| Field | Notes |
|---|---|
| **Name** *(required)* | Display label |
| **Icon** | Choose from: Explain, Translate, Translate-to-EN, Summary, Polish, Sentiment, Divide, Code, Ask, Star, Magic, Quote, Pen, Book, Clipboard |
| **Prompt Template** *(required)* | Supports `{{selection}}`, `{{page}}`, `{{url}}`, and other template variables |
| **Work without selection** (`usePageContext`) | When enabled, appears in the right-click context menu even without selected text; uses page content |
| **Active** checkbox | Whether the tool is active | [36](#0-35) [37](#0-36) 

### 4.3 Sites Sub-tab

Same per-site adapter toggles as the Features tab, but here available as a full list (all 13 adapters including `gitlab`, `quora`, `juejin`, `mp.weixin.qq`, `followin`). [38](#0-37) 

### 4.4 Extractor Sub-tab

Two views: **Preview Extraction** and **Custom Rules**.

**Preview Extraction**: Sends a `GET_EXTRACTED_CONTENT` message to the active tab and shows what text would be sent to the AI, including extraction method used, character count, and matched rule.

**Custom Rules** (`customContentExtractors` array). Each rule has:

| Field | Notes |
|---|---|
| **Name** *(required)* | Display name |
| **URL Pattern** *(required)* | Plain text like `example.com` or a regex like `blog\..*\.org` |
| **Extraction Method** | `auto` (Smart Auto), `selectors` (CSS Selectors), `readability` (Article Mode), `largest` (Largest Block), `custom` (Custom Script) |
| **Content Selectors** | CSS selectors for `selectors`/`auto` method (e.g. `article, .post-content`) |
| **Exclude Elements** | CSS selectors to strip before extraction (e.g. `.sidebar, nav, footer`) |
| **Custom Script** | JavaScript returning extracted text string (`custom` method only) |
| **Active** checkbox | Whether this rule is applied | [39](#0-38) 

---

## 5. ADVANCED TAB

### 5.1 Model Parameters

| Setting | Config Key | Range | Default |
|---|---|---|---|
| **Max Response Tokens** | `maxResponseTokenLength` | 100–256,000 | `2000` |
| **Context Length** | `maxConversationContextLength` | 0–200 | `9` |
| **Temperature** | `temperature` | 0–2 (step 0.1) | `1` | [40](#0-39) [41](#0-40) 

### 5.2 Providers & Models Section

| Setting | Config Key | Notes |
|---|---|---|
| **Show deprecated models** | `showDeprecatedModels` | Exposes legacy model keys in dropdowns |
| **Debug ChatGPT Web Requests** | `debugChatgptWebRequests` | Logs raw request/response data to `chatgptWebDebugLog` storage key |

**Per-Provider Enable/Disable Toggles** (`enabledProviders` object): Each provider group can be individually enabled or disabled. The default enabled state is:

| Provider | Default |
|---|---|
| ChatGPT (Web) | ✅ Enabled |
| ChatGPT (API) | ✅ Enabled |
| Custom Model | ✅ Enabled |
| All others (Claude, Moonshot, Bing, Gemini, Azure, ChatGLM, Ollama, DeepSeek, OpenRouter, AI/ML, etc.) | ❌ Disabled | [42](#0-41) [43](#0-42) 

### 5.3 ChatGPT Web History Section

| Setting | Config Key | Range | Default |
|---|---|---|---|
| **Keep ChatGPTBox chats in ChatGPT history** | `disableWebModeHistory` (inverted) | toggle | `true` (disabled by default = chats NOT kept) |
| **ChatGPT Web poll interval (s)** | `chatgptWebConversationPollIntervalSeconds` | 1–300 | `10` |
| **ChatGPT Web result timeout (s)** | `chatgptWebConversationPollTimeoutSeconds` | 30–7200 | `2700` |
| **Conversation cache sync interval (min)** | `chatgptWebConversationSyncIntervalMinutes` | 5–1440 | `15` | [44](#0-43) [45](#0-44) 

### 5.4 API Server Bridge Section

| Setting | Config Key | Range | Default |
|---|---|---|---|
| **Keep API Server chats in ChatGPT history** | `apiServerKeepHistory` | toggle | `false` |
| **API request timeout (s)** | `apiServerRequestTimeoutSeconds` | 30–3600 | `180` |
| **Thinking request timeout (s)** | `apiServerThinkingTimeoutSeconds` | 30–7200 | `2700` |
| **Open API Server Bridge** button | — | — | Opens `ApiServer.html` | [46](#0-45) [47](#0-46) 

### 5.5 API Server Bridge Page (`ApiServer.html`) — separate page

This page exposes its own controls:

| Setting | Config Key | Notes |
|---|---|---|
| **Enable API Server Bridge** toggle | `apiServerEnabled` | Enables/disables WebSocket connection to the local gateway |
| **Port** | `apiServerPort` | 1–
