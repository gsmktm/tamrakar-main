import { describe, it, expect, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import { HelmetProvider } from "react-helmet-async";
import { BrowserRouter } from "react-router-dom";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import SocialMediaManager from "@/pages/admin/SocialMediaManager";

// Regression test: "{{variable_name}}" inside JSX text used to be evaluated
// as a JS expression and crashed the page with
// "ReferenceError: variable_name is not defined".
vi.mock("@/integrations/supabase/client", () => ({
  supabase: {
    from: vi.fn(() => ({ select: vi.fn().mockReturnThis() })),
  },
}));

describe("SocialMediaManager", () => {
  it("renders without crashing and shows the template placeholder", () => {
    const queryClient = new QueryClient({
      defaultOptions: { queries: { retry: false } },
    });
    render(
      <QueryClientProvider client={queryClient}>
        <HelmetProvider>
          <BrowserRouter>
            <SocialMediaManager />
          </BrowserRouter>
        </HelmetProvider>
      </QueryClientProvider>,
    );
    expect(screen.getByText("Social Media Manager")).toBeTruthy();
    expect(
      screen.getAllByText(/Configure OAuth secrets in Supabase Dashboard/i)
        .length,
    ).toBeGreaterThan(0);
  });
});
