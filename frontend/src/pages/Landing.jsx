import Navbar from '../components/common/Navbar';
import Footer from '../components/common/Footer';
import PageTransition from '../components/common/PageTransition';
import Hero from '../components/landing/Hero';
import LiveStats from '../components/landing/LiveStats';
import AboutBanner from '../components/landing/AboutBanner';
import HowItWorks from '../components/landing/HowItWorks';
import Features from '../components/landing/Features';
import Testimonials from '../components/landing/Testimonials';

const Landing = () => (
  <PageTransition>
    <Navbar />
    <main>
      <Hero />
      <LiveStats />
      <AboutBanner />
      <HowItWorks />
      <Features />
      <Testimonials />
    </main>
    <Footer />
  </PageTransition>
);

export default Landing;
