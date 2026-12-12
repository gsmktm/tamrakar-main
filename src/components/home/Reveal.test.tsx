import { render, screen, cleanup } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";
import { Reveal } from "./Reveal";
afterEach(() => { cleanup(); vi.unstubAllGlobals(); });
it("shows content with reduced motion without passing whitespace tokens to classList", () => {
  vi.stubGlobal("matchMedia", () => ({ matches: true }));
  render(<Reveal direction="scale">Device details</Reveal>);
  const element = screen.getByText("Device details");
  expect(element.classList.contains("opacity-100")).toBe(true);
  expect(element.classList.contains("scale-100")).toBe(true);
  expect(element.classList.contains("opacity-0")).toBe(false);
});
it("reveals intersecting content and releases the observer", () => {
  vi.stubGlobal("matchMedia", () => ({ matches: false }));
  const unobserve = vi.fn(), disconnect = vi.fn();
  vi.stubGlobal("IntersectionObserver", class {
    constructor(private callback: (entries: { isIntersecting: boolean }[]) => void) {}
    observe() { this.callback([{ isIntersecting: true }]); }
    unobserve = unobserve;
    disconnect = disconnect;
  });
  const result = render(<Reveal as="section">Repair details</Reveal>);
  expect(screen.getByText("Repair details").classList.contains("opacity-100")).toBe(true);
  expect(unobserve).toHaveBeenCalledOnce();
  result.unmount();
  expect(disconnect).toHaveBeenCalledOnce();
});
