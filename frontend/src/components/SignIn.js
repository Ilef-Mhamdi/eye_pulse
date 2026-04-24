import React, { useState, useEffect } from 'react';
import styled, { keyframes } from 'styled-components';
import { useNavigate, useSearchParams, Link } from 'react-router-dom';

import logoImage from './logo_eyepulse (1).png';
// Import your custom images
import surveillanceCam from './surveillance cam.jpg';
import aiHuman from './ai human.jpg';
import aiImage from './ai.jpg';



// ======================
// ANIMATIONS
// ======================
const softReveal = keyframes`
  0% { opacity: 0; transform: translateY(20px); }
  100% { opacity: 1; transform: translateY(0); }
`;

const slideInFromRight = keyframes`
  0% { opacity: 0; transform: translateX(40px); }
  100% { opacity: 1; transform: translateX(0); }
`;

const slideInFromLeft = keyframes`
  0% { opacity: 0; transform: translateX(-40px); }
  100% { opacity: 1; transform: translateX(0); }
`;

const elegantShine = keyframes`
  0% { background-position: 200% center; }
  100% { background-position: -100% center; }
`;

const shimmerText = keyframes`
  0% { background-position: -200% center; }
  100% { background-position: 200% center; }
`;

const cardGlow = keyframes`
  0% { box-shadow: 0 8px 32px rgba(0, 0, 0, 0.08); }
  50% { box-shadow: 0 12px 48px rgba(199, 168, 123, 0.15); }
  100% { box-shadow: 0 8px 32px rgba(0, 0, 0, 0.08); }
`;

const borderPulse = keyframes`
  0% { border-color: rgba(199, 168, 123, 0.3); }
  50% { border-color: rgba(199, 168, 123, 0.8); }
  100% { border-color: rgba(199, 168, 123, 0.3); }
`;

// ======================
// STYLED COMPONENTS
// ======================
const Container = styled.div`
  display: flex;
  align-items: center;
  justify-content: center;
  min-height: 100vh;
  background: linear-gradient(135deg, #F8F5F0 0%, #EFE8DF 100%);
  font-family: 'Inter', 'Plus Jakarta Sans', system-ui, -apple-system, sans-serif;
  padding: 2rem;
  gap: 5rem;
  flex-wrap: wrap;
  position: relative;
  
  /* Decorative corner accents */
  &::before {
    content: '';
    position: absolute;
    top: 40px;
    left: 40px;
    width: 120px;
    height: 120px;
    border-top: 2px solid rgba(199, 168, 123, 0.3);
    border-left: 2px solid rgba(199, 168, 123, 0.3);
    pointer-events: none;
  }
  
  &::after {
    content: '';
    position: absolute;
    bottom: 40px;
    right: 40px;
    width: 120px;
    height: 120px;
    border-bottom: 2px solid rgba(199, 168, 123, 0.3);
    border-right: 2px solid rgba(199, 168, 123, 0.3);
    pointer-events: none;
  }
  
  @media (max-width: 1400px) {
    gap: 3rem;
    padding: 2rem;
    
    &::before, &::after {
      width: 80px;
      height: 80px;
    }
  }
  
  @media (max-width: 1100px) {
    flex-direction: column;
    gap: 2rem;
    
    &::before, &::after {
      display: none;
    }
  }
`;

// CAROUSEL CARD
const CarouselCard = styled.div`
  width: 800px;
  height: 760px;
  background: linear-gradient(135deg, #FFFFFF 0%, #FEFCF9 100%);
  border-radius: 2rem;
  box-shadow: 0 30px 60px -20px rgba(0, 0, 0, 0.15), 0 0 0 1px rgba(199, 168, 123, 0.1);
  overflow: hidden;
  position: relative;
  animation: ${slideInFromLeft} 0.7s cubic-bezier(0.2, 0.9, 0.4, 1.1), ${cardGlow} 6s ease-in-out infinite;
  transition: all 0.4s cubic-bezier(0.2, 0.9, 0.4, 1.1);
  
  &::after {
    content: '';
    position: absolute;
    inset: 12px;
    border-radius: 1.5rem;
    border: 1px solid rgba(199, 168, 123, 0);
    pointer-events: none;
    transition: all 0.4s ease;
  }
  
  &:hover {
    transform: translateY(-8px);
    box-shadow: 0 40px 70px -25px rgba(0, 0, 0, 0.2), 0 0 0 1px rgba(199, 168, 123, 0.2);
    
    &::after {
      border-color: rgba(199, 168, 123, 0.4);
      inset: 10px;
    }
  }
  
  @media (max-width: 1400px) {
    width: 650px;
    height: 670px;
  }
  
  @media (max-width: 1100px) {
    width: 100%;
    max-width: 600px;
    height: 550px;
  }
  
  @media (max-width: 580px) {
    height: 480px;
  }
`;

