import { NextRequest, NextResponse } from "next/server";
import { AI_MODEL, getAnthropicClient } from "@/lib/anthropic";
import { checkAndConsumeAiQuota } from "@/lib/quota";
import { createClient } from "@/lib/supabase/server";

export const runtime = "nodejs";

export async function POST(req: NextRequest) {
  let body: { content?: string };
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Requête invalide." }, { status: 400 });
  }

  const content = (body.content ?? "").trim();
  if (!content) {
    return NextResponse.json({ error: "Cette fiche est vide." }, { status: 400 });
  }

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) {
    return NextResponse.json({ error: "Connecte-toi pour utiliser cette fonctionnalité." }, { status: 401 });
  }

  const quota = await checkAndConsumeAiQuota(supabase, user.id);
  if (!quota.ok) {
    return NextResponse.json({ error: quota.message }, { status: 429 });
  }

  let client;
  try {
    client = getAnthropicClient();
  } catch (e) {
    return NextResponse.json({ error: (e as Error).message }, { status: 500 });
  }

  try {
    const response = await client.messages.create({
      model: AI_MODEL,
      max_tokens: 1024,
      system:
        "Tu es un assistant pédagogique. Résume la fiche de révision fournie en français, de façon claire et concise (une dizaine de lignes maximum), en ne gardant que les points essentiels à retenir. Réponds uniquement avec le résumé, en Markdown simple, sans titre ni préambule.",
      messages: [{ role: "user", content }],
    });

    if (response.stop_reason === "refusal") {
      return NextResponse.json({ error: "Le modèle n'a pas pu résumer ce contenu." }, { status: 422 });
    }

    const textBlock = response.content.find((b) => b.type === "text");
    const summary = textBlock && textBlock.type === "text" ? textBlock.text.trim() : "";

    if (!summary) {
      return NextResponse.json({ error: "Résumé vide." }, { status: 502 });
    }

    return NextResponse.json({ summary });
  } catch (err) {
    console.error("Erreur résumé:", err);
    return NextResponse.json(
      { error: "Erreur lors de la génération du résumé. Réessaie dans un instant." },
      { status: 500 }
    );
  }
}
