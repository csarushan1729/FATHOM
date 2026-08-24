import { Link } from "@tanstack/react-router";
import { cn } from "@/lib/utils";

export function SiteNav({ solid = false }: { solid?: boolean }) {
  return (
    <header
      className={cn(
        "sticky top-0 z-40 flex items-center justify-between gap-4 px-5 py-4 md:px-8",
        solid ? "bg-bg" : "bg-bg/80 backdrop-blur-sm",
      )}
    >
      <Link to="/" className="flex items-center gap-2.5 text-fg">
        <KeystoneMark className="size-6" />
        <span className="font-display text-xl tracking-tight">Fathom</span>
      </Link>
      <nav className="flex items-center gap-1 text-sm">
        <Link
          to="/"
          hash="cases"
          className="hidden min-h-11 items-center px-3 text-muted transition-colors duration-150 hover:text-fg sm:flex"
        >
          Cases
        </Link>
        <Link
          to="/method"
          className="flex min-h-11 items-center px-3 text-muted transition-colors duration-150 hover:text-fg"
        >
          Method
        </Link>
        <Link
          to="/lab"
          className="ml-1 flex h-11 items-center rounded-sm bg-accent px-4 font-medium text-accent-fg transition-opacity duration-150 hover:opacity-90"
        >
          Analyze
        </Link>
      </nav>
    </header>
  );
}

export function KeystoneMark({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 32 32" className={className} aria-hidden="true">
      <rect width="32" height="32" rx="6" fill="currentColor" className="text-raised" />
      <path d="M6 22 L10 12 H14 L11 22 Z" fill="currentColor" className="text-faint" />
      <path d="M26 22 L22 12 H18 L21 22 Z" fill="currentColor" className="text-faint" />
      <path d="M12.5 11 L16 7.5 L19.5 11 L18 22 H14 Z" fill="currentColor" className="text-accent" />
    </svg>
  );
}

export function SiteFooter() {
  return (
    <footer className="border-t border-border px-5 py-8 text-sm text-muted md:px-8">
      <div className="mx-auto flex max-w-6xl flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <p>Fathom — structural analysis for plans that look finished.</p>
        <p className="font-mono text-[11px] uppercase tracking-[0.16em] text-faint">Not a chatbot</p>
      </div>
    </footer>
  );
}