const CarouselContainer = styled.div`
  position: relative;
  width: 100%;
  height: 100%;
  overflow: hidden;
`;

const Slide = styled.div`
  position: absolute;
  top: 0;
  left: 0;
  width: 100%;
  height: 100%;
  opacity: ${props => (props.active ? 1 : 0)};
  transition: opacity 1.2s cubic-bezier(0.4, 0, 0.2, 1);
  
  &::before {
    content: '';
    position: absolute;
    top: 0;
    left: 0;
    width: 100%;
    height: 100%;
    background: linear-gradient(
      135deg,
      rgba(0, 0, 0, 0.25) 0%,
      rgba(0, 0, 0, 0.1) 40%,
      rgba(0, 0, 0, 0.3) 100%
    );
    z-index: 2;
    pointer-events: none;
  }
  
  img {
    width: 100%;
    height: 100%;
    object-fit: cover;
    transition: transform 8s ease-out, filter 0.8s ease;
    /* REDUCED BLUR - changed from 12px to 3px for subtle effect */
    filter: blur(3px) brightness(0.85) contrast(1.05);
    transform: scale(1.05);
  }
  
  ${props => props.active && `
    img {
      transform: scale(1.02);
      /* EVEN LESS BLUR when active - changed from 8px to 2px */
      filter: blur(2px) brightness(0.9) contrast(1.02);
    }
  `}
`;

// Glassmorphism blur overlay with reduced blur
const BlurGradientOverlay = styled.div`
  position: absolute;
  top: 0;
  left: 0;
  width: 100%;
  height: 100%;
  z-index: 3;
  pointer-events: none;
  background: radial-gradient(
    circle at 50% 50%,
    transparent 20%,
    rgba(248, 245, 240, 0.15) 50%,
    rgba(248, 245, 240, 0.08) 80%,
    transparent 100%
  );
  /* REDUCED BLUR - changed from 4px to 1px */
  backdrop-filter: blur(1px);
  mask: radial-gradient(
    circle at 50% 50%,
    transparent 0%,
    transparent 15%,
    black 30%,
    black 70%,
    transparent 85%,
    transparent 100%
  );
  -webkit-mask: radial-gradient(
    circle at 50% 50%,
    transparent 0%,
    transparent 15%,
    black 30%,
    black 70%,
    transparent 85%,
    transparent 100%
  );
`;

// Decorative corner ornaments for carousel
const CornerOrnament = styled.div`
  position: absolute;
  width: 40px;
  height: 40px;
  z-index: 5;
  pointer-events: none;
  
  &::before, &::after {
    content: '';
    position: absolute;
    background: linear-gradient(135deg, #C7A87B, #E8DCC8);
  }
  
  &.top-left {
    top: 20px;
    left: 20px;
    
    &::before {
      top: 0;
      left: 0;
      width: 2px;
      height: 30px;
    }
    
    &::after {
      top: 0;
      left: 0;
      width: 30px;
      height: 2px;
    }
  }
  
  &.bottom-right {
    bottom: 20px;
    right: 20px;
    
    &::before {
      bottom: 0;
      right: 0;
      width: 2px;
      height: 30px;
    }
    
    &::after {
      bottom: 0;
      right: 0;
      width: 30px;
      height: 2px;
    }
  }
`;

const OverlayText = styled.div`
  position: absolute;
  bottom: 0;
  left: 0;
  right: 0;
  padding: 2.8rem 2.5rem;
  background: linear-gradient(
    to top,
    rgba(0, 0, 0, 0.8) 0%,
    rgba(0, 0, 0, 0.35) 60%,
    rgba(0, 0, 0, 0) 100%
  );
  z-index: 10;
  animation: ${softReveal} 0.6s ease;
  backdrop-filter: blur(1px);
`;

