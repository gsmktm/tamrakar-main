import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { repairCatalogFilter, REPAIR_CATALOG_PAGE_SIZE } from "@/lib/repairCatalog";

export function useRepairCatalog(search: string, category: string, page: number) {
  const filter = repairCatalogFilter(search, category);
  return useQuery({
    queryKey: ["repair-product-catalog", filter, page],
    staleTime: 60_000,
    retry: 1,
    queryFn: async () => {
      let query = supabase.from("products")
        .select("id,name,brand,category,image", { count: "exact" })
        .order("name").order("id")
        .range((page - 1) * REPAIR_CATALOG_PAGE_SIZE, page * REPAIR_CATALOG_PAGE_SIZE - 1);
      if (filter) query = query.or(filter);
      const { data, count, error } = await query;
      if (error) throw error;
      return { products: data ?? [], count: count ?? 0 };
    },
  });
}
