import { NextRequest, NextResponse } from "next/server";
import { AI_MODEL, getAnthropicClient } from "@/lib/anthropic";
import { checkAndConsumeAiQuota } from "@/lib/quota";
import { createClient } from "@/lib/supabase/server";

export const runtime = "nodejs";

interface GeneratedFlashcard {
  question: string;
  answer: string;
}

export async function POST(req: NextRequest) {
  let body: { content?: string; count?: number };
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Requête invalide." }, { status: 400 });
  }

  const content = (body.content ?? "").trim();
  const count = Math.min(Math.max(Math.round(body.count ?? 8), 1), 15);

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
      max_tokens: 2048,
      system:
        "Tu es un assistant pédagogique qui génère des flashcards (question/réponse) en français à partir d'une fiche de révision. Chaque flashcard doit tester un fait, une définition, une date ou un concept clé précis, avec une réponse courte et sans ambiguïté. Base-toi uniquement sur le contenu fourni, sans rien inventer.",
      messages: [
        {
          role: "user",
          content: `Génère ${count} flashcards à partir de cette fiche de révision :\n\n---\n${content}\n---`,
        },
      ],
      output_config: {
        format: {
          type: "json_schema",
          schema: {
            type: "object",
            properties: {
              flashcards: {
                type: "array",
                items: {
                  type: "object",
                  properties: {
                    question: { type: "string" },
                    answer: { type: "string" },
                  },
                  required: ["question", "answer"],
                  additionalProperties: false,
                },
              },
            },
            required: ["flashcards"],
            additionalProperties: false,
          },
        },
      },
    });

    if (response.stop_reason === "refusal") {
      return NextResponse.json(
        { error: "Le modèle n'a pas pu générer de flashcards pour ce contenu." },
        { status: 422 }
      );
    }

    const textBlock = response.content.find((b) => b.type === "text");
    if (!textBlock || textBlock.type !== "text") {
      throw new Error("Réponse IA vide.");
    }

    const parsed = JSON.parse(textBlock.text) as { flashcards: GeneratedFlashcard[] };

    const flashcards = (parsed.flashcards ?? []).filter((f) => f.question?.trim() && f.answer?.trim());

    if (flashcards.length === 0) {
      return NextResponse.json({ error: "Aucune flashcard n'a pu être générée." }, { status: 502 });
    }

    return NextResponse.json({ flashcards });
  } catch (err) {
    console.error("Erreur génération flashcards:", err);
    return NextResponse.json(
      { error: "Erreur lors de la génération des flashcards. Réessaie dans un instant." },
      { status: 500 }
    );
  }
}
