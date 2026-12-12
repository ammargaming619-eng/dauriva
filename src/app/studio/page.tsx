import { Suspense } from "react";
import { StudioWorkspace } from "@/components/studio/StudioWorkspace";

export default function StudioPage() {
  return (
    <div className="-mt-4 min-h-dvh bg-transparent pt-4 pb-24 md:-mt-24 md:pt-[76px] md:pb-3">
      <Suspense
        fallback={
          <div className="mx-auto w-full max-w-[1660px] px-4 py-12 text-sm font-medium text-zinc-500">
            Menyiapkan Studio Perakitan 3D DAURIVA...
          </div>
        }
      >
        <StudioWorkspace />
      </Suspense>
    </div>
  );
}
