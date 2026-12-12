import { useEffect, useMemo, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { ArrowRight, Search } from "lucide-react";
import { useAuth } from "@/hooks/useAuth";
import { usePermissions } from "@/hooks/usePermissions";
import { getFilteredMenu } from "@/lib/permissions";
import {
  CommandDialog,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from "@/components/ui/command";
import { DialogDescription, DialogTitle } from "@/components/ui/dialog";

/** Search the same permitted destinations as the current panel navigation. */
export function AdminGlobalSearch({ onNavigate }: { onNavigate?: () => void }) {
  const [open, setOpen] = useState(false);
  const trigger = useRef<HTMLButtonElement>(null);
  const navigate = useNavigate();
  const { role } = useAuth();
  const {
    permissions,
    storeAdminPermissions,
    storeAdminPermissionsLoaded,
    isLoading,
    error,
  } = usePermissions();
  const groups = useMemo(
    () =>
      role
        ? getFilteredMenu(
            role,
            permissions,
            storeAdminPermissionsLoaded ? storeAdminPermissions : undefined,
          )
        : [],
    [role, permissions, storeAdminPermissions, storeAdminPermissionsLoaded],
  );
  useEffect(() => {
    const handleKey = (event: KeyboardEvent) => {
      // Desktop and mobile navigation can both exist; only the visible trigger handles the shortcut.
      if (
        event.key.toLowerCase() === "k" &&
        (event.metaKey || event.ctrlKey) &&
        trigger.current?.getClientRects().length
      ) {
        event.preventDefault();
        setOpen((value) => !value);
      }
    };
    document.addEventListener("keydown", handleKey);
    return () => document.removeEventListener("keydown", handleKey);
  }, []);
  return (
    <>
      <button
        ref={trigger}
        type="button"
        onClick={() => setOpen(true)}
        aria-haspopup="dialog"
        className="flex h-11 w-full min-w-0 items-center gap-2 rounded-lg border border-input bg-background px-3 text-sm text-muted-foreground transition-colors hover:bg-accent hover:text-accent-foreground"
      >
        <Search className="h-4 w-4 shrink-0" />
        <span className="min-w-0 flex-1 truncate text-left">Find a page…</span>
        <kbd
          aria-hidden="true"
          className="shrink-0 rounded border bg-muted px-1.5 font-mono text-[10px]"
        >
          ⌘ K
        </kbd>
      </button>
      <CommandDialog open={open} onOpenChange={setOpen}>
        <DialogTitle className="sr-only">
          Find an administration page
        </DialogTitle>
        <DialogDescription className="sr-only">
          Search the pages available to your account and press Enter to open
          one.
        </DialogDescription>
        <CommandInput
          placeholder="Search your administration pages…"
          aria-label="Search administration pages"
        />
        <CommandList>
          <CommandEmpty>
            {isLoading
              ? "Checking your access…"
              : error
                ? "Your access could not be checked. Refresh and try again."
                : "No available pages match your search."}
          </CommandEmpty>
          {!isLoading &&
            !error &&
            groups.map((group) => (
              <CommandGroup heading={group.title} key={group.title}>
                {group.items.map((item) => {
                  const Icon = item.icon;
                  return (
                    <CommandItem
                      key={item.href}
                      value={`${item.label} ${group.title}`}
                      onSelect={() => {
                        setOpen(false);
                        navigate(item.href);
                        onNavigate?.();
                      }}
                      className="gap-3"
                    >
                      <Icon className="h-4 w-4 shrink-0" />
                      <span className="flex-1">{item.label}</span>
                      <ArrowRight className="h-4 w-4" />
                    </CommandItem>
                  );
                })}
              </CommandGroup>
            ))}
        </CommandList>
      </CommandDialog>
    </>
  );
}
