import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useAuth } from "@/hooks/useAuth";
import { useStoreMembership } from "@/hooks/useStoreMembership";
import {
  listExchangeRequests,
  updateExchange,
  exchangeTransitions,
  type ExchangeRequest,
} from "@/services/exchangeService";
import { PageState } from "@/components/marketplace/PageState";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
import { toast } from "sonner";
import { formatNPR } from "@/lib/utils";

export default function ExchangeManager() {
  const { user, role } = useAuth();
  const platform = role === "suadmin" || role === "staffadmin";
  const membership = useStoreMembership(user?.id);
  const cache = useQueryClient();
  const [search, setSearch] = useState("");
  const [selected, setSelected] = useState<ExchangeRequest | null>(null);
  const [nextStatus, setNextStatus] = useState("");
  const [offer, setOffer] = useState("");
  const [note, setNote] = useState("");
  const query = useQuery({
    queryKey: ["exchange-requests", user?.id, platform, membership.storeIds],
    queryFn: () =>
      listExchangeRequests(platform ? {} : { storeIds: membership.storeIds }),
    enabled: !!user && (platform || !membership.isLoading),
  });
  const save = useMutation({
    mutationFn: async () => {
      if (
        !selected ||
        !exchangeTransitions[selected.status]?.includes(nextStatus)
      )
        throw new Error("Choose the next step.");
      if (
        nextStatus === "offered" &&
        (!Number.isFinite(Number(offer)) || Number(offer) <= 0)
      )
        throw new Error("Enter the inspected offer amount.");
      await updateExchange(
        selected,
        nextStatus,
        nextStatus === "offered" ? Number(offer) : undefined,
        note,
      );
    },
    onSuccess: () => {
      cache.invalidateQueries({ queryKey: ["exchange-requests"] });
      setSelected(null);
      toast.success("Exchange updated");
    },
    onError: (error) => toast.error(error.message),
  });
  const rows = (query.data ?? []).filter((row) =>
    [
      row.customer_name,
      row.customer_phone,
      String(row.old_device?.model ?? ""),
    ].some((value) => value?.toLowerCase().includes(search.toLowerCase())),
  );
  return (
    <div className="space-y-6 p-4 sm:p-6">
      <div>
        <p className="text-sm font-semibold text-muted-foreground">
          STORE OPERATIONS
        </p>
        <h1 className="mt-2 text-3xl font-bold">Exchange requests</h1>
        <p className="mt-2 text-muted-foreground">
          Inspect the device, make an offer, then wait for the customer’s
          decision before completing the exchange.
        </p>
      </div>
      <label className="block max-w-lg text-sm font-medium">
        Search customers or devices
        <Input
          className="mt-2"
          value={search}
          onChange={(event) => setSearch(event.target.value)}
          placeholder="Name, phone or model"
        />
      </label>
      {query.isLoading || membership.isLoading ? (
        <p role="status">Loading exchange requests…</p>
      ) : query.error || membership.error ? (
        <PageState
          error
          title="Requests could not load"
          description="Please retry your store access and exchange requests."
        >
          <Button onClick={() => query.refetch()}>Retry</Button>
        </PageState>
      ) : !rows.length ? (
        <PageState
          title="No exchange requests"
          description="New customer requests will appear here."
        />
      ) : (
        <div className="grid gap-4 xl:grid-cols-2">
          {rows.map((row) => (
            <article key={row.id} className="rounded-xl border bg-card p-5">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <h2 className="font-bold">
                    {String(row.old_device?.brand ?? "")}{" "}
                    {String(row.old_device?.model ?? "Device")}
                  </h2>
                  <p className="mt-1 text-sm text-muted-foreground">
                    {row.customer_name} ·{" "}
                    {new Date(row.created_at).toLocaleDateString()}
                  </p>
                </div>
                <Badge className="capitalize" variant="secondary">
                  {row.status}
                </Badge>
              </div>
              <dl className="my-4 grid grid-cols-2 gap-3 text-sm">
                <div>
                  <dt className="text-muted-foreground">Initial estimate</dt>
                  <dd className="mt-1 font-semibold">
                    {row.trade_in_value == null
                      ? "Not available"
                      : formatNPR(row.trade_in_value)}
                  </dd>
                </div>
                <div>
                  <dt className="text-muted-foreground">Inspected offer</dt>
                  <dd className="mt-1 font-semibold">
                    {row.offered_value == null
                      ? "Not offered"
                      : formatNPR(row.offered_value)}
                  </dd>
                </div>
              </dl>
              {row.status === "offered" && (
                <p className="mb-4 text-sm text-muted-foreground">
                  Awaiting customer response
                  {!row.user_id
                    ? ". Contact support to link the customer’s verified account before acceptance."
                    : "."}
                </p>
              )}
              <div className="flex flex-wrap gap-2">
                <Button asChild variant="outline">
                  <a href={`tel:${row.customer_phone?.replace(/[^+\d]/g, "")}`}>
                    Call customer
                  </a>
                </Button>
                <Button
                  onClick={() => {
                    setSelected(row);
                    setNextStatus(exchangeTransitions[row.status]?.[0] ?? "");
                    setOffer(String(row.offered_value ?? ""));
                    setNote(row.notes ?? "");
                  }}
                >
                  View request
                </Button>
              </div>
            </article>
          ))}
        </div>
      )}
      <Dialog
        open={!!selected}
        onOpenChange={(open) => {
          if (!open) setSelected(null);
        }}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Review exchange</DialogTitle>
            <DialogDescription>
              Only available next steps can be saved. Customer approval is
              required before completion.
            </DialogDescription>
          </DialogHeader>
          {selected && (
            <form
              className="space-y-4"
              onSubmit={(event) => {
                event.preventDefault();
                save.mutate();
              }}
            >
              <p className="text-sm">
                {selected.customer_name} · {selected.customer_phone}
              </p>
              <label className="block text-sm font-medium">
                Next step
                <select
                  aria-label="Next exchange step"
                  className="mt-2 min-h-11 w-full rounded-md border bg-background px-3"
                  value={nextStatus}
                  onChange={(event) => setNextStatus(event.target.value)}
                >
                  {!exchangeTransitions[selected.status]?.length && (
                    <option value="">Request is closed</option>
                  )}
                  {(exchangeTransitions[selected.status] ?? []).map(
                    (status) => (
                      <option key={status} value={status}>
                        {status === "offered" ? "Send inspected offer" : status}
                      </option>
                    ),
                  )}
                </select>
              </label>
              {nextStatus === "offered" && (
                <label className="block text-sm font-medium">
                  Offer in NPR
                  <Input
                    className="mt-2"
                    type="number"
                    min="1"
                    max="10000000"
                    step="0.01"
                    required
                    value={offer}
                    onChange={(event) => setOffer(event.target.value)}
                  />
                </label>
              )}
              <label className="block text-sm font-medium">
                Notes visible to the customer
                <textarea
                  className="mt-2 min-h-24 w-full rounded-md border bg-background p-3"
                  maxLength={2000}
                  value={note}
                  onChange={(event) => setNote(event.target.value)}
                />
              </label>
              <Button type="submit" disabled={save.isPending || !nextStatus}>
                {save.isPending ? "Saving…" : "Save next step"}
              </Button>
            </form>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
