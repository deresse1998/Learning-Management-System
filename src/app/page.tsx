import { MARKETS } from "@/core/platform";

const DOCS_URL =
  "https://github.com/deresse1998/Learning-Management-System/tree/main/docs";

export default function HomePage() {
  return (
    <main className="mx-auto flex w-full max-w-3xl flex-1 flex-col gap-8 px-4 py-10 sm:px-6 sm:py-16">
      <header className="flex flex-col gap-3">
        <p className="text-sm font-medium text-muted-foreground">
          Platform foundation in progress
        </p>
        <h1 className="text-3xl font-semibold tracking-tight sm:text-4xl">
          Learning Management System
        </h1>
        <p className="text-lg text-muted-foreground">
          One secure platform for every kind of learning organization. Each
          organization gets its own users, courses, records and branding.
        </p>
      </header>

      <section aria-labelledby="markets-heading" className="flex flex-col gap-4">
        <h2 id="markets-heading" className="text-xl font-semibold">
          Built for four markets
        </h2>
        <ul className="grid gap-3 sm:grid-cols-2">
          {MARKETS.map((market) => (
            <li
              key={market.id}
              className="rounded-lg border bg-card p-4 text-card-foreground"
            >
              <h3 className="font-medium">{market.name}</h3>
              <p className="mt-1 text-sm text-muted-foreground">
                {market.summary}
              </p>
            </li>
          ))}
        </ul>
      </section>

      <footer className="border-t pt-6 text-sm text-muted-foreground">
        <a
          href={DOCS_URL}
          className="font-medium text-foreground underline underline-offset-4"
        >
          Read the architecture and roadmap
        </a>
      </footer>
    </main>
  );
}
