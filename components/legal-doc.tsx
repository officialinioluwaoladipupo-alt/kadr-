import { readFileSync } from "node:fs";
import path from "node:path";

function toBlocks(markdown: string) {
  const lines = markdown.split("\n");
  const blocks: { type: "h1" | "h2" | "h3" | "p" | "li"; text: string }[] = [];
  for (const raw of lines) {
    const line = raw.trimEnd();
    if (!line.trim()) continue;
    if (line.startsWith("### ")) blocks.push({ type: "h3", text: line.slice(4) });
    else if (line.startsWith("## ")) blocks.push({ type: "h2", text: line.slice(3) });
    else if (line.startsWith("# ")) blocks.push({ type: "h1", text: line.slice(2) });
    else if (line.startsWith("- ")) blocks.push({ type: "li", text: line.slice(2) });
    else blocks.push({ type: "p", text: line });
  }
  return blocks;
}

function inline(text: string) {
  return text
    .replace(/\*\*(.+?)\*\*/g, "<strong>$1</strong>")
    .replace(/`(.+?)`/g, "<code>$1</code>")
    .replace(/\[(.+?)\]\((.+?)\)/g, '<a href="$2">$1</a>');
}

export function LegalDoc({ file }: { file: string }) {
  const markdown = readFileSync(
    path.join(process.cwd(), "docs", "legal", file),
    "utf8",
  );
  const blocks = toBlocks(markdown);

  return (
    <article className="space-y-3 text-[13.5px] leading-relaxed text-kadr-muted">
      {blocks.map((block, index) => {
        const html = { __html: inline(block.text) };
        if (block.type === "h1")
          return (
            <h1 key={index} className="text-h1 text-kadr-ink">
              {block.text}
            </h1>
          );
        if (block.type === "h2")
          return (
            <h2 key={index} className="pt-4 text-h3 text-kadr-ink">
              {block.text}
            </h2>
          );
        if (block.type === "h3")
          return (
            <h3 key={index} className="pt-2 text-[15px] font-medium text-kadr-ink">
              {block.text}
            </h3>
          );
        if (block.type === "li")
          return (
            <p key={index} className="pl-4 before:mr-2 before:content-['·']">
              <span dangerouslySetInnerHTML={html} />
            </p>
          );
        return <p key={index} dangerouslySetInnerHTML={html} />;
      })}
    </article>
  );
}
