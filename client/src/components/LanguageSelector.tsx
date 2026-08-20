import { Languages } from "lucide-react";
import { useLanguage } from "@/contexts/LanguageContext";

export function LanguageSelector() {
  const { language, setLanguage, t } = useLanguage();

  return (
    <label className="language-selector inline-flex items-center gap-2 rounded-lg border border-white/10 bg-black/25 px-2.5 py-1.5 text-xs text-slate-300" title={t("language")}>
      <Languages className="h-4 w-4 text-cyan-300" aria-hidden="true" />
      <span className="sr-only">{t("language")}</span>
      <select
        value={language}
        onChange={(event) => setLanguage(event.target.value as "en" | "it")}
        className="bg-transparent font-semibold text-white outline-none cursor-pointer"
        aria-label={t("language")}
      >
        <option value="en" className="bg-slate-950 text-white">{t("english")}</option>
        <option value="it" className="bg-slate-950 text-white">{t("italian")}</option>
      </select>
    </label>
  );
}
