// Provider interface. Every provider exposes:
//   chat({ system, messages, tools, maxTokens }) -> { content, stopReason, usage }
// where `content` uses the Anthropic block shape ({type:"text",text} |
// {type:"tool_use",id,name,input}) and `messages` follow the Anthropic
// MessageParam shape. Other providers translate to/from that shape so the
// planner loop is provider-agnostic.
import * as anthropic from "./anthropic.js";
import * as openai from "./openai.js";

const providers = { anthropic, openai };

export function getProvider(name) {
  const p = providers[name];
  if (!p) throw new Error(`unknown provider "${name}" (have: ${Object.keys(providers).join(", ")})`);
  return p;
}
