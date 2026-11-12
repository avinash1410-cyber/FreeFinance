import { FormEvent, useState } from "react";
import { askAssistant, AssistantResponse } from "./api";
import { companies } from "./catalog";

export default function SidePanel() {
  const [query, setQuery] = useState("");
  const [companySlug, setCompanySlug] = useState("");
  const [result, setResult] = useState<AssistantResponse | null>(null);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function submitQuestion(event: FormEvent) {
    event.preventDefault();
    const submitted = query.trim();
    if (!submitted) return;
    setBusy(true);
    setError("");
    setResult(null);
    try {
      setResult(await askAssistant({ query: submitted, company_slug: companySlug }));
    } catch (requestError) {
      setError(requestError instanceof Error ? requestError.message : "The assistant could not answer right now.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className="shell">
      <header className="topbar">
        <div className="brand-mark" aria-hidden="true">F</div>
        <div><p className="eyebrow">FREEFINANCE</p><h1>Document assistant</h1></div>
        <span className="status-dot" title="Local prototype" />
      </header>

      <section className="intro-card">
        <span className="sparkle">✦</span>
        <div><strong>Answers from approved documents</strong><p>Ask about company background or investor education in the indexed PDFs.</p></div>
      </section>

      <section className="context-section">
        <div className="section-heading"><span>Company</span><span className="small-muted">Optional</span></div>
        <label className="select-wrap">
          <span className="sr-only">Filter by a supported company</span>
          <select value={companySlug} onChange={(event) => setCompanySlug(event.target.value)}>
            <option value="">All approved documents</option>
            {companies.map((item) => <option key={item.slug} value={item.slug}>{item.name}</option>)}
          </select>
          <span className="chevron">⌄</span>
        </label>
      </section>

      <section className="ask-section">
        <div className="section-heading"><span>Ask a question</span><span className="small-muted">Document mode</span></div>
        <form onSubmit={(event) => void submitQuestion(event)}>
          <label className="sr-only" htmlFor="question">Your question</label>
          <textarea id="question" value={query} onChange={(event) => setQuery(event.target.value)} maxLength={800} placeholder="Try: What are Reliance's main business areas?" rows={4} />
          <div className="form-actions"><button className="send-button" type="submit" disabled={busy || !query.trim()}>{busy ? "Searching documents…" : "Ask assistant"}<span>→</span></button></div>
        </form>
        <p className="privacy-note">Questions are answered from the local index. No web search or FreeFinance account data is used.</p>
      </section>

      {error && <div className="error-card" role="alert"><span>!</span>{error}</div>}
      {result && <section className="answer-card" aria-live="polite">
        <div className="answer-heading"><span className="answer-badge">DOCUMENT ANSWER</span><span className="data-state">{result.data_status.replaceAll("_", " ")}</span></div>
        <div className="answer-text">{result.response}</div>
        {result.calculations.length > 0 && <div className="calculations">{result.calculations.map((calculation) => <div key={calculation.name} className="calculation-row"><b>{calculation.name}</b><span>{calculation.formula}{calculation.result ? ` = ${calculation.result}` : ""}</span>{calculation.inputs.map((input) => <small key={input.name}>{input.name}: {input.value} · {input.source}</small>)}</div>)}</div>}
        {result.citations.length > 0 && <div className="sources"><div className="sources-title">Sources <span>{result.citations.length}</span></div>{result.citations.map((citation) => <a className="source-link" key={`${citation.url}-${citation.title}`} href={citation.url} target="_blank" rel="noreferrer"><span className="source-icon">↗</span><span className="source-copy"><b>{citation.title}</b><small>{citation.publisher}{citation.page ? ` · PDF page ${citation.page}` : ""}</small></span></a>)}</div>}
        {result.limitations.length > 0 && <div className="limitations"><b>Limits of this answer</b><ul>{result.limitations.map((item) => <li key={item}>{item}</li>)}</ul></div>}
      </section>}

      <footer className="footer-note">Fixed documents only · No live data or investment recommendations</footer>
    </main>
  );
}
