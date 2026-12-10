import Link from "next/link";

export default function NotFound() {
  return (
    <main className="flex min-h-dvh flex-col items-center justify-center gap-4 px-6 text-center">
      <p className="text-label uppercase tracking-[0.08em] text-kadr-faint">404</p>
      <h1 className="text-h1">This page is not here.</h1>
      <p className="max-w-[36ch] text-[13.5px] text-kadr-muted">
        The Profile or Project may be private, deleted, or the link is wrong.
      </p>
      <Link href="/" className="k-btn k-btn--primary h-10 !px-5 text-[13px]">
        Back to the Feed
      </Link>
    </main>
  );
}
