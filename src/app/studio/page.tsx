import { Suspense } from "react";
import { StudioWorkspace } from "@/components/studio/StudioWorkspace";

export default function StudioPage() {
  return (
    <div className="-mt-4 min-h-dvh bg-gradient-to-b from-[#D2ECE3] via-[#C6E6DC] to-[#BCE0D4] pt-4 pb-24 md:-mt-24 md:pt-[76px] md:pb-3">
      <Suspense
        fallback={
          <div className="mx-auto w-full max-w-[1660px] px-4 py-12 text-sm font-medium text-emerald-950/75">
            Menyiapkan Studio Perakitan 3D DAURIVA...
          </div>
        }
      >
        <StudioWorkspace />
      </Suspense>
    </div>
  );
}
