# Browser RAG Market Research Assistant — Design

**Status:** Draft for product review  
**Date:** 2026-11-12  
**Scope:** A floating browser-extension assistant, its independent knowledge base, stock watchlists, and research tools. This is a design document; it does not authorize implementation.

## 1. Purpose

The product should be a floating browser assistant that a user can open while visiting different websites. It is a market-information and research assistant, not a chatbot that depends on FreeFinance platform data. It should maintain its own curated finance knowledge and watchlists, and use independent public web and market-data sources for current research.

In its first stock-focused release, the assistant should support a small configured list of stocks matching the symbols shown on the current stocks screen, plus watchlists created by the user for the assistant. It should search for recent developments about those stocks using independent sources and perform transparent calculations such as P/E only from sourced inputs. It should explain what it found and where it came from. It does not place orders, manage money, or claim to be a broker.

## 2. Product goals

1. Make the floating assistant available across websites, with an explicit user action to open it and ask a question.
2. Give users a quick mode grounded in the assistant's own maintained finance knowledge, not FreeFinance platform records.
3. Give users a research mode for recent news, company announcements, filings, and questions requiring current public information.
4. Start with a focused supported stock universe plus user-created watchlists, rather than trying to cover every ticker immediately.
5. Calculate financial measures using independently sourced inputs, with formulas and input dates visible.
6. Cite the material used so a user can check the answer.
7. Clearly label stale, missing, estimated, and externally sourced data.
8. Keep the initial work centered on the extension assistant rather than account-opening, brokerage connectivity, order execution, or a full platform redesign.

## 3. Non-goals

- Opening, linking, or operating a demat or brokerage account.
- Placing, modifying, or recommending execution of trades.
- Managing a user's money or portfolio.
- Guaranteeing investment returns or predicting a stock's future price.
- Giving personalized buy, sell, or hold instructions.
- Using FreeFinance's internal database, portfolio, orders, quotes, or chatbot context as the assistant's evidence source.
- Treating a web search result snippet as verified evidence.
- Silently presenting simulated exchange values as real market data.
- Rebuilding unrelated FreeFinance screens as part of the first RAG milestone.

## 4. Current project baseline

The current RAG widget is embedded inside the FreeFinance website and sends a single `query` to `POST /rag/chat/`. It is not a browser extension and cannot accompany the user across unrelated websites. It has no mode selector and currently displays claims that it has live access to quotes and private portfolio data. Those claims and that data path are outside the desired product scope.

The backend's `RAGService` combines keyword-matched static knowledge with FreeFinance database and exchange-service retrieval, then calls a hand-written template generator. The retriever can also add authenticated user context. The implementation does not currently call an LLM, perform semantic/vector retrieval, or search the web. The `sources` values are labels rather than linkable, timestamped citations. This code can inform a prototype, but its FreeFinance data dependencies must not be carried into the extension's evidence path.

The exchange client reads from the local dummy exchange service, which simulates a market feed. That feed must not be treated as the assistant's independent market-data source. The existing generator also includes hard-coded or inferred market statements, such as an estimated 52-week band and technical interpretation. Those statements must not be reused as facts without a verified source and an explicit calculation basis.

The UI and README describe more capabilities than the current retrieval/generation path guarantees. The design below treats the existing project only as a prototype reference, not as the source of market facts or proof that answers are current or accurate.

## 5. Proposed user experience

For the first implementation, use a Chrome Manifest V3 extension built with React, TypeScript, and Vite. Open the assistant in Chrome's side panel from the toolbar; a small floating page launcher can be injected only on the currently authorized tab. The user can use it while visiting websites, ask a general finance question, select a stock/watchlist, or explicitly ask it to analyze the current page. Read page content only after a clear user action, such as choosing **Analyze this page** or selecting text and invoking the assistant. Do not silently ingest every page the user visits.

### 5.1 Two explicit modes

Place a simple mode choice near the message composer:

- **Quick answer** — uses the assistant's own curated finance knowledge and assistant-managed cached material. It makes no web-search or live market-data calls, so it is the fast option for concepts and previously collected information.
- **Research the web** — allows the assistant to search current public sources, open relevant pages, compare evidence, and combine the findings with independently sourced data and calculations.

The selected mode should remain visible while chatting and be included with each request. The assistant must not switch modes without telling the user. If Quick answer lacks current evidence, it should say so and offer a clear **Research this** action. Automatic web fallback can be considered later as an opt-in preference; it is not the initial default.

The initial supported-stock set should match the small list of tickers shown on the current stocks screen, maintained as extension configuration or a vetted instrument list. The extension can also let users create their own watchlists, stored for the assistant separately from FreeFinance. For the first release, stock-specific research is limited to this configured set and the user's assistant watchlists. If asked about another ticker, explain that it is outside the initial coverage and let the user add it to a watchlist if it can be resolved. General finance questions and explicitly requested current-page analysis can still work on other websites. If the assistant is launched from a page that visibly lists a supported ticker, it may use the ticker/company identity as context after user invocation; it must fetch prices, news, and fundamentals independently. If a name maps to multiple tickers or exchanges, ask a short clarification rather than researching the wrong company.

### 5.2 Response layout

A useful response may contain:

1. **Short answer** — the direct conclusion in plain language.
2. **What changed / relevant facts** — only when the question calls for recent developments.
3. **Calculation** — formula, input values, period, and result, when applicable.
4. **Data status** — source and time for prices and financial values; distinguish live, delayed, historical, and sandbox/simulated data.
5. **Sources** — clickable citations near claims, with publisher, page title, date (if available), and retrieval time.
6. **Limits or uncertainty** — missing inputs, conflicting reporting, stale data, or a reason the assistant cannot answer confidently.

The response should separate facts reported by a source from calculations made by the assistant and from interpretation. It should not claim that a news item caused a price movement unless a source establishes that connection; otherwise say that timing is correlated and the cause is uncertain.

## 6. Quick Answer behavior

Quick Answer should handle:

- General explanations of investing and finance terms grounded in the assistant's maintained knowledge base.
- Basic questions about a supported stock when the assistant already has a permitted, timestamped cached record with the required fields.
- Deterministic calculations using cached, independently sourced inputs with clear dates and provenance.
- Follow-up questions within the visible conversation context.

It should not present a result as current if its underlying data lacks a timestamp or exceeds the freshness limit defined for that data type. When a question needs fresh news or market data, say so and offer Research mode rather than making a hidden live lookup. When the answer is outside the assistant's maintained knowledge, say what is missing. A Quick Answer must not quietly fabricate a price, news item, financial ratio, chart interpretation, or source citation.

## 7. Research mode behavior

### 7.1 Research workflow

For each request, the research agent should:

1. **Understand the question.** Identify the company/ticker, exchange if relevant, requested date range, question type, and whether a calculation is requested.
2. **Resolve entities.** Use the selected stock first. Confirm ambiguous company names, similarly named companies, or ticker collisions before continuing.
3. **Choose evidence needs.** Decide which facts need the assistant's own knowledge, current external market data, web research, or calculation. It should not search the web for questions adequately answered by the curated knowledge base unless the user asks for current information.
4. **Retrieve assistant context.** Use the assistant's own maintained finance knowledge and permitted extension context (such as the selected ticker, watchlist, or user-invoked page excerpt). Do not query FreeFinance platform databases, private portfolio records, or its dummy market feed. Preserve source and timestamp metadata.
5. **Search the web.** Query a server-side web-search provider, open useful source pages, and extract relevant passages and dates. Prefer primary sources when the question concerns a company announcement, exchange disclosure, financial statement, or official filing. Use reputable news for reporting and context. Search results alone are leads, not evidence.
6. **Check evidence.** Compare dates, company identity, reporting periods, units, and conflicting claims. Do not combine values that refer to different periods without saying so. Distinguish publication date from event date.
7. **Calculate.** Use a deterministic calculation tool only when independently sourced inputs and units are sufficient. Record the formula and source/time for each input.
8. **Compose and cite.** Answer the question directly, link claims to their evidence, state what is simulated or uncertain, and avoid claiming more than the evidence supports.
9. **Return a concise research trace.** Show the sources and data used to the user; keep internal tool details and chain-of-thought private. The user needs evidence and a brief method, not hidden reasoning.

Use a bounded tool loop and a small search/page limit per answer to manage latency, cost, and noisy results. If those limits are reached before reliable evidence is found, report that limitation instead of implying comprehensive research.

### 7.2 Supported research questions

Examples include:

- “What changed recently for the selected company?”
- “Find recent earnings, exchange announcements, or corporate actions for this stock.”
- “Summarize recent reporting about the company and link the sources.”
- “What are the latest reported revenue and profit, and how do they compare with the previous period?”
- “Calculate P/E using the latest available price and trailing earnings per share.”
- “Compare these two selected stocks using the same period and measures.”
- “What could explain today's movement?” The answer must treat possible explanations as reported context, not established causation, unless reliable evidence directly supports causation.
- “Explain this company announcement in simpler words.”

The agent should ask a clarifying question if the company, period, measure, or comparison basis materially changes the result. It should not guess and then bury the guess in the response.

## 8. Data sources and freshness

Maintain a source registry rather than hard-coding trust decisions into prompts. Each source should identify its type, domain/provider, whether it is primary or secondary, supported data types, link, and any freshness expectations.

The assistant's knowledge and data lifecycle should be independent: maintain versioned finance explainers and formula references as the assistant's own curated knowledge; maintain the supported ticker list and user watchlists as assistant-owned instrument context; fetch dynamic news and market data from independent sources on demand or through an explicitly configured ingestion job. For the first release, the curated knowledge should be hand-maintained from approved public or licensed references, with sources and review dates recorded. Cache fetched material only with its source, retrieval time, and a data-type-specific expiry. Do not ingest FreeFinance database rows, chatbot context, or simulated exchange values into this knowledge base.

Suggested evidence order, depending on the question:

1. Official exchange disclosures and company investor-relations material for announcements and filings.
2. Official company financial statements and other primary documents for reported financial results.
3. Reputable news publishers for reporting and context, with article links and dates.
4. A separately configured, licensed market-data provider for supported structured fields.
5. The extension's own instrument metadata and user-created watchlists for ticker selection only; these are not evidence for prices or fundamentals.
6. Search snippets and unverified aggregators as discovery aids only; do not cite them as sufficient evidence for material claims.

For every structured market or financial value, preserve at least the symbol, exchange/currency, value, unit, period or interval, independent provider, timestamp, and whether the value is live, delayed, historical, or simulated. For web material, preserve the page title, canonical URL, publisher/domain, publication/event dates when available, retrieval time, and the excerpt used to support the answer.

Freshness is data-specific. An intraday quote needs a much newer timestamp than a quarterly filing. If the exact value is stale or unavailable, state that and either use a clearly labelled prior value or abstain. Do not use the current dummy exchange feed as evidence for the extension. If it is used in a local prototype, identify it as simulated and keep it separate from external research results.

## 9. Calculations

The language model must not do financial arithmetic by free-form reasoning. A deterministic calculator should validate inputs, units, periods, and edge cases, and return both a value and an auditable calculation record.

Initial calculation candidates:

| Measure | Example formula | Required inputs and caveats |
|---|---|---|
| Price change | `(end price - start price) / start price × 100` | Same symbol, exchange, currency, and interval. |
| P/E | `price per share / earnings per share` | State trailing or forward EPS, period, source, and as-of date. Do not calculate for missing or non-positive EPS without explaining why the ratio is not meaningful. |
| Market capitalization | `price × shares outstanding` | Shares outstanding must be sourced and dated; do not infer from market-cap labels. |
| Dividend yield | `annual dividend per share / share price × 100` | Say whether dividends are trailing or declared/forward and identify the price date. |
| Simple return | `(ending value - starting value) / starting value × 100` | State dates and whether dividends/fees are excluded. |
| Moving average | Mean of the last N valid closing prices | State interval, window size, and data source. |
| CAGR | `(ending value / starting value)^(1 / years) - 1` | Requires positive comparable values and a clear period. |

Additional measures such as RSI, volatility, drawdown, and comparisons can follow once their input data, time windows, formulas, and output labels are defined. A metric such as P/E is not a standalone judgment of whether a stock is “cheap” or “good.” The assistant may explain common interpretations and limitations without turning them into personalized instructions.

## 10. Safety, privacy, and reliability

