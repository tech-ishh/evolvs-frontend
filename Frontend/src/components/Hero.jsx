import React from 'react';
import { motion } from 'framer-motion';
import HeroHeader from './HeroHeader';
import CTAButtons from './CTAButtons';
import HeroIllustration from './HeroIllustration';
import ReviewCard from './ReviewCard';
import TrustCard from './TrustCard';
import {
  headingVariants,
  descriptionVariants,
  ctaVariants,
} from './motionVariants';
import './Hero.css';

export default function Hero() {
  return (
    <main className="page-outer" role="main">
      <section className="hero-container" aria-label="Hero section">
        {/* 0.15s Navbar inside the purple hero with mathematical center logo */}
        <HeroHeader />

        {/* Hero content with staged cubic-bezier entrance */}
        <div className="hero-content">
          <div className="hero-intro">
            <p className="hero-subtitle">
              <img src="./world.png" alt="flag" style={{ width: '27px' }} /> India's Own Platform
            </p>
            <motion.h1
              className="hero-heading"
              variants={headingVariants}
              initial={false}
              animate="visible"
            >
              Less Scrolling. More Evolving.
            </motion.h1>
          </div>

          <motion.div
            className="hero-cta"
            variants={ctaVariants}
            initial={false}
            animate="visible"
          >
            <CTAButtons />
          </motion.div>
        </div>

        {/* 0.70s - 1.5s Living Skill Network Illustration Area */}
        <div className="hero-illustration-area">
          <HeroIllustration />

          {/* Bottom verified trust cards row */}
          <div className="hero-cards-row">
            <ReviewCard />
            <p className="hero-company-name">Evolvs Growth Networking Pvt. Ltd.</p>
            <TrustCard />
          </div>
        </div>
      </section>
    </main>
  );
}
