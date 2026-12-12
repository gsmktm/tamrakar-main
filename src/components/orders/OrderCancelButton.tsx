import { useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { AlertTriangle, Loader2, XCircle, CheckCircle } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "@/components/ui/dialog";

interface OrderCancelButtonProps {
  orderId: string;
  currentStatus: string;
  onSuccess: () => void;
}

export function OrderCancelButton({
  orderId,
  currentStatus,
  onSuccess,
}: OrderCancelButtonProps) {
  const [open, setOpen] = useState(false);
  const [reason, setReason] = useState("");
  const queryClient = useQueryClient();

  const cancelMutation = useMutation({
    mutationFn: async () => {
      const { data, error } = await supabase.functions.invoke("cancel-order", {
        body: {
          order_id: orderId,
          reason: reason.trim() || "Customer requested cancellation",
        },
      });
      if (error) throw error;
      if (data?.error) throw new Error(data.error);
      return data;
    },
    onSuccess: () => {
      toast.success("Order cancelled successfully");
      setOpen(false);
      setReason("");
      onSuccess();
      queryClient.invalidateQueries({ queryKey: ["my-history"] });
    },
    onError: (error) => {
      toast.error(error instanceof Error ? error.message : "Failed to cancel order");
    },
  });

  const canCancel = ["pending", "confirmed", "processing", "pending_payment"].includes(currentStatus);

  if (!canCancel) return null;

  return (
    <>
      <Button
        variant="destructive"
        size="sm"
        className="rounded-lg h-9 px-4 gap-2"
        onClick={() => setOpen(true)}
        disabled={cancelMutation.isPending}
      >
        {cancelMutation.isPending ? (
          <Loader2 className="h-4 w-4 animate-spin" />
        ) : (
          <XCircle className="h-4 w-4" />
        )}
        Cancel Order
      </Button>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <AlertTriangle className="h-6 w-6 text-destructive mb-2" />
            <DialogTitle>Cancel Order #{orderId.slice(0, 8)}?</DialogTitle>
            <DialogDescription>
              This action cannot be undone. The order will be cancelled and any
              payment will be refunded to your original payment method.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <div>
              <label
                htmlFor="cancel-reason"
                className="block text-sm font-medium mb-2"
              >
                Reason for cancellation (optional)
              </label>
              <textarea
                id="cancel-reason"
                value={reason}
                onChange={(e) => setReason(e.target.value)}
                rows={3}
                className="w-full rounded-lg border p-3"
                placeholder="e.g., Changed my mind, found better price, delivery delay..."
              />
            </div>
            <div className="text-sm text-muted-foreground">
              Current status: <span className="font-medium capitalize">{currentStatus}</span>
            </div>
          </div>
          <DialogFooter className="flex-col gap-2 sm:flex-row">
            <Button
              variant="outline"
              className="w-full sm:w-auto"
              onClick={() => {
                setOpen(false);
                setReason("");
              }}
            >
              Keep Order
            </Button>
            <Button
              variant="destructive"
              className="w-full sm:w-auto"
              onClick={() => cancelMutation.mutate()}
              disabled={cancelMutation.isPending}
            >
              {cancelMutation.isPending ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin mr-2" />
                  Cancelling...
                </>
              ) : (
                <>
                  <CheckCircle className="h-4 w-4 mr-2" />
                  Confirm Cancellation
                </>
              )}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}