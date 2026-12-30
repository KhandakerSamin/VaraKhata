import { Skeleton } from "@/components/motion";

/**
 * Root loading state — landing-shaped skeleton: frosted header bar,
 * hero headline + actions, then a row of feature cards. Mirrors the
 * real landing rhythm so nothing jumps when the page arrives.
 */
export default function Loading() {
  return (
    <main id="main" className="min-h-screen" aria-busy="true">
      <div role="status" aria-label="Loading VaraKhata">
        {/* Header */}
        <header className="flex items-center justify-between border-b border-line/70 bg-white/75 px-5 py-3.5 backdrop-blur-md sm:px-8">
          <div className="flex items-center gap-3">
            <Skeleton className="h-10 w-10 rounded-[0.85rem]" />
            <Skeleton className="h-6 w-28" />
          </div>
          <div className="hidden items-center gap-6 md:flex">
            <Skeleton className="h-4 w-16" />
            <Skeleton className="h-4 w-20" />
            <Skeleton className="h-4 w-14" />
          </div>
          <div className="flex items-center gap-3">
            <Skeleton className="h-9 w-36 rounded-full" />
            <Skeleton className="hidden h-10 w-32 rounded-full sm:block" />
          </div>
        </header>

        {/* Hero */}
        <section className="mx-auto w-full max-w-6xl px-5 pb-16 pt-16 text-center sm:px-8 sm:pt-24">
          <Skeleton className="mx-auto h-7 w-52 rounded-full" />
          <Skeleton className="mx-auto mt-7 h-12 w-full max-w-2xl rounded-2xl sm:h-16" />
          <Skeleton className="mx-auto mt-3 h-12 w-full max-w-xl rounded-2xl sm:h-16" />
          <Skeleton className="mx-auto mt-7 h-5 w-full max-w-lg" />
          <Skeleton className="mx-auto mt-2.5 h-5 w-full max-w-md" />
          <div className="mt-9 flex items-center justify-center gap-3">
            <Skeleton className="h-12 w-44 rounded-full" />
            <Skeleton className="h-12 w-36 rounded-full" />
          </div>
          <Skeleton className="mx-auto mt-6 h-4 w-64 max-w-full" />
        </section>

        {/* Feature cards */}
        <section className="mx-auto w-full max-w-6xl px-5 pb-20 sm:px-8">
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {Array.from({ length: 6 }).map((_, i) => (
              <div key={i} className="vk-card p-6">
                <Skeleton className="h-11 w-11 rounded-2xl" />
                <Skeleton className="mt-5 h-5 w-44 max-w-full" />
                <Skeleton className="mt-3 h-4 w-full" />
                <Skeleton className="mt-2 h-4 w-11/12" />
                <Skeleton className="mt-2 h-4 w-3/5" />
              </div>
            ))}
          </div>
        </section>
      </div>
    </main>
  );
}