const MainQuote = styled.h2`
  font-size: 2.2rem;
  font-weight: 600;
  color: #FFFFFF;
  margin: 0 0 0.6rem 0;
  letter-spacing: -0.02em;
  line-height: 1.3;
  text-shadow: 0 2px 10px rgba(0, 0, 0, 0.3);
  
  span {
    background: linear-gradient(120deg, #F5EAD8, #E8DCC8, #D9C6B0, #E8DCC8);
    background-size: 300% auto;
    -webkit-background-clip: text;
    background-clip: text;
    color: transparent;
    animation: ${shimmerText} 8s linear infinite;
  }
  
  @media (max-width: 580px) {
    font-size: 1.6rem;
  }
`;

const SubQuote = styled.p`
  font-size: 1rem;
  color: rgba(255, 255, 255, 0.85);
  line-height: 1.5;
  font-weight: 400;
  margin: 0;
  letter-spacing: 0.3px;
  
  @media (max-width: 580px) {
    font-size: 0.85rem;
  }
`;

const CarouselDots = styled.div`
  position: absolute;
  bottom: 1.8rem;
  right: 2rem;
  display: flex;
  gap: 0.8rem;
  z-index: 15;
`;

const Dot = styled.button`
  width: 8px;
  height: 8px;
  border-radius: 50%;
  background: ${props => (props.active ? '#E8DCC8' : 'rgba(255, 255, 255, 0.4)')};
  border: none;
  cursor: pointer;
  transition: all 0.3s ease;
  padding: 0;
  
  &:hover {
    background: '#E8DCC8';
    transform: scale(1.3);
  }
`;

// SIGN IN CARD - Updated with logo + text
const SignInCard = styled.div`
  width: 520px;
  background: linear-gradient(135deg, #FFFFFF 0%, #FEFCF9 100%);
  border-radius: 2rem;
  box-shadow: 0 30px 60px -20px rgba(0, 0, 0, 0.12), 0 0 0 1px rgba(199, 168, 123, 0.08);
  padding: 3rem 2.5rem;
  transition: all 0.4s cubic-bezier(0.2, 0.9, 0.4, 1.1);
  animation: ${slideInFromRight} 0.7s cubic-bezier(0.2, 0.9, 0.4, 1.1);
  position: relative;
  
  /* Gold accent line at top */
  &::before {
    content: '';
    position: absolute;
    top: 0;
    left: 10%;
    width: 80%;
    height: 3px;
    background: linear-gradient(90deg, transparent, #C7A87B, #E8DCC8, #C7A87B, transparent);
    border-radius: 3px;
  }
  
  &:hover {
    transform: translateY(-5px);
    box-shadow: 0 40px 70px -25px rgba(0, 0, 0, 0.18), 0 0 0 1px rgba(199, 168, 123, 0.15);
  }
  
  @media (max-width: 1400px) {
    width: 480px;
    padding: 2.5rem 2.2rem;
  }
  
  @media (max-width: 1100px) {
    width: 100%;
    max-width: 600px;
    padding: 2.2rem 2rem;
  }
  
  @media (max-width: 580px) {
    padding: 2rem 1.5rem;
  }
`;

const LogoSection = styled.div`
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  margin-bottom: 1.5rem;
  position: relative;
  
  /* Subtle glow behind logo */
  &::after {
    content: '';
    position: absolute;
    width: 90px;
    height: 90px;
    background: radial-gradient(circle, rgba(199, 168, 123, 0.1) 0%, transparent 70%);
    border-radius: 50%;
    top: 50%;
    left: 50%;
    transform: translate(-50%, -50%);
    z-index: -1;
  }
`;

const LogoImage = styled.img`
  height: 80px;
  width: auto;
  object-fit: contain;
  filter: drop-shadow(0 2px 4px rgba(0, 0, 0, 0.05));
  margin-bottom: 0.8rem;
`;

const AppName = styled.h3`
  font-size: 1.2rem;
  font-weight: 500;
  background: linear-gradient(135deg, #3C2A1F 0%, #B28B5E 100%);
  -webkit-background-clip: text;
  background-clip: text;
  color: transparent;
  margin: 0;
  letter-spacing: 0.5px;
  font-family: 'Inter', sans-serif;
`;

const TitleWrapper = styled.div`
  text-align: center;
  margin-bottom: 2rem;
`;

const MainTitle = styled.h2`
  font-size: 2rem;
  font-weight: 500;
  color: #2E241F;
  margin: 0 0 0.5rem 0;
  letter-spacing: -0.3px;
`;

