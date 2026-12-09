import { PreviewBar } from "@/app/preview/_shared/chrome";

// TEMPORARY (design-pass preview): the index. Direction B (Archive) was chosen and is live; A and C were removed.

const DIRECTIONS = [
  {
    key: "b",
    title: "B. Archive",
    body: "The folder made real. Navy pressboard folders, wider than tall, with the tab cut into their shape, a paper sheet peeking out, a label with the name and a gold Raising stamp. Opened, the dossier is a typed record on paper. The dashboard is your own dossier being edited.",
  },
];

export default function PreviewIndex() {
  return (
    <main className="mx-auto max-w-3xl px-5 pb-32 pt-16 [font-family:ui-sans-serif,system-ui,sans-serif] sm:px-8">
      <h1 className="text-2xl font-semibold tracking-tight">Design preview</h1>
      <p className="mt-3 max-w-prose leading-relaxed text-neutral-300">
        The Archive direction for the catalogue, the dossier and the dashboards. It shows the catalogue with six
        sample startups (the filters work), an open dossier, the founder dashboard and the base components. All data is
        made up. Switch night and day at the bottom of the screen.
      </p>
      <ul className="mt-10 divide-y divide-white/10 border-y border-white/10">
        {DIRECTIONS.map((d) => (
          <li key={d.key}>
            <a
              href={`/preview/${d.key}`}
              className="group block py-6 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-white"
            >
              <span className="text-lg font-medium underline decoration-white/30 underline-offset-4 group-hover:decoration-white">
                {d.title}
              </span>
              <span className="mt-2 block max-w-prose text-[15px] leading-relaxed text-neutral-300">{d.body}</span>
            </a>
          </li>
        ))}
      </ul>
      <PreviewBar current={null} />
    </main>
  );
}
