import { useLanguage } from "@/contexts/LanguageContext";

function skipToContent() {
  const main = document.querySelector("main");
  if (!main) return;
  main.tabIndex = -1; // permite darle el foco sin añadirlo al recorrido del tabulador
  main.focus();
}

// Con teclado: primer Tab de la página, para no recorrer el menú en cada pantalla.
export default function SkipLink() {
  const { t } = useLanguage();
  return <button type="button" onClick={skipToContent} className="fiao-skip">{t("Skip to content")}</button>;
}
