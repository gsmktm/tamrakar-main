import { PageIntro } from "@/components/marketplace/PageIntro";
import { useEffect, useMemo, useRef, useState } from "react";
import { useCart } from "@/contexts/CartContext";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";
import { Badge } from "@/components/ui/badge";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { useNavigate, Link } from "react-router-dom";
import { useAuth } from "@/hooks/useAuth";
import {
  usePaymentMethods,
  type CheckoutPaymentMethod,
} from "@/hooks/usePaymentMethods";
import { Header } from "@/components/layout/Header";
import { Footer } from "@/components/layout/Footer";
import { SEO } from "@/components/common/SEO";
import { getErrorMessage, parseProductPrice } from "@/lib/utils";
import {
  isValidEmail,
  isValidNepalPhone,
  normalizeEmail,
  normalizePhone,
  sanitizeText,
} from "@/lib/security";

type CreateOrderSecureResponse = {
  success?: boolean;
  error?: string;
  order?: {
    id: string;
  };
};

type CreateSessionResponse = {
  success?: boolean;
  error?: string;
  message?: string;
  mode?: "demo" | "sandbox" | "production";
  redirect_url?: string;
  payment_url?: string;
  payment_data?: Record<string, string>;
};

export default function Checkout() {
  const { cart, cartTotal, clearCart } = useCart();
  const { user } = useAuth();
  const navigate = useNavigate();
  const [loading, setLoading] = useState(false);
  const checkoutIdempotencyKey = useRef(crypto.randomUUID());
  const submitting = useRef(false);
  const [paymentMethod, setPaymentMethod] = useState<string>("cod");
  const { data: methods = [], isLoading: methodsLoading } = usePaymentMethods();
  const [formData, setFormData] = useState({
    fullName: "",
    email: "",
    phone: "",
    address: "",
    city: "",
  });

  const [submittedCheckout, setSubmittedCheckout] = useState<{
    form: typeof formData;
    cart: typeof cart;
    total: number;
    method: CheckoutPaymentMethod;
    userId: string;
  } | null>(null);
  const checkoutCart = submittedCheckout?.cart ?? cart;
  const checkoutTotal = submittedCheckout?.total ?? cartTotal;

  // Default to the first ready method (COD stays first via display_order).
  useEffect(() => {
    const firstReady = methods.find((m) => m.is_ready);
    if (
      !submittedCheckout &&
      firstReady &&
      !methods.some((m) => m.slug === paymentMethod && m.is_ready)
    ) {
      setPaymentMethod(firstReady.slug);
    }
  }, [methods, paymentMethod, submittedCheckout]);

  const selectableMethods = useMemo(
    () => methods.filter((m) => m.is_ready),
    [methods],
  );
  const comingSoonMethods = useMemo(
    () => methods.filter((m) => !m.is_ready),
    [methods],
  );
  const selectedMethod = useMemo(
    () =>
      submittedCheckout?.method ??
      selectableMethods.find((m) => m.slug === paymentMethod) ??
      null,
    [selectableMethods, paymentMethod, submittedCheckout],
  );

  if (checkoutCart.length === 0) {
    return (
      <div className="min-h-screen flex flex-col">
        <SEO
          title="Checkout"
          description="Review your cart and complete your order."
          url="/checkout"
          noindex
        />
        <Header />
        <main className="flex-1 container py-10 text-center">
          <h1 className="text-2xl font-bold mb-4">Your cart is empty</h1>
          <Button onClick={() => navigate("/buy")}>Browse Gadgets</Button>
        </main>
        <Footer />
      </div>
    );
  }

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (submittedCheckout) return;
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (submitting.current) return;
    submitting.current = true;
    setLoading(true);

    try {
      if (!selectedMethod) throw new Error("Please select a payment method.");
      if (!user) throw new Error("Please sign in before checkout.");
      if (submittedCheckout && submittedCheckout.userId !== user.id)
        throw new Error("Sign in with the account that started this order.");
      const checkoutPhone = normalizePhone(formData.phone);
      const checkoutEmail = normalizeEmail(formData.email || user.email || "");
      if (!isValidNepalPhone(checkoutPhone))
        throw new Error("Enter a valid Nepal mobile number.");
      if (checkoutEmail && !isValidEmail(checkoutEmail))
        throw new Error("Enter a valid email address.");
      const attempt = submittedCheckout ?? {
        form: { ...formData, phone: checkoutPhone, email: checkoutEmail },
        cart: cart.map((item) => ({ ...item, product: { ...item.product } })),
        total: cartTotal,
        method: selectedMethod,
        userId: user.id,
      };
      // A lost response can still mean an order exists; retries must keep its details.
      if (!submittedCheckout) setSubmittedCheckout(attempt);

      // 1. Create order + items through the secure edge function so price, stock,
      // rate limit, and commission-critical item fields are validated server-side.
      const { data, error } =
        await supabase.functions.invoke<CreateOrderSecureResponse>(
          "create-order-secure",
          {
            body: {
              payment_method: attempt.method.slug,
              shipping_address: {
                address: sanitizeText(attempt.form.address, 240),
                city: sanitizeText(attempt.form.city, 80),
              },
              contact_info: {
                name: sanitizeText(attempt.form.fullName, 120),
                phone: attempt.form.phone,
                email: attempt.form.email,
              },
              idempotency_key: checkoutIdempotencyKey.current,
              items: attempt.cart.map((item) => ({
                product_id: item.product.id,
                source_type: item.product.source_type ?? "product",
                store_product_id:
                  item.product.store_product_id ??
                  (item.product.source_type === "store_product"
                    ? item.product.id
                    : null),
                quantity: item.quantity,
                store_id: item.product.store_id ?? null,
              })),
            },
          },
        );

      if (error) throw error;
      if (!data?.success || !data.order?.id) {
        throw new Error(data?.error || "Order could not be created.");
      }

      const orderId = data.order.id;

      // 2. Handle Payment
      const { data: sessionData, error: sessionError } =
        await supabase.functions.invoke<CreateSessionResponse>(
          "create-payment-session",
          { body: { order_id: orderId, payment_method: attempt.method.slug } },
        );
      if (sessionError) throw sessionError;
      if (sessionData?.success === false || !sessionData?.success) {
        throw new Error(
          sessionData?.error || "Payment session could not be created.",
        );
      }

      if (attempt.method.slug === "cod") {
        toast.success("Order placed successfully!");
        clearCart();
        navigate(`/order-success?oid=${orderId}`);
        return;
      }

      if (sessionData.mode === "demo") {
        // Demo mode: the gateway is bypassed; the success page settles the order
        // through verify-payment (which only auto-passes while the provider is
        // in demo mode). The cart is cleared on the success page only after
        // settlement is confirmed — same invariant as the real-gateway flow.
        navigate(
          sessionData.redirect_url ?? `/order-success?oid=${orderId}&demo=1`,
          { replace: true },
        );
        return;
      }

      // Khalti-style hosted checkout: the gateway returns a payment_url to
      // redirect the customer to (GET navigation, no form POST).
      if (sessionData.redirect_url && !sessionData.payment_data) {
        window.location.href = sessionData.redirect_url;
        return;
      }

      if (sessionData.payment_url && sessionData.payment_data) {
        const form = document.createElement("form");
        form.setAttribute("method", "POST");
        form.setAttribute("action", sessionData.payment_url);

        for (const key in sessionData.payment_data) {
          const hiddenField = document.createElement("input");
          hiddenField.setAttribute("type", "hidden");
          hiddenField.setAttribute("name", key);
          hiddenField.setAttribute(
            "value",
            String(sessionData.payment_data[key]),
          );
          form.appendChild(hiddenField);
        }

        document.body.appendChild(form);
        form.submit();

        // Don't clear cart yet, wait for success
        return;
      }

      throw new Error("Payment session did not return a payable flow.");
    } catch (error: unknown) {
      toast.error(getErrorMessage(error, "Failed to place order"));
    } finally {
      submitting.current = false;
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex flex-col">
      <SEO
        title="Checkout"
        description="Review your order, enter shipping details, and complete checkout at Tamrakar Complex."
        url="/checkout"
        noindex
      />
      <Header />
      <PageIntro
        title="One step closer to your next device."
        eyebrow="CHECKOUT"
        description="Review your items and contact details. Stock and totals are validated when your order is placed."
        breadcrumbs={[{ label: "Cart", to: "/cart" }, { label: "Checkout" }]}
      />
      <main className="flex-1 container py-8 max-w-5xl">
        {submittedCheckout && (
          <p role="status" className="market-inline-notice mb-6">
            Your checkout details are saved for this attempt. Retry with the
            same items, delivery details and payment method to avoid a duplicate
            order. To make changes, first{" "}
            <Link to="/user/orders" className="underline">
              check your orders
            </Link>{" "}
            or{" "}
            <Link to="/contact-us" className="underline">
              contact support
            </Link>
            .
          </p>
        )}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
          {/* Left Column: Form */}
          <div className="space-y-6">
            <Card>
              <CardHeader>
                <CardTitle>Shipping Information</CardTitle>
              </CardHeader>
              <CardContent>
                <form id="checkout-form" onSubmit={handleSubmit}>
                  <fieldset
                    disabled={loading || !!submittedCheckout}
                    className="space-y-4"
                  >
                    <div className="grid gap-2">
                      <Label htmlFor="fullName">Full Name</Label>
                      <Input
                        id="fullName"
                        name="fullName"
                        autoComplete="name"
                        maxLength={120}
                        required
                        value={formData.fullName}
                        onChange={handleInputChange}
                        placeholder="John Doe"
                      />
                    </div>
                    {!user && (
                      <div className="grid gap-2">
                        <Label htmlFor="email">Email Address</Label>
                        <Input
                          id="email"
                          name="email"
                          type="email"
                          required
                          value={formData.email}
                          onChange={handleInputChange}
                          placeholder="john@example.com"
                        />
                      </div>
                    )}
                    <div className="grid gap-2">
                      <Label htmlFor="phone">Phone Number</Label>
                      <Input
                        id="phone"
                        name="phone"
                        type="tel"
                        autoComplete="tel"
                        required
                        value={formData.phone}
                        onChange={handleInputChange}
                        placeholder="98XXXXXXXX"
                      />
                    </div>
                    <div className="grid gap-2">
                      <Label htmlFor="address">Address</Label>
                      <Input
                        id="address"
                        name="address"
                        autoComplete="street-address"
                        maxLength={240}
                        required
                        value={formData.address}
                        onChange={handleInputChange}
                        placeholder="Street, Chowk"
                      />
                    </div>
                    <div className="grid gap-2">
                      <Label htmlFor="city">City</Label>
                      <Input
                        id="city"
                        name="city"
                        autoComplete="address-level2"
                        maxLength={80}
                        required
                        value={formData.city}
                        onChange={handleInputChange}
                        placeholder="Kathmandu"
                      />
                    </div>
                  </fieldset>
                </form>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Payment Method</CardTitle>
              </CardHeader>
              <CardContent>
                {methodsLoading ? (
                  <p className="text-sm text-muted-foreground">
                    Loading payment options…
                  </p>
                ) : (
                  <RadioGroup
                    aria-label="Payment method"
                    disabled={loading || !!submittedCheckout}
                    value={paymentMethod}
                    onValueChange={(value) => setPaymentMethod(value)}
                    className="space-y-3"
                  >
                    {selectableMethods.map((method) => (
                      <PaymentOption
                        key={method.slug}
                        method={method}
                        checked={paymentMethod === method.slug}
                      />
                    ))}
                    {comingSoonMethods.length > 0 && (
                      <div className="pt-2 space-y-2">
                        {comingSoonMethods.map((method) => (
                          <div
                            key={method.slug}
                            className="flex items-center space-x-2 border border-dashed p-3 rounded-md opacity-70"
                            aria-disabled="true"
                          >
                            <span className="h-4 w-4" aria-hidden />
                            <span className="flex-1 flex items-center gap-2 font-medium">
                              {method.icon_url ? (
                                <img
                                  src={method.icon_url}
                                  alt=""
                                  className="h-6"
                                />
                              ) : null}
                              {method.name}
                            </span>
                            <Badge variant="outline">Coming soon</Badge>
                          </div>
                        ))}
                      </div>
                    )}
                  </RadioGroup>
                )}
                {!methodsLoading && !selectableMethods.length && (
                  <p role="status" className="market-inline-notice mt-3">
                    Online checkout is temporarily unavailable.{" "}
                    <Link to="/contact-us" className="underline">
                      Contact support
                    </Link>{" "}
                    or return to your cart.
                  </p>
                )}
                {selectedMethod?.mode === "demo" && (
                  <p className="mt-3 text-xs font-medium text-amber-600">
                    Test mode: this payment method is in demo mode and will
                    complete instantly without charging a real gateway.
                  </p>
                )}
              </CardContent>
            </Card>
          </div>

          {/* Right Column: Order Summary */}
          <div>
            <Card>
              <CardHeader>
                <CardTitle>Order Summary</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="space-y-2 max-h-[300px] overflow-y-auto pr-2">
                  {checkoutCart.map((item) => (
                    <div
                      key={item.product.id}
                      className="flex justify-between text-sm"
                    >
                      <span className="line-clamp-1 flex-1 pr-2">
                        {item.quantity}x {item.product.name}
                      </span>
                      <span className="font-medium whitespace-nowrap">
                        NPR{" "}
                        {(
                          parseProductPrice(
                            item.product.price_value,
                            item.product.price,
                          ) * item.quantity
                        ).toLocaleString()}
                      </span>
                    </div>
                  ))}
                </div>
                <Separator />
                <div className="flex justify-between text-sm">
                  <span>Subtotal</span>
                  <span>NPR {checkoutTotal.toLocaleString()}</span>
                </div>
                <div className="flex justify-between text-sm">
                  <span>Delivery</span>
                  <span className="text-muted-foreground">
                    As confirmed by the seller before payment
                  </span>
                </div>
                <Separator />
                <div className="flex justify-between font-bold text-lg">
                  <span>Total</span>
                  <span>NPR {checkoutTotal.toLocaleString()}</span>
                </div>
                <div className="rounded-md bg-muted/50 p-3 text-xs text-muted-foreground space-y-1">
                  <p>
                    All prices are in Nepalese Rupees (NPR). For Cash on
                    Delivery, you pay on receipt. For online payments, you are
                    charged once your order is confirmed. Any delivery charge
                    is shown and agreed before payment.
                  </p>
                  <p>
                    Questions about billing or refunds? See our{" "}
                    <Link to="/returns-refunds" className="underline">
                      Returns &amp; Refunds
                    </Link>{" "}
                    and{" "}
                    <Link to="/shipping-delivery" className="underline">
                      Shipping &amp; Delivery
                    </Link>{" "}
                    policies, or{" "}
                    <Link to="/contact-us" className="underline">
                      contact support
                    </Link>
                    .
                  </p>
                </div>
                <Button
                  type="submit"
                  form="checkout-form"
                  className="w-full mt-4"
                  size="lg"
                  disabled={loading || methodsLoading || !selectedMethod}
                >
                  {loading
                    ? "Processing..."
                    : submittedCheckout
                      ? "Retry this order"
                      : `Place Order (NPR ${checkoutTotal.toLocaleString()})`}
                </Button>
                <p className="text-xs text-muted-foreground text-center mt-2">
                  By placing this order, you agree to our{" "}
                  <Link to="/terms-of-service" className="underline">
                    Terms of Service
                  </Link>{" "}
                  and{" "}
                  <Link to="/privacy-policy" className="underline">
                    Privacy Policy
                  </Link>
                  .
                </p>
              </CardContent>
            </Card>
          </div>
        </div>
      </main>
      <Footer />
    </div>
  );
}

function PaymentOption({
  method,
  checked,
}: {
  method: CheckoutPaymentMethod;
  checked: boolean;
}) {
  return (
    <div
      className={`flex items-center space-x-2 border p-3 rounded-md cursor-pointer hover:bg-secondary/50 ${
        checked ? "border-primary" : ""
      }`}
    >
      <RadioGroupItem value={method.slug} id={method.slug} />
      <Label
        htmlFor={method.slug}
        className="flex-1 cursor-pointer font-medium flex items-center gap-2"
      >
        {method.icon_url ? (
          <img src={method.icon_url} alt="" className="h-6" />
        ) : null}
        {method.name}
      </Label>
      {method.mode === "demo" && <Badge variant="outline">Test</Badge>}
    </div>
  );
}
