import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import type { UnlockInquiry } from "@/integrations/supabase/schema";
import { useAuth } from "@/hooks/useAuth";
import { usePermissions } from "@/hooks/usePermissions";
import { useStoreMembership } from "@/hooks/useStoreMembership";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { toast } from "sonner";
import { ImeiCheckAdmin } from "@/components/unlocking/ImeiCheckAdmin";

type Inquiry = UnlockInquiry;
const statusOptions = (status: string) =>
  status === "pending"
    ? ["pending", "processing", "cancelled"]
    : status === "processing"
      ? ["processing", "completed", "cancelled"]
      : [status];
const message = (error: unknown) =>
  error && typeof error === "object" && "message" in error
    ? String(error.message)
    : "The request could not be saved. Please retry.";

export default function UnlockingManager() {
  const { user, role } = useAuth();
  const permissions = usePermissions();
  const membership = useStoreMembership(
    role === "storeadmin" ? user?.id : undefined,
  );
  const storeScoped = role === "storeadmin";
  const module = storeScoped ? "orders" : "unlocking_requests";
  const canView = permissions.hasPermission(module, "view");
  const canEdit = permissions.hasPermission(module, "edit");
  const canAssign = !storeScoped && permissions.hasPermission(module, "assign");
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState("all");
  const [selected, setSelected] = useState<Inquiry | null>(null);
  const [status, setStatus] = useState("");
  const [notes, setNotes] = useState("");
  const [storeId, setStoreId] = useState("");
  const client = useQueryClient();
  const query = useQuery({
    queryKey: ["admin_unlock_requests", user?.id, role, membership.storeIds],
    enabled:
      !!user &&
      canView &&
      (!storeScoped || (!membership.isLoading && !membership.error)),
    queryFn: async () => {
      if (storeScoped && !membership.storeIds.length) return [];
      let request = supabase
        .from("unlock_requests")
        .select("*")
        .order("created_at", { ascending: false });
      if (storeScoped)
        request = request.in("assigned_store_id", membership.storeIds);
      const { data, error } = await request;
      if (error) throw error;
      return data;
    },
    retry: 1,
  });
  const stores = useQuery({
    queryKey: ["eligible-unlock-stores"],
    enabled: canAssign,
    queryFn: async () => {
      const { data, error } = await supabase.rpc("get_eligible_repair_stores");
      if (error) throw error;
      return data;
    },
  });
  const invalidate = () =>
    Promise.all([
      client.invalidateQueries({ queryKey: ["admin_unlock_requests"] }),
      client.invalidateQueries({ queryKey: ["unlock-requests"] }),
    ]);
  const update = useMutation({
    mutationFn: async () => {
      if (!selected || !canEdit) throw new Error("Edit permission required");
      const { error } = await supabase.rpc("update_unlock_request_status", {
        p_request_id: selected.id,
        p_status: status,
        p_notes: notes.trim() || undefined,
      });
      if (error) throw error;
    },
    onSuccess: async () => {
      await invalidate();
      setSelected(null);
      toast.success("Inquiry updated");
    },
    onError: (error) => toast.error(message(error)),
  });
  const assign = useMutation({
    mutationFn: async () => {
      if (!selected || !canAssign || !storeId)
        throw new Error("Choose an eligible service store");
      const { data, error } = await supabase.rpc("assign_unlock_inquiry", {
        p_request_id: selected.id,
        p_store_id: storeId,
      });
      if (error) throw error;
      if (!data?.id) throw new Error("Assignment could not be confirmed");
      return data;
    },
    onSuccess: async (data) => {
      await invalidate();
      setSelected(data);
      toast.success("Service store assigned");
    },
    onError: (error) => toast.error(message(error)),
  });
  const rows = (query.data ?? []).filter(
    (row) =>
      (filter === "all" || row.status === filter) &&
      [
        row.brand,
        row.model,
        row.customer_name,
        row.customer_phone,
        row.id,
      ].some((value) =>
        value.toLowerCase().includes(search.toLowerCase().trim()),
      ),
  );
  const accessError = permissions.error || (storeScoped && membership.error);
  if (permissions.isLoading || (storeScoped && membership.isLoading))
    return (
      <p role="status" className="p-6">
        Loading service desk permissions…
      </p>
    );
  if (accessError)
    return (
      <div role="alert" className="p-6">
        <p>Service desk permissions could not be loaded.</p>
        <Button
          onClick={() => {
            void permissions.refetch();
            void client.invalidateQueries({ queryKey: ["store-membership"] });
          }}
        >
          Retry permissions
        </Button>
      </div>
    );
  if (!canView)
    return <p className="p-6">Unlocking inquiry access is required.</p>;
  return (
    <section className="space-y-6 p-4 md:p-6">
      <header>
        <p className="text-sm text-muted-foreground">Service desk</p>
        <h1 className="text-2xl font-semibold tracking-tight">
          Unlocking inquiries
        </h1>
        <p className="mt-2 text-sm text-muted-foreground">
          Review ownership and provider eligibility before offering service. No
          payment is collected with an inquiry.
        </p>
      </header>
      {!storeScoped && <ImeiCheckAdmin canManage={role === "suadmin"} />}
      <div className="flex flex-wrap gap-3">
        <div className="min-w-0 flex-1">
          <Label htmlFor="unlock-search">Find an inquiry</Label>
          <Input
            id="unlock-search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Customer, device, phone or reference"
          />
        </div>
        <div>
          <Label htmlFor="unlock-filter">Status</Label>
          <select
            id="unlock-filter"
            className="block h-10 rounded-md border bg-background px-3"
            value={filter}
            onChange={(e) => setFilter(e.target.value)}
          >
            {["all", "pending", "processing", "completed", "cancelled"].map(
              (value) => (
                <option key={value}>{value}</option>
              ),
            )}
          </select>
        </div>
      </div>
      {query.isLoading ? (
        <p role="status">Loading inquiries…</p>
      ) : query.isError ? (
        <div role="alert" className="rounded-lg border p-5">
          <p>
            Inquiries could not be loaded. Your records have not been changed.
          </p>
          <Button onClick={() => void query.refetch()}>Retry</Button>
        </div>
      ) : rows.length === 0 ? (
        <p className="rounded-lg border p-6">
          {search || filter !== "all"
            ? "No inquiries match your filters."
            : "No inquiries yet."}
        </p>
      ) : (
        <div className="overflow-x-auto rounded-lg border">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Device / reference</TableHead>
                <TableHead>Customer</TableHead>
                <TableHead>Service</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>Received</TableHead>
                <TableHead>Action</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {rows.map((row) => (
                <TableRow key={row.id}>
                  <TableCell>
                    <strong>
                      {row.brand} {row.model}
                    </strong>
                    <p className="text-xs text-muted-foreground">
                      {row.id.slice(0, 8).toUpperCase()}
                    </p>
                  </TableCell>
                  <TableCell>
                    {row.customer_name}
                    <p className="text-xs">{row.customer_phone}</p>
                  </TableCell>
                  <TableCell>{row.service_type.replace(/_/g, " ")}</TableCell>
                  <TableCell>
                    <Badge variant="outline">{row.status}</Badge>
                  </TableCell>
                  <TableCell>
                    {new Date(row.created_at).toLocaleDateString("en-GB")}
                  </TableCell>
                  <TableCell>
                    <Button
                      variant="outline"
                      onClick={() => {
                        setSelected(row);
                        setStatus(row.status);
                        setNotes("");
                        setStoreId(row.assigned_store_id || "");
                      }}
                    >
                      Review
                    </Button>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      )}
      <Dialog
        open={!!selected}
        onOpenChange={(open) => {
          if (!open && !update.isPending && !assign.isPending)
            setSelected(null);
        }}
      >
        <DialogContent className="max-h-[85vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Review inquiry</DialogTitle>
            <DialogDescription>
              {selected?.brand} {selected?.model} · {selected?.customer_name}
            </DialogDescription>
          </DialogHeader>
          <div className="rounded-md border p-3 text-sm">
            <strong>Customer details</strong>
            <p className="whitespace-pre-wrap break-words">
              {selected?.notes || "No additional notes."}
            </p>
            <p className="mt-2">Phone: {selected?.customer_phone}</p>
          </div>
          <p className="text-sm text-muted-foreground">
            Confirm ownership with the customer and check official carrier or
            account recovery requirements. Completing an inquiry records its
            resolution; it does not verify an unlock or collect payment.
          </p>
          {selected?.operator_notes && (
            <div className="rounded-md border p-3 text-sm">
              <strong>Latest service note</strong>
              <p className="whitespace-pre-wrap break-words">{selected.operator_notes}</p>
            </div>
          )}
          {canAssign &&
            selected &&
            ["pending", "processing"].includes(selected.status) && (
              <div className="space-y-2">
                <Label htmlFor="unlock-store">Assigned service store</Label>
                {stores.isError ? (
                  <div role="alert">
                    Store list could not be loaded.{" "}
                    <Button
                      variant="outline"
                      onClick={() => void stores.refetch()}
                    >
                      Retry stores
                    </Button>
                  </div>
                ) : (
                  <select
                    id="unlock-store"
                    className="block h-10 w-full rounded-md border bg-background px-3"
                    value={storeId}
                    onChange={(e) => setStoreId(e.target.value)}
                    disabled={stores.isLoading || assign.isPending}
                  >
                    <option value="">Choose a service store</option>
                    {stores.data?.map((store) => (
                      <option key={store.id} value={store.id}>
                        {store.name}
                      </option>
                    ))}
                  </select>
                )}
                <Button
                  variant="outline"
                  disabled={
                    !storeId ||
                    assign.isPending ||
                    update.isPending ||
                    stores.isError
                  }
                  onClick={() => assign.mutate()}
                >
                  {assign.isPending ? "Assigning…" : "Assign store"}
                </Button>
              </div>
            )}
          {canEdit && selected && ["pending", "processing"].includes(selected.status) && (
            <div className="space-y-3">
              <Label htmlFor="unlock-status">Status</Label>
              <select
                id="unlock-status"
                className="block h-10 w-full rounded-md border bg-background px-3"
                value={status}
                onChange={(e) => setStatus(e.target.value)}
                disabled={update.isPending}
              >
                {statusOptions(selected.status).map((value) => (
                  <option key={value}>{value}</option>
                ))}
              </select>
              <Label htmlFor="unlock-note">
                Service note (visible to customer)
              </Label>
              <Textarea
                id="unlock-note"
                maxLength={1000}
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
              />
              <Button
                disabled={update.isPending || assign.isPending}
                onClick={() => update.mutate()}
              >
                {update.isPending ? "Saving…" : "Save update"}
              </Button>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </section>
  );
}