const Divider = styled.div`
  width: 60px;
  height: 2px;
  background: linear-gradient(90deg, #E4D5C0, #C7A87B, #E4D5C0);
  margin: 0.75rem auto 0;
  border-radius: 2px;
  animation: ${borderPulse} 3s ease-in-out infinite;
`;

const InputGroup = styled.div`
  margin-bottom: 1.5rem;
`;

const Label = styled.label`
  display: block;
  font-size: 0.85rem;
  font-weight: 500;
  color: #5E4B38;
  margin-bottom: 0.6rem;
  letter-spacing: 0.3px;
  text-transform: uppercase;
  font-size: 0.7rem;
`;

const StyledInput = styled.input`
  width: 100%;
  padding: 1rem 1.2rem;
  font-size: 0.95rem;
  border: 1.5px solid #EAE3D9;
  border-radius: 1rem;
  background: #FEFCF9;
  transition: all 0.3s ease;
  color: #2E241F;
  font-weight: 450;
  box-sizing: border-box;
  
  &:focus {
    outline: none;
    border-color: #C7A87B;
    box-shadow: 0 0 0 4px rgba(199, 168, 123, 0.1);
    background: #FFFFFF;
  }
  
  &::placeholder {
    color: #D0C0AA;
    font-weight: 400;
  }
`;

const ForgotLink = styled.button`
  background: none;
  border: none;
  display: block;
  text-align: right;
  font-size: 0.75rem;
  color: #B48C5C;
  margin-top: 0.6rem;
  cursor: pointer;
  transition: all 0.2s;
  font-weight: 500;
  
  &:hover {
    color: #8B6946;
    text-decoration: underline;
  }
`;

const SignInButton = styled.button`
  width: 100%;
  padding: 1rem;
  background: linear-gradient(105deg, #E8DBC8 0%, #D9C6B0 100%);
  border: none;
  border-radius: 1.2rem;
  font-size: 1rem;
  font-weight: 600;
  color: #3E2C1F;
  cursor: pointer;
  transition: all 0.3s ease;
  margin-top: 0.8rem;
  margin-bottom: 1rem;
  position: relative;
  overflow: hidden;
  
  &::after {
    content: '';
    position: absolute;
    top: 0;
    left: 0;
    width: 100%;
    height: 100%;
    background: linear-gradient(110deg, transparent 30%, rgba(255,250,240,0.6) 50%, transparent 70%);
    background-size: 200% 100%;
    animation: ${elegantShine} 4s infinite linear;
    pointer-events: none;
  }
  
  &:hover {
    transform: translateY(-2px);
    background: linear-gradient(105deg, #E3D1BE 0%, #D2BCA0 100%);
    box-shadow: 0 12px 28px -12px rgba(90, 60, 30, 0.25);
  }
  
  &:active {
    transform: translateY(1px);
  }
`;

const MessageBanner = styled.div`
  padding: 0.9rem 1rem;
  border-radius: 1rem;
  margin-bottom: 1.5rem;
  text-align: center;
  font-size: 0.85rem;
  font-weight: 500;
  background: ${({ type }) => (type === 'success' ? '#F0F0E8' : '#FEF2E6')};
  color: ${({ type }) => (type === 'success' ? '#4A6741' : '#B76E3E')};
  border-left: 3px solid ${({ type }) => (type === 'success' ? '#8DAA7A' : '#D69E6A')};
`;


const FooterSection = styled.div`
  text-align: center;
  margin-top: 1.5rem;
  padding-top: 1.5rem;
  border-top: 1px solid #EAE3D9;
`;

const SignUpLink = styled(Link)`
  color: #C7A87B;
  text-decoration: none;
  font-weight: 600;
  font-size: 0.9rem;
  transition: all 0.2s;
  
  &:hover {
    color: #B28B5E;
    text-decoration: underline;
  }
`;


const FooterText = styled.p`
  text-align: center;
  font-size: 0.7rem;
  color: #A89B88;
  margin-top: 1.8rem;
  letter-spacing: 0.3px;
  text-transform: uppercase;
`;

// Modal Styles
const ModalOverlay = styled.div`
  position: fixed;
  top: 0;
  left: 0;
  width: 100%;
  height: 100%;
  background-color: rgba(30, 25, 22, 0.7);
  backdrop-filter: blur(8px);
  display: flex;
  justify-content: center;
  align-items: center;
  z-index: 1000;
  animation: ${softReveal} 0.2s ease;
`;

