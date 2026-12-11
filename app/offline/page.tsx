import { Wordmark } from "@/components/ui/Wordmark";

export const metadata = { title: "Offline" };

export default function Offline() {
  return (
    <main className="mx-auto grid min-h-dvh max-w-md place-items-center px-6 text-center">
      <div>
        <Wordmark />
        <h1 className="display mt-10 text-4xl">
          You&rsquo;re <span className="italic text-gold-grad">offline</span>
        </h1>
        <p className="mt-3 text-sm leading-relaxed text-mist">
          Battles and chests need a connection so every vote counts fairly. Pages you visited recently still open.
        </p>
        {/* A full reload, not client navigation: we want to retry the network. */}
        {/* eslint-disable-next-line @next/next/no-html-link-for-pages */}
        <a href="/" className="mt-8 inline-block rounded-full border border-gold/50 px-6 py-2.5 text-sm text-gold">
          Try again
        </a>
      </div>
    </main>
  );
}
