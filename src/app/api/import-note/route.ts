import { NextRequest, NextResponse } from "next/server";
import { AI_MODEL, getAnthropicClient } from "@/lib/anthropic";
import { checkAndConsumeAiQuota } from "@/lib/quota";
import { createClient } from "@/lib/supabase/server";

export const runtime = "nodejs";

interface ImportedFlashcard {
  question: string;
  answer: string;
}

export async function POST(req: NextRequest) {
  let body: { content?: string };
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Requête invalide." }, { status: 400 });
  }

  const content = (body.content ?? "").trim().slice(0, 20000);
  if (!content) {
    return NextResponse.json({ error: "Colle du texte à transformer en fiche." }, { status: 400 });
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
      max_tokens: 4096,
      system:
        "Tu es un assistant pédagogique qui transforme des notes de cours brutes et désorganisées en fiche de révision claire, en français. Donne un titre court et pertinent. Restructure le contenu en Markdown simple (## titres, listes à puces, **gras** pour les termes clés) sans rien inventer ni ajouter d'information absente du texte fourni. Entoure les faits, dates, définitions ou termes les plus importants à retenir avec {{ }} pour en faire des trous à réviser (utilise cette syntaxe avec modération, sur les éléments vraiment essentiels, pas plus d'un trou toutes les 2-3 phrases). Génère aussi entre 3 et 8 flashcards (question/réponse) qui couvrent les points clés de ces notes.",
      messages: [
        {
          role: "user",
          content: `Voici des notes de cours brutes à transformer en fiche de révision :\n\n---\n${content}\n---`,
        },
      ],
      output_config: {
        format: {
          type: "json_schema",
          schema: {
            type: "object",
            properties: {
              title: { type: "string" },
              content: {
                type: "string",
                description: "Fiche en Markdown, avec des passages {{comme ceci}} pour les trous à réviser",
              },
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
            required: ["title", "content", "flashcards"],
            additionalProperties: false,
          },
        },
      },
    });

    if (response.stop_reason === "refusal") {
      return NextResponse.json({ error: "Le modèle n'a pas pu traiter ce contenu." }, { status: 422 });
    }

    const textBlock = response.content.find((b) => b.type === "text");
    if (!textBlock || textBlock.type !== "text") {
      throw new Error("Réponse IA vide.");
    }

    const parsed = JSON.parse(textBlock.text) as {
      title: string;
      content: string;
      flashcards: ImportedFlashcard[];
    };

    if (!parsed.title?.trim() || !parsed.content?.trim()) {
      return NextResponse.json({ error: "La fiche générée est vide." }, { status: 502 });
    }

    return NextResponse.json({
      title: parsed.title.trim(),
      content: parsed.content.trim(),
      flashcards: (parsed.flashcards ?? []).filter((f) => f.question?.trim() && f.answer?.trim()),
    });
  } catch (err) {
    console.error("Erreur import IA:", err);
    return NextResponse.json(
      { error: "Erreur lors de la génération de la fiche. Réessaie dans un instant." },
      { status: 500 }
    );
  }
}
