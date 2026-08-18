import { NextRequest, NextResponse } from "next/server";
import { AI_MODEL, getAnthropicClient } from "@/lib/anthropic";
import { checkAndConsumeAiQuota } from "@/lib/quota";
import { createClient } from "@/lib/supabase/server";
import { QuizQuestion } from "@/lib/types";

export const runtime = "nodejs";

export async function POST(req: NextRequest) {
  let body: { content?: string; count?: number };
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Requête invalide." }, { status: 400 });
  }

  const content = (body.content ?? "").trim();
  const count = Math.min(Math.max(Math.round(body.count ?? 5), 1), 10);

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
        "Tu es un assistant pédagogique qui génère des quiz à choix multiples (QCM) en français à partir de fiches de révision. Chaque question doit avoir exactement 4 options : une bonne réponse et trois distracteurs plausibles mais incorrects. Base-toi uniquement sur le contenu fourni.",
      messages: [
        {
          role: "user",
          content: `Génère ${count} questions à choix multiples à partir de cette fiche de révision :\n\n---\n${content}\n---`,
        },
      ],
      output_config: {
        format: {
          type: "json_schema",
          schema: {
            type: "object",
            properties: {
              questions: {
                type: "array",
                items: {
                  type: "object",
                  properties: {
                    question: { type: "string" },
                    options: { type: "array", items: { type: "string" } },
                    correctIndex: {
                      type: "integer",
                      description: "Index (0 à 3) de la bonne réponse dans le tableau options",
                    },
                  },
                  required: ["question", "options", "correctIndex"],
                  additionalProperties: false,
                },
              },
            },
            required: ["questions"],
            additionalProperties: false,
          },
        },
      },
    });

    if (response.stop_reason === "refusal") {
      return NextResponse.json(
        { error: "Le modèle n'a pas pu générer de quiz pour ce contenu." },
        { status: 422 }
      );
    }

    const textBlock = response.content.find((b) => b.type === "text");
    if (!textBlock || textBlock.type !== "text") {
      throw new Error("Réponse IA vide.");
    }

    const parsed = JSON.parse(textBlock.text) as { questions: QuizQuestion[] };

    const questions: QuizQuestion[] = (parsed.questions ?? [])
      .filter((q) => q.question?.trim() && Array.isArray(q.options) && q.options.length >= 2)
      .map((q) => {
        const options = q.options.slice(0, 4);
        return {
          question: q.question,
          options,
          correctIndex: Math.min(Math.max(Math.round(q.correctIndex), 0), options.length - 1),
        };
      });

    if (questions.length === 0) {
      return NextResponse.json({ error: "Aucune question n'a pu être générée." }, { status: 502 });
    }

    return NextResponse.json({ questions });
  } catch (err) {
    console.error("Erreur génération quiz:", err);
    return NextResponse.json(
      { error: "Erreur lors de la génération du quiz. Réessaie dans un instant." },
      { status: 500 }
    );
  }
}
