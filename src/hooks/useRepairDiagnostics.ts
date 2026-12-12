import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import type { RepairDiagnosticGuide } from "@/integrations/supabase/schema";

export type RepairDiagnostic = RepairDiagnosticGuide;

export function useAllDiagnostics() {
  return useQuery({
    queryKey: ["repair-diagnostics"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("repair_diagnostic_guides")
        .select("*")
        .eq("is_active", true)
        .order("title");
      if (error) throw error;
      return data ?? [];
    },
  });
}

export function useDiagnosticsBySymptom(symptomId: string | null) {
  const { data: allDiagnoses, ...query } = useAllDiagnostics();

  const currentDiagnoses =
    symptomId && allDiagnoses
      ? allDiagnoses.filter((d) => d.symptom_id === symptomId)
      : [];

  return { ...query, data: currentDiagnoses };
}
