import { useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Package, Loader2, RotateCcw } from "lucide-react";
import { formatNPR } from "@/lib/utils";

interface OrderItem {
  id: string;
  product_name: string;
  quantity: number;
  price: number;
  total_price: number;
}

interface ReturnRequestDialogProps {
  orderId: string;
  orderItems: OrderItem[];
  onSuccess: () => void;
}

const RETURN_REASONS = [
  { value: "damaged", label: "Damaged or defective" },
  { value: "wrong_item", label: "Wrong item received" },
  { value: "not_as_described", label: "Not as described" },
  { value: "changed_mind", label: "Changed my mind" },
  { value: "size_fit", label: "Size/fit issue" },
  { value: "late_delivery", label: "Delivered too late" },
  { value: "other", label: "Other" },
] as const;

const REFUND_METHODS = [
  { value: "original", label: "Original payment method" },
  { value: "store_credit", label: "Store credit (wallet)" },
  { value: "bank_transfer", label: "Bank transfer" },
] as const;

export function ReturnRequestDialog({
  orderId,
  orderItems,
  onSuccess,
}: ReturnRequestDialogProps) {
  const [open, setOpen] = useState(false);
  const [selectedItems, setSelectedItems] = useState<Record<string, number>>({});
  const [reason, setReason] = useState("");
  const [customReason, setCustomReason] = useState("");
  const [refundMethod, setRefundMethod] = useState("original");
  const [notes, setNotes] = useState("");
  const queryClient = useQueryClient();

  const returnMutation = useMutation({
    mutationFn: async () => {
      const items = Object.entries(selectedItems)
        .filter(([, qty]) => qty > 0)
        .map(([itemId, qty]) => ({
          order_item_id: itemId,
          quantity: qty,
        }));

      if (items.length === 0) throw new Error("Select at least one item to return");

      const { data, error } = await supabase.functions.invoke("create-return-request", {
        body: {
          order_id: orderId,
          items,
          reason: reason === "other" ? customReason : reason,
          refund_method: refundMethod,
          notes: notes.trim() || null,
        },
      });
      if (error) throw error;
      if (data?.error) throw new Error(data.error);
      return data;
    },
    onSuccess: () => {
      toast.success("Return request submitted successfully");
      setOpen(false);
      setSelectedItems({});
      setReason("");
      setCustomReason("");
      setRefundMethod("original");
      setNotes("");
      onSuccess();
      queryClient.invalidateQueries({ queryKey: ["my-history"] });
    },
    onError: (error) => {
      toast.error(error instanceof Error ? error.message : "Failed to submit return request");
    },
  });

  const totalRefund = orderItems
    .filter((item) => (selectedItems[item.id] || 0) > 0)
    .reduce((sum, item) => sum + item.price * (selectedItems[item.id] || 0), 0);

  return (
    <>
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogTrigger asChild>
          <Button variant="outline" size="sm" className="rounded-lg h-9 px-4 gap-2" disabled={returnMutation.isPending}>
            <RotateCcw className="h-4 w-4" />
            Request Return
          </Button>
        </DialogTrigger>
        <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <Package className="h-6 w-6 text-primary mb-2" />
            <DialogTitle>Request Return / Refund</DialogTitle>
            <DialogDescription>
              Select items to return and provide a reason. Returns are subject to our
              <a href="/returns-refunds" className="underline" target="_blank">
                Returns & Refunds Policy
              </a>
              .
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-6">
            {/* Item Selection */}
            <div className="space-y-3">
              <h4 className="font-medium">Select Items to Return</h4>
              {orderItems.map((item) => {
                const qty = selectedItems[item.id] || 0;
                const maxQty = item.quantity;
                return (
                  <div key={item.id} className="flex items-center justify-between p-3 rounded-lg border bg-card">
                    <div className="flex items-center gap-3 min-w-0 flex-1">
                      <div className="h-10 w-10 rounded bg-muted flex items-center justify-center">
                        <Package className="h-5 w-5 text-muted-foreground" />
                      </div>
                      <div className="min-w-0">
                        <p className="font-medium truncate">{item.product_name}</p>
                        <p className="text-sm text-muted-foreground">
                          Qty: {item.quantity} · {formatNPR(item.price)} each
                        </p>
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      <Button variant="outline" size="icon" className="h-8 w-8" onClick={() => setSelectedItems((prev) => ({ ...prev, [item.id]: Math.max(0, (prev[item.id] || 0) - 1) }))} disabled={qty <= 0 || returnMutation.isPending}>
                        <span className="text-xl">−</span>
                      </Button>
                      <span className="w-8 text-center font-medium">{qty}</span>
                      <Button variant="outline" size="icon" className="h-8 w-8" onClick={() => setSelectedItems((prev) => ({ ...prev, [item.id]: Math.min(maxQty, (prev[item.id] || 0) + 1) }))} disabled={qty >= maxQty || returnMutation.isPending}>
                        <span className="text-xl">+</span>
                      </Button>
                      <span className="text-sm text-muted-foreground w-16 text-right">{formatNPR(item.price * qty)}</span>
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Reason */}
            <div className="space-y-2">
              <Label htmlFor="return-reason">Reason for Return</Label>
              <Select value={reason} onValueChange={setReason} className="w-full">
                <SelectTrigger id="return-reason"><SelectValue placeholder="Select a reason" /></SelectTrigger>
                <SelectContent>
                  {RETURN_REASONS.map((r) => (
                    <SelectItem key={r.value} value={r.value}>{r.label}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
              {reason === "other" && (
                <Textarea placeholder="Please describe the issue..." value={customReason} onChange={(e) => setCustomReason(e.target.value)} rows={3} className="mt-2" />
              )}
            </div>

            {/* Refund Method */}
            <div className="space-y-2">
              <Label>Refund Method</Label>
              <Select value={refundMethod} onValueChange={setRefundMethod}>
                <SelectTrigger><SelectValue placeholder="Select refund method" /></SelectTrigger>
                <SelectContent>
                  {REFUND_METHODS.map((m) => (
                    <SelectItem key={m.value} value={m.value}>{m.label}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            {/* Notes */}
            <div className="space-y-2">
              <Label htmlFor="return-notes">Additional Notes (optional)</Label>
              <Textarea id="return-notes" placeholder="Any additional information, photos reference, etc." value={notes} onChange={(e) => setNotes(e.target.value)} rows={3} />
            </div>

            {/* Summary */}
            {Object.keys(selectedItems).some((k) => (selectedItems[k] || 0) > 0) && (
              <div className="p-4 bg-muted/50 rounded-lg">
                <div className="flex justify-between text-sm">
                  <span>Total Items</span>
                  <span className="font-medium">{Object.values(selectedItems).reduce((a, b) => a + b, 0)}</span>
                </div>
                <div className="flex justify-between text-lg font-bold pt-2 border-t">
                  <span>Refund Amount</span>
                  <span className="text-primary">{formatNPR(totalRefund)}</span>
                </div>
              </div>
            )}
          </div>
          <DialogFooter className="flex-col gap-2 sm:flex-row">
            <Button variant="outline" className="w-full sm:w-auto" onClick={() => setOpen(false)}>Cancel</Button>
            <Button variant="primary" className="w-full sm:w-auto" onClick={() => returnMutation.mutate()} disabled={returnMutation.isPending || !Object.values(selectedItems).some((v) => v > 0) || !reason.trim()}>
              {returnMutation.isPending ? (
                <> <Loader2 className="h-4 w-4 animate-spin mr-2" /> Submitting... </>
              ) : (
                <> <RotateCcw className="h-4 w-4 mr-2" /> Submit Return Request </>
              )}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}
