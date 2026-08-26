import { NextRequest, NextResponse } from "next/server";
import { AI_MODEL, getAnthropicClient } from "@/lib/anthropic";
import { checkAndConsumeAiQuota } from "@/lib/quota";
import { createClient } from "@/lib/supabase/server";

export const runtime = "nodejs";

export async function POST(req: NextRequest) {
  let body: { existingContent?: string; newContent?: string };
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Requête invalide." }, { status: 400 });
  }

  const existingContent = (body.existingContent ?? "").trim();
  const newContent = (body.newContent ?? "").trim().slice(0, 20000);

  if (!newContent) {
    return NextResponse.json({ error: "Colle les nouvelles informations à ajouter." }, { status: 400 });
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
        "Tu es un assistant pédagogique. On te donne une fiche de révision déjà existante et de nouvelles notes de cours à intégrer. Complète et enrichis la fiche existante avec les nouvelles informations : ajoute ce qui manque, précise les sections déjà présentes si les nouvelles notes apportent des détails supplémentaires. Ne supprime jamais le contenu existant, sauf s'il est explicitement contredit par les nouvelles informations. Réorganise si besoin pour que le résultat reste clair, en Markdown simple (## titres, listes, **gras**). Conserve les passages {{comme ceci}} déjà présents (trous de révision) et ajoute, avec modération, de nouveaux {{ }} sur les éléments clés apportés par les nouvelles notes. Ne rien inventer : reste fidèle au contenu fourni.",
      messages: [
        {
          role: "user",
          content: existingContent
            ? `--- FICHE EXISTANTE ---\n${existingContent}\n--- FIN DE LA FICHE EXISTANTE ---\n\n--- NOUVELLES NOTES À INTÉGRER ---\n${newContent}\n--- FIN DES NOUVELLES NOTES ---`
            : `Cette fiche est actuellement vide. Structure ces notes de cours en fiche de révision :\n\n---\n${newContent}\n---`,
        },
      ],
      output_config: {
        format: {
          type: "json_schema",
          schema: {
            type: "object",
            properties: {
              content: {
                type: "string",
                description: "Fiche complète mise à jour, en Markdown avec {{ }} pour les trous à réviser",
              },
              summary: {
                type: "string",
                description:
                  "Résumé court (2 à 5 puces en Markdown) de ce qui a été ajouté ou modifié par rapport à la fiche existante",
              },
            },
            required: ["content", "summary"],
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

    const parsed = JSON.parse(textBlock.text) as { content: string; summary: string };

    if (!parsed.content?.trim()) {
      return NextResponse.json({ error: "La fiche générée est vide." }, { status: 502 });
    }

    return NextResponse.json({ content: parsed.content.trim(), summary: (parsed.summary ?? "").trim() });
  } catch (err) {
    console.error("Erreur complétion fiche:", err);
    return NextResponse.json(
      { error: "Erreur lors de la mise à jour de la fiche. Réessaie dans un instant." },
      { status: 500 }
    );
  }
}