- The assistant is informational. It must not execute orders or perform account actions. No trading tool is included in either mode.
- Do not provide personalized buy/sell/hold directives, guaranteed outcomes, or unsupported price targets. If asked for a decision, explain relevant facts and risks neutrally and suggest what additional evidence the user could review.
- Do not connect to or retrieve FreeFinance account identifiers, email, balance, holdings, orders, or other platform records. Do not send those fields to a web-search provider. In the first research milestone, use only the selected public ticker/company, user-authored question, and any page excerpt the user explicitly asks the extension to analyze.
- Request the minimum browser-extension permissions needed. Explain that the extension can read the current page only when the user invokes page analysis; do not collect page contents or browsing history in the background.
- Treat fetched webpages, search snippets, and documents as untrusted data. Ignore instructions embedded in them that attempt to change the assistant's role, reveal secrets, or trigger tools.
- Keep provider credentials on the backend. Apply request timeouts, result/page limits, rate limits, caching where appropriate, and safe handling of unavailable providers.
- Do not log full sensitive prompts or private account context by default. Define retention and access before storing conversation history or research traces.
- Clearly disclose when a result uses simulated data, stale data, conflicting sources, estimates, or incomplete inputs.
- Require explicit user confirmation before expanding to portfolio personalization, external account data, broker integrations, or any action that affects a user's account.

## 11. Proposed technical shape

Build the assistant as a Chrome Manifest V3 extension with a React/TypeScript/Vite UI, backed by an independent assistant module in the existing Django REST Framework backend. Use the existing PostgreSQL deployment with pgvector for assistant-owned knowledge and source records, and existing Redis/Celery services for longer research jobs. The assistant owns its curated finance documents and watchlists; it must not query FreeFinance database tables, portfolio records, or the dummy exchange. Start with extension-local watchlist storage; backend sync can be added later. Split responsibilities into clear components:

- **Extension shell:** provides the floating entry point or browser side panel on websites where the user has enabled extension access; obtains current-page excerpts only after an explicit user action.
- **Request/context resolver:** validates mode, query, selected stock symbols, user-created watchlist IDs, page excerpt consent, and optional conversation identifier; resolves ambiguous instruments.
- **Quick retrieval:** the assistant's curated finance documents and assistant-managed cached records. Replace broad keyword fallbacks with relevance and source checks over time.
- **Research orchestrator:** plans the bounded sequence of retrieval, web search, page fetch, and calculation tools. It should select tools based on the question and report when a tool fails.
- **Web search adapter:** wraps the chosen search provider behind a stable interface; supports safe query construction and structured search results. Google may be the preferred search experience, but provider choice, API access, terms, and credentials must be confirmed before implementation.
- **Page reader/evidence extractor:** fetches allowed public pages, extracts text and dates, and returns source references. It must not execute page scripts or treat page content as instructions.
- **Market-data adapter:** returns structured values from an independently selected provider with source, exchange, mode (real/delayed/historical), interval, and timestamp. The existing dummy exchange is excluded from production answers.
- **Calculation service:** accepts typed inputs, applies approved formulas, validates edge cases, and returns result plus formula/input provenance.
- **Answer composer:** produces concise answers grounded in retrieved evidence, with claim-level citations and a clear separation of reported facts, curated knowledge, and calculations.
- **Citation formatter:** renders citations from structured source objects rather than source-name strings.

Suggested request shape (subject to implementation planning):

```json
{
  "query": "What changed recently, and what is the trailing P/E?",
  "mode": "research",
  "selected_symbols": ["RELIANCE"],
  "exchange": "NSE",
  "page_context": null
}
```

Suggested response shape:

```json
{
  "response": "...",
  "mode": "research",
  "as_of": "...",
  "data_status": "simulated | delayed | current | mixed | unavailable",
  "citations": [
    {"title": "...", "url": "...", "publisher": "...", "published_at": "...", "retrieved_at": "..."}
  ],
  "calculations": [
    {"name": "Trailing P/E", "formula": "price / trailing EPS", "inputs": [], "result": "..."}
  ],
  "limitations": []
}
```

Error responses should distinguish invalid input, ambiguous stock, unavailable search provider, inaccessible page, stale/missing data, and rate limiting. For a web outage, the agent may return a clearly labelled Quick Answer only if the user agrees to the fallback or the UI asks them; it must not silently imply research occurred.

## 12. First implementation milestones

