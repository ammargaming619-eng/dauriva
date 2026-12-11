import { Suspense } from "react";
import { ScanWorkspace } from "@/components/scan/ScanWorkspace";

export default function ScanPage() {
  return (
    <div className="-mt-4 min-h-dvh bg-gradient-to-b from-[#D2ECE3] via-[#C6E6DC] to-[#BCE0D4] pt-4 pb-24 md:-mt-24 md:pt-[78px] md:pb-5">
      <Suspense
        fallback={
          <div className="mx-auto w-full max-w-[1400px] px-4 py-10 text-xs font-medium text-emerald-950/70">
            Menyiapkan Pemindai Sampah Otomatis AI...
          </div>
        }
      >
        <ScanWorkspace />
      </Suspense>
    </div>
  );
}
