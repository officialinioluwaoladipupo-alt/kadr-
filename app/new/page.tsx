import { Composer } from "@/components/composer";
import { getOwnerProjects } from "@/lib/data/queries";
import { requireOnboarded } from "@/lib/data/session";

export default async function NewUpdatePage() {
  const viewer = await requireOnboarded();
  const projects = await getOwnerProjects(viewer.handle);

  return (
    <main className="min-h-dvh pb-16">
      <div className="mx-auto w-full max-w-[560px] px-5 py-6">
        <div className="flex items-center justify-between">
          <h1 className="text-h1">New Update</h1>
          <span className="text-[11px] text-kadr-faint">Draft saves on this device</span>
        </div>
        <Composer
          handle={viewer.handle}
          projects={projects.map((p) => ({
            id: p.id,
            title: p.title,
            slug: p.slug,
            privacy: p.privacy,
          }))}
        />
      </div>
    </main>
  );
}
