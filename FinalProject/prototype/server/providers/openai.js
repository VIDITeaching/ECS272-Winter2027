// OpenAI-compatible chat completions (OpenAI, Gemini's OpenAI endpoint,
// Ollama, vLLM...). Set OPENAI_API_KEY, optionally OPENAI_BASE_URL and
// OPENAI_MODEL. Translates between the Anthropic block shape used by the
// planner and the chat-completions tool-calling shape. Untested here (no key
// in this environment); kept as the template for students on other models.
export const defaultModel = process.env.OPENAI_MODEL ?? "gpt-4o";

function toOpenAI(system, messages) {
  const out = [{ role: "system", content: system }];
  for (const m of messages) {
    if (typeof m.content === "string") { out.push({ role: m.role, content: m.content }); continue; }
    if (m.role === "assistant") {
      const text = m.content.filter((b) => b.type === "text").map((b) => b.text).join("\n");
      const calls = m.content.filter((b) => b.type === "tool_use");
      out.push({
        role: "assistant",
        content: text || null,
        ...(calls.length ? { tool_calls: calls.map((c) => ({ id: c.id, type: "function", function: { name: c.name, arguments: JSON.stringify(c.input) } })) } : {}),
      });
    } else {
      for (const b of m.content) {
        if (b.type === "tool_result") out.push({ role: "tool", tool_call_id: b.tool_use_id, content: typeof b.content === "string" ? b.content : JSON.stringify(b.content) });
        else if (b.type === "text") out.push({ role: "user", content: b.text });
      }
    }
  }
  return out;
}

export async function chat({ system, messages, tools, maxTokens = 16000, model = defaultModel }) {
  const base = (process.env.OPENAI_BASE_URL ?? "https://api.openai.com/v1").replace(/\/$/, "");
  const res = await fetch(`${base}/chat/completions`, {
    method: "POST",
    headers: { "content-type": "application/json", authorization: `Bearer ${process.env.OPENAI_API_KEY ?? ""}` },
    body: JSON.stringify({
      model,
      max_tokens: maxTokens,
      messages: toOpenAI(system, messages),
      tools: tools.map((t) => ({ type: "function", function: { name: t.name, description: t.description, parameters: t.input_schema } })),
    }),
  });
  if (!res.ok) throw new Error(`openai provider: ${res.status} ${await res.text()}`);
  const data = await res.json();
  const msg = data.choices[0].message;
  const content = [];
  if (msg.content) content.push({ type: "text", text: msg.content });
  for (const c of msg.tool_calls ?? []) content.push({ type: "tool_use", id: c.id, name: c.function.name, input: JSON.parse(c.function.arguments || "{}") });
  return { content, stopReason: msg.tool_calls?.length ? "tool_use" : "end_turn", usage: data.usage, raw: data };
}
