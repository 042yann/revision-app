import { createBrowserClient } from "@supabase/ssr";

// Valeurs de repli : évitent un crash au démarrage tant que le projet
// Supabase n'est pas configuré dans .env.local. Les appels réseau échoueront
// proprement (erreur affichée) plutôt que de faire planter toute l'app.
const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL || "https://placeholder.supabase.co";
const SUPABASE_ANON_KEY = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || "placeholder-anon-key";

/** Client Supabase utilisable dans les composants "use client". */
export function createClient() {
  return createBrowserClient(SUPABASE_URL, SUPABASE_ANON_KEY);
}
