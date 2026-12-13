import Link from "next/link";
import { redirect } from "next/navigation";
import { SearchX } from "lucide-react";
import { Avatar } from "@/components/avatar";
import { BottomNav } from "@/components/bottom-nav";
import { FollowButton } from "@/components/follow-button";
import { getDirectory, getDirectoryOptions } from "@/lib/data/queries";
import { getViewer } from "@/lib/data/session";
import { ROLES } from "@/lib/lenses";

export default async function DirectoryPage({
  searchParams,
}: {
  searchParams: Promise<{
    q?: string;
    role?: string;
    city?: string;
    open?: string;
    affiliation?: string;
  }>;
}) {
  const viewer = await getViewer();
  if (viewer && !viewer.onboardedAt) redirect("/onboarding");

  const sp = await searchParams;
  const filters = {
    q: sp.q?.trim() || undefined,
    role: sp.role || undefined,
    city: sp.city || undefined,
    affiliation: sp.affiliation || undefined,
    openToWork: sp.open === "1",
  };
  const [people, options] = await Promise.all([
    getDirectory(filters),
    getDirectoryOptions(),
  ]);

  const active = [
    filters.q && { label: `“${filters.q}”`, href: buildHref(sp, { q: undefined }) },
    filters.role && { label: filters.role, href: buildHref(sp, { role: undefined }) },
    filters.city && { label: filters.city, href: buildHref(sp, { city: undefined }) },
    filters.affiliation && {
      label: filters.affiliation,
      href: buildHref(sp, { affiliation: undefined }),
    },
    filters.openToWork && {
      label: "Open to work",
      href: buildHref(sp, { open: undefined }),
    },
  ].filter(Boolean) as { label: string; href: string }[];

  return (
    <main className="min-h-dvh pb-28">
      <div className="mx-auto w-full max-w-[620px] px-5 pt-6">
        <h1 className="text-h1">Directory</h1>
        <p className="mt-1 text-[13px] text-kadr-muted">
          Find people by school, firm, city or role.
        </p>

        <form method="get" className="mt-4 flex gap-2">
          <label htmlFor="q" className="sr-only">
            Search by name or handle
          </label>
          <input
            id="q"
            name="q"
            defaultValue={filters.q}
            placeholder="Name or @handle"
            className="h-10 flex-1 rounded-pill border border-white/10 bg-white/[0.04] px-4 text-[14px] placeholder:text-kadr-faint focus:border-white/30 focus:outline-none"
          />
          <button type="submit" className="k-btn k-btn--primary h-10 !px-4 text-[13px]">
            Search
          </button>
          {filters.role && <input type="hidden" name="role" value={filters.role} />}
          {filters.city && <input type="hidden" name="city" value={filters.city} />}
          {filters.openToWork && <input type="hidden" name="open" value="1" />}
        </form>

        <div className="mt-3 flex gap-2 overflow-x-auto pb-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
          <FilterChip
            label="Open to work"
            href={buildHref(sp, { open: filters.openToWork ? undefined : "1" })}
            active={filters.openToWork}
          />
          {options.cities.map((city) => (
            <FilterChip
              key={city}
              label={city}
              href={buildHref(sp, { city: filters.city === city ? undefined : city })}
              active={filters.city === city}
            />
          ))}
          {ROLES.filter((role) => options.roles.includes(role)).map((role) => (
            <FilterChip
              key={role}
              label={role}
              href={buildHref(sp, { role: filters.role === role ? undefined : role })}
              active={filters.role === role}
            />
          ))}
        </div>

        <div className="mt-4 flex items-center justify-between">
          <p className="text-[12px] text-kadr-faint">
            {people.length} {people.length === 1 ? "person" : "people"}
          </p>
          {active.length > 0 && (
            <Link href="/directory" className="text-[12px] text-kadr-muted underline decoration-white/20 underline-offset-4">
              Clear filters
            </Link>
          )}
        </div>

        {active.length > 0 && (
          <div className="mt-2 flex flex-wrap gap-1.5">
            {active.map((chip) => (
              <Link
                key={chip.label}
                href={chip.href}
                className="rounded-pill border border-white/10 bg-white/[0.06] px-3 py-1 text-[12px] text-kadr-muted"
              >
                {chip.label} ×
              </Link>
            ))}
          </div>
        )}

        {people.length === 0 ? (
          <div className="mt-8 flex flex-col items-center gap-3 text-center">
            <SearchX size={28} strokeWidth={1.4} className="text-kadr-faint" />
            <p className="text-[14px]">No one matches these filters.</p>
            <Link href="/directory" className="k-btn h-9 !px-4 text-[13px]">
              Clear filters
            </Link>
          </div>
        ) : (
          <ul className="mt-3 divide-y divide-white/5">
            {people.map((person) => (
              <li key={person.handle} className="flex items-center gap-3 py-4">
                <Link href={`/u/${person.handle}`}>
                  <Avatar profile={person} size={44} />
                </Link>
                <div className="min-w-0 flex-1">
                  <Link
                    href={`/u/${person.handle}`}
                    className="block truncate text-[14px] font-medium hover:underline"
                  >
                    {person.name}
                  </Link>
                  <p className="truncate text-[12px] text-kadr-faint">
                    @{person.handle} · {person.role} · {person.affiliation ?? "No school or firm yet"}
                  </p>
                  <p className="text-[11.5px] text-kadr-faint">
                    {person.city ?? "No city"}
                    {person.openToWork ? " · Open to work" : ""}
                  </p>
                </div>
                {viewer?.handle !== person.handle && (
                  <FollowButton handle={person.handle} initial={false} signedIn={Boolean(viewer)} />
                )}
              </li>
            ))}
          </ul>
        )}

        {!viewer && (
          <p className="mt-6 rounded-sheet border border-white/10 bg-white/[0.03] px-4 py-3 text-[12.5px] text-kadr-muted">
            <Link href="/welcome" className="text-kadr-ink underline decoration-white/20 underline-offset-4">
              Create your Profile
            </Link>{" "}
            to follow people and see contact links.
          </p>
        )}
      </div>

      {viewer && <BottomNav handle={viewer.handle} />}
    </main>
  );
}

function buildHref(
  current: Record<string, string | undefined>,
  patch: Record<string, string | undefined>,
) {
  const params = new URLSearchParams();
  const merged = { ...current, ...patch };
  for (const [key, value] of Object.entries(merged)) {
    if (value) params.set(key, value);
  }
  const query = params.toString();
  return query ? `/directory?${query}` : "/directory";
}

function FilterChip({
  label,
  href,
  active,
}: {
  label: string;
  href: string;
  active: boolean;
}) {
  return (
    <Link
      href={href}
      className={`shrink-0 rounded-pill border px-3 py-1.5 text-[12px] ${
        active
          ? "border-transparent bg-kadr-lime/25 text-kadr-ink"
          : "border-white/10 text-kadr-muted"
      }`}
    >
      {label}
    </Link>
  );
}
