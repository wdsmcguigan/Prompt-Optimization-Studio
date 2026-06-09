import { useState, type CSSProperties } from "react";

type BadgeColor = "blue" | "green" | "purple";
type StepColor = "blue" | "green" | "amber";
type Provider = "anthropic" | "google";

const MODELS: { value: string; label: string; badge: string; color: BadgeColor; provider: Provider }[] = [
  { value: "claude-haiku-4-5", label: "Haiku 4.5", badge: "Fast", color: "blue", provider: "anthropic" },
  { value: "claude-sonnet-4-6", label: "Sonnet 4.6", badge: "Balanced", color: "green", provider: "anthropic" },
  { value: "claude-opus-4-8", label: "Opus 4.8", badge: "Premium", color: "purple", provider: "anthropic" },
  { value: "gemini-2.5-flash", label: "Gemini 2.5 Flash", badge: "Fast", color: "blue", provider: "google" },
  { value: "gemini-2.5-pro", label: "Gemini 2.5 Pro", badge: "Premium", color: "purple", provider: "google" },
];

const PROVIDER_LABELS: Record<Provider, string> = {
  anthropic: "Anthropic · Claude",
  google: "Google · Gemini",
};

const CRITICS = [
  { value: "consistency", label: "Consistency", description: "Eliminate contradictions & verify logical flow" },
  { value: "feedback", label: "Feedback", description: "Improve based on specific feedback" },
  { value: "clarity", label: "Clarity", description: "Improve readability & remove ambiguity" },
  { value: "effectiveness", label: "Effectiveness", description: "Maximize classification accuracy" },
];

