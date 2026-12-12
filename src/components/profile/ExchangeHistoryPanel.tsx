import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useAuth } from "@/hooks/useAuth";
import {
  listExchangeRequests,
  respondToExchange,
  type ExchangeRequest,
} from "@/services/exchangeService";
import { PageState } from "@/components/marketplace/PageState";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Link } from "react-router-dom";
import { toast } from "sonner";
import { formatNPR } from "@/lib/utils";

export function ExchangeHistoryPanel() {
  const { user } = useAuth();
  const cache = useQueryClient();
  const query = useQuery({
    queryKey: ["my-exchanges", user?.id],
    queryFn: () => listExchangeRequests({ userId: user!.id }),
    enabled: !!user,
  });
  const respond = useMutation({
    mutationFn: ({
      request,
      accept,
    }: {
      request: ExchangeRequest;
      accept: boolean;
    }) => respondToExchange(request, accept),
    onSuccess: () => {
      cache.invalidateQueries({ queryKey: ["my-exchanges"] });
      cache.invalidateQueries({ queryKey: ["my-history"] });
      toast.success("Your decision was saved");
    },
    onError: (error) => {
      toast.error(error.message);
      query.refetch();
    },
  });
  return (
    <div className="space-y-5">
      <div>
        <h2 className="text-2xl font-bold">Your exchange requests</h2>
        <p className="mt-2 text-muted-foreground">
          Review an inspected offer before agreeing to trade in your device.
        </p>
      </div>
      {query.isPending ? (
        <p role="status">Loading requests…</p>
      ) : query.isError ? (
        <PageState
          error
          title="Requests could not load"
          description="Please try again."
        >
          <Button onClick={() => query.refetch()}>Retry</Button>
        </PageState>
      ) : !query.data?.length ? (
        <PageState
          title="No exchanges yet"
          description="Get an indicative value for your device to start."
        >
          <Button asChild>
            <Link to="/exchange-your-phone">Start an exchange</Link>
          </Button>
        </PageState>
      ) : (
        query.data.map((request) => (
          <article className="rounded-xl border bg-card p-5" key={request.id}>
            <div className="flex flex-wrap justify-between gap-3">
              <h3 className="font-semibold">
                {String(request.old_device?.brand ?? "")}{" "}
                {String(request.old_device?.model ?? "Device")}
              </h3>
              <Badge variant="secondary" className="capitalize">
                {request.status}
              </Badge>
            </div>
            <p className="mt-3 text-sm text-muted-foreground">
              Initial estimate:{" "}
              {request.trade_in_value == null
                ? "Not available"
                : formatNPR(request.trade_in_value)}
            </p>
            {request.offered_value != null && (
              <p className="mt-2 font-bold">
                Inspected offer: {formatNPR(request.offered_value)}
              </p>
            )}
            {request.notes && (
              <p className="mt-3 whitespace-pre-wrap text-sm">
                {request.notes}
              </p>
            )}
            {request.status === "offered" && (
              <div className="mt-4">
                <p className="mb-3 text-sm">
                  Accepting confirms this offer. Arrange the device handover
                  with the store.
                </p>
                <div className="flex flex-wrap gap-3">
                  <Button
                    disabled={respond.isPending}
                    onClick={() => respond.mutate({ request, accept: true })}
                  >
                    Accept offer
                  </Button>
                  <Button
                    variant="outline"
                    disabled={respond.isPending}
                    onClick={() => respond.mutate({ request, accept: false })}
                  >
                    Decline offer
                  </Button>
                </div>
              </div>
            )}
            <p className="mt-4 text-xs text-muted-foreground">
              Reference: {request.id}
            </p>
          </article>
        ))
      )}
    </div>
  );
}
