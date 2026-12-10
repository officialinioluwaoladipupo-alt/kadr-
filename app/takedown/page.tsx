import Link from "next/link";
import { LegalDoc } from "@/components/legal-doc";

export const metadata = { title: "Takedown" };

export default function TakedownPage() {
  return (
    <main className="min-h-dvh">
      <div className="mx-auto w-full max-w-[680px] px-5 py-8">
        <Link href="/welcome" className="text-[12px] text-kadr-faint">
          ← Kadr
        </Link>
        <div className="mt-4">
          <LegalDoc file="takedown.md" />
        </div>
      </div>
    </main>
  );
}
