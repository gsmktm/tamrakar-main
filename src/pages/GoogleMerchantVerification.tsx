import { Header } from "@/components/layout/Header";
import { Footer } from "@/components/layout/Footer";
import { SEO } from "@/components/common/SEO";

export default function GoogleMerchantVerification() {
  return (
    <div className="min-h-screen flex flex-col bg-background">
      <SEO
        title="Google Merchant Center Verification | Tamrakar Complex"
        description="Google Merchant Center verification page for Tamrakar Complex"
        url="/google-merchant-verification"
        noindex
      />
      <Header />
      <main className="flex-1 flex items-center justify-center">
        <div className="text-center py-20">
          <h1 className="text-3xl font-bold mb-4">Google Merchant Center Verification</h1>
          <p className="text-muted-foreground mb-8">
            This page is used for Google Merchant Center domain verification.
          </p>
          <p className="text-sm text-muted-foreground">
            Verification ID: <code className="bg-muted px-2 py-1 rounded">google-site-verification=YOUR_VERIFICATION_CODE_HERE</code>
          </p>
        </div>
      </main>
      <Footer />
    </div>
  );
}