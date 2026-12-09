import { EcoIslandsHubSection } from "@/components/landing/EcoIslandsHubSection";
import { FeatureDeepDiveSection } from "@/components/landing/FeatureDeepDiveSection";
import { HeroRouteStorySection } from "@/components/landing/HeroRouteStorySection";
import { ImpactBentoSection } from "@/components/landing/ImpactBentoSection";
import { LandingFooter } from "@/components/landing/LandingFooter";
import { LenisSmoothScroll } from "@/components/landing/LenisSmoothScroll";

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