const ModalCard = styled.div`
  background: linear-gradient(135deg, #FFFFFF 0%, #FEFCF9 100%);
  border-radius: 1.8rem;
  max-width: 420px;
  width: 90%;
  padding: 2rem;
  box-shadow: 0 30px 60px rgba(0, 0, 0, 0.2);
  animation: ${slideInFromLeft} 0.3s ease;
  position: relative;
  
  &::before {
    content: '';
    position: absolute;
    top: 0;
    left: 10%;
    width: 80%;
    height: 2px;
    background: linear-gradient(90deg, transparent, #C7A87B, #E8DCC8, #C7A87B, transparent);
  }
`;

const ModalTitle = styled.h3`
  font-size: 1.5rem;
  font-weight: 500;
  color: #2E241F;
  text-align: center;
  margin-bottom: 1.2rem;
`;

const ModalInput = styled.input`
  width: 100%;
  padding: 0.9rem 1.2rem;
  border: 1.5px solid #E9DFD2;
  border-radius: 1rem;
  font-size: 0.9rem;
  margin-bottom: 1.2rem;
  background: #FEFCF9;
  box-sizing: border-box;
  
  &:focus {
    outline: none;
    border-color: #C7A87B;
    box-shadow: 0 0 0 3px rgba(199, 168, 123, 0.1);
  }
`;

const ModalButton = styled.button`
  width: 100%;
  padding: 0.85rem;
  background: linear-gradient(105deg, #E8DBC8 0%, #D9C6B0 100%);
  border: none;
  border-radius: 1rem;
  font-weight: 600;
  color: #4E3A28;
  cursor: pointer;
  margin-bottom: 0.7rem;
  transition: all 0.2s;
  
  &:hover {
    background: linear-gradient(105deg, #E3D1BE 0%, #D2BCA0 100%);
    transform: translateY(-1px);
  }
`;

const CancelButton = styled(ModalButton)`
  background: #F5F2ED;
  color: #8B765C;
  
  &:hover {
    background: #EDE7DF;
    transform: translateY(-1px);
  }
`;

// ======================
// CAROUSEL DATA
// ======================
const carouselItems = [
  {
    image: surveillanceCam,
    quote: "Surveillance Intelligence",
    subtext: "Advanced camera monitoring with AI precision"
  },
  {
    image: aiHuman,
    quote: "Human-AI Synergy",
    subtext: "Seamless integration of artificial intelligence"
  },
  {
    image: aiImage,
    quote: "Cognitive Vision",
    subtext: "Real-time anomaly detection & analysis"
  }
];

