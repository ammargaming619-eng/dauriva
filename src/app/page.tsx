import dynamic from "next/dynamic";
import { HeroRouteStorySection } from "@/components/landing/HeroRouteStorySection";
import { LenisSmoothScroll } from "@/components/landing/LenisSmoothScroll";

const EcoIslandsHubSection = dynamic(() =>
  import("@/components/landing/EcoIslandsHubSection").then(
    (mod) => mod.EcoIslandsHubSection
  )
);

const FeatureDeepDiveSection = dynamic(() =>
  import("@/components/landing/FeatureDeepDiveSection").then(
    (mod) => mod.FeatureDeepDiveSection
  )
);

const ImpactBentoSection = dynamic(() =>
  import("@/components/landing/ImpactBentoSection").then(
    (mod) => mod.ImpactBentoSection
  )
);

const LandingFooter = dynamic(() =>
  import("@/components/landing/LandingFooter").then(
    (mod) => mod.LandingFooter
  )
);

export default function HomePage() {
  return (
    <div className="-mt-4 overflow-x-clip bg-white md:-mt-24">
      <LenisSmoothScroll />
      <HeroRouteStorySection />
      <EcoIslandsHubSection />
      <FeatureDeepDiveSection />
      <ImpactBentoSection />
      <LandingFooter />
    </div>
  );
}
