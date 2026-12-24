import LandingCanvasShell from "@/components/landing/LandingCanvasShell";

export default function SearchLoading() {
  return (
    <LandingCanvasShell>
      <div className="min-h-screen w-full pb-20">
        <div className="border-b-2 border-[#18181B]/15 bg-[#FFFDF8]">
          <div className="airmail-stripe h-2 w-full" />
          <div className="mx-auto max-w-[840px] px-4 pt-4 pb-3 sm:px-6">
            <div className="flex items-center gap-3">
              <div className="h-12 w-24 animate-pulse rounded-full bg-neutral-200/80" />
              <div className="h-12 flex-1 animate-pulse rounded-full bg-neutral-200/80" />
            </div>
            <div className="mt-4 flex gap-4">
              <div className="h-6 w-16 animate-pulse rounded bg-neutral-200/80" />
              <div className="h-6 w-28 animate-pulse rounded bg-neutral-200/70" />
              <div className="h-6 w-24 animate-pulse rounded bg-neutral-200/70" />
              <div className="h-6 w-24 animate-pulse rounded bg-neutral-200/70" />
            </div>
          </div>
        </div>

        <div className="mx-auto max-w-[840px] space-y-3.5 px-4 pt-7 sm:px-6">
          <div className="h-4 w-56 animate-pulse rounded bg-neutral-200/80" />
          {[1, 2, 3, 4].map((n) => (
            <div
              key={n}
              className="rounded-[22px] border border-[#E2DCD3] bg-white p-6 shadow-xs"
            >
              <div className="h-3.5 w-44 animate-pulse rounded bg-neutral-200/80" />
              <div className="mt-3 h-5 w-3/4 animate-pulse rounded bg-neutral-200/90" />
              <div className="mt-3 h-14 w-full animate-pulse rounded-r-xl bg-neutral-100" />
            </div>
          ))}
        </div>
      </div>
    </LandingCanvasShell>
  );
}
