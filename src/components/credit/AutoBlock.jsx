import { useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { saveAutoBlock } from "@/api/creditApi";
import Note from "@/components/shared/Note";
import Switch from "@/components/shared/Switch";
import { muted } from "@/components/shared/styles";
import { useLanguage } from "@/contexts/LanguageContext";

// Bloqueo al pasar el límite. Es un ajuste del negocio, no de un cliente; está aquí porque es donde se nota.
export default function AutoBlock({ enabled, onSaved }) {
  const { t } = useLanguage();
  const queryClient = useQueryClient();
  const [note, setNote] = useState(null);
  const save = useMutation({
    mutationFn: saveAutoBlock,
    onMutate: () => setNote(null),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["settings"] }),
    onError: (e) => setNote({ type: "error", text: e.message }),
    onSettled: onSaved,
  });

  return (
    <div data-tour="credit-block" className="mt-5 border-t-[1.5px] border-dashed pt-4" style={{ borderColor: "var(--border-cream)" }}>
      <div className="flex items-center justify-between gap-4">
        <div className="min-w-0">
          <p className="text-sm font-semibold" style={{ color: "var(--text)" }}>{t("Automatic Blocking")}</p>
          <p className="text-xs" style={muted}>{t("Applies to all your customers.")}</p>
        </div>
        <Switch checked={enabled} onChange={(value) => save.mutate(value)} label={t("Automatic blocking")} disabled={save.isPending} />
      </div>
      <Note note={note} />
    </div>
  );
}
