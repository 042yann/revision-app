"use client";

import { useEffect, useState } from "react";
import { usePathname } from "next/navigation";
import { useRevisionStore } from "@/lib/store";
import { createClient } from "@/lib/supabase/client";
import { fetchAllUserData } from "@/lib/sync";

const PUBLIC_PATHS = ["/login", "/signup", "/import"];

/**
 * Vérifie la session Supabase au montage, hydrate le store avec les données
 * de l'utilisateur connecté, et garde l'app en attente le temps que ce soit
 * fait — pour éviter tout flash "vide" ou toute écriture perdue pendant la
 * course entre l'affichage et l'hydratation.
 */
export default function AppGate({ children }: { children: React.ReactNode }) {
  const hydrate = useRevisionStore((s) => s.hydrate);
  const resetLocal = useRevisionStore((s) => s.resetLocal);
  const pathname = usePathname();
  const [checked, setChecked] = useState(false);

  useEffect(() => {
    const supabase = createClient();
    let active = true;

    async function init() {
      const {
        data: { user },
      } = await supabase.auth.getUser();
      if (!active) return;
      if (user) {
        const data = await fetchAllUserData(user.id);
        if (!active) return;
        hydrate(user.id, data);
      }
      setChecked(true);
    }
    init();

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((event, session) => {
      if (event === "SIGNED_OUT") {
        resetLocal();
      } else if (event === "SIGNED_IN" && session?.user) {
        fetchAllUserData(session.user.id).then((data) => hydrate(session.user!.id, data));
      }
    });

    return () => {
      active = false;
      subscription.unsubscribe();
    };
  }, [hydrate, resetLocal]);

  const isPublicPath = PUBLIC_PATHS.some((p) => pathname.startsWith(p));

  if (!checked && !isPublicPath) {
    return (
      <div className="flex flex-1 items-center justify-center py-24">
        <p className="text-sm text-slate-400 dark:text-slate-500">Chargement…</p>
      </div>
    );
  }

  return <>{children}</>;
}
