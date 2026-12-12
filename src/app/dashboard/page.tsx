import { DashboardWorkspace } from "@/components/dashboard/DashboardWorkspace";
import { TrashSortingGame } from "@/components/dashboard/TrashSortingGame";

export default function DashboardPage() {
  return (
    <div className="-mt-4 min-h-dvh bg-transparent pt-4 pb-24 md:-mt-24 md:pt-24 md:pb-12">
      <DashboardWorkspace />
      <div className="mx-auto mt-6 w-full max-w-[1380px] px-4 sm:px-6">
        <TrashSortingGame />
      </div>
    </div>
  );
}
