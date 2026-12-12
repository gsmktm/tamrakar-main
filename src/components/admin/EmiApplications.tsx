import { useQuery, useQueryClient, useMutation } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { usePermissions } from "@/hooks/usePermissions";
import { toast } from "sonner";
export function EmiApplications() {
  const { hasPermission } = usePermissions();
  const qc = useQueryClient();
  const canRead = hasPermission("leads", "view");
  const query = useQuery({
    queryKey: ["admin-emi-applications"],
    enabled: canRead,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("emi_applications")
        .select("*")
        .order("created_at", { ascending: false })
        .limit(100);
      if (error) throw error;
      return data;
    },
  });
  const update = useMutation({
    mutationFn: async ({ id, status }: { id: string; status: string }) => {
      const { data, error } = await supabase
        .from("emi_applications")
        .update({ status })
        .eq("id", id)
        .select("id")
        .single();
      if (error) throw error;
      if (!data) throw new Error("Inquiry was not updated.");
    },
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ["admin-emi-applications"] });
      toast.success("Inquiry updated");
    },
    onError: () => toast.error("Could not update inquiry"),
  });
  if (!canRead) return null;
  return (
    <section className="rounded-xl border p-5 mt-8">
      <h2 className="text-xl font-bold mb-2">Financing inquiries</h2>
      <p className="text-sm text-muted-foreground mb-4">
        Follow up with the customer. Final loan approval remains with the bank.
      </p>
      {query.isError ? (
        <p role="alert">
          Inquiries could not be loaded.{" "}
          <button onClick={() => void query.refetch()}>Retry</button>
        </p>
      ) : query.isLoading ? (
        <p>Loading inquiries…</p>
      ) : !query.data?.length ? (
        <p>No inquiries yet.</p>
      ) : (
        <div className="grid md:grid-cols-2 gap-4">
          {query.data.map((a) => (
            <article key={a.id} className="border rounded-lg p-4">
              <h3 className="font-semibold">
                {a.customer_name} · {a.device_name}
              </h3>
              <a href={`tel:${a.phone}`} className="underline">
                {a.phone}
              </a>
              <p className="text-sm my-2">
                NPR {a.price.toLocaleString()} price · NPR{" "}
                {a.monthly_estimate.toLocaleString()} / month estimate
              </p>
              <label className="text-sm">
                Follow-up status
                <select
                  aria-label={`Follow-up status for ${a.customer_name}`}
                  className="border p-2 rounded ml-2"
                  disabled={update.isPending || !hasPermission("leads", "edit")}
                  value={a.status}
                  onChange={(e) =>
                    update.mutate({ id: a.id, status: e.target.value })
                  }
                >
                  <option value="new">New</option>
                  <option value="contacted">Contacted</option>
                  <option value="closed">Closed</option>
                </select>
              </label>
            </article>
          ))}
        </div>
      )}
    </section>
  );
}
