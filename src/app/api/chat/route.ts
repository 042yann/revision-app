import { NextRequest } from "next/server";
import { AI_MODEL, getAnthropicClient } from "@/lib/anthropic";
import { checkAndConsumeAiQuota } from "@/lib/quota";
import { createClient } from "@/lib/supabase/server";
import { ChatTurn } from "@/lib/types";

export const runtime = "nodejs";

export async function POST(req: NextRequest) {
  let body: { content?: string; messages?: ChatTurn[] };
  try {
    body = await req.json();
  } catch {
    return new Response("Requête invalide.", { status: 400 });
  }

  const noteContent = (body.content ?? "").trim();
  const history = Array.isArray(body.messages) ? body.messages.slice(-20) : [];

  if (!noteContent || history.length === 0) {
    return new Response("Contenu manquant.", { status: 400 });
  }

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) {
    return new Response("Connecte-toi pour utiliser cette fonctionnalité.", { status: 401 });
  }

  const quota = await checkAndConsumeAiQuota(supabase, user.id);
  if (!quota.ok) {
    return new Response(quota.message, { status: 429 });
  }

  let client;
  try {
    client = getAnthropicClient();
  } catch (e) {
    return new Response((e as Error).message, { status: 500 });
  }

  const systemPrompt = `Tu es un assistant pédagogique qui aide un·e élève à réviser à partir de la fiche de cours ci-dessous. Réponds en français, de façon claire et concise, en te basant en priorité sur cette fiche. Si la question sort clairement du sujet de la fiche, dis-le poliment avant de répondre.\n\n--- FICHE ---\n${noteContent}\n--- FIN DE LA FICHE ---`;

  const encoder = new TextEncoder();

  const readable = new ReadableStream<Uint8Array>({
    async start(controller) {
      try {
        const stream = client.messages.stream({
          model: AI_MODEL,
          max_tokens: 1024,
          system: [{ type: "text", text: systemPrompt, cache_control: { type: "ephemeral" } }],
          messages: history.map((m) => ({ role: m.role, content: m.content })),
        });

        stream.on("text", (delta) => {
          controller.enqueue(encoder.encode(delta));
        });

        const final = await stream.finalMessage();
        if (final.stop_reason === "refusal") {
          controller.enqueue(
            encoder.encode("\n\n(Je ne peux pas répondre à cette question.)")
          );
        }
        controller.close();
      } catch (err) {
        console.error("Erreur assistant:", err);
        controller.enqueue(encoder.encode("\n\n[Une erreur est survenue pendant la génération de la réponse.]"));
        controller.close();
      }
    },
  });

  return new Response(readable, {
    headers: { "Content-Type": "text/plain; charset=utf-8" },
  });
}
