import type { SupabaseClient } from "@supabase/supabase-js";
import { todayKey } from "./srs";

/** Limite d'appels IA (quiz, résumé, assistant) par jour et par compte. */
export const DAILY_AI_LIMIT = 20;

// -- Côté client : affichage uniquement (compteur optimiste, pas fiable en sécurité) --

export function aiUsesToday(log: string[]): number {
  const today = todayKey();
  return log.filter((d) => d === today).length;
}

export function aiQuotaRemaining(log: string[]): number {
  return Math.max(0, DAILY_AI_LIMIT - aiUsesToday(log));
}

// -- Côté serveur : vérification qui fait foi, appelée depuis les routes API --

type QuotaResult = { ok: true } | { ok: false; message: string };

/**
 * Vérifie le quota IA quotidien d'un utilisateur et enregistre l'appel s'il
 * est autorisé. Doit être appelé côté serveur (route API), jamais côté
 * client : c'est la seule vérification qui ne peut pas être contournée.
 */
export async function checkAndConsumeAiQuota(
  supabase: SupabaseClient,
  userId: string
): Promise<QuotaResult> {
  const today = todayKey();

  const { count, error: countError } = await supabase
    .from("ai_usage")
    .select("id", { count: "exact", head: true })
    .eq("user_id", userId)
    .eq("date", today);

  if (countError) {
    console.error("Erreur vérification du quota IA :", countError);
  } else if ((count ?? 0) >= DAILY_AI_LIMIT) {
    return {
      ok: false,
      message: `Limite quotidienne de ${DAILY_AI_LIMIT} requêtes IA atteinte. Réessaie demain.`,
    };
  }

  const { error: insertError } = await supabase.from("ai_usage").insert({ user_id: userId, date: today });
  if (insertError) console.error("Erreur enregistrement du quota IA :", insertError);

  return { ok: true };
}
