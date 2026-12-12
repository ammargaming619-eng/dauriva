import { Suspense } from "react";
import { ScanWorkspace } from "@/components/scan/ScanWorkspace";

export default function ScanPage() {
  return (
    <div className="-mt-4 min-h-dvh bg-transparent pt-4 pb-24 md:-mt-24 md:pt-[78px] md:pb-5">
      <Suspense
        fallback={
          <div className="mx-auto w-full max-w-[1660px] px-4 py-10 text-xs font-medium text-zinc-500">
            Menyiapkan Pemindai Sampah Otomatis AI...
          </div>
        }
      >
        <ScanWorkspace />
      </Suspense>
    </div>
  );
}
