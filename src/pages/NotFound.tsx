import { Link, useNavigate } from "react-router-dom";
import { Search } from "lucide-react";
import { Header } from "@/components/layout/Header";
import { Footer } from "@/components/layout/Footer";
import { PageIntro } from "@/components/marketplace/PageIntro";
import { PageState } from "@/components/marketplace/PageState";
import { Button } from "@/components/ui/button";
import { SEO } from "@/components/common/SEO";

export default function NotFound() {
  const navigate = useNavigate();
  return (
    <div className="flex min-h-screen flex-col">
      <SEO
        title="Page Not Found"
        description="Find your way back to the Tamrakar Complex marketplace."
        noindex
      />
      <Header />
      <main className="flex-1">
        <PageIntro
          title="Let’s get you back on track."
          eyebrow="PAGE NOT FOUND · 404"
          breadcrumbs={[{ label: "Page not found" }]}
        />
        <div className="container py-10">
          <PageState
            icon={Search}
            title="This page could not be found"
            description="The link may have changed or the page may no longer be available. Explore the catalog or find a local store."
          >
            <Button asChild>
              <Link to="/products">Browse products</Link>
            </Button>
            <Button asChild variant="outline">
              <Link to="/stores">Find a store</Link>
            </Button>
            <Button
              variant="ghost"
              onClick={() =>
                window.history.length > 1 ? navigate(-1) : navigate("/")
              }
            >
              Go back
            </Button>
          </PageState>
        </div>
      </main>
      <Footer />
    </div>
  );
}
