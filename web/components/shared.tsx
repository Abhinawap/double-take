import Link from "next/link";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";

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
