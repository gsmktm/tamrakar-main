import { useState, useEffect } from "react";
import { useSearchParams } from "react-router-dom";
import { Search, BookOpen } from "lucide-react";
import { Header } from "@/components/layout/Header";
import { Footer } from "@/components/layout/Footer";
import { PageIntro } from "@/components/marketplace/PageIntro";
import { PageState } from "@/components/marketplace/PageState";
import { SEO } from "@/components/common/SEO";
import { ArticleCard } from "@/components/articles/ArticleCard";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { useArticlesList } from "@/hooks/useArticles";

const categories = [
  "all",
  "news",
  "mobile",
  "laptop",
  "review",
  "guide",
  "comparison",
  "price",
];
export default function News() {
  const [params, setParams] = useSearchParams();
  const category = categories.includes(params.get("category") || "")
    ? params.get("category")!
    : "all";
  const search = params.get("q") || params.get("tag") || "";
  const [draft, setDraft] = useState(search);
  useEffect(() => setDraft(search), [search]);
  const page = Math.max(1, Math.floor(Number(params.get("page")) || 1));
  const {
    data = [],
    isLoading,
    isError,
    refetch,
  } = useArticlesList({ category: category === "all" ? undefined : category });
  const articles = data.filter(
    (a) =>
      !search ||
      `${a.title} ${a.excerpt || ""} ${a.category_label || ""}`
        .toLowerCase()
        .includes(search.toLowerCase()),
  );
  const pages = Math.max(1, Math.ceil(articles.length / 12));
  const currentPage = Math.min(page, pages);
  const update = (key: string, value: string) => {
    const next = new URLSearchParams(params);
    next.delete("tag");
    if (value) next.set(key, value);
    else next.delete(key);
    if (key !== "page") next.delete("page");
    setParams(next);
  };
  return (
    <div className="min-h-screen flex flex-col">
      <SEO
        title="Guides & Technology Updates"
        description="Buying advice, device launches, and technology stories from Tamrakar Complex."
        url="/stores/article"
      />
      <Header />
      <main className="flex-1">
        <PageIntro
          title="Stay curious. Stay up to date."
          eyebrow="GUIDES & UPDATES"
          description="Buying advice, device launches, and technology stories from the marketplace."
          image="/marketplace/guide-laptop.jpg"
          breadcrumbs={[{ label: "Articles" }]}
        />
        <section className="container py-8">
          <div className="flex flex-col lg:flex-row justify-between gap-4 mb-5">
            <div className="market-catalog-categories min-w-0">
              {categories.map((c) => (
                <button
                  key={c}
                  className="capitalize"
                  aria-pressed={category === c}
                  onClick={() => update("category", c === "all" ? "" : c)}
                >
                  {c === "all" ? "All articles" : c}
                </button>
              ))}
            </div>
            <form
              role="search"
              className="flex gap-2 shrink-0"
              onSubmit={(e) => {
                e.preventDefault();
                update("q", draft.trim());
              }}
            >
              <label htmlFor="article-search" className="sr-only">
                Search articles
              </label>
              <Input
                id="article-search"
                type="search"
                value={draft}
                onChange={(e) => setDraft(e.target.value)}
                placeholder="Search articles"
                className="h-11 min-w-0"
              />
              <Button type="submit" aria-label="Search articles">
                <Search size={16} />
              </Button>
            </form>
          </div>
          {!isLoading && !isError && (
            <p className="text-sm text-muted-foreground mb-5" role="status">
              {articles.length} articles{search ? ` matching “${search}”` : ""}
            </p>
          )}
          {isLoading ? (
            <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {Array.from({ length: 6 }, (_, i) => (
                <Skeleton key={i} className="h-72 rounded-lg" />
              ))}
            </div>
          ) : isError ? (
            <PageState
              error
              title="Articles are temporarily unavailable"
              description="Please try again in a moment."
            >
              <Button onClick={() => refetch()}>Try again</Button>
            </PageState>
          ) : articles.length ? (
            <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {articles
                .slice((currentPage - 1) * 12, currentPage * 12)
                .map((article) => (
                  <ArticleCard key={article.id} article={article} />
                ))}
            </div>
          ) : (
            <PageState
              icon={BookOpen}
              title="No articles found"
              description="Try a different topic or clear your search."
            >
              <Button onClick={() => setParams({})}>Show all articles</Button>
            </PageState>
          )}
          {pages > 1 && (
            <nav className="market-pagination" aria-label="Article pages">
              <Button
                variant="outline"
                disabled={currentPage <= 1}
                onClick={() => update("page", String(currentPage - 1))}
              >
                Previous
              </Button>
              <span>
                Page {currentPage} of {pages}
              </span>
              <Button
                variant="outline"
                disabled={currentPage >= pages}
                onClick={() => update("page", String(currentPage + 1))}
              >
                Next
              </Button>
            </nav>
          )}
        </section>
      </main>
      <Footer />
    </div>
  );
}
