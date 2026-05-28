// LandingPage.jsx - COMPLETE FIX: Clickable buttons, professional modal, no black video bars
import React, { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { motion, AnimatePresence } from "framer-motion";
import styled, { keyframes, createGlobalStyle } from "styled-components";
import {
  FiShield, FiZap, FiEye, FiCpu, FiLock, FiCloud,
  FiBell, FiTrendingUp, FiCheckCircle, FiMonitor,
  FiAlertCircle, FiClock, FiDollarSign, FiArrowRight, FiX
} from "react-icons/fi";
import RealCamera3D from "./components/RealCamera3D";

const logoImage = "/logo_eyepulse (1).png";
const detectionVideo = "/detection people.mp4";
const securityGuardVideo = "/Security_Guard_Security_3840x2160.mp4";
const heroVideo = "/1949755_Security_Camera_3840x2160.mp4";

// ======================
// ANIMATIONS
// ======================
const GlobalStyle = createGlobalStyle`
  @import url('https://fonts.googleapis.com/css2?family=Inter:opsz,wght@14..32,200;14..32,300;14..32,400;14..32,500;14..32,600;14..32,700&family=Playfair+Display:wght@400;500;600;700;800&display=swap');
  
  * {
    margin: 0;
    padding: 0;
    box-sizing: border-box;
  }
  
  body {
    font-family: 'Inter', system-ui, sans-serif;
    overflow-x: hidden;
    background: #FEFCF9;
  }
  
  ::selection {
    background: rgba(199, 168, 123, 0.3);
    color: #2E241F;
  }
  
  ::-webkit-scrollbar {
    width: 4px;
  }
  
  ::-webkit-scrollbar-track {
    background: #EDE5DB;
  }
  
  ::-webkit-scrollbar-thumb {
    background: #C7A87B;
    border-radius: 2px;
  }

  /* CRITICAL: 3D canvas should never block clicks */
  canvas {
    pointer-events: none !important;
  }
`;

const morphing = keyframes`
  0% { border-radius: 60% 40% 30% 70% / 60% 30% 70% 40%; }
  50% { border-radius: 30% 60% 70% 40% / 50% 60% 30% 60%; }
  100% { border-radius: 60% 40% 30% 70% / 60% 30% 70% 40%; }
`;

const shimmerGold = keyframes`
  0% { background-position: -200% center; }
  100% { background-position: 200% center; }
`;

// ======================
// STYLED COMPONENTS
// ======================
const PageContainer = styled.div`
  min-height: 100vh;
  background: #FEFCF9;
  position: relative;
`;

const AnimatedBackground = styled.div`
  position: fixed;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
  z-index: 0;
  overflow: hidden;
  
  &::before {
    content: '';
    position: absolute;
    top: -50%;
    left: -50%;
    width: 200%;
    height: 200%;
    background: radial-gradient(circle at 30% 40%, rgba(199,168,123,0.04) 0%, transparent 50%),
                radial-gradient(circle at 70% 60%, rgba(199,168,123,0.03) 0%, transparent 50%);
    animation: ${morphing} 20s ease-in-out infinite;
  }
`;

// Navigation
const NavBar = styled.nav`
  position: fixed;
  top: 0;
  left: 0;
  right: 0;
  z-index: 1000;
  padding: 1.2rem 5rem;
  background: ${props => props.$scrolled ? 'rgba(254, 252, 249, 0.98)' : 'rgba(254, 252, 249, 0.95)'};
  backdrop-filter: blur(12px);
  transition: all 0.4s ease;
  border-bottom: 1px solid rgba(199,168,123,0.1);

  @media (max-width: 968px) {
    padding: 1rem 1.5rem;
  }
`;

const NavContent = styled.div`
  max-width: 1400px;
  margin: 0 auto;
  display: flex;
  justify-content: space-between;
  align-items: center;
`;

const Logo = styled.div`
  display: flex;
  align-items: center;
  gap: 12px;
  cursor: pointer;

  img {
    height: 34px;
    width: auto;
  }

  span {
    font-size: 1rem;
    font-weight: 400;
    letter-spacing: 5px;
    color: #2E241F;
    font-family: 'Playfair Display', serif;
  }
`;

const NavLinks = styled.div`
  display: flex;
  gap: 3rem;
  align-items: center;

  @media (max-width: 768px) {
    display: none;
  }
`;

const NavLink = styled.a`
  color: #5E4B38;
  text-decoration: none;
  font-size: 0.75rem;
  font-weight: 400;
  letter-spacing: 2px;
  cursor: pointer;
  transition: color 0.3s;
  
  &:hover {
    color: #C7A87B;
  }
`;

const NavButtons = styled.div`
  display: flex;
  gap: 1rem;
  align-items: center;
`;

const SignInButton = styled.button`
  padding: 0.5rem 1.2rem;
  background: transparent;
  border: 1px solid rgba(46, 36, 31, 0.2);
  color: #2E241F;
  font-weight: 400;
  cursor: pointer;
  transition: all 0.3s ease;
  font-size: 0.8rem;
  letter-spacing: 1px;

  &:hover {
    border-color: #C7A87B;
    color: #C7A87B;
  }
`;

const SignUpButton = styled.button`
  padding: 0.5rem 1.2rem;
  background: #2E241F;
  border: none;
  color: #FFFFFF;
  font-weight: 500;
  cursor: pointer;
  transition: all 0.3s ease;
  font-size: 0.8rem;
  letter-spacing: 1px;

  &:hover {
    background: #C7A87B;
    transform: translateY(-2px);
  }
`;

// Hero Section
const HeroSection = styled.section`
  min-height: 100vh;
  display: flex;
  align-items: flex-start;
  position: relative;
  padding: 120px 5rem 80px;
  z-index: 10;

  @media (max-width: 968px) {
    padding: 100px 1.5rem 60px;
    flex-direction: column;
    text-align: center;
  }
`;

const HeroLeft = styled.div`
  flex: 1.2;
  position: relative;
  z-index: 20;
  padding-top: 40px;

  @media (max-width: 968px) {
    text-align: center;
    margin-bottom: 2rem;
    padding-top: 0;
  }
`;

const HeroTitle = styled.h1`
  font-size: 4.5rem;
  font-weight: 400;
  color: #2E241F;
  line-height: 1.1;
  margin-bottom: 1.5rem;
  letter-spacing: -1px;
  font-family: 'Playfair Display', serif;

  .gold-text {
    background: linear-gradient(120deg, #C7A87B, #8B6946, #C7A87B);
    background-size: 200% auto;
    -webkit-background-clip: text;
    background-clip: text;
    color: transparent;
    animation: ${shimmerGold} 4s linear infinite;
    font-weight: 600;
  }

  @media (max-width: 968px) {
    font-size: 3rem;
  }
`;

const HeroSubtitle = styled.p`
  font-size: 0.95rem;
  color: #9B8A74;
  line-height: 1.7;
  max-width: 480px;
  margin-bottom: 2rem;

  @media (max-width: 968px) {
    max-width: 100%;
  }
`;

const HeroButtons = styled.div`
  display: flex;
  gap: 1rem;
  flex-wrap: wrap;

  @media (max-width: 968px) {
    justify-content: center;
  }
`;

const PrimaryButton = styled(motion.button)`
  padding: 1rem 2rem;
  background: #2E241F;
  border: none;
  font-size: 0.85rem;
  font-weight: 500;
  color: #FFFFFF;
  cursor: pointer;
  letter-spacing: 2px;
  transition: all 0.3s ease;

  &:hover {
    background: #C7A87B;
    letter-spacing: 3px;
  }
`;

const SecondaryButton = styled(motion.button)`
  padding: 1rem 2rem;
  background: transparent;
  border: 1px solid rgba(46, 36, 31, 0.2);
  font-size: 0.85rem;
  font-weight: 500;
  color: #2E241F;
  cursor: pointer;
  letter-spacing: 2px;
  transition: all 0.3s ease;

  &:hover {
    border-color: #C7A87B;
    color: #C7A87B;
    letter-spacing: 3px;
  }
`;

const HeroRight = styled.div`
  flex: 0.8;
  position: relative;
  z-index: 2;
  display: flex;
  align-items: flex-start;
  justify-content: flex-start;
  margin-top: -60px;
  pointer-events: none;   /* Pass all clicks to the left side */
  
  @media (max-width: 968px) {
    display: none;
  }
`;

// Camera container - visual only, no interaction
const CameraContainer = styled.div`
  width: 100%;
  height: 600px;
  position: relative;
  border-radius: 0;
  background: transparent;
  margin-left: -60px;
  
  // Make the camera scale bigger
  & > div {
    transform: scale(1.5);
    transform-origin: center left;
  }
`;

// Full Width Video Section - NO GAPS
const FullWidthVideoSection = styled.section`
  position: relative;
  width: 100%;
  height: 70vh;
  overflow: hidden;
  margin-top: 3rem;
  margin-bottom: 3rem;
  
  video {
    position: absolute;
    top: 48.1%;
    left: 50%;
    transform: translate(-50%, -50%);
    min-width: 100%;
    min-height: 100%;
    width: auto;
    height: auto;
    object-fit: cover;
  }
`;

const VideoOverlay = styled.div`
  position: absolute;
  inset: 0;
  background: linear-gradient(135deg, rgba(46,36,31,0.6) 0%, rgba(46,36,31,0.3) 100%);
  display: flex;
  flex-direction: column;
  justify-content: center;
  align-items: center;
  text-align: center;
  padding: 2rem;
  z-index: 2;
  
  h2 {
    font-size: 3rem;
    font-weight: 500;
    color: white;
    font-family: 'Playfair Display', serif;
    margin-bottom: 1rem;
    
    @media (max-width: 768px) {
      font-size: 2rem;
    }
  }
  
  p {
    color: rgba(255,255,255,0.9);
    max-width: 600px;
    font-size: 1rem;
  }
`;

// Stats Bar
const StatsBar = styled.div`
  display: flex;
  justify-content: space-between;
  gap: 2rem;
  max-width: 1200px;
  margin: 3rem auto;
  padding: 2rem 3rem;
  background: rgba(254, 252, 249, 0.95);
  border: 1px solid rgba(199,168,123,0.2);
  z-index: 10;
  position: relative;

  @media (max-width: 968px) {
    flex-wrap: wrap;
    justify-content: center;
    margin: 2rem;
    padding: 1.5rem;
    gap: 1.5rem;
  }
`;

const StatItem = styled.div`
  text-align: center;
  
  .number {
    font-size: 2rem;
    font-weight: 500;
    color: #C7A87B;
    font-family: 'Playfair Display', serif;
  }
  
  .label {
    font-size: 0.65rem;
    color: #9B8A74;
    letter-spacing: 1px;
    margin-top: 0.2rem;
    text-transform: uppercase;
  }
`;

// Split Section - NO GAPS between video and text
const SplitSection = styled.section`
  display: grid;
  grid-template-columns: 1fr 1fr;
  min-height: 500px;
  margin: 0;
  width: 100%;
  
  @media (max-width: 968px) {
    grid-template-columns: 1fr;
    min-height: auto;
  }
`;

const SplitVideo = styled.div`
  position: relative;
  width: 100%;
  height: 100%;
  min-height: 500px;
  overflow: hidden;
  background: #000;
  
  video {
    position: absolute;
    top: 48.1%;
    left: 50%;
    transform: translate(-50%, -50%);
    min-width: 100%;
    min-height: 100%;
    width: auto;
    height: auto;
    object-fit: cover;
  }
`;

const SplitContent = styled.div`
  display: flex;
  flex-direction: column;
  justify-content: center;
  padding: 3rem 4rem;
  background: #FEFCF9;
  
  @media (max-width: 968px) {
    padding: 2rem;
  }
  
  .badge {
    display: inline-block;
    padding: 0.2rem 0.8rem;
    border: 1px solid rgba(199,168,123,0.3);
    color: #C7A87B;
    font-size: 0.6rem;
    letter-spacing: 2px;
    margin-bottom: 1rem;
    width: fit-content;
    background: rgba(199,168,123,0.05);
  }
  
  h3 {
    font-size: 2rem;
    font-weight: 500;
    color: #2E241F;
    font-family: 'Playfair Display', serif;
    margin-bottom: 1.5rem;
    line-height: 1.2;
    
    span { color: #C7A87B; }
    
    @media (max-width: 768px) {
      font-size: 1.5rem;
    }
  }
  
  p {
    color: #8A7A68;
    line-height: 1.7;
    margin-bottom: 1.5rem;
    font-size: 0.9rem;
  }
`;

const FeatureList = styled.ul`
  list-style: none;
  
  li {
    display: flex;
    align-items: center;
    gap: 0.8rem;
    padding: 0.6rem 0;
    color: #5E4B38;
    font-size: 0.85rem;
    border-bottom: 0.5px solid rgba(199,168,123,0.1);
    
    svg {
      color: #C7A87B;
    }
  }
`;

// Features Grid
const FeaturesSection = styled.section`
  padding: 4rem 5rem;
  background: #FCFAF8;
  z-index: 10;
  position: relative;

  @media (max-width: 768px) {
    padding: 3rem 1.5rem;
  }
`;

const FeaturesHeader = styled.div`
  text-align: center;
  margin-bottom: 3rem;
  
  .title {
    font-size: 0.7rem;
    letter-spacing: 3px;
    color: #C7A87B;
    margin-bottom: 1rem;
  }
  
  h2 {
    font-size: 2.5rem;
    font-weight: 500;
    color: #2E241F;
    font-family: 'Playfair Display', serif;
  }
  
  p {
    color: #9B8A74;
    margin-top: 1rem;
    font-size: 0.9rem;
  }
`;

const FeaturesGrid = styled.div`
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(300px, 1fr));
  gap: 2rem;
  max-width: 1400px;
  margin: 0 auto;
`;

const FeatureCard = styled(motion.div)`
  background: #FFFFFF;
  padding: 2rem;
  border: 1px solid rgba(199,168,123,0.12);
  transition: all 0.3s ease;
  
  &:hover {
    transform: translateY(-5px);
    border-color: rgba(199,168,123,0.3);
    box-shadow: 0 20px 35px -12px rgba(199,168,123,0.1);
  }
  
  .icon {
    font-size: 2rem;
    color: #C7A87B;
    margin-bottom: 1rem;
  }
  
  h3 {
    font-size: 1rem;
    font-weight: 600;
    color: #2E241F;
    margin-bottom: 0.5rem;
  }
  
  p {
    color: #9B8A74;
    font-size: 0.8rem;
    line-height: 1.6;
  }
`;

// CTA Section
const CTASection = styled.section`
  padding: 5rem;
  text-align: center;
  background: linear-gradient(135deg, #F5F0EA 0%, #EDE5DB 100%);
  position: relative;
  z-index: 10;
  
  @media (max-width: 768px) {
    padding: 3rem 1.5rem;
  }
`;

const CTATitle = styled.h2`
  font-size: 2.5rem;
  font-weight: 500;
  color: #2E241F;
  font-family: 'Playfair Display', serif;
  margin-bottom: 1rem;
  
  @media (max-width: 768px) {
    font-size: 2rem;
  }
`;

const CTAText = styled.p`
  color: #8A7A68;
  margin-bottom: 2rem;
  font-size: 0.95rem;
`;

const CTAButton = styled(motion.button)`
  padding: 1rem 2rem;
  background: #2E241F;
  border: none;
  font-size: 0.85rem;
  font-weight: 500;
  color: #FFFFFF;
  cursor: pointer;
  letter-spacing: 2px;
  transition: all 0.3s ease;

  &:hover {
    background: #C7A87B;
    letter-spacing: 3px;
  }
`;

// Footer
const Footer = styled.footer`
  padding: 4rem 5rem 2rem;
  background: #FFFFFF;
  border-top: 1px solid rgba(199,168,123,0.1);
  z-index: 10;
  position: relative;

  @media (max-width: 768px) {
    padding: 3rem 1.5rem 2rem;
  }
`;

const FooterGrid = styled.div`
  max-width: 1400px;
  margin: 0 auto;
  display: grid;
  grid-template-columns: 2fr 1fr 1fr 1fr;
  gap: 3rem;
  margin-bottom: 3rem;

  @media (max-width: 968px) {
    grid-template-columns: 1fr 1fr;
    gap: 2rem;
  }
  @media (max-width: 568px) {
    grid-template-columns: 1fr;
    text-align: center;
  }
`;

const FooterLogo = styled.div`
  display: flex;
  align-items: center;
  gap: 10px;
  margin-bottom: 1rem;
  
  img { height: 32px; }
  span { font-weight: 600; font-size: 1rem; color: #2E241F; letter-spacing: 3px; }
`;

const FooterColumn = styled.div`
  h4 {
    font-size: 0.7rem;
    letter-spacing: 2px;
    color: #C7A87B;
    margin-bottom: 1rem;
  }
  
  a {
    display: block;
    color: #9B8A74;
    text-decoration: none;
    font-size: 0.75rem;
    margin-bottom: 0.5rem;
    transition: color 0.2s;
    cursor: pointer;
    
    &:hover { color: #C7A87B; }
  }
`;

const FooterBottom = styled.div`
  text-align: center;
  padding-top: 2rem;
  border-top: 1px solid rgba(199,168,123,0.1);
  color: #B8A88A;
  font-size: 0.7rem;
  letter-spacing: 1px;
`;

// ======================
// MODAL - Professional version with perfect video fit
// ======================
const ModalOverlay = styled(motion.div)`
  position: fixed;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
  background: rgba(0, 0, 0, 0.9);
  backdrop-filter: blur(12px);
  z-index: 2000;
  display: flex;
  align-items: center;
  justify-content: center;
  cursor: pointer;
`;

const ModalContent = styled(motion.div)`
  position: relative;
  width: 85vw;
  max-width: 1300px;
  background: transparent;
  border-radius: 20px;
  overflow: hidden;
  box-shadow: 0 30px 60px rgba(0, 0, 0, 0.5);
  cursor: default;
  
  video {
    width: 100%;
    height: auto;
    display: block;
    object-fit: cover;    /* 🔥 Ensures video fills the box without black bars */
    max-height: 85vh;     /* Prevents overflow on very tall videos */
  }
`;

const CloseButton = styled(motion.button)`
  position: absolute;
  top: 20px;
  right: 20px;
  background: rgba(0, 0, 0, 0.7);
  backdrop-filter: blur(4px);
  border: 1px solid rgba(255, 255, 255, 0.2);
  color: white;
  font-size: 1.2rem;
  width: 44px;
  height: 44px;
  border-radius: 50%;
  display: flex;
  align-items: center;
  justify-content: center;
  cursor: pointer;
  transition: all 0.2s ease;
  z-index: 2001;
  font-weight: 300;
  
  &:hover {
    background: #C7A87B;
    transform: scale(1.08);
    border-color: transparent;
  }
`;

// ======================
// MAIN COMPONENT
// ======================
const LandingPage = () => {
  const navigate = useNavigate();
  const [scrolled, setScrolled] = useState(false);
  const [demoModalOpen, setDemoModalOpen] = useState(false);

  useEffect(() => {
    const handleScroll = () => setScrolled(window.scrollY > 50);
    window.addEventListener('scroll', handleScroll);
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  // ESC key to close modal
  useEffect(() => {
    const handleEsc = (e) => {
      if (e.key === 'Escape' && demoModalOpen) {
        setDemoModalOpen(false);
      }
    };
    window.addEventListener('keydown', handleEsc);
    return () => window.removeEventListener('keydown', handleEsc);
  }, [demoModalOpen]);

  // Prevent body scroll when modal is open
  useEffect(() => {
    if (demoModalOpen) {
      document.body.style.overflow = 'hidden';
    } else {
      document.body.style.overflow = '';
    }
    return () => {
      document.body.style.overflow = '';
    };
  }, [demoModalOpen]);

  const features = [
    { icon: <FiZap />, title: "Real-time Detection", desc: "Sub-100ms with 99.9% precision" },
    { icon: <FiCpu />, title: "Neural Analysis", desc: "Deep learning on millions of scenarios" },
    { icon: <FiEye />, title: "Multi-Object Tracking", desc: "Track 100+ objects simultaneously" },
    { icon: <FiLock />, title: "Quantum Encryption", desc: "Military-grade protection" },
    { icon: <FiCloud />, title: "Cloud Native", desc: "Unlimited cameras, zero downtime" },
    { icon: <FiBell />, title: "Predictive Alerts", desc: "AI anticipates before incidents" },
  ];

  return (
    <>
      <GlobalStyle />
      <PageContainer>
        <AnimatedBackground />
        
        {/* Navigation */}
        <NavBar $scrolled={scrolled}>
          <NavContent>
            <Logo onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}>
              <img src={logoImage} alt="EyePulse" />
              <span>EYEPULSE</span>
            </Logo>
            <NavLinks>
              <NavLink>INTELLIGENCE</NavLink>
              <NavLink>PLATFORM</NavLink>
              <NavLink>INSIGHTS</NavLink>
              <NavLink onClick={() => navigate('/contact')}>CONTACT</NavLink>
            </NavLinks>
            <NavButtons>
              <SignInButton onClick={() => navigate('/signin')}>SIGN IN</SignInButton>
              <SignUpButton onClick={() => navigate('/signup')}>START FREE</SignUpButton>
            </NavButtons>
          </NavContent>
        </NavBar>

        {/* Hero Section */}
        <HeroSection>
          <HeroLeft>
            <HeroTitle>
              Intelligence that<br />
              <span className="gold-text">anticipates</span> threats
            </HeroTitle>
            <HeroSubtitle>
              The world's first predictive AI security platform. 
              Not just detection — anticipation.
            </HeroSubtitle>
            <HeroButtons>
              <PrimaryButton whileHover={{ scale: 1.02 }} whileTap={{ scale: 0.98 }} onClick={() => navigate('/signup')}>
                DEPLOY AI →
              </PrimaryButton>
              <SecondaryButton whileHover={{ scale: 1.02 }} whileTap={{ scale: 0.98 }} onClick={() => setDemoModalOpen(true)}>
                WATCH DEMO
              </SecondaryButton>
            </HeroButtons>
          </HeroLeft>
          <HeroRight>
            <CameraContainer>
              <RealCamera3D cameraPositionX={0} />
            </CameraContainer>
          </HeroRight>
        </HeroSection>

        {/* Stats Bar */}
        <StatsBar>
          <StatItem><div className="number">99.9%</div><div className="label">Accuracy</div></StatItem>
          <StatItem><div className="number">&lt;100ms</div><div className="label">Response</div></StatItem>
          <StatItem><div className="number">70%</div><div className="label">Savings</div></StatItem>
          <StatItem><div className="number">24/7</div><div className="label">Monitoring</div></StatItem>
        </StatsBar>

        {/* Full Width Video */}
        <FullWidthVideoSection>
          <video src={heroVideo} autoPlay loop muted playsInline />
          <VideoOverlay>
            <h2>Always Watching. Always Learning.</h2>
            <p>Our AI never sleeps. 24/7 intelligent surveillance that adapts and evolves.</p>
          </VideoOverlay>
        </FullWidthVideoSection>

        {/* Split Section 1 - Security Guard Video */}
        <SplitSection>
          <SplitVideo>
            <video src={securityGuardVideo} autoPlay loop muted playsInline />
          </SplitVideo>
          <SplitContent>
            <div className="badge">THE PROBLEM</div>
            <h3>Human limitations <span>cost billions</span></h3>
            <p>Traditional security guards have unavoidable limitations that cost companies billions annually.</p>
            <FeatureList>
              <li><FiAlertCircle /> 45% attention drop after 30 minutes</li>
              <li><FiClock /> 30-60 second average response delay</li>
              <li><FiDollarSign /> $45k–$60k annual cost per guard</li>
            </FeatureList>
          </SplitContent>
        </SplitSection>

        {/* Features Section */}
        <FeaturesSection>
          <FeaturesHeader>
            <div className="title">CAPABILITIES</div>
            <h2>Engineered for precision</h2>
            <p>Advanced AI architecture designed for enterprise security</p>
          </FeaturesHeader>
          <FeaturesGrid>
            {features.map((feature, idx) => (
              <FeatureCard
                key={idx}
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                transition={{ delay: idx * 0.1 }}
                viewport={{ once: true }}
              >
                <div className="icon">{feature.icon}</div>
                <h3>{feature.title}</h3>
                <p>{feature.desc}</p>
              </FeatureCard>
            ))}
          </FeaturesGrid>
        </FeaturesSection>

        {/* Split Section 2 - Detection Video */}
        <SplitSection>
          <SplitContent>
            <div className="badge">EYEPULSE AI</div>
            <h3>The world's most advanced<br /><span>AI security</span> platform</h3>
            <p>Our neural architecture processes millions of frames per second, delivering intelligence that human guards simply cannot match.</p>
            <FeatureList>
              <li><FiTrendingUp /> 70% lower TCO than traditional security</li>
              <li><FiCheckCircle /> 100% vigilance, 24/7/365</li>
              <li><FiZap /> &lt;100ms real-time detection</li>
              <li><FiMonitor /> Unlimited camera streams</li>
            </FeatureList>
          </SplitContent>
          <SplitVideo>
            <video src={detectionVideo} autoPlay loop muted playsInline />
          </SplitVideo>
        </SplitSection>

        {/* CTA Section */}
        <CTASection>
          <CTATitle>Ready for predictive security?</CTATitle>
          <CTAText>
            Join the enterprises that have already evolved beyond traditional surveillance.
          </CTAText>
          <CTAButton whileHover={{ scale: 1.02 }} whileTap={{ scale: 0.98 }} onClick={() => navigate('/signup')}>
            START FREE TRIAL →
          </CTAButton>
          <div style={{ marginTop: '1.5rem', display: 'flex', justifyContent: 'center', gap: '1.5rem', fontSize: '0.7rem', color: '#9B8A74' }}>
            <span>✓ No credit card</span>
            <span>✓ 14-day trial</span>
            <span>✓ Cancel anytime</span>
          </div>
        </CTASection>

        {/* Footer */}
        <Footer>
          <FooterGrid>
            <div>
              <FooterLogo>
                <img src={logoImage} alt="EyePulse" />
                <span>EYEPULSE</span>
              </FooterLogo>
              <p style={{ color: '#9B8A74', fontSize: '0.75rem', lineHeight: '1.6', maxWidth: '250px' }}>
                Predictive AI security intelligence for the modern enterprise.
              </p>
            </div>
            <FooterColumn><h4>Platform</h4><a>Capabilities</a><a>Pricing</a><a>Security</a><a>API</a></FooterColumn>
            <FooterColumn><h4>Solutions</h4><a>Enterprise</a><a>Government</a><a>Retail</a><a>Infrastructure</a></FooterColumn>
            <FooterColumn>
              <h4>Resources</h4>
              <a>Documentation</a>
              <a>Research</a>
              <a>Blog</a>
              <a onClick={() => navigate('/contact')}>Contact</a>
            </FooterColumn>          
          </FooterGrid>
          <FooterBottom>© 2024 EYEPULSE — THE FUTURE OF SECURITY INTELLIGENCE</FooterBottom>
        </Footer>
      </PageContainer>

      {/* Professional Demo Modal with slower, elegant animation */}
      <AnimatePresence>
        {demoModalOpen && (
          <ModalOverlay
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.4, ease: "easeOut" }}
            onClick={() => setDemoModalOpen(false)}
          >
            <ModalContent
              initial={{ scale: 0.92, opacity: 0, y: 20 }}
              animate={{ scale: 1, opacity: 1, y: 0 }}
              exit={{ scale: 0.96, opacity: 0, y: 10 }}
              transition={{ 
                duration: 0.5, 
                ease: [0.25, 0.1, 0.25, 1],  // custom smooth cubic-bezier
                delay: 0.05
              }}
              onClick={(e) => e.stopPropagation()}
            >
              <CloseButton
                whileHover={{ scale: 1.08 }}
                whileTap={{ scale: 0.95 }}
                onClick={() => setDemoModalOpen(false)}
              >
                <FiX />
              </CloseButton>
              <video src={heroVideo} autoPlay loop muted playsInline />
            </ModalContent>
          </ModalOverlay>
        )}
      </AnimatePresence>
    </>
  );
};

export default LandingPage;