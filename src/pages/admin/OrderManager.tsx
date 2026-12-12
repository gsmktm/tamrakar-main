import { usePermissions } from "@/hooks/usePermissions";
import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import { useStoreMembership } from "@/hooks/useStoreMembership";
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
import { Label } from "@/components/ui/label";
import { Loader2, Package, RefreshCw } from "lucide-react";
import { toast } from "sonner";
import { getErrorMessage } from "@/lib/utils";

type Fulfillment = {
  id: string;
  store_id: string;
  status: string;
  tracking_reference: string | null;
};
type Order = {
  id: string;
  user_id: string;
  total_amount: number;
  payment_method: string;
  payment_status: string;
  order_status: string;
  contact_info: Record<string, string>;
  shipping_address: Record<string, string>;
  created_at: string;
  order_items: {
    id: string;
    store_id: string;
    product_name: string;
    quantity: number;
    total_price: number;
  }[];
  store_order_fulfillments: Fulfillment[];
};
const nextState: Record<string, string> = {
  pending: "confirmed",
  confirmed: "packed",
  processing: "packed",
  packed: "shipped",
  shipped: "delivered",
};
const money = (value: number) => `NPR ${Number(value).toLocaleString("en-NP")}`;
const readable = (value: string) => value.replace(/_/g, " ");

export default function OrderManager() {
  const { user, role } = useAuth();
  const { hasPermission } = usePermissions();
  const platform = role === "suadmin" || role === "staffadmin";
  const membership = useStoreMembership(user?.id);
  const [page, setPage] = useState(0);
  const [query, setQuery] = useState("");
  const [payment, setPayment] = useState("all");
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [receipt, setReceipt] = useState("");
  const cache = useQueryClient();
  const orders = useQuery({
    queryKey: ["orders", user?.id, role, membership.storeIds, page, payment],
    enabled: !!user && (platform || !membership.isLoading),
    queryFn: async (): Promise<Order[]> => {
      if (!platform && membership.error) throw membership.error;
      if (!platform && !membership.storeIds.length) return [];
      let request = supabase
        .from("orders")
        .select(
          "id,user_id,total_amount,payment_method,payment_status,order_status,contact_info,shipping_address,created_at,order_items!inner(id,store_id,product_name,quantity,total_price),store_order_fulfillments(id,store_id,status,tracking_reference)",
        )
        .order("created_at", { ascending: false })
        .range(page * 20, page * 20 + 19);
      if (!platform)
        request = request.in("order_items.store_id", membership.storeIds);
      if (payment !== "all") request = request.eq("payment_status", payment);
      const { data, error } = await request.returns<Order[]>();
      if (error) throw error;
      return data ?? [];
    },
    retry: 1,
  });
  const selected = orders.data?.find((order) => order.id === selectedId);
  const update = useMutation({
    mutationFn: async (action: {
      order: Order;
      fulfillment?: Fulfillment;
      status?: string;
      receipt?: string;
    }) => {
      const { error } = action.receipt
        ? await supabase.rpc(
            "record_cod_collection" as never,
            {
              p_order_id: action.order.id,
              p_reference: action.receipt,
            } as never,
          )
        : action.fulfillment
          ? await supabase.rpc(
              "transition_store_order_fulfillment" as never,
              {
                p_fulfillment_id: action.fulfillment.id,
                p_expected_status: action.fulfillment.status,
                p_status: action.status,
                p_tracking_reference: action.fulfillment.tracking_reference,
              } as never,
            )
          : await supabase.rpc(
              "transition_order_status" as never,
              {
                p_order_id: action.order.id,
                p_expected_status: action.order.order_status,
                p_status: action.status,
              } as never,
            );
      if (error) throw error;
    },
    onSuccess: () => {
      cache.invalidateQueries({ queryKey: ["orders"] });
      setReceipt("");
      toast.success("Order update saved");
    },
    onError: (error) => toast.error(getErrorMessage(error)),
  });
  const visible = (orders.data ?? []).filter((order) =>
    `${order.id} ${order.contact_info?.name || ""}`
      .toLowerCase()
      .includes(query.toLowerCase()),
  );
  const fulfillments = (order: Order) =>
    (order.store_order_fulfillments ?? []).filter(
      (item) => platform || membership.storeIds.includes(item.store_id),
    );
  return (
    <div className="container py-8 space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <p className="text-xs font-bold uppercase tracking-widest text-primary">
            Orders & delivery
          </p>
          <h1 className="text-3xl font-bold mt-2">Manage orders</h1>
          <p className="text-muted-foreground mt-2">
            Track payment confirmation and update each store’s delivery
            progress.
          </p>
        </div>
        <Button variant="outline" onClick={() => orders.refetch()}>
          <RefreshCw size={16} /> Refresh
        </Button>
      </div>
      <div className="flex flex-wrap gap-3">
        <label className="flex-1 min-w-48 text-sm">
          Search this page
          <Input
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Order reference or customer"
          />
        </label>
        <label className="text-sm">
          Payment status
          <select
            className="block h-11 border rounded-md bg-background px-3"
            value={payment}
            onChange={(event) => {
              setPayment(event.target.value);
              setPage(0);
            }}
          >
            <option value="all">All payments</option>
            {["pending", "paid", "failed", "refunded"].map((status) => (
              <option key={status} value={status}>
                {readable(status)}
              </option>
            ))}
          </select>
        </label>
      </div>
      {orders.isLoading || (!platform && membership.isLoading) ? (
        <div className="py-12 flex justify-center" role="status">
          <Loader2 className="animate-spin" />
          <span className="sr-only">Loading orders</span>
        </div>
      ) : orders.error || (!platform && membership.error) ? (
        <div role="alert" className="border rounded-lg p-6">
          <h2 className="font-bold">Orders could not load</h2>
          <p className="my-3">
            {getErrorMessage(orders.error || membership.error)}
          </p>
          <Button onClick={() => orders.refetch()}>Retry</Button>
        </div>
      ) : !visible.length ? (
        <div className="border rounded-lg text-center p-12">
          <Package className="mx-auto mb-3" />
          <h2 className="font-bold">No orders match</h2>
          <p className="text-muted-foreground">
            Change your search or payment filter.
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {visible.map((order) => (
            <article
              key={order.id}
              className="rounded-lg border bg-card p-5 flex flex-wrap justify-between items-center gap-4"
            >
              <div>
                <h2 className="font-bold">Order {order.id.slice(0, 8)}</h2>
                <p className="text-sm text-muted-foreground mt-1">
                  {order.contact_info?.name || "Customer"} ·{" "}
                  {new Date(order.created_at).toLocaleDateString()}
                </p>
                <div className="flex gap-2 mt-3">
                  <Badge variant="secondary">
                    {readable(order.order_status)}
                  </Badge>
                  <Badge variant="outline">
                    {order.payment_method.toUpperCase()} ·{" "}
                    {order.payment_status}
                  </Badge>
                </div>
              </div>
              <div className="text-right">
                <p className="font-bold">{money(order.total_amount)}</p>
                <Button
                  variant="outline"
                  className="mt-3"
                  onClick={() => {
                    setSelectedId(order.id);
                    setReceipt("");
                  }}
                >
                  View order
                </Button>
              </div>
            </article>
          ))}
        </div>
      )}
      <nav
        aria-label="Order pages"
        className="flex justify-center items-center gap-4"
      >
        <Button
          variant="outline"
          disabled={page === 0 || orders.isFetching}
          onClick={() => setPage((value) => value - 1)}
        >
          Previous
        </Button>
        <span>Page {page + 1}</span>
        <Button
          variant="outline"
          disabled={(orders.data?.length || 0) < 20 || orders.isFetching}
          onClick={() => setPage((value) => value + 1)}
        >
          Next
        </Button>
      </nav>
      <Dialog
        open={!!selectedId}
        onOpenChange={(open) => {
          if (!open) setSelectedId(null);
        }}
      >
        <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Order {selectedId?.slice(0, 8)}</DialogTitle>
            <DialogDescription>
              Payment confirmation is separate from store delivery progress.
            </DialogDescription>
          </DialogHeader>
          {selected && (
            <div className="space-y-5">
              <div className="text-sm space-y-1">
                <p>
                  {selected.contact_info?.name} · {selected.contact_info?.phone}
                </p>
                <p>
                  {Object.values(selected.shipping_address || {})
                    .filter(Boolean)
                    .join(", ")}
                </p>
                <p className="font-bold">
                  {money(selected.total_amount)} ·{" "}
                  {selected.payment_method.toUpperCase()} ·{" "}
                  {selected.payment_status}
                </p>
              </div>
              <ul className="divide-y">
                {selected.order_items
                  .filter(
                    (item) =>
                      platform || membership.storeIds.includes(item.store_id),
                  )
                  .map((item) => (
                    <li
                      className="py-3 flex justify-between gap-4"
                      key={item.id}
                    >
                      <span>
                        {item.product_name} × {item.quantity}
                      </span>
                      <span>{money(item.total_price)}</span>
                    </li>
                  ))}
              </ul>
              <h3 className="font-bold">Store fulfillments</h3>
              {!fulfillments(selected).length && (
                <p className="text-sm text-muted-foreground">
                  No fulfillment record is available. Contact platform support.
                </p>
              )}
              {fulfillments(selected).map((item) => (
                <div
                  key={item.id}
                  className="border rounded-md p-4 flex flex-wrap items-center justify-between gap-3"
                >
                  <div>
                    <p className="font-medium">
                      Store {item.store_id.slice(0, 8)}
                    </p>
                    <p className="text-sm capitalize">
                      {readable(item.status)}
                    </p>
                  </div>
                  {nextState[item.status] && (
                    <Button
                      disabled={
                        !hasPermission("orders", "edit") ||
                        update.isPending ||
                        (selected.payment_method !== "cod" &&
                          selected.payment_status !== "paid") ||
                        ["cancelled", "refunded", "failed"].includes(
                          selected.order_status,
                        )
                      }
                      onClick={() =>
                        update.mutate({
                          order: selected,
                          fulfillment: item,
                          status: nextState[item.status],
                        })
                      }
                    >
                      Mark {readable(nextState[item.status])}
                    </Button>
                  )}
                </div>
              ))}
              {platform &&
                hasPermission("payments", "approve") &&
                selected.payment_method === "cod" &&
                selected.order_status === "delivered" &&
                selected.payment_status === "pending" && (
                  <div className="space-y-2 border-t pt-4">
                    <Label htmlFor="cash-receipt">
                      Cash collection receipt reference
                    </Label>
                    <Input
                      id="cash-receipt"
                      value={receipt}
                      maxLength={120}
                      onChange={(event) => setReceipt(event.target.value)}
                    />
                    <Button
                      disabled={update.isPending || !receipt.trim()}
                      onClick={() =>
                        update.mutate({
                          order: selected,
                          receipt: receipt.trim(),
                        })
                      }
                    >
                      Record collected cash
                    </Button>
                    <p className="text-xs text-muted-foreground">
                      Requires payment approval permission.
                    </p>
                  </div>
                )}
              {platform &&
                hasPermission("orders", "edit") &&
                selected.order_status === "delivered" &&
                selected.payment_status === "paid" && (
                  <Button
                    disabled={update.isPending}
                    onClick={() =>
                      update.mutate({ order: selected, status: "completed" })
                    }
                  >
                    Complete order
                  </Button>
                )}
              {platform &&
                hasPermission("orders", "edit") &&
                ["pending_payment", "paid", "confirmed"].includes(
                  selected.order_status,
                ) && (
                  <Button
                    variant="outline"
                    disabled={
                      update.isPending || selected.payment_status === "paid"
                    }
                    onClick={() =>
                      update.mutate({ order: selected, status: "cancelled" })
                    }
                  >
                    Cancel before dispatch
                  </Button>
                )}
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
