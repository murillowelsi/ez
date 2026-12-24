import CoachSection from "@/components/CoachSection";
import FinalCallSection from "@/components/FinalCallSection";
import Footer from "@/components/Footer";
import HeroSection from "@/components/HeroSection";
import HowItWorksSection from "@/components/HowItWorksSection";
import LatestVideoSection from "@/components/LatestVideoSection";
import Navbar from "@/components/Navbar";
import PricingSection from "@/components/PricingSection";
import TestimonialsSection from "@/components/TestimonialsSection";

/**
 * Public home: who the coach is, how it works, plans, proof, one last call.
 * Only facts that already exist on the site; images live in public/images/landing.
 */
const Index = () => {
  return (
    <div className="min-h-screen flex flex-col bg-background">
      <Navbar />
      <div className="flex-1">
        <HeroSection />
        <HowItWorksSection />
        <CoachSection />
        <PricingSection />
        <TestimonialsSection />
        <LatestVideoSection />
        <FinalCallSection />
      </div>
      <Footer />
    </div>
  );
};

export default Index;
