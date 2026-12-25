import { useEffect } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { LEDGER_KEYS } from "@/api/creditApi";
import { todayPanama } from "@/lib/credit";

// Si la app sigue abierta al cambiar el día en Panamá, se vuelve a calcular qué venció y qué vence hoy.
export function useNewDay() {
  const queryClient = useQueryClient();
  useEffect(() => {
    let day = todayPanama();
    const check = () => {
      if (todayPanama() === day) return;
      day = todayPanama();
      LEDGER_KEYS.forEach((queryKey) => queryClient.invalidateQueries({ queryKey }));
    };
    const timer = setInterval(check, 60_000);
    document.addEventListener("visibilitychange", check);
    return () => {
      clearInterval(timer);
      document.removeEventListener("visibilitychange", check);
    };
  }, [queryClient]);
}