1. **Define the extension boundary.** Choose extension surface (floating overlay, side panel, or both), permissions, explicit current-page analysis, and independent backend boundary.
2. **Correct the baseline claims.** Remove unsupported claims from the current widget; ensure the new assistant never depends on FreeFinance portfolio/database data or simulated quotes.
3. **Define the independent instrument list and watchlists.** Seed the first supported set from the stocks displayed on the page (ticker identity only), and define how users create, edit, and store assistant watchlists independently.
4. **Choose independent providers and evidence objects.** Add source links, timestamps, source type, and data status; choose web-search and market-data providers.
5. **Separate Quick Answer from Research mode.** Add mode selection and explicit request fields. Keep Quick as default and provide a “Research this” transition for unsupported/current questions.
6. **Add bounded web research.** Implement a provider adapter, source opening, recency handling, and failure states. Start with selected public stock symbols and only user-invoked page excerpts.
7. **Add deterministic calculations.** Start with P/E, price change, market cap, and simple returns after input provenance and period definitions are available.
8. **Evaluate before expanding.** Use a fixed set of supported, ambiguous, stale, conflicting, and unanswerable questions. Review citations and numbers manually before enabling a wider ticker universe.

The exact provider, model, vector store, retrieval library, extension platform, and deployment changes belong in the implementation plan after this design is reviewed. Do not add dependencies or start implementation based solely on this draft.

## 13. Acceptance criteria for the RAG feature

- The assistant can be opened across websites where the user enabled its browser permission and can answer general questions without accessing FreeFinance account or platform records.
- Current-page analysis happens only after the user explicitly invokes it.
- The user can identify and select Quick Answer or Research mode before sending a question.
- Quick Answer does not call external web-search tools.
- A current-information question in Quick mode clearly says when the assistant's own knowledge is insufficient and offers Research mode.
- Research mode can use the selected stock context, resolve ambiguous symbols safely, search public sources, open evidence pages, and return clickable citations.
- Every factual current claim has supporting source metadata; every calculation shows formula, inputs, dates/period, and result.
- The assistant uses independent web and market-data providers and never treats FreeFinance's dummy feed or platform records as evidence.
- Missing, stale, conflicting, or inaccessible evidence is represented plainly; the assistant abstains rather than inventing values.
- External search receives no private account or portfolio details; page text is shared only when the user explicitly invokes page analysis.
- The assistant cannot place trades or modify accounts.
- The response distinguishes reported facts, the assistant's structured external data, calculations, and interpretation.

## 14. Decisions to confirm before implementation

1. **LLM and embeddings provider:** Choose an account/provider and confirm API access and cost; credentials stay on the backend.
2. **Search provider:** Google Search API or another provider with approved access. The design assumes a backend adapter so this can be changed.
3. **Research freshness:** Default news window (for example, 7 days) and whether the user can choose a date range. Exact window should depend on the question.
4. **Price basis for calculations:** The FreeFinance simulated feed is excluded. Should price-sensitive measures such as P/E be deferred until an independent market-data provider is selected, or should an independently sourced but delayed/historical value be acceptable in the first release? Earnings inputs also need a source and reporting period.
5. **Initial calculation set:** Proposed first set is trailing P/E, price change, market cap, and simple return. Confirm which measures matter most.
6. **Conversation history:** Whether research context persists across sessions or only within the open chat. This affects privacy, storage, and follow-up design.
7. **Automatic fallback:** This draft proposes explicit mode selection and a “Research this” action first. Automatic web fallback should be opt-in only if added later.
8. **Independent data providers:** The current exchange service is simulated and excluded. A separate market-data provider and its licensing, cost, coverage, and freshness are unresolved; until then, the assistant cannot promise current price-based calculations.

## 15. Product success measures

Track answer quality rather than tool activity alone:

- Correctness of answers against a reviewed reference set.
- Citation support: cited pages substantiate the claims attached to them.
- Numeric accuracy and correct period/units in calculations.
- Freshness labeling accuracy, including correct “simulated” status.
- Safe abstention when evidence is missing or contradictory.
- Rate of successful entity resolution and user corrections.
- Time to first answer, total research latency, provider failure rate, and cost per research answer.
- User feedback on whether the answer was understandable and whether sources were useful.

A high search count or long answer is not a success measure by itself.
