"use client";

import { useEffect, useState } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import Link from "next/link";
import { FileJson, Upload } from "lucide-react";
import { useRevisionStore } from "@/lib/store";
import { createClient } from "@/lib/supabase/client";
import { decodeBundleFromBase64, parseBundle, ShareBundle } from "@/lib/share";
import { COLOR_STYLES } from "@/lib/colors";
import Button from "./Button";

export default function ImportPanel() {
  const searchParams = useSearchParams();
  const pathname = usePathname();
  const router = useRouter();
  const importBundle = useRevisionStore((s) => s.importBundle);

  const [bundle, setBundle] = useState<ShareBundle | null>(null);
  const [error, setError] = useState("");
  const [importing, setImporting] = useState(false);
  const [loggedIn, setLoggedIn] = useState<boolean | null>(null);

  useEffect(() => {
    const data = searchParams.get("data");
    if (!data) return;
    try {
      setBundle(decodeBundleFromBase64(data));
      setError("");
    } catch (e) {
      setError((e as Error).message);
    }
  }, [searchParams]);

  useEffect(() => {
    const supabase = createClient();
    supabase.auth.getUser().then(({ data }) => setLoggedIn(!!data.user));
  }, []);

  function handleFile(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        setBundle(parseBundle(String(reader.result)));
        setError("");
      } catch (err) {
        setError((err as Error).message);
      }
    };
    reader.readAsText(file);
  }

  function handleImport() {
    if (!bundle) return;
    setImporting(true);
    const subject = importBundle(bundle);
    router.push(`/subjects/${subject.id}`);
  }

  if (bundle) {
    const style = COLOR_STYLES[bundle.subject.color];
    return (
      <div className="mx-auto flex max-w-md flex-col items-center gap-4 rounded-2xl border border-slate-200 bg-white p-8 text-center dark:border-slate-800 dark:bg-slate-900">
        <FileJson className="h-8 w-8 text-indigo-500" />
        <div>
          <h1 className="text-lg font-semibold text-slate-900 dark:text-white">
            Importer {bundle.kind === "subject" ? "cette matière" : "cette fiche"} ?
          </h1>
          <div className="mt-2 flex items-center justify-center gap-2">
            <span className={`h-2.5 w-2.5 rounded-full ${style.dot}`} />
            <span className="font-medium text-slate-700 dark:text-slate-300">{bundle.subject.name}</span>
          </div>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            {bundle.notes.length} fiche{bundle.notes.length > 1 ? "s" : ""} · {bundle.cards.length} carte
            {bundle.cards.length > 1 ? "s" : ""}
          </p>
        </div>
        <p className="text-xs text-slate-400 dark:text-slate-500">
          Ça créera une nouvelle matière dans ton espace — rien n&apos;écrase tes données existantes.
        </p>
        {loggedIn === false ? (
          <>
            <p className="text-sm text-amber-600 dark:text-amber-400">
              Connecte-toi ou crée un compte pour importer ce contenu.
            </p>
            <div className="flex gap-2">
              <Link href={`/login?next=${encodeURIComponent(`${pathname}?${searchParams.toString()}`)}`}>
                <Button>Se connecter</Button>
              </Link>
              <Link href={`/signup?next=${encodeURIComponent(`${pathname}?${searchParams.toString()}`)}`}>
                <Button variant="secondary">Créer un compte</Button>
              </Link>
            </div>
          </>
        ) : (
          <div className="flex gap-2">
            <Button onClick={handleImport} disabled={importing || loggedIn === null}>
              Importer
            </Button>
            <Button variant="secondary" onClick={() => setBundle(null)}>
              Annuler
            </Button>
          </div>
        )}
      </div>
    );
  }

  return (
    <div className="mx-auto flex max-w-md flex-col items-center gap-4 rounded-2xl border border-dashed border-slate-300 p-8 text-center dark:border-slate-700">
      <Upload className="h-8 w-8 text-slate-400" />
      <div>
        <h1 className="text-lg font-semibold text-slate-900 dark:text-white">Importer une fiche ou une matière</h1>
        <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
          Ouvre un lien de partage reçu, ou choisis un fichier .json exporté depuis Révision.
        </p>
      </div>
      {error && <p className="text-sm text-red-600 dark:text-red-400">{error}</p>}
      <label className="cursor-pointer rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800">
        Choisir un fichier .json
        <input type="file" accept="application/json" onChange={handleFile} className="hidden" />
      </label>
      <Link href="/" className="text-sm text-indigo-600 underline">
        Retour au tableau de bord
      </Link>
    </div>
  );
}
