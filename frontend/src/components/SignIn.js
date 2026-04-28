import React, { useState, useEffect } from 'react';
import styled, { keyframes, createGlobalStyle } from 'styled-components';
import { useNavigate, useSearchParams, Link } from 'react-router-dom';

import logoImage from './logo_eyepulse (1).png';
import surveillanceCam from './surveillance cam.jpg';
import aiHuman from './ai human.jpg';
import aiImage from './ai.jpg';

// ======================
// GLOBAL FONTS
// ======================
const GlobalStyle = createGlobalStyle`
  @import url('https://fonts.googleapis.com/css2?family=Cormorant+Garamond:ital,wght@0,300;0,400;0,500;0,600;1,300;1,400&family=DM+Sans:wght@300;400;500;600&display=swap');
`;

// ======================
// ANIMATIONS
// ======================
const fadeUp = keyframes`
  from { opacity: 0; transform: translateY(24px); }
  to   { opacity: 1; transform: translateY(0); }
`;

const fadeIn = keyframes`
  from { opacity: 0; }
  to   { opacity: 1; }
`;

const shimmer = keyframes`
  0%   { background-position: -200% center; }
  100% { background-position: 200% center; }
`;

const lineGrow = keyframes`
  from { width: 0; }
  to   { width: 50px; }
`;

const pulseGold = keyframes`
  0%, 100% { opacity: 0.5; }
  50%       { opacity: 1; }
`;

const slideRight = keyframes`
  from { opacity: 0; transform: translateX(-30px); }
  to   { opacity: 1; transform: translateX(0); }
`;

const slideLeft = keyframes`
  from { opacity: 0; transform: translateX(30px); }
  to   { opacity: 1; transform: translateX(0); }
`;

// ======================
// LAYOUT
// ======================
const Page = styled.div`
  display: flex;
  align-items: center;
  justify-content: center;
  min-height: 100vh;
  width: 100vw;
  background: #F4EFE8;
  font-family: 'DM Sans', sans-serif;
  padding: 2rem;
  box-sizing: border-box;
  position: relative;
  overflow: hidden;

  /* Subtle noise texture overlay */
  &::before {
    content: '';
    position: absolute;
    inset: 0;
    background-image: url("data:image/svg+xml,%3Csvg viewBox='0 0 256 256' xmlns='http://www.w3.org/2000/svg'%3E%3Cfilter id='noise'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.9' numOctaves='4' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23noise)' opacity='0.03'/%3E%3C/svg%3E");
    pointer-events: none;
    z-index: 0;
  }

  @media (max-width: 980px) {
    flex-direction: column;
    padding: 1.5rem;
    align-items: center;
    overflow-y: auto;
  }
`;

/* The two-panel wrapper that enforces equal height */
const PanelWrapper = styled.div`
  display: flex;
  align-items: stretch;      /* ← equal height key */
  gap: 0;
  width: 100%;
  max-width: 1100px;
  border-radius: 2rem;
  overflow: hidden;
  box-shadow:
    0 40px 80px -20px rgba(60, 42, 28, 0.22),
    0 0 0 1px rgba(199, 168, 123, 0.18);
  animation: ${fadeUp} 0.8s cubic-bezier(0.16, 1, 0.3, 1) both;
  position: relative;
  z-index: 1;

  @media (max-width: 980px) {
    flex-direction: column;
    max-width: 520px;
  }
`;

// ======================
// CAROUSEL PANEL (left)
// ======================
const CarouselPanel = styled.div`
  position: relative;
  flex: 1.1;
  min-height: 680px;
  overflow: hidden;

  @media (max-width: 980px) {
    min-height: 340px;
    flex: none;
  }
`;

const Slide = styled.div`
  position: absolute;
  inset: 0;
  opacity: ${p => (p.active ? 1 : 0)};
  transition: opacity 1.4s cubic-bezier(0.4, 0, 0.2, 1);

  img {
    width: 100%;
    height: 100%;
    object-fit: cover;
    transform: ${p => (p.active ? 'scale(1.03)' : 'scale(1.08)')};
    transition: transform 8s ease-out, opacity 1.4s ease;
    filter: brightness(0.75) saturate(0.9);
  }
`;

/* Cinematic gradient overlay at the bottom */
const SlideOverlay = styled.div`
  position: absolute;
  inset: 0;
  background: linear-gradient(
    to top,
    rgba(20, 14, 8, 0.88) 0%,
    rgba(20, 14, 8, 0.3) 45%,
    rgba(20, 14, 8, 0.05) 70%,
    transparent 100%
  );
  z-index: 2;
`;

/* Top-left brand tag on carousel */
const CarouselBrand = styled.div`
  position: absolute;
  top: 1.75rem;
  left: 1.75rem;
  z-index: 10;
  display: flex;
  align-items: center;
  gap: 0.5rem;
  animation: ${fadeIn} 1s ease 0.4s both;
`;

const BrandDot = styled.div`
  width: 6px;
  height: 6px;
  border-radius: 50%;
  background: #C7A87B;
  animation: ${pulseGold} 2.5s ease-in-out infinite;
`;

const BrandLabel = styled.span`
  font-family: 'DM Sans', sans-serif;
  font-size: 0.65rem;
  font-weight: 500;
  letter-spacing: 0.2em;
  text-transform: uppercase;
  color: rgba(255,255,255,0.7);
`;

/* Corner ornaments */
const CornerTL = styled.div`
  position: absolute;
  top: 1.25rem;
  right: 1.25rem;
  width: 28px;
  height: 28px;
  border-top: 1.5px solid rgba(199, 168, 123, 0.6);
  border-right: 1.5px solid rgba(199, 168, 123, 0.6);
  border-radius: 0 4px 0 0;
  z-index: 10;
`;

const CornerBR = styled.div`
  position: absolute;
  bottom: 5rem;
  left: 1.25rem;
  width: 28px;
  height: 28px;
  border-bottom: 1.5px solid rgba(199, 168, 123, 0.4);
  border-left: 1.5px solid rgba(199, 168, 123, 0.4);
  border-radius: 0 0 0 4px;
  z-index: 10;
`;

const SlideCaption = styled.div`
  position: absolute;
  bottom: 0;
  left: 0;
  right: 0;
  z-index: 10;
  padding: 2.5rem 2rem 2rem;
  animation: ${fadeUp} 0.6s ease;
`;

const SlideNumber = styled.span`
  font-family: 'Cormorant Garamond', serif;
  font-size: 0.75rem;
  font-style: italic;
  color: rgba(199, 168, 123, 0.8);
  letter-spacing: 0.1em;
  display: block;
  margin-bottom: 0.4rem;
`;

const SlideTitle = styled.h2`
  font-family: 'Cormorant Garamond', serif;
  font-size: 2.2rem;
  font-weight: 300;
  color: #FFFFFF;
  margin: 0 0 0.5rem;
  line-height: 1.15;
  letter-spacing: -0.01em;

  em {
    font-style: italic;
    color: #E8DCC8;
  }

  @media (max-width: 580px) {
    font-size: 1.6rem;
  }
`;

const SlideSubtext = styled.p`
  font-family: 'DM Sans', sans-serif;
  font-size: 0.8rem;
  color: rgba(255,255,255,0.6);
  margin: 0;
  font-weight: 300;
  letter-spacing: 0.02em;
`;

const DotsRow = styled.div`
  position: absolute;
  bottom: 1.5rem;
  right: 1.75rem;
  display: flex;
  gap: 6px;
  z-index: 15;
`;

const Dot = styled.button`
  width: ${p => (p.$active ? '20px' : '6px')};
  height: 6px;
  border-radius: 3px;
  background: ${p => (p.$active ? '#C7A87B' : 'rgba(255,255,255,0.35)')};
  border: none;
  cursor: pointer;
  padding: 0;
  transition: all 0.4s cubic-bezier(0.4, 0, 0.2, 1);

  &:hover {
    background: rgba(199, 168, 123, 0.7);
  }
`;

