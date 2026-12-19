import { Footer } from "@/components/layout/footer";
import { Navbar } from "@/components/layout/navbar";
import { Hero } from "@/components/landing/hero";
import { Faq } from "@/components/landing/faq";
import {
  AssistantIntro, CtaSection, ExampleReports, FeatureCards,
  HowItWorks, Intro, PlatformFeatures, PrivacySection,
} from "@/components/landing/sections";

export default function Home() {
  return (
    <>
      <Navbar />
      <main>
        <Hero />
        <Intro />
        <FeatureCards />
        <HowItWorks />
        <PlatformFeatures />
        <AssistantIntro />
        <ExampleReports />
        <PrivacySection />
        <Faq />
        <CtaSection />
      </main>
      <Footer />
    </>
  );
}
