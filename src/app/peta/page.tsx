import { Suspense } from "react";
import { PetaWorkspace } from "@/components/peta/PetaWorkspace";

export default function PetaPage() {
  return (
    <div className="-mt-4 min-h-dvh bg-transparent pt-4 pb-24 md:-mt-24 md:pt-24 md:pb-10">
      <Suspense
        fallback={
          <div className="mx-auto w-full max-w-[1380px] px-4 py-12 text-sm font-medium text-zinc-500">
            Memuat Peta Pengalihan Sampah Se-DIY...
          </div>
        }
      >
        <PetaWorkspace />
      </Suspense>
    </div>
  );
}