// ======================
// SIGN IN PANEL (right)
// ======================
const SignInPanel = styled.div`
  flex: 0 0 420px;
  background: #FEFCF8;
  display: flex;
  flex-direction: column;
  justify-content: center;
  padding: 3rem 2.75rem;
  position: relative;
  box-sizing: border-box;
  animation: ${slideLeft} 0.8s cubic-bezier(0.16, 1, 0.3, 1) 0.1s both;
  overflow-y: auto;

  /* Subtle left border accent */
  &::before {
    content: '';
    position: absolute;
    top: 15%;
    left: 0;
    width: 2px;
    height: 70%;
    background: linear-gradient(to bottom, transparent, #C7A87B, #E8DCC8, #C7A87B, transparent);
    opacity: 0.4;
  }

  @media (max-width: 1100px) {
    flex: 0 0 380px;
    padding: 2.5rem 2.25rem;
  }

  @media (max-width: 980px) {
    flex: none;
    padding: 2.25rem 2rem;
  }

  @media (max-width: 580px) {
    padding: 2rem 1.5rem;
  }
`;

const LogoSection = styled.div`
  display: flex;
  align-items: center;
  gap: 0.65rem;
  margin-bottom: 2.5rem;
`;

const LogoImage = styled.img`
  height: 36px;
  width: auto;
  object-fit: contain;
  filter: drop-shadow(0 1px 3px rgba(0,0,0,0.08));
`;

const AppName = styled.span`
  font-family: 'Cormorant Garamond', serif;
  font-size: 1.35rem;
  font-weight: 500;
  letter-spacing: 0.04em;
  background: linear-gradient(135deg, #3C2A1F, #B28B5E);
  -webkit-background-clip: text;
  background-clip: text;
  color: transparent;
`;

const TitleBlock = styled.div`
  margin-bottom: 2rem;
`;

const WelcomeLabel = styled.p`
  font-family: 'DM Sans', sans-serif;
  font-size: 0.65rem;
  font-weight: 500;
  letter-spacing: 0.2em;
  text-transform: uppercase;
  color: #C7A87B;
  margin: 0 0 0.4rem;
`;

const MainTitle = styled.h1`
  font-family: 'Cormorant Garamond', serif;
  font-size: 2.4rem;
  font-weight: 300;
  color: #2E241F;
  margin: 0 0 0.75rem;
  line-height: 1.1;
  letter-spacing: -0.01em;
`;

const TitleRule = styled.div`
  height: 1.5px;
  width: 50px;
  background: linear-gradient(90deg, #C7A87B, #E8DCC8);
  border-radius: 1px;
  animation: ${lineGrow} 0.8s cubic-bezier(0.4, 0, 0.2, 1) 0.6s both;
`;

// Form elements
const Field = styled.div`
  margin-bottom: 1.1rem;
`;

const Label = styled.label`
  display: block;
  font-size: 0.62rem;
  font-weight: 500;
  letter-spacing: 0.15em;
  text-transform: uppercase;
  color: #8B7355;
  margin-bottom: 0.45rem;
`;

const Input = styled.input`
  width: 100%;
  padding: 0.8rem 1.1rem;
  font-family: 'DM Sans', sans-serif;
  font-size: 0.875rem;
  font-weight: 400;
  border: 1px solid #E4DAD0;
  border-radius: 0.6rem;
  background: #FFFDF9;
  color: #2E241F;
  box-sizing: border-box;
  transition: border-color 0.2s ease, box-shadow 0.2s ease, background 0.2s ease;

  &::placeholder {
    color: #C8BAA9;
    font-weight: 300;
  }

  &:focus {
    outline: none;
    border-color: #C7A87B;
    box-shadow: 0 0 0 3px rgba(199, 168, 123, 0.12);
    background: #FFFFFF;
  }

  &:disabled {
    opacity: 0.5;
  }
`;

const ForgotBtn = styled.button`
  background: none;
  border: none;
  padding: 0;
  font-family: 'DM Sans', sans-serif;
  font-size: 0.7rem;
  color: #B28B5E;
  cursor: pointer;
  display: block;
  margin-top: 0.45rem;
  text-align: right;
  transition: color 0.2s;
  letter-spacing: 0.02em;

  &:hover { color: #8B6946; text-decoration: underline; }
`;

const PrimaryBtn = styled.button`
  width: 100%;
  padding: 0.85rem 1rem;
  font-family: 'DM Sans', sans-serif;
  font-size: 0.85rem;
  font-weight: 600;
  letter-spacing: 0.05em;
  text-transform: uppercase;
  color: #3E2C1F;
  background: linear-gradient(110deg, #EAD9C2, #D9C3A5, #EAD9C2);
  background-size: 200% 100%;
  border: none;
  border-radius: 0.6rem;
  cursor: pointer;
  margin-top: 0.25rem;
  margin-bottom: 1.25rem;
  position: relative;
  overflow: hidden;
  transition: transform 0.2s ease, box-shadow 0.2s ease;
  animation: ${shimmer} 5s linear infinite;

  &:hover:not(:disabled) {
    transform: translateY(-2px);
    box-shadow: 0 8px 24px rgba(90, 60, 30, 0.2);
  }

  &:active:not(:disabled) { transform: translateY(0); }
  &:disabled { opacity: 0.55; cursor: not-allowed; }
`;

const Divider = styled.div`
  display: flex;
  align-items: center;
  gap: 0.75rem;
  margin-bottom: 1rem;

  &::before, &::after {
    content: '';
    flex: 1;
    height: 1px;
    background: #EAE3D9;
  }

  span {
    font-size: 0.6rem;
    font-weight: 500;
    letter-spacing: 0.15em;
    text-transform: uppercase;
    color: #B5A898;
    white-space: nowrap;
  }
`;

const SocialGrid = styled.div`
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: 8px;
  margin-bottom: 1.5rem;
`;

const SocialBtn = styled.button`
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 5px;
  padding: 0.6rem 0;
  background: #FFFFFF;
  border: 1px solid #E4DAD0;
  border-radius: 0.5rem;
  cursor: pointer;
  transition: all 0.2s ease;
  font-family: 'DM Sans', sans-serif;

  svg { width: 14px; height: 14px; flex-shrink: 0; }

  span {
    font-size: 0.7rem;
    font-weight: 500;
    color: #5E4B38;
  }

  &:hover:not(:disabled) {
    border-color: #C7A87B;
    background: #FEFCF9;
    transform: translateY(-1px);
    box-shadow: 0 3px 10px rgba(199, 168, 123, 0.12);
  }

  &:disabled { opacity: 0.5; cursor: not-allowed; }
`;

const FooterRow = styled.div`
  text-align: center;
  padding-top: 1.25rem;
  border-top: 1px solid #EAE3D9;
`;

const RegisterLink = styled(Link)`
  font-family: 'DM Sans', sans-serif;
  font-size: 0.8rem;
  color: #8B7355;
  text-decoration: none;
  transition: color 0.2s;

  strong {
    color: #C7A87B;
    font-weight: 600;
  }

  &:hover strong { color: #9E7A50; }
`;

const Tagline = styled.p`
  font-family: 'DM Sans', sans-serif;
  font-size: 0.58rem;
  letter-spacing: 0.2em;
  text-transform: uppercase;
  color: #C0B0A0;
  text-align: center;
  margin-top: 1.25rem;
`;

const Banner = styled.div`
  padding: 0.65rem 0.9rem;
  border-radius: 0.5rem;
  margin-bottom: 1.1rem;
  font-size: 0.78rem;
  font-weight: 500;
  background: ${p => p.type === 'success' ? '#F0F5EC' : '#FEF3EC'};
  color: ${p => p.type === 'success' ? '#4A6741' : '#B06030'};
  border-left: 2.5px solid ${p => p.type === 'success' ? '#8DAA7A' : '#D09060'};
`;

// Modal
const Overlay = styled.div`
  position: fixed;
  inset: 0;
  background: rgba(20, 14, 8, 0.65);
  backdrop-filter: blur(10px);
  display: flex;
  align-items: center;
  justify-content: center;
  z-index: 1000;
  animation: ${fadeIn} 0.25s ease;
`;

const Modal = styled.div`
  background: #FEFCF8;
  border-radius: 1.25rem;
  width: 90%;
  max-width: 370px;
  padding: 2rem;
  box-shadow: 0 30px 60px rgba(0,0,0,0.2);
  animation: ${fadeUp} 0.3s cubic-bezier(0.16, 1, 0.3, 1);
  position: relative;

  &::before {
    content: '';
    position: absolute;
    top: 0;
    left: 12%;
    width: 76%;
    height: 1.5px;
    background: linear-gradient(90deg, transparent, #C7A87B, transparent);
    border-radius: 1px;
  }
`;

const ModalTitle = styled.h3`
  font-family: 'Cormorant Garamond', serif;
  font-size: 1.5rem;
  font-weight: 400;
  color: #2E241F;
  text-align: center;
  margin: 0 0 1.25rem;
`;

const ModalBtn = styled(PrimaryBtn)`
  margin-bottom: 0.6rem;
`;

const CancelBtn = styled.button`
  width: 100%;
  padding: 0.75rem;
  font-family: 'DM Sans', sans-serif;
  font-size: 0.82rem;
  font-weight: 500;
  background: #F0ECE7;
  color: #8B765C;
  border: none;
  border-radius: 0.6rem;
  cursor: pointer;
  transition: background 0.2s;

  &:hover { background: #E7E0D8; }
`;

// ======================
// ICONS
// ======================
const GoogleIcon = () => (
  <svg viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
    <path d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" fill="#4285F4"/>
    <path d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" fill="#34A853"/>
    <path d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z" fill="#FBBC05"/>
    <path d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" fill="#EA4335"/>
  </svg>
);

const GithubIcon = () => (
  <svg viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg" fill="#2E241F">
    <path d="M12 2C6.48 2 2 6.48 2 12c0 4.42 2.87 8.17 6.84 9.49.5.09.68-.21.68-.48 0-.24-.01-.88-.01-1.72-2.78.6-3.37-1.34-3.37-1.34-.46-1.16-1.11-1.47-1.11-1.47-.91-.62.07-.61.07-.61 1 .07 1.53 1.03 1.53 1.03.89 1.52 2.34 1.08 2.91.83.09-.65.35-1.09.63-1.34-2.22-.25-4.55-1.11-4.55-4.94 0-1.09.39-1.98 1.03-2.68-.1-.25-.45-1.27.1-2.64 0 0 .84-.27 2.75 1.02.8-.22 1.65-.33 2.5-.33.85 0 1.7.11 2.5.33 1.91-1.29 2.75-1.02 2.75-1.02.55 1.37.2 2.39.1 2.64.64.7 1.03 1.59 1.03 2.68 0 3.84-2.34 4.68-4.57 4.93.36.31.68.92.68 1.85 0 1.34-.01 2.42-.01 2.75 0 .27.18.58.69.48C19.13 20.17 22 16.42 22 12c0-5.52-4.48-10-10-10z"/>
  </svg>
);

const MicrosoftIcon = () => (
  <svg viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
    <rect x="1" y="1" width="10" height="10" fill="#F25022"/>
    <rect x="13" y="1" width="10" height="10" fill="#7FBA00"/>
    <rect x="1" y="13" width="10" height="10" fill="#FFB900"/>
    <rect x="13" y="13" width="10" height="10" fill="#00A4EF"/>
  </svg>
);

// ======================
// DATA
// ======================
const slides = [
  { image: surveillanceCam, title: 'Surveillance\nIntelligence', sub: 'Advanced camera monitoring with AI precision' },
  { image: aiHuman,        title: 'Human–AI\nSynergy',         sub: 'Seamless integration of artificial intelligence' },
  { image: aiImage,        title: 'Cognitive\nVision',          sub: 'Real-time anomaly detection & analysis' },
];

// ======================
// COMPONENT
// ======================
const SignIn = () => {
  const [email, setEmail]         = useState('');
  const [password, setPassword]   = useState('');
  const [loading, setLoading]     = useState(false);
  const [socialLoading, setSocialLoading] = useState(null);
  const [searchParams]            = useSearchParams();
  const [banner, setBanner]       = useState(null);
  const [activationStatus, setActivationStatus] = useState(null);
  const [showReset, setShowReset] = useState(false);
  const [resetEmail, setResetEmail] = useState('');
  const [resetBanner, setResetBanner] = useState(null);
  const [slide, setSlide]         = useState(0);
  const navigate = useNavigate();

  useEffect(() => {
    const t = setInterval(() => setSlide(p => (p + 1) % slides.length), 6000);
    return () => clearInterval(t);
  }, []);

  useEffect(() => {
    const status = searchParams.get('activation');
    if (status) {
      setActivationStatus(status);
      window.history.replaceState({}, '', window.location.pathname);
    }
  }, [searchParams]);

  // Handle OAuth callback
  // Handle OAuth callback
  useEffect(() => {
    const oauthToken = searchParams.get('oauth_token');
    const oauthProvider = searchParams.get('oauth_provider');
    const oauthError = searchParams.get('oauth_error');
    const errorMsg = searchParams.get('error');
    const success = searchParams.get('success');
    
    console.log('OAuth callback params:', { oauthToken, oauthProvider, oauthError, errorMsg, success });
    
    if (oauthError || errorMsg) {
      const errorText = errorMsg ? `Error: ${errorMsg}` : 'Sign in failed';
      setBanner({ 
        text: `${oauthProvider ? oauthProvider.charAt(0).toUpperCase() + oauthProvider.slice(1) : 'OAuth'} sign in failed. ${errorText}. Please try again.`, 
        type: 'error' 
      });
      // Clean URL
      window.history.replaceState({}, '', window.location.pathname);
      return;
    }
    
    if (oauthToken) {
      console.log('✅ Got OAuth token, storing and redirecting');
      // Store the token
      localStorage.setItem('authToken', oauthToken);
      setBanner({ 
        text: `Successfully signed in with ${oauthProvider?.charAt(0).toUpperCase() + oauthProvider?.slice(1)}! Redirecting...`, 
        type: 'success' 
      });
      // Redirect to dashboard after short delay
      setTimeout(() => {
        navigate('/processing');
      }, 1500);
      // Clean URL
      window.history.replaceState({}, '', window.location.pathname);
    }
  }, [searchParams, navigate]);

  useEffect(() => {
    if (activationStatus === 'success')
      setBanner({ text: 'Account activated. You can now sign in.', type: 'success' });
    else if (activationStatus === 'invalid')
      setBanner({ text: 'Activation link invalid or expired.', type: 'error' });
    else if (activationStatus === 'error')
      setBanner({ text: 'Activation error. Please try again.', type: 'error' });
  }, [activationStatus]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      const res = await fetch('http://localhost:5001/api/users/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.message || 'Authentication failed');
      localStorage.setItem('authToken', data.token);
      navigate('/processing');
    } catch (err) {
      setBanner({ text: err.message || 'Sign in failed. Check your credentials.', type: 'error' });
    } finally {
      setLoading(false);
    }
  };

  const handleReset = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      const res = await fetch('http://localhost:5001/api/users/forgot-password', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: resetEmail }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.message || 'Failed to send reset email');
      setResetBanner({ text: data.message || 'Reset link sent to your email.', type: 'success' });
      setTimeout(() => { setShowReset(false); setResetBanner(null); }, 3000);
    } catch (err) {
      setResetBanner({ text: err.message || 'Error sending reset request.', type: 'error' });
    } finally {
      setLoading(false);
    }
  };

  const handleSocial = (provider) => {
    setSocialLoading(provider);
    
    // Define OAuth endpoints
    const oauthUrls = {
      Google: 'http://localhost:5001/api/oauth/google',
      GitHub: 'http://localhost:5001/api/oauth/github',
      Microsoft: 'http://localhost:5001/api/oauth/microsoft'
    };
    
    // Redirect to backend OAuth endpoint
    window.location.href = oauthUrls[provider];
  };

  return (
    <>
      <GlobalStyle />
      <Page>
        <PanelWrapper>

          {/* ── LEFT: CAROUSEL ── */}
          <CarouselPanel>
            {slides.map((s, i) => (
              <Slide key={i} active={slide === i}>
                <img src={s.image} alt={s.title} />
              </Slide>
            ))}

            <SlideOverlay />
            <CarouselBrand>
              <BrandDot />
              <BrandLabel>EyePulse AI</BrandLabel>
            </CarouselBrand>
            <CornerTL />
            <CornerBR />

            <SlideCaption key={slide}>
              <SlideNumber>0{slide + 1} / 0{slides.length}</SlideNumber>
              <SlideTitle>
                {slides[slide].title.split('\n').map((line, i) => (
                  <React.Fragment key={i}>
                    {i === 1 ? <em>{line}</em> : line}
                    {i === 0 && <br />}
                  </React.Fragment>
                ))}
              </SlideTitle>
              <SlideSubtext>{slides[slide].sub}</SlideSubtext>
            </SlideCaption>

            <DotsRow>
              {slides.map((_, i) => (
                <Dot key={i} $active={slide === i} onClick={() => setSlide(i)} />
              ))}
            </DotsRow>
          </CarouselPanel>

          {/* ── RIGHT: SIGN IN ── */}
          <SignInPanel>
            <LogoSection>
              <LogoImage src={logoImage} alt="EyePulse" />
              <AppName>EyePulse</AppName>
            </LogoSection>

            <TitleBlock>
              <WelcomeLabel>Secure Access</WelcomeLabel>
              <MainTitle>Welcome back</MainTitle>
              <TitleRule />
            </TitleBlock>

            {banner && <Banner type={banner.type}>{banner.text}</Banner>}

            <form onSubmit={handleSubmit}>
              <Field>
                <Label>Email Address</Label>
                <Input
                  type="email"
                  value={email}
                  onChange={e => setEmail(e.target.value)}
                  placeholder="hello@eyepulse.com"
                  required
                  disabled={loading || socialLoading}
                />
              </Field>

              <Field>
                <Label>Password</Label>
                <Input
                  type="password"
                  value={password}
                  onChange={e => setPassword(e.target.value)}
                  placeholder="··········"
                  required
                  disabled={loading || socialLoading}
                />
                <ForgotBtn type="button" onClick={() => setShowReset(true)}>
                  Forgot password?
                </ForgotBtn>
              </Field>

              <PrimaryBtn type="submit" disabled={loading || socialLoading}>
                {loading ? 'Signing in…' : 'Access Dashboard'}
              </PrimaryBtn>
            </form>

            <Divider><span>or continue with</span></Divider>

            <SocialGrid>
              <SocialBtn onClick={() => handleSocial('Google')} disabled={!!(loading || socialLoading)}>
                <GoogleIcon /><span>Google</span>
              </SocialBtn>
              <SocialBtn onClick={() => handleSocial('GitHub')} disabled={!!(loading || socialLoading)}>
                <GithubIcon /><span>GitHub</span>
              </SocialBtn>
              <SocialBtn onClick={() => handleSocial('Microsoft')} disabled={!!(loading || socialLoading)}>
                <MicrosoftIcon /><span>Microsoft</span>
              </SocialBtn>
            </SocialGrid>

            <FooterRow>
              <RegisterLink to="/signup">
                New here? <strong>Create an account</strong>
              </RegisterLink>
            </FooterRow>

            <Tagline>Secure · Intelligent · Real-time</Tagline>
          </SignInPanel>

        </PanelWrapper>

        {/* ── RESET MODAL ── */}
        {showReset && (
          <Overlay onClick={() => setShowReset(false)}>
            <Modal onClick={e => e.stopPropagation()}>
              <ModalTitle>Reset Password</ModalTitle>
              {resetBanner && <Banner type={resetBanner.type} style={{ marginBottom: '1rem' }}>{resetBanner.text}</Banner>}
              <form onSubmit={handleReset}>
                <Input
                  type="email"
                  placeholder="your-email@domain.com"
                  value={resetEmail}
                  onChange={e => setResetEmail(e.target.value)}
                  required
                  style={{ marginBottom: '0.9rem' }}
                />
                <ModalBtn type="submit" disabled={loading}>
                  {loading ? 'Sending…' : 'Send Reset Link'}
                </ModalBtn>
                <CancelBtn type="button" onClick={() => { setShowReset(false); setResetBanner(null); }}>
                  Cancel
                </CancelBtn>
              </form>
            </Modal>
          </Overlay>
        )}
      </Page>
    </>
  );
};

export default SignIn;
