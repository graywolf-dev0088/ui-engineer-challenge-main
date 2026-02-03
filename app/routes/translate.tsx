import type { Route } from "./+types/translate";
import { TranslateForm } from "../translate/form";
import Content from "view/components/Content";
import Sidepane from "view/components/Sidepane";
import type { Engine } from "domain/types/Engine";
import type { Translation } from "domain/types/Translation";
import { createCachedFunTranslationService } from "io/service/FunTranslationService";
import { useActionData } from "react-router";
import { useEffect, useMemo, useState } from "react";

export function meta({}: Route.MetaArgs) {
  return [
    { title: "Translate" },
    { name: "description", content: "Translate text using fun engines." },
  ];
}

export const action = async ({ request }: Route.ActionArgs) => {
  const formData = await request.formData();
  const text = String(formData.get("text") ?? "").trim();
  const engine = String(formData.get("engine") ?? "yoda") as Engine;

  if (!text) {
    return { error: "Please enter some text to translate." };
  }

  const translationService = createCachedFunTranslationService();
  const translation = await translationService.getTranslation(engine, text);

  return { translation };
};

export default function Translate() {
  const actionData = useActionData<typeof action>();
  const latestTranslation = actionData && "translation" in actionData ? actionData.translation : undefined;
  const error = actionData && "error" in actionData ? actionData.error : undefined;

  const [history, setHistory] = useState<Translation[]>([]);
  const [selected, setSelected] = useState<Translation | null>(null);

  useEffect(() => {
    if (typeof window === "undefined") return;
    try {
      const raw = window.localStorage.getItem("translationHistory");
      if (!raw) return;
      const parsed = JSON.parse(raw) as Translation[];
      setHistory(Array.isArray(parsed) ? parsed : []);
    } catch {
      // ignore
    }
  }, []);

  useEffect(() => {
    if (typeof window === "undefined") return;
    if (!latestTranslation) return;

    setSelected(latestTranslation);
    setHistory((prev) => {
      const next = [latestTranslation, ...prev].filter(
        (t, idx, arr) =>
          arr.findIndex(
            (x) =>
              x.engine === t.engine &&
              x.sourceText === t.sourceText &&
              x.translatedText === t.translatedText
          ) === idx
      );
      window.localStorage.setItem("translationHistory", JSON.stringify(next.slice(0, 25)));
      return next.slice(0, 25);
    });
  }, [latestTranslation]);

  const display = selected ?? latestTranslation ?? null;
  const sortedHistory = useMemo(() => history, [history]);

  return (
    <div className="flex h-full py-3">
      <Sidepane>
        <div className="flex flex-col gap-3">
          <div className="text-sm font-semibold text-zinc-700">
            Past translations
          </div>
          {sortedHistory.length === 0 ? (
            <div className="text-sm text-zinc-600">
              No history yet. Submit a translation to see it here.
            </div>
          ) : (
            <ul className="flex flex-col gap-2">
              {sortedHistory.map((t, idx) => (
                <li key={`${t.engine}:${t.sourceText}:${idx}`}>
                  <button
                    type="button"
                    className="text-left w-full rounded-md border border-zinc-200 bg-white/70 hover:bg-white p-2"
                    onClick={() => setSelected(t)}
                  >
                    <div className="text-xs uppercase tracking-wide text-zinc-500">
                      {t.engine}
                    </div>
                    <div className="text-sm text-zinc-800 line-clamp-2">
                      {t.sourceText}
                    </div>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>
      </Sidepane>
      <Content>
        <TranslateForm />
        {error ? (
          <div className="mt-6 rounded-md border border-red-200 bg-red-50 p-3 text-sm text-red-800">
            {error}
          </div>
        ) : null}

        {display ? (
          <div className="mt-6 flex flex-col gap-2">
            <div className="text-sm font-semibold text-zinc-700">
              Result ({display.engine})
            </div>
            <div className="rounded-md border border-zinc-200 bg-white p-3">
              <div className="text-xs uppercase tracking-wide text-zinc-500">
                Source
              </div>
              <div className="text-zinc-900">{display.sourceText}</div>
            </div>
            <div className="rounded-md border border-zinc-200 bg-white p-3">
              <div className="text-xs uppercase tracking-wide text-zinc-500">
                Translation
              </div>
              <div className="text-zinc-900">{display.translatedText}</div>
            </div>
          </div>
        ) : null}
      </Content>
    </div>
  );
}