// ======================
// MAIN COMPONENT
// ======================
const SignIn = () => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [searchParams] = useSearchParams();
  const [activationMessage, setActivationMessage] = useState(null);
  const [activationStatus, setActivationStatus] = useState(null);
  const [showResetModal, setShowResetModal] = useState(false);
  const [resetEmail, setResetEmail] = useState('');
  const [resetMessage, setResetMessage] = useState(null);
  const [currentSlide, setCurrentSlide] = useState(0);
  const navigate = useNavigate();

  // Auto-rotate carousel
  useEffect(() => {
    const interval = setInterval(() => {
      setCurrentSlide((prev) => (prev + 1) % carouselItems.length);
    }, 6000);
    return () => clearInterval(interval);
  }, []);

  // Activation handling
  useEffect(() => {
    const status = searchParams.get('activation');
    if (status) {
      setActivationStatus(status);
      window.history.replaceState({}, '', window.location.pathname);
    }
  }, [searchParams]);

  useEffect(() => {
    if (activationStatus === 'success') {
      setActivationMessage({
        text: 'Your account has been activated. You can now sign in.',
        type: 'success'
      });
    } else if (activationStatus === 'invalid') {
      setActivationMessage({
        text: 'Activation link invalid or expired.',
        type: 'error'
      });
    } else if (activationStatus === 'error') {
      setActivationMessage({
        text: 'Activation error. Please try again.',
        type: 'error'
      });
    }
  }, [activationStatus]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      const response = await fetch('http://localhost:5001/api/users/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password }),
      });

      const data = await response.json();

      if (!response.ok) throw new Error(data.message || 'Authentication failed');

      localStorage.setItem('authToken', data.token);
      navigate('/processing');
    } catch (error) {
      setActivationMessage({
        text: error.message || 'Sign in failed. Check your credentials.',
        type: 'error'
      });
    }
  };

  const handleResetPassword = async (e) => {
    e.preventDefault();
    try {
      const response = await fetch('http://localhost:5001/api/users/forgot-password', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: resetEmail }),
      });

      const data = await response.json();

      if (!response.ok) throw new Error(data.message || 'Failed to send reset email');

      setResetMessage({
        text: data.message || 'Reset link sent to your email.',
        type: 'success'
      });
      setTimeout(() => {
        setShowResetModal(false);
        setResetMessage(null);
      }, 3000);
    } catch (error) {
      setResetMessage({
        text: error.message || 'Error sending reset request.',
        type: 'error'
      });
    }
  };

  return (
    <Container>
      {/* CAROUSEL CARD - With custom images and reduced blur */}
      <CarouselCard>
        <CarouselContainer>
          {carouselItems.map((item, index) => (
            <Slide key={index} active={currentSlide === index}>
              <img src={item.image} alt={item.quote} />
            </Slide>
          ))}
          
          {/* Luxurious blur gradient overlay with reduced blur */}
          <BlurGradientOverlay />
          
          {/* Decorative corner ornaments */}
          <CornerOrnament className="top-left" />
          <CornerOrnament className="bottom-right" />
          
          <OverlayText>
            <MainQuote>
              {carouselItems[currentSlide].quote}
              {carouselItems[currentSlide].quote === "Surveillance Intelligence" && <span> ✦</span>}
            </MainQuote>
            <SubQuote>{carouselItems[currentSlide].subtext}</SubQuote>
          </OverlayText>
          
          <CarouselDots>
            {carouselItems.map((_, idx) => (
              <Dot
                key={idx}
                active={currentSlide === idx}
                onClick={() => setCurrentSlide(idx)}
              />
            ))}
          </CarouselDots>
        </CarouselContainer>
      </CarouselCard>

      {/* SIGN IN CARD - With logo and EyePulse name */}
      <SignInCard>
        <LogoSection>
          <LogoImage src={logoImage} alt="EyePulse Logo" />
          <AppName>EyePulse</AppName>
        </LogoSection>

        <TitleWrapper>
          <MainTitle>Welcome Back</MainTitle>
          <Divider />
        </TitleWrapper>

        {activationMessage && (
          <MessageBanner type={activationMessage.type}>
            {activationMessage.text}
          </MessageBanner>
        )}

        <form onSubmit={handleSubmit}>
          <InputGroup>
            <Label>Email Address</Label>
            <StyledInput
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="hello@eyepulse.com"
              required
            />
          </InputGroup>

          <InputGroup>
            <Label>Password</Label>
            <StyledInput
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="··········"
              required
            />
            <ForgotLink type="button" onClick={() => setShowResetModal(true)}>
              Forgot password?
            </ForgotLink>
          </InputGroup>

          <SignInButton type="submit">Access Dashboard</SignInButton>

          <FooterSection>
            <SignUpLink to="/signup">
              Don't have an account? Create one
            </SignUpLink>
          </FooterSection>
        </form>


        
        <FooterText>
          Secure • Intelligent • Real-time
        </FooterText>
      </SignInCard>

      {/* RESET PASSWORD MODAL */}
      {showResetModal && (
        <ModalOverlay onClick={() => setShowResetModal(false)}>
          <ModalCard onClick={(e) => e.stopPropagation()}>
            <ModalTitle>Reset Password</ModalTitle>
            {resetMessage && (
              <MessageBanner type={resetMessage.type} style={{ marginBottom: '1rem' }}>
                {resetMessage.text}
              </MessageBanner>
            )}
            <form onSubmit={handleResetPassword}>
              <ModalInput
                type="email"
                placeholder="your-email@domain.com"
                value={resetEmail}
                onChange={(e) => setResetEmail(e.target.value)}
                required
              />
              <ModalButton type="submit">Send Reset Link</ModalButton>
              <CancelButton type="button" onClick={() => {
                setShowResetModal(false);
                setResetMessage(null);
              }}>
                Cancel
              </CancelButton>
            </form>
          </ModalCard>
        </ModalOverlay>
      )}
    </Container>
  );
};

export default SignIn;