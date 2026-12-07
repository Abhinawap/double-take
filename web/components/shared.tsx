"use client";
import Link from "next/link";
import { usePathname, useSearchParams } from "next/navigation";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import { ArrowRight, Minus, Plus } from "lucide-react";

/** The top bar: the wordmark, then the page's own nav on the right. */
export function SiteHeader({ className = "", children }: { className?: string; children: React.ReactNode }) {
  return (
    <header className={`border-b border-rule ${className}`}>
      <div className="flex items-center justify-between gap-4 px-4 sm:px-6">
        <Wordmark className="inline-flex min-h-11 items-center text-lg" />
        {children}
      </div>
    </header>
  );
}

/** Lowercase two-tone wordmark, after "dasprogramm". */
export function Wordmark({ className = "" }: { className?: string }) {
  return (
    <Link href="/" className={`tracking-tight ${className}`}>
      <span className="text-muted">double</span>take
    </Link>
  );
}

export function Md({ children, className = "" }: { children: string; className?: string }) {
  return (
    <div className={`prose prose-stone dark:prose-invert max-w-none prose-sm prose-headings:font-medium prose-table:text-xs prose-table:block prose-table:overflow-x-auto ${className}`}>
      <ReactMarkdown remarkPlugins={[remarkGfm]}>{children}</ReactMarkdown>
    </div>
  );
}

/** "Saved runs  Live" as text links; the active one is underlined in ink (orange is kept for the warning). */
export function ModeNav() {
  const params = useSearchParams();
  const pathname = usePathname();
  const live = params.get("mode") === "live";
  const href = (m: "saved" | "live") => {
    const next = new URLSearchParams(params);
    next.delete("run");
    if (m === "live") next.set("mode", "live"); else next.delete("mode");
    return `${pathname}?${next}`;
  };
  const cls = (on: boolean) =>
    `inline-flex min-h-11 items-center gap-1.5 underline-offset-[6px] decoration-2 ${on ? "underline" : "text-muted hover:text-ink"}`;
  return (
    <nav aria-label="Mode" className="flex gap-5">
      <Link href={href("saved")} aria-current={!live ? "page" : undefined} className={cls(!live)}>Saved runs</Link>
      <Link href={href("live")} aria-current={live ? "page" : undefined} className={cls(live)}>
        <span aria-hidden className={`size-1.5 rounded-full ${live ? "bg-go" : "bg-muted"}`} />Live
      </Link>
    </nav>
  );
}

/** Submit at the end of a hairline input row. */
export function AskKey({ disabled }: { disabled?: boolean }) {
  return (
    <button type="submit" disabled={disabled} aria-label="Ask"
      className="grid size-11 shrink-0 place-items-center cursor-pointer hover:bg-subtle disabled:opacity-30 disabled:cursor-not-allowed">
      <ArrowRight className="size-5" />
    </button>
  );
}

/** Hairline row that opens with + and closes with − (Das Programm's "More info +"). */
export function Row({ title, children, open = false }: { title: React.ReactNode; children: React.ReactNode; open?: boolean }) {
  return (
    <details open={open} className="group border-b border-rule">
      <summary className="flex min-h-11 cursor-pointer list-none items-center justify-between gap-4 py-2 [&::-webkit-details-marker]:hidden">
        <span>{title}</span>
        <Plus aria-hidden className="size-4 shrink-0 group-open:hidden" />
        <Minus aria-hidden className="size-4 shrink-0 hidden group-open:block" />
      </summary>
      <div className="pb-4">{children}</div>
    </details>
  );
}