export default function App() {
  const [prompt, setPrompt] = useState("");
  const [feedback, setFeedback] = useState("");
  const [critic, setCritic] = useState("consistency");
  const [model, setModel] = useState("claude-haiku-4-5");
  const [result, setResult] = useState("");
  const [summary, setSummary] = useState("");
  const [loading, setLoading] = useState(false);
  const [copied, setCopied] = useState(false);
  const [modelOpen, setModelOpen] = useState(true);
  const [criticOpen, setCriticOpen] = useState(true);
  const [showFeedback, setShowFeedback] = useState(false);

  const selectedModel = MODELS.find((m) => m.value === model)!;
  const selectedCritic = CRITICS.find((c) => c.value === critic)!;

  const optimize = async () => {
    if (!prompt.trim() || loading) return;
    setLoading(true);
    setResult("");
    setSummary("");

    try {
      const res = await fetch("/api/optimize", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ prompt, feedback, critic, model }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data?.error || "Request failed");
      }
      setResult(data.optimized_prompt || "");
      setSummary(data.change_summary || "");
    } catch (e) {
      setResult(`Error: ${e instanceof Error ? e.message : "Failed to optimize. Please try again."}`);
      setSummary("");
    } finally {
      setLoading(false);
    }
  };

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(result);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      /* clipboard unavailable */
    }
  };

  return (
    <div style={{ minHeight: "100vh", background: "linear-gradient(135deg, #f8fafc, #eff6ff, #eef2ff)", padding: "16px", fontFamily: "system-ui, sans-serif" }}>
      <div style={{ maxWidth: 640, margin: "0 auto" }}>

        {/* Header */}
        <div style={{ textAlign: "center", marginBottom: 24 }}>
          <div style={{ fontSize: 22, fontWeight: 700, color: "#1e3a8a", marginBottom: 4 }}>✦ Prompt Optimization Studio</div>
          <div style={{ fontSize: 13, color: "#64748b" }}>Transform your classification prompts with AI</div>
        </div>

        {/* Step 1 */}
        <div style={card}>
          <div style={stepLabel("blue")}>1</div>
          <div style={sectionTitle}>Original Prompt</div>
          <textarea
            value={prompt}
            onChange={(e) => setPrompt(e.target.value)}
            placeholder="Enter your text classification prompt here..."
            style={{ width: "100%", height: 140, padding: "10px 12px", borderRadius: 12, border: "1px solid #e2e8f0", fontSize: 13, resize: "vertical", boxSizing: "border-box", background: "white", color: "#334155", outline: "none" }}
          />
        </div>

        {/* Step 2 */}
        <div style={card}>
          <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", cursor: "pointer" }} onClick={() => setModelOpen((v) => !v)}>
            <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
              <div style={stepLabel("blue")}>2</div>
              <div style={sectionTitle}>Optimizer Model</div>
            </div>
            <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
              <span style={{ fontSize: 12, color: "#64748b" }}>{selectedModel.label}</span>
              <span style={{ fontSize: 11, color: "#94a3b8", transform: modelOpen ? "none" : "rotate(180deg)", display: "inline-block" }}>▼</span>
            </div>
          </div>
          {modelOpen && (
            <div style={{ marginTop: 14, display: "flex", flexDirection: "column", gap: 14 }}>
              {(["anthropic", "google"] as Provider[]).map((prov) => (
                <div key={prov}>
                  <div style={{ fontSize: 11, fontWeight: 600, color: "#94a3b8", textTransform: "uppercase", letterSpacing: 0.5, marginBottom: 6 }}>{PROVIDER_LABELS[prov]}</div>
                  <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: 8 }}>
                    {MODELS.filter((m) => m.provider === prov).map((m) => (
                      <label key={m.value} style={{ ...optionCard, ...(model === m.value ? optionCardActive : {}) }}>
                        <input type="radio" name="model" value={m.value} checked={model === m.value} onChange={() => setModel(m.value)} style={{ display: "none" }} />
                        <span style={{ fontSize: 11, padding: "2px 6px", borderRadius: 99, fontWeight: 600, ...badgeStyle(m.color) }}>{m.badge}</span>
                        <span style={{ fontSize: 13, fontWeight: 600, color: "#1e293b" }}>{m.label}</span>
                      </label>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Step 3 */}
        <div style={card}>
          <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", cursor: "pointer" }} onClick={() => setCriticOpen((v) => !v)}>
            <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
              <div style={stepLabel("blue")}>3</div>
              <div style={sectionTitle}>Optimization Type</div>
            </div>
            <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
              <span style={{ fontSize: 12, color: "#64748b" }}>{selectedCritic.label}</span>
              <span style={{ fontSize: 11, color: "#94a3b8", transform: criticOpen ? "none" : "rotate(180deg)", display: "inline-block" }}>▼</span>
            </div>
          </div>
          {criticOpen && (
            <>
              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 8, marginTop: 14 }}>
                {CRITICS.map((c) => (
                  <label key={c.value} style={{ ...optionCard, ...(critic === c.value ? optionCardActive : {}) }}>
                    <input type="radio" name="critic" value={c.value} checked={critic === c.value} onChange={() => setCritic(c.value)} style={{ display: "none" }} />
                    <span style={{ fontSize: 13, fontWeight: 600, color: "#1e293b" }}>{c.label}</span>
                    <span style={{ fontSize: 11, color: "#64748b", lineHeight: 1.4 }}>{c.description}</span>
                  </label>
                ))}
              </div>
              {critic === "feedback" && (
                <div style={{ marginTop: 12 }}>
                  <button onClick={() => setShowFeedback((v) => !v)} style={{ fontSize: 13, color: "#3b82f6", background: "none", border: "none", cursor: "pointer", padding: 0, marginBottom: 8 }}>
                    {showFeedback ? "▾ Hide" : "▸ Add"} Feedback Details
                  </button>
                  {showFeedback && (
                    <textarea
                      value={feedback}
                      onChange={(e) => setFeedback(e.target.value)}
                      placeholder="Describe the specific feedback or issues to address..."
                      style={{ width: "100%", height: 100, padding: "10px 12px", borderRadius: 12, border: "1px solid #e2e8f0", fontSize: 13, resize: "vertical", boxSizing: "border-box", background: "white", color: "#334155", outline: "none" }}
                    />
                  )}
                </div>
              )}
            </>
          )}
        </div>

        {/* Optimize button */}
        <button
          onClick={optimize}
          disabled={!prompt.trim() || loading}
          style={{ width: "100%", padding: "14px", borderRadius: 14, border: "none", background: loading || !prompt.trim() ? "#94a3b8" : "linear-gradient(135deg, #2563eb, #4f46e5)", color: "white", fontSize: 15, fontWeight: 600, cursor: loading || !prompt.trim() ? "not-allowed" : "pointer", marginBottom: 16 }}
        >
          {loading ? "Optimizing..." : "✦ Optimize Prompt"}
        </button>

        {/* Step 4 */}
        <div style={card}>
          <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 12 }}>
            <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
              <div style={stepLabel("green")}>4</div>
              <div style={sectionTitle}>Optimized Prompt</div>
            </div>
            {result && (
              <button onClick={copy} style={{ fontSize: 12, padding: "6px 12px", borderRadius: 8, border: "1px solid #e2e8f0", background: copied ? "#dcfce7" : "#f8fafc", color: copied ? "#16a34a" : "#475569", cursor: "pointer", fontWeight: 500 }}>
                {copied ? "✓ Copied" : "Copy"}
              </button>
            )}
          </div>
          <div style={{ minHeight: 100, padding: "12px", borderRadius: 12, border: `1px solid ${result ? "#bbf7d0" : "#e2e8f0"}`, background: result ? "#f0fdf4" : "#f8fafc", fontSize: 12, fontFamily: "monospace", whiteSpace: "pre-wrap", color: "#334155", lineHeight: 1.6 }}>
            {result || <span style={{ color: "#94a3b8" }}>Your optimized prompt will appear here...</span>}
          </div>
        </div>

        {/* Step 5 */}
        <div style={card}>
          <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 12 }}>
            <div style={stepLabel("amber")}>5</div>
            <div style={sectionTitle}>Change Analysis</div>
          </div>
          <div style={{ minHeight: 80, padding: "12px", borderRadius: 12, border: `1px solid ${summary ? "#fde68a" : "#e2e8f0"}`, background: summary ? "#fffbeb" : "#f8fafc", fontSize: 13, color: "#334155", lineHeight: 1.6 }}>
            {summary || <span style={{ color: "#94a3b8" }}>Change analysis will appear here...</span>}
          </div>
        </div>

        <div style={{ textAlign: "center", fontSize: 11, color: "#94a3b8", marginTop: 8 }}>Powered by Claude AI</div>
      </div>
    </div>
  );
}

