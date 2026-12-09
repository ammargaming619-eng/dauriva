import { Suspense } from "react";
import { PameranWorkspace } from "@/components/pameran/PameranWorkspace";

export default function PameranPage() {
  return (
    <div className="-mt-4 min-h-dvh bg-gradient-to-b from-[#D2ECE3] via-[#C6E6DC] to-[#BCE0D4] pt-4 pb-24 md:-mt-24 md:pt-24 md:pb-12">
      <Suspense
        fallback={
          <div className="mx-auto w-full max-w-[1380px] px-4 py-12 text-sm font-medium text-emerald-950/75">
            Menyiapkan Pameran Virtual 3D DAURIVA...
          </div>
        }
      >
        <PameranWorkspace />
      </Suspense>
    </div>
  );
}
