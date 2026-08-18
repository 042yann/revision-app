import "server-only";
import Anthropic from "@anthropic-ai/sdk";

/** Modèle utilisé pour toutes les fonctionnalités IA (quiz, résumés, assistant). */
export const AI_MODEL = "claude-sonnet-5";

let client: Anthropic | null = null;

/**
 * Renvoie un client Anthropic partagé, initialisé paresseusement.
 * Lève une erreur explicite si la clé API n'est pas configurée, plutôt que
 * de laisser le SDK échouer avec un message obscur.
 */
export function getAnthropicClient(): Anthropic {
  if (!client) {
    const apiKey = process.env.ANTHROPIC_API_KEY;
    if (!apiKey || apiKey.startsWith("sk-ant-...")) {
      throw new Error(
        "Clé API Anthropic manquante. Ajoute ta clé dans le fichier .env.local (variable ANTHROPIC_API_KEY), puis relance le serveur."
      );
    }
    client = new Anthropic({ apiKey });
  }
  return client;
}
