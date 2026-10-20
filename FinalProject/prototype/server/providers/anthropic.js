import Anthropic from "@anthropic-ai/sdk";

export const defaultModel = "claude-opus-5-5";
let client;

export async function chat({ system, messages, tools, maxTokens = 16000, model = defaultModel, effort }) {
  // Org-level keys (not scoped to a workspace) need the workspace id on every request.
  client ??= new Anthropic(process.env.ANTHROPIC_WORKSPACE_ID
    ? { defaultHeaders: { "anthropic-workspace-id": process.env.ANTHROPIC_WORKSPACE_ID } }
    : {});
  const res = await client.messages.create({
    model,
    max_tokens: maxTokens,
    system,
    tools,
    messages,
    ...(effort ? { output_config: { effort } } : {}),
  });
  return { content: res.content, stopReason: res.stop_reason, usage: res.usage, raw: res };
}
