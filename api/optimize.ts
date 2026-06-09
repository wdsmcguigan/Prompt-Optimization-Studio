import Anthropic from "@anthropic-ai/sdk";
import type { VercelRequest, VercelResponse } from "@vercel/node";

const anthropic = new Anthropic(); // reads ANTHROPIC_API_KEY from the environment

type Provider = "anthropic" | "google";

// Keep this allowlist (and the model labels) in sync with MODELS in src/App.tsx.
const ALLOWED_MODELS: Record<string, Provider> = {
  "claude-haiku-4-5": "anthropic",
  "claude-sonnet-4-6": "anthropic",
  "claude-opus-4-8": "anthropic",
  "gemini-2.5-flash": "google",
  "gemini-2.5-pro": "google",
};

const DEFAULT_MODEL = "claude-haiku-4-5";

const CRITICS: Record<string, { label: string; description: string }> = {
  consistency: { label: "Consistency", description: "Eliminate contradictions & verify logical flow" },
  feedback: { label: "Feedback", description: "Improve based on specific feedback" },
  clarity: { label: "Clarity", description: "Improve readability & remove ambiguity" },
  effectiveness: { label: "Effectiveness", description: "Maximize classification accuracy" },
};

const IMPROVE_GOAL: Record<string, string> = {
  consistency: "Ensure internal consistency and logical flow",
  feedback: "Address the provided feedback while preserving effectiveness",
  clarity: "Improve clarity and remove ambiguity",
  effectiveness: "Maximize classification effectiveness and accuracy",
};

type Optimized = { optimized_prompt: string; change_summary: string };

function buildPrompt(prompt: string, feedback: string, criticKey: string): string {
  const selectedCritic = CRITICS[criticKey];

  let content = `You are an expert prompt engineer. Improve the following prompt while preserving its EXACT structure, formatting, line breaks, and indentation.

Original Prompt:
"""
${prompt}
"""

Optimization Type: ${selectedCritic.label}
Focus: ${selectedCritic.description}`;

  if (criticKey === "feedback" && feedback && feedback.trim()) {
    content += `\n\nSpecific Feedback:\n"""\n${feedback}\n"""`;
  }

  content += `

Please provide your response as a single valid JSON object in exactly this shape (be careful with JSON escaping — use \\n for line breaks and escape quotes properly):

{
  "optimized_prompt": "The improved version of the prompt with exact formatting preserved",
  "change_summary": "A detailed summary of the changes made and the reasoning"
}

CRITICAL REQUIREMENTS for the optimized prompt:
1. PRESERVE EXACTLY: All line breaks, spacing, indentation, bullet points, numbering, and formatting from the original
2. MAINTAIN STRUCTURE: Keep the same sections, headers, and organizational elements
3. IMPROVE CONTENT: ${IMPROVE_GOAL[criticKey]}
4. PRESERVE EXAMPLES: Keep all examples, templates, or sample formats intact
5. ENHANCE CLARITY: Use more precise language while keeping the exact same structure

Requirements for the change summary:
1. List specific textual changes made (word choices, phrasing improvements)
2. Explain the reasoning behind each significant modification
3. Describe how these changes improve prompt effectiveness for text classification
4. Note any terminology or instruction improvements
5. Keep explanations clear and actionable

IMPORTANT:
- Your response must be ONLY a valid JSON object
- Properly escape all quotes and newlines in the JSON strings
- Do NOT include markdown formatting, code blocks, or any text outside the JSON
- Preserve the original's formatting exactly in the optimized_prompt field`;

  return content;
}

function parseModelJson(text: string): Optimized {
  // Strip any accidental markdown code fences before parsing.
  const clean = text
    .replace(/^```json\s*/i, "")
    .replace(/^```\s*/, "")
    .replace(/```\s*$/, "")
    .trim();

  const parsed = JSON.parse(clean) as Partial<Optimized>;
  return {
    optimized_prompt: parsed.optimized_prompt ?? "",
    change_summary: parsed.change_summary ?? "",
  };
}

async function callAnthropic(model: string, content: string): Promise<Optimized> {
  const response = await anthropic.messages.create({
    model,
    max_tokens: 4096,
    messages: [{ role: "user", content }],
  });

  const text = response.content
    .filter((b): b is Anthropic.TextBlock => b.type === "text")
    .map((b) => b.text)
    .join("")
    .trim();

  return parseModelJson(text);
}

async function callGemini(model: string, content: string): Promise<Optimized> {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new Error("Server is missing GEMINI_API_KEY.");
  }

  const url = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`;
  const res = await fetch(url, {
    method: "POST",
    headers: { "Content-Type": "application/json", "x-goog-api-key": apiKey },
    body: JSON.stringify({
      contents: [{ role: "user", parts: [{ text: content }] }],
      generationConfig: {
        responseMimeType: "application/json",
        maxOutputTokens: 4096,
      },
    }),
  });

  const data = (await res.json()) as {
    error?: { message?: string };
    candidates?: { content?: { parts?: { text?: string }[] } }[];
  };

  if (!res.ok) {
    throw new Error(data?.error?.message || `Gemini request failed (${res.status}).`);
  }

  const text = (data.candidates?.[0]?.content?.parts ?? [])
    .map((p) => p.text ?? "")
    .join("")
    .trim();

  if (!text) {
    throw new Error("Gemini returned an empty response.");
  }

  return parseModelJson(text);
}

export default async function handler(req: VercelRequest, res: VercelResponse) {
  if (req.method !== "POST") {
    return res.status(405).json({ error: "Method not allowed" });
  }

  const { prompt, feedback, critic, model } = (req.body ?? {}) as {
    prompt?: string;
    feedback?: string;
    critic?: string;
    model?: string;
  };

  if (!prompt || !prompt.trim()) {
    return res.status(400).json({ error: "A prompt is required." });
  }

  const criticKey = critic && CRITICS[critic] ? critic : "consistency";
  const selectedModel = model && ALLOWED_MODELS[model] ? model : DEFAULT_MODEL;
  const provider = ALLOWED_MODELS[selectedModel];

  if (provider === "anthropic" && !process.env.ANTHROPIC_API_KEY) {
    return res.status(500).json({ error: "Server is missing ANTHROPIC_API_KEY." });
  }
  if (provider === "google" && !process.env.GEMINI_API_KEY) {
    return res.status(500).json({ error: "Server is missing GEMINI_API_KEY." });
  }

  const content = buildPrompt(prompt, feedback ?? "", criticKey);

  try {
    const result =
      provider === "google"
        ? await callGemini(selectedModel, content)
        : await callAnthropic(selectedModel, content);

    return res.status(200).json(result);
  } catch (err) {
    const message = err instanceof Error ? err.message : "Failed to optimize prompt.";
    return res.status(502).json({ error: message });
  }
}