const card: CSSProperties = { background: "rgba(255,255,255,0.75)", borderRadius: 16, padding: "16px", marginBottom: 12, boxShadow: "0 2px 12px rgba(0,0,0,0.07)", border: "1px solid rgba(255,255,255,0.4)" };
const optionCard: CSSProperties = { display: "flex", flexDirection: "column", gap: 4, padding: "10px", borderRadius: 12, border: "1px solid #e2e8f0", cursor: "pointer", background: "white", transition: "all 0.2s" };
const optionCardActive: CSSProperties = { border: "1.5px solid #3b82f6", background: "#eff6ff", boxShadow: "0 2px 8px rgba(59,130,246,0.15)" };
const sectionTitle: CSSProperties = { fontSize: 15, fontWeight: 600, color: "#1e293b" };

function stepLabel(color: StepColor): CSSProperties {
  const bg: Record<StepColor, string> = { blue: "#dbeafe", green: "#dcfce7", amber: "#fef3c7" };
  const text: Record<StepColor, string> = { blue: "#2563eb", green: "#16a34a", amber: "#d97706" };
  return { width: 24, height: 24, borderRadius: 8, background: bg[color], color: text[color], fontSize: 11, fontWeight: 700, display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0 };
}

function badgeStyle(color: BadgeColor): CSSProperties {
  const styles: Record<BadgeColor, CSSProperties> = {
    blue: { background: "#dbeafe", color: "#2563eb" },
    green: { background: "#dcfce7", color: "#16a34a" },
    purple: { background: "#f3e8ff", color: "#7c3aed" },
  };
  return styles[color];
}
