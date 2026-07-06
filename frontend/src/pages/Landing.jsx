import { Helmet } from 'react-helmet-async';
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
    <Helmet>
      <title>SmartFood AI | Reduce Food Waste. Feed Lives.</title>
      <meta
        name="description"
        content="SmartFood AI — Intelligent Food Redistribution &amp; Hunger Prediction Platform. Connect donors, NGOs, and volunteers to eliminate food waste and fight hunger."
      />
      <link rel="canonical" href="https://smartfoodai.app/" />
    </Helmet>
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
