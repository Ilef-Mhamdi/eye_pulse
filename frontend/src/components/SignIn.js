/**
 * SignIn.jsx – Production sign-in with:
 *  - Standard email/password
 *  - "Forgot password?" → shows: Reset by email | Sign in with PIN | Sign in with Face ID
 *  - PIN login modal
 *  - Facial ID login modal
 *  - Google / GitHub OAuth
 */

import React, { useState, useEffect, useRef, useCallback } from 'react';
import styled, { keyframes, createGlobalStyle } from 'styled-components';
import { useNavigate, useSearchParams, Link } from 'react-router-dom';

import logoImage from './logo_eyepulse (1).png';
import surveillanceCam from './surveillance cam.jpg';
import aiHuman from './ai human.jpg';
import aiImage from './ai.jpg';
import faceService from '../services/faceService';

// ─────────────────────────────────────────────
// GLOBAL FONTS
// ─────────────────────────────────────────────
const GlobalStyle = createGlobalStyle`
  @import url('https://fonts.googleapis.com/css2?family=Cormorant+Garamond:ital,wght@0,300;0,400;0,500;0,600;1,300;1,400&family=DM+Sans:wght@300;400;500;600&display=swap');
`;

// ─────────────────────────────────────────────
// ANIMATIONS
// ─────────────────────────────────────────────
const fadeUp = keyframes`from { opacity: 0; transform: translateY(24px); } to { opacity: 1; transform: translateY(0); }`;
const fadeIn = keyframes`from { opacity: 0; } to { opacity: 1; }`;
const shimmer = keyframes`0% { background-position: -200% center; } 100% { background-position: 200% center; }`;
const lineGrow = keyframes`from { width: 0; } to { width: 50px; }`;
const pulseGold = keyframes`0%, 100% { opacity: 0.5; } 50% { opacity: 1; }`;
const spin = keyframes`to { transform: rotate(360deg); }`;
const pulseFace = keyframes`
  0%, 100% { box-shadow: 0 0 0 0 rgba(199,168,123,0.6); }
  50%       { box-shadow: 0 0 0 12px rgba(199,168,123,0); }
`;

// ─────────────────────────────────────────────
// LAYOUT
// ─────────────────────────────────────────────
const Page = styled.div`
  display: flex; align-items: center; justify-content: center;
  min-height: 100vh; width: 100vw;
  background: #F4EFE8; font-family: 'DM Sans', sans-serif;
  padding: 2rem; box-sizing: border-box; position: relative; overflow: hidden;
  &::before {
    content: ''; position: absolute; inset: 0;
    background-image: url("data:image/svg+xml,%3Csvg viewBox='0 0 256 256' xmlns='http://www.w3.org/2000/svg'%3E%3Cfilter id='noise'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.9' numOctaves='4' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23noise)' opacity='0.03'/%3E%3C/svg%3E");
    pointer-events: none; z-index: 0;
  }
  @media (max-width: 980px) { flex-direction: column; padding: 1.5rem; overflow-y: auto; }
`;

const PanelWrapper = styled.div`
  display: flex; align-items: stretch; gap: 0; width: 100%; max-width: 1100px;
  border-radius: 2rem; overflow: hidden;
  box-shadow: 0 40px 80px -20px rgba(60,42,28,0.22), 0 0 0 1px rgba(199,168,123,0.18);
  animation: ${fadeUp} 0.8s cubic-bezier(0.16,1,0.3,1) both; position: relative; z-index: 1;
  @media (max-width: 980px) { flex-direction: column; max-width: 520px; }
`;

const CarouselPanel = styled.div`
  position: relative; flex: 1.1; min-height: 680px; overflow: hidden;
  @media (max-width: 980px) { min-height: 300px; flex: none; }
`;

const Slide = styled.div`
  position: absolute; inset: 0;
  opacity: ${p => p.$active ? 1 : 0}; transition: opacity 1.4s cubic-bezier(0.4,0,0.2,1);
  img {
    width: 100%; height: 100%; object-fit: cover;
    transform: ${p => p.$active ? 'scale(1.03)' : 'scale(1.08)'};
    transition: transform 8s ease-out, opacity 1.4s ease;
    filter: brightness(0.75) saturate(0.9);
  }
`;

const SlideOverlay = styled.div`
  position: absolute; inset: 0; z-index: 2;
  background: linear-gradient(to top, rgba(20,14,8,0.88) 0%, rgba(20,14,8,0.3) 45%, transparent 100%);
`;

const CarouselBrand = styled.div`
  position: absolute; top: 1.75rem; left: 1.75rem; z-index: 10;
  display: flex; align-items: center; gap: 0.5rem;
  animation: ${fadeIn} 1s ease 0.4s both;
`;
const BrandDot = styled.div`
  width: 6px; height: 6px; border-radius: 50%; background: #C7A87B;
  animation: ${pulseGold} 2.5s ease-in-out infinite;
`;
const BrandLabel = styled.span`
  font-size: 0.65rem; font-weight: 500; letter-spacing: 0.2em;
  text-transform: uppercase; color: rgba(255,255,255,0.7);
`;
const CornerTL = styled.div`
  position: absolute; top: 1.25rem; right: 1.25rem; width: 28px; height: 28px;
  border-top: 1.5px solid rgba(199,168,123,0.6); border-right: 1.5px solid rgba(199,168,123,0.6);
  border-radius: 0 4px 0 0; z-index: 10;
`;

const SlideCaption = styled.div`
  position: absolute; bottom: 0; left: 0; right: 0;
  z-index: 10; padding: 2.5rem 2rem 2rem;
`;
const SlideNumber = styled.span`
  font-family: 'Cormorant Garamond', serif; font-size: 0.75rem; font-style: italic;
  color: rgba(199,168,123,0.8); display: block; margin-bottom: 0.4rem;
`;
const SlideTitle = styled.h2`
  font-family: 'Cormorant Garamond', serif; font-size: 2.2rem; font-weight: 300;
  color: #FFF; margin: 0 0 0.5rem; line-height: 1.15;
  em { font-style: italic; color: #E8DCC8; }
  @media (max-width: 580px) { font-size: 1.6rem; }
`;
const SlideSubtext = styled.p`
  font-size: 0.8rem; color: rgba(255,255,255,0.6); margin: 0; font-weight: 300;
`;

const DotsRow = styled.div`
  position: absolute; bottom: 1.5rem; right: 1.75rem;
  display: flex; gap: 6px; z-index: 15;
`;
const Dot = styled.button`
  width: ${p => p.$active ? '20px' : '6px'}; height: 6px; border-radius: 3px;
  background: ${p => p.$active ? '#C7A87B' : 'rgba(255,255,255,0.35)'};
  border: none; cursor: pointer; padding: 0;
  transition: all 0.4s cubic-bezier(0.4,0,0.2,1);
  &:hover { background: rgba(199,168,123,0.7); }
`;

const SignInPanel = styled.div`
  flex: 0 0 420px; background: #FEFCF8; display: flex; flex-direction: column;
  justify-content: center; padding: 3rem 2.75rem; position: relative;
  box-sizing: border-box; overflow-y: auto;
  &::before {
    content: ''; position: absolute; top: 15%; left: 0; width: 2px; height: 70%;
    background: linear-gradient(to bottom, transparent, #C7A87B, #E8DCC8, #C7A87B, transparent);
    opacity: 0.4;
  }
  @media (max-width: 1100px) { flex: 0 0 380px; padding: 2.5rem 2.25rem; }
  @media (max-width: 980px) { flex: none; padding: 2.25rem 2rem; }
  @media (max-width: 580px) { padding: 2rem 1.5rem; }
`;

const LogoSection = styled.div`display: flex; align-items: center; gap: 0.65rem; margin-bottom: 2.5rem;`;
const LogoImage = styled.img`height: 36px; width: auto; object-fit: contain;`;
const AppName = styled.span`
  font-family: 'Cormorant Garamond', serif; font-size: 1.35rem; font-weight: 500; letter-spacing: 0.04em;
  background: linear-gradient(135deg, #3C2A1F, #B28B5E); -webkit-background-clip: text; background-clip: text; color: transparent;
`;

const TitleBlock = styled.div`margin-bottom: 2rem;`;
const WelcomeLabel = styled.p`
  font-size: 0.65rem; font-weight: 500; letter-spacing: 0.2em; text-transform: uppercase;
  color: #C7A87B; margin: 0 0 0.4rem;
`;
const MainTitle = styled.h1`
  font-family: 'Cormorant Garamond', serif; font-size: 2.4rem; font-weight: 300;
  color: #2E241F; margin: 0 0 0.75rem; line-height: 1.1;
`;
const TitleRule = styled.div`
  height: 1.5px; width: 50px;
  background: linear-gradient(90deg, #C7A87B, #E8DCC8); border-radius: 1px;
  animation: ${lineGrow} 0.8s cubic-bezier(0.4,0,0.2,1) 0.6s both;
`;

const Field = styled.div`margin-bottom: 1.1rem;`;
const Label = styled.label`
  display: block; font-size: 0.62rem; font-weight: 500; letter-spacing: 0.15em;
  text-transform: uppercase; color: #8B7355; margin-bottom: 0.45rem;
`;
const Input = styled.input`
  width: 100%; padding: 0.8rem 1.1rem; font-family: 'DM Sans', sans-serif;
  font-size: 0.875rem; border: 1px solid #E4DAD0; border-radius: 0.6rem;
  background: #FFFDF9; color: #2E241F; box-sizing: border-box;
  transition: border-color 0.2s, box-shadow 0.2s;
  &::placeholder { color: #C8BAA9; font-weight: 300; }
  &:focus { outline: none; border-color: #C7A87B; box-shadow: 0 0 0 3px rgba(199,168,123,0.12); }
  &:disabled { opacity: 0.5; }
`;

const PrimaryBtn = styled.button`
  width: 100%; padding: 0.85rem; font-family: 'DM Sans', sans-serif;
  font-size: 0.85rem; font-weight: 600; letter-spacing: 0.05em; text-transform: uppercase;
  color: #3E2C1F; background: linear-gradient(110deg, #EAD9C2, #D9C3A5, #EAD9C2);
  background-size: 200%; border: none; border-radius: 0.6rem; cursor: pointer;
  margin-top: 0.25rem; margin-bottom: 1.25rem; overflow: hidden;
  transition: transform 0.2s, box-shadow 0.2s;
  animation: ${shimmer} 5s linear infinite;
  &:hover:not(:disabled) { transform: translateY(-2px); box-shadow: 0 8px 24px rgba(90,60,30,0.2); }
  &:disabled { opacity: 0.55; cursor: not-allowed; }
`;

const Divider = styled.div`
  display: flex; align-items: center; gap: 0.75rem; margin-bottom: 1rem;
  &::before, &::after { content: ''; flex: 1; height: 1px; background: #EAE3D9; }
  span { font-size: 0.6rem; font-weight: 500; letter-spacing: 0.15em; text-transform: uppercase; color: #B5A898; }
`;

const SocialGrid = styled.div`display: grid; grid-template-columns: repeat(2, 1fr); gap: 8px; margin-bottom: 1.25rem;`;
const SocialBtn = styled.button`
  display: flex; align-items: center; justify-content: center; gap: 5px;
  padding: 0.6rem 0; background: #FFF; border: 1px solid #E4DAD0;
  border-radius: 0.5rem; cursor: pointer; transition: all 0.2s; font-family: 'DM Sans', sans-serif;
  svg { width: 14px; height: 14px; flex-shrink: 0; }
  span { font-size: 0.7rem; font-weight: 500; color: #5E4B38; }
  &:hover:not(:disabled) { border-color: #C7A87B; transform: translateY(-1px); box-shadow: 0 3px 10px rgba(199,168,123,0.12); }
  &:disabled { opacity: 0.5; cursor: not-allowed; }
`;

const FooterRow = styled.div`text-align: center; padding-top: 1rem; border-top: 1px solid #EAE3D9;`;
const RegisterLink = styled(Link)`
  font-size: 0.8rem; color: #8B7355; text-decoration: none;
  strong { color: #C7A87B; font-weight: 600; }
  &:hover strong { color: #9E7A50; }
`;
const Tagline = styled.p`
  font-size: 0.58rem; letter-spacing: 0.2em; text-transform: uppercase;
  color: #C0B0A0; text-align: center; margin-top: 1rem;
`;

const Banner = styled.div`
  padding: 0.65rem 0.9rem; border-radius: 0.5rem; margin-bottom: 1.1rem;
  font-size: 0.78rem; font-weight: 500;
  background: ${p => p.$type === 'success' ? '#F0F5EC' : '#FEF3EC'};
  color: ${p => p.$type === 'success' ? '#4A6741' : '#B06030'};
  border-left: 2.5px solid ${p => p.$type === 'success' ? '#8DAA7A' : '#D09060'};
`;

// ── MODALS ──
const Overlay = styled.div`
  position: fixed; inset: 0; background: rgba(20,14,8,0.85); backdrop-filter: blur(16px);
  display: flex; align-items: center; justify-content: center; z-index: 1000;
  animation: ${fadeIn} 0.25s ease; padding: 1.5rem;
`;

const Modal = styled.div`
  background: #FEFCF8; border-radius: 1.5rem; width: 90%; max-width: 460px;
  padding: 2.25rem 2rem; box-shadow: 0 30px 60px rgba(0,0,0,0.25);
  animation: ${fadeUp} 0.3s cubic-bezier(0.16,1,0.3,1); position: relative;
  &::before {
    content: ''; position: absolute; top: 0; left: 12%; width: 76%; height: 2px;
    background: linear-gradient(90deg, transparent, #C7A87B, transparent); border-radius: 1px;
  }
`;

const ModalClose = styled.button`
  position: absolute; top: 1rem; right: 1rem; background: #F0ECE7; border: none;
  width: 30px; height: 30px; border-radius: 50%; cursor: pointer; font-size: 0.9rem;
  color: #8B7355; display: flex; align-items: center; justify-content: center;
  transition: background 0.2s;
  &:hover { background: #E7E0D8; color: #3C2A1F; }
`;

const ModalTitle = styled.h3`
  font-family: 'Cormorant Garamond', serif; font-size: 1.6rem; font-weight: 400;
  color: #2E241F; text-align: center; margin: 0 0 0.4rem;
`;

const ModalSub = styled.p`
  font-size: 0.82rem; color: #8B7355; text-align: center; margin: 0 0 1.5rem; line-height: 1.5;
`;

// "Other ways" menu inside the modal
const WaysMenu = styled.div`display: flex; flex-direction: column; gap: 0.75rem;`;
const WayBtn = styled.button`
  width: 100%; padding: 0.9rem 1.25rem; background: #FEFCF8;
  border: 1.5px solid ${p => p.$active ? '#C7A87B' : '#E4DAD0'}; border-radius: 0.875rem;
  cursor: pointer; text-align: left; transition: all 0.2s;
  display: flex; align-items: center; gap: 1rem; font-family: 'DM Sans', sans-serif;
  &:hover { border-color: #C7A87B; background: #FFF8F0; transform: translateX(3px); }
  &:disabled { opacity: 0.4; cursor: not-allowed; transform: none; }
`;
const WayIcon = styled.div`
  width: 40px; height: 40px; border-radius: 0.625rem;
  background: linear-gradient(135deg, #EAD9C2, #C7A87B);
  display: flex; align-items: center; justify-content: center; font-size: 1.25rem; flex-shrink: 0;
`;
const WayText = styled.div`
  .title { font-size: 0.875rem; font-weight: 600; color: #2E241F; }
  .sub   { font-size: 0.72rem; color: #8B7355; margin-top: 1px; }
`;

const BackBtn = styled.button`
  background: none; border: none; cursor: pointer; color: #B28B5E;
  font-size: 0.78rem; font-weight: 500; display: flex; align-items: center; gap: 0.3rem;
  margin-bottom: 1rem; padding: 0; transition: color 0.2s;
  &:hover { color: #8B6946; }
`;

// PIN UI
const PinContainer = styled.div`
  display: flex; gap: 0.6rem; justify-content: center; margin: 1.25rem 0; flex-wrap: wrap;
`;
const PinDigit = styled.input`
  width: 52px; height: 62px; text-align: center; font-size: 1.4rem; font-weight: 700;
  font-family: 'SF Mono', 'Fira Code', monospace;
  border: 2px solid ${p => p.$err ? '#C0392B' : '#E4DAD0'};
  border-radius: 0.75rem; background: #FFFDF9; color: #2E241F; transition: all 0.2s;
  &:focus { outline: none; border-color: #C7A87B; box-shadow: 0 0 0 3px rgba(199,168,123,0.15); }
  @media (max-width: 480px) { width: 43px; height: 53px; font-size: 1.1rem; }
`;

const ActionBtn = styled.button`
  width: 100%; padding: 0.85rem; font-family: 'DM Sans', sans-serif;
  font-size: 0.85rem; font-weight: 600; letter-spacing: 0.04em; text-transform: uppercase;
  color: #3E2C1F; background: linear-gradient(110deg, #EAD9C2, #D9C3A5);
  border: none; border-radius: 0.75rem; cursor: pointer; transition: transform 0.2s, box-shadow 0.2s;
  margin-bottom: 0.75rem;
  &:hover:not(:disabled) { transform: translateY(-2px); box-shadow: 0 6px 20px rgba(90,60,30,0.18); }
  &:disabled { opacity: 0.5; cursor: not-allowed; transform: none; }
`;
const GhostActionBtn = styled.button`
  width: 100%; padding: 0.75rem; background: #F0ECE7; color: #8B765C;
  border: none; border-radius: 0.75rem; cursor: pointer; font-family: 'DM Sans', sans-serif;
  font-size: 0.82rem; font-weight: 500; transition: background 0.2s;
  &:hover { background: #E7E0D8; }
`;

// Face camera UI
const CamBox = styled.div`
  position: relative; width: 100%; aspect-ratio: 4/3; background: #111;
  border-radius: 1rem; overflow: hidden; margin: 0 0 0.75rem;
  border: 2px solid ${p => p.$scanning ? '#C7A87B' : '#E4DAD0'};
  transition: border-color 0.3s;
`;
const CamVideo = styled.video`
  width: 100%; height: 100%; object-fit: cover;
  transform: scaleX(-1); display: block;
`;
const CamStartOverlay = styled.div`
  position: absolute; inset: 0; display: flex; flex-direction: column;
  align-items: center; justify-content: center; gap: 0.75rem; background: rgba(0,0,0,0.7);
`;
const CamStartBtn = styled.button`
  padding: 0.75rem 1.75rem; background: #C7A87B; color: #1C160E;
  border: none; border-radius: 2rem; font-weight: 700; font-size: 0.875rem;
  cursor: pointer; transition: all 0.2s;
  &:hover { background: #B89668; transform: scale(1.04); }
`;
const FaceGuide = styled.div`
  position: absolute; top: 50%; left: 50%; transform: translate(-50%, -52%);
  width: 130px; height: 165px; border-radius: 50% 50% 45% 45%;
  border: 2px dashed rgba(199,168,123,0.8);
  animation: ${pulseFace} 2.5s ease-in-out infinite;
  pointer-events: none;
`;
const FaceStatusBar = styled.div`
  font-size: 0.82rem; text-align: center; margin-bottom: 0.5rem; min-height: 1.2em;
  color: ${p => p.$error ? '#C0392B' : '#8B7355'}; font-weight: 500;
`;
const ConfBar = styled.div`
  height: 5px; background: #EAE3D9; border-radius: 2.5px; overflow: hidden; margin-bottom: 0.75rem;
  div { width: ${p => p.$pct}%; height: 100%; border-radius: 2.5px; transition: width 0.3s;
    background: linear-gradient(90deg, #8DAA7A, #C7A87B); }
`;

const SpinIcon = styled.span`
  display: inline-block;
  animation: ${spin} 0.8s linear infinite;
`;

// ─────────────────────────────────────────────
// ICONS
// ─────────────────────────────────────────────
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

// ─────────────────────────────────────────────
// DATA
// ─────────────────────────────────────────────
const API = 'http://localhost:5001';

const SLIDES = [
  { image: surveillanceCam, title: ['Surveillance', 'Intelligence'], sub: 'Advanced camera monitoring with AI precision' },
  { image: aiHuman,         title: ['Human–AI', 'Synergy'],         sub: 'Seamless integration of artificial intelligence' },
  { image: aiImage,         title: ['Cognitive', 'Vision'],          sub: 'Real-time anomaly detection & analysis' },
];

// Modal "screens"
const SCREEN = {
  NONE: 'none',           // no modal
  FORGOT_MENU: 'forgot',  // "Forgot password / Try other ways" menu
  RESET: 'reset',         // email reset form
  PIN: 'pin',             // PIN sign-in
  FACE: 'face',           // Facial ID sign-in
};

// ─────────────────────────────────────────────
// COMPONENT
// ─────────────────────────────────────────────
export default function SignIn() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();

  // Slide
  const [slide, setSlide] = useState(0);

  // Form state
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [socialLoading, setSocialLoading] = useState(null);
  const [banner, setBanner] = useState(null);

  // Alternative methods availability
  const [methods, setMethods] = useState({ pin: false, facial: false });

  // Active modal screen
  const [screen, setScreen] = useState(SCREEN.NONE);

  // Reset password state
  const [resetEmail, setResetEmail] = useState('');
  const [resetMsg, setResetMsg] = useState(null);

  // PIN state
  const [pinDigits, setPinDigits] = useState(['', '', '', '', '', '']);
  const [pinErr, setPinErr] = useState('');
  const [pinLoading, setPinLoading] = useState(false);

  // Face state
  const [faceStatus, setFaceStatus] = useState('');
  const [faceError, setFaceError] = useState(false);
  const [faceConf, setFaceConf] = useState(null);
  const [camOn, setCamOn] = useState(false);
  const [faceScanLoading, setFaceScanLoading] = useState(false);
  const videoRef = useRef(null);

  // ── Slide auto-advance ──
  useEffect(() => {
    const t = setInterval(() => setSlide(p => (p + 1) % SLIDES.length), 6000);
    return () => clearInterval(t);
  }, []);

  // ── OAuth callback handling ──
  useEffect(() => {
    const oauthToken = searchParams.get('oauth_token');
    const oauthProvider = searchParams.get('oauth_provider');
    const oauthError = searchParams.get('oauth_error');
    const errorMsg = searchParams.get('error');

    if (oauthError || errorMsg) {
      const prov = oauthProvider ? oauthProvider.charAt(0).toUpperCase() + oauthProvider.slice(1) : 'OAuth';
      setBanner({ text: `${prov} sign in failed: ${errorMsg || oauthError}`, type: 'error' });
      window.history.replaceState({}, '', window.location.pathname);
      return;
    }
    if (oauthToken) {
      localStorage.setItem('authToken', oauthToken);
      setBanner({ text: `Signed in successfully! Redirecting…`, type: 'success' });
      setTimeout(() => navigate('/processing'), 1200);
      window.history.replaceState({}, '', window.location.pathname);
    }
  }, [searchParams, navigate]);

  // ── Activation status ──
  useEffect(() => {
    const status = searchParams.get('activation');
    if (status === 'success') setBanner({ text: 'Account activated. You can now sign in.', type: 'success' });
    else if (status === 'invalid') setBanner({ text: 'Activation link invalid or expired.', type: 'error' });
    if (status) window.history.replaceState({}, '', window.location.pathname);
  }, [searchParams]);

  // ── Check methods when email is valid ──
  useEffect(() => {
    if (!email.includes('@')) { setMethods({ pin: false, facial: false }); return; }

    // Also check localStorage as a fast initial guess
    const localPin = localStorage.getItem('userHasPin') === 'true';
    const localFace = localStorage.getItem('userHasFacial') === 'true';
    setMethods({ pin: localPin, facial: localFace });

    const timer = setTimeout(async () => {
      try {
        const res = await fetch(`${API}/api/security/user-methods?email=${encodeURIComponent(email)}`);
        if (res.ok) {
          const data = await res.json();
          setMethods({ pin: !!data.pinEnabled, facial: !!data.facialEnabled });
        }
      } catch { /* silent */ }
    }, 600);
    return () => clearTimeout(timer);
  }, [email]);

  // ── Cleanup camera on unmount / screen change ──
  useEffect(() => {
    if (screen !== SCREEN.FACE) {
      stopFaceCamera();
    }
  }, [screen]);

  // ─────────────────────────────────────────────
  // STANDARD LOGIN
  // ─────────────────────────────────────────────
  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setBanner(null);
    try {
      const res = await fetch(`${API}/api/users/login`, {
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

  // ─────────────────────────────────────────────
  // PASSWORD RESET
  // ─────────────────────────────────────────────
  const handleReset = async (e) => {
    e.preventDefault();
    setLoading(true);
    setResetMsg(null);
    try {
      const res = await fetch(`${API}/api/users/forgot-password`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: resetEmail }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.message || 'Failed');
      setResetMsg({ text: data.message || 'Reset link sent to your email.', type: 'success' });
      setTimeout(() => { closeModal(); }, 3000);
    } catch (err) {
      setResetMsg({ text: err.message || 'Error sending reset email.', type: 'error' });
    } finally {
      setLoading(false);
    }
  };

  // ─────────────────────────────────────────────
  // PIN LOGIN
  // ─────────────────────────────────────────────
  const handlePinDigit = (idx, val) => {
    if (!/^\d*$/.test(val)) return;
    const v = val.slice(-1);
    const arr = [...pinDigits];
    arr[idx] = v;
    setPinDigits(arr);
    setPinErr('');
    if (v && idx < 5) {
      document.getElementById(`sl-pin-${idx + 1}`)?.focus();
    }
    // Auto-submit when complete
    if (idx === 5 && v) {
      const full = [...arr.slice(0, 5), v].join('');
      if (full.length === 6) submitPin(full);
    }
  };

  const handlePinBackspace = (e, idx) => {
    if (e.key === 'Backspace' && !pinDigits[idx] && idx > 0) {
      const arr = [...pinDigits];
      arr[idx - 1] = '';
      setPinDigits(arr);
      document.getElementById(`sl-pin-${idx - 1}`)?.focus();
    }
  };

  const submitPin = async (pinStr) => {
    if (!email) { setPinErr('Please enter your email address first.'); return; }
    const p = pinStr || pinDigits.join('');
    if (p.length !== 6) { setPinErr('Enter all 6 digits.'); return; }

    setPinLoading(true);
    setPinErr('');
    try {
      const res = await fetch(`${API}/api/security/pin/verify`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, pin: p }),
      });
      const data = await res.json();
      if (!res.ok) {
        setPinDigits(['', '', '', '', '', '']);
        document.getElementById('sl-pin-0')?.focus();
        throw new Error(data.error || 'PIN verification failed');
      }
      localStorage.setItem('authToken', data.token);
      setBanner({ text: 'PIN accepted! Signing you in…', type: 'success' });
      closeModal();
      setTimeout(() => navigate('/processing'), 800);
    } catch (err) {
      setPinErr(err.message);
    } finally {
      setPinLoading(false);
    }
  };

  // ─────────────────────────────────────────────
  // FACE LOGIN
  // ─────────────────────────────────────────────
  const startFaceCamera = async () => {
    if (!email) { setFaceStatus('Please enter your email address first.'); setFaceError(true); return; }
    setFaceStatus('Loading face models…');
    setFaceError(false);
    setFaceConf(null);
    setFaceScanLoading(true);
    try {
      await faceService.loadModels();
      setFaceStatus('Starting camera…');
      await faceService.startCamera(videoRef.current);
      setCamOn(true);
      setFaceStatus('Position your face in the frame, then click Scan.');
      setFaceError(false);
    } catch (err) {
      setFaceStatus(err.message);
      setFaceError(true);
    } finally {
      setFaceScanLoading(false);
    }
  };

  const stopFaceCamera = useCallback(() => {
    faceService.stopCamera();
    setCamOn(false);
    setFaceConf(null);
    setFaceStatus('');
    setFaceError(false);
  }, []);

  const scanFace = async () => {
    if (!email) { setFaceStatus('Please enter your email address first.'); setFaceError(true); return; }
    if (!videoRef.current) return;

    setFaceScanLoading(true);
    setFaceStatus('Scanning your face… hold still.');
    setFaceError(false);
    setFaceConf(null);

    try {
      const result = await faceService.getBestLoginDescriptor(videoRef.current, 6);

      if (!result || !result.descriptor) {
        setFaceStatus('No face detected. Ensure good lighting and look at the camera.');
        setFaceError(true);
        setFaceScanLoading(false);
        return;
      }

      setFaceConf(Math.round(result.confidence * 100));
      setFaceStatus('Verifying identity…');

      const res = await fetch(`${API}/api/security/facial/verify`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, facialDescriptor: result.descriptor }),
      });
      const data = await res.json();

      if (!res.ok) {
        setFaceStatus(data.error || 'Face not recognized. Please try again.');
        setFaceError(true);
        setFaceConf(null);
        setFaceScanLoading(false);
        return;
      }

      setFaceStatus(`✓ Match! ${data.similarity}% confidence`);
      setFaceConf(data.similarity);
      localStorage.setItem('authToken', data.token);
      setBanner({ text: 'Face ID accepted! Signing you in…', type: 'success' });
      stopFaceCamera();
      closeModal();
      setTimeout(() => navigate('/processing'), 800);
    } catch (err) {
      setFaceStatus('Scan error: ' + err.message);
      setFaceError(true);
    } finally {
      setFaceScanLoading(false);
    }
  };

  // ─────────────────────────────────────────────
  // OAUTH
  // ─────────────────────────────────────────────
  const handleSocial = (provider) => {
    setSocialLoading(provider);
    window.location.href = `${API}/api/oauth/${provider.toLowerCase()}`;
  };

  // ─────────────────────────────────────────────
  // MODAL MANAGEMENT
  // ─────────────────────────────────────────────
  const openScreen = (s) => {
    setScreen(s);
    setPinErr('');
    setPinDigits(['', '', '', '', '', '']);
    setResetMsg(null);
    setFaceStatus('');
    setFaceError(false);
    if (s === SCREEN.RESET) setResetEmail(email);
  };

  const closeModal = () => {
    stopFaceCamera();
    setScreen(SCREEN.NONE);
  };

  // Focus first PIN digit when PIN screen opens
  useEffect(() => {
    if (screen === SCREEN.PIN) {
      setTimeout(() => document.getElementById('sl-pin-0')?.focus(), 120);
    }
  }, [screen]);

  // ─────────────────────────────────────────────
  // RENDER
  // ─────────────────────────────────────────────
  const anyLoading = loading || !!socialLoading;

  return (
    <>
      <GlobalStyle />
      <Page>
        <PanelWrapper>

          {/* ── CAROUSEL ── */}
          <CarouselPanel>
            {SLIDES.map((s, i) => (
              <Slide key={i} $active={slide === i}>
                <img src={s.image} alt="" />
              </Slide>
            ))}
            <SlideOverlay />
            <CarouselBrand><BrandDot /><BrandLabel>EyePulse AI</BrandLabel></CarouselBrand>
            <CornerTL />
            <SlideCaption key={slide}>
              <SlideNumber>0{slide + 1} / 0{SLIDES.length}</SlideNumber>
              <SlideTitle>
                {SLIDES[slide].title[0]}<br /><em>{SLIDES[slide].title[1]}</em>
              </SlideTitle>
              <SlideSubtext>{SLIDES[slide].sub}</SlideSubtext>
            </SlideCaption>
            <DotsRow>
              {SLIDES.map((_, i) => (
                <Dot key={i} $active={slide === i} onClick={() => setSlide(i)} />
              ))}
            </DotsRow>
          </CarouselPanel>

          {/* ── SIGN IN PANEL ── */}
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

            {banner && <Banner $type={banner.type}>{banner.text}</Banner>}

            <form onSubmit={handleSubmit}>
              <Field>
                <Label>Email Address</Label>
                <Input
                  type="email" value={email} onChange={e => setEmail(e.target.value)}
                  placeholder="hello@eyepulse.com" required disabled={anyLoading}
                />
              </Field>
              <Field>
                <Label>Password</Label>
                <Input
                  type="password" value={password} onChange={e => setPassword(e.target.value)}
                  placeholder="··········" required disabled={anyLoading}
                />
                {/* "Forgot password?" opens the menu modal */}
                <button
                  type="button"
                  onClick={() => openScreen(SCREEN.FORGOT_MENU)}
                  style={{
                    background: 'none', border: 'none', padding: 0, cursor: 'pointer',
                    fontSize: '0.7rem', color: '#B28B5E', marginTop: '0.45rem',
                    display: 'block', textAlign: 'right', width: '100%',
                  }}
                >
                  Forgot password or try another way →
                </button>
              </Field>

              <PrimaryBtn type="submit" disabled={anyLoading}>
                {loading ? <SpinIcon>↻</SpinIcon> : null}
                {loading ? ' Signing in…' : 'Access Dashboard'}
              </PrimaryBtn>
            </form>

            <Divider><span>or continue with</span></Divider>

            <SocialGrid>
              <SocialBtn onClick={() => handleSocial('Google')} disabled={anyLoading}>
                <GoogleIcon /><span>Google</span>
              </SocialBtn>
              <SocialBtn onClick={() => handleSocial('GitHub')} disabled={anyLoading}>
                <GithubIcon /><span>GitHub</span>
              </SocialBtn>
            </SocialGrid>

            <FooterRow>
              <RegisterLink to="/signup">New here? <strong>Create an account</strong></RegisterLink>
            </FooterRow>
            <Tagline>Secure · Intelligent · Real-time</Tagline>
          </SignInPanel>

        </PanelWrapper>

        {/* ─── MODALS ─── */}
        {screen !== SCREEN.NONE && (
          <Overlay onClick={closeModal}>
            <Modal onClick={e => e.stopPropagation()}>
              <ModalClose onClick={closeModal}>✕</ModalClose>

              {/* ── "Forgot / Other ways" menu ── */}
              {screen === SCREEN.FORGOT_MENU && (
                <>
                  <ModalTitle>Sign in another way</ModalTitle>
                  <ModalSub>Choose how you'd like to access your account</ModalSub>
                  <WaysMenu>
                    <WayBtn onClick={() => openScreen(SCREEN.RESET)}>
                      <WayIcon>📧</WayIcon>
                      <WayText>
                        <div className="title">Reset via Email</div>
                        <div className="sub">Receive a password reset link</div>
                      </WayText>
                    </WayBtn>

                    <WayBtn
                      onClick={() => openScreen(SCREEN.PIN)}
                      disabled={!methods.pin}
                      title={!methods.pin ? 'PIN not set up for this account' : ''}
                    >
                      <WayIcon>🔐</WayIcon>
                      <WayText>
                        <div className="title">Sign in with PIN</div>
                        <div className="sub">
                          {methods.pin ? 'Use your 6-digit security PIN' : 'PIN not configured for this account'}
                        </div>
                      </WayText>
                    </WayBtn>

                    <WayBtn
                      onClick={() => openScreen(SCREEN.FACE)}
                      disabled={!methods.facial}
                      title={!methods.facial ? 'Face ID not set up for this account' : ''}
                    >
                      <WayIcon>👤</WayIcon>
                      <WayText>
                        <div className="title">Sign in with Face ID</div>
                        <div className="sub">
                          {methods.facial ? 'Use facial recognition to sign in' : 'Face ID not configured for this account'}
                        </div>
                      </WayText>
                    </WayBtn>
                  </WaysMenu>
                </>
              )}

              {/* ── Reset password ── */}
              {screen === SCREEN.RESET && (
                <>
                  <BackBtn onClick={() => openScreen(SCREEN.FORGOT_MENU)}>← Back</BackBtn>
                  <ModalTitle>Reset Password</ModalTitle>
                  <ModalSub>Enter your email and we'll send a reset link</ModalSub>
                  {resetMsg && (
                    <Banner $type={resetMsg.type} style={{ marginBottom: '1rem' }}>{resetMsg.text}</Banner>
                  )}
                  <form onSubmit={handleReset}>
                    <Input
                      type="email" placeholder="your-email@domain.com"
                      value={resetEmail} onChange={e => setResetEmail(e.target.value)}
                      required style={{ marginBottom: '1rem' }}
                    />
                    <ActionBtn type="submit" disabled={loading}>
                      {loading ? '⏳ Sending…' : 'Send Reset Link'}
                    </ActionBtn>
                    <GhostActionBtn type="button" onClick={closeModal}>Cancel</GhostActionBtn>
                  </form>
                </>
              )}

              {/* ── PIN login ── */}
              {screen === SCREEN.PIN && (
                <>
                  <BackBtn onClick={() => openScreen(SCREEN.FORGOT_MENU)}>← Back</BackBtn>
                  <ModalTitle>Enter your PIN</ModalTitle>
                  <ModalSub>
                    Signing in as <strong>{email || '—'}</strong><br />
                    Enter your 6-digit security PIN
                  </ModalSub>

                  <PinContainer>
                    {pinDigits.map((d, i) => (
                      <PinDigit
                        key={i} id={`sl-pin-${i}`} type="password"
                        inputMode="numeric" maxLength="1" value={d}
                        onChange={e => handlePinDigit(i, e.target.value)}
                        onKeyDown={e => handlePinBackspace(e, i)}
                        $err={!!pinErr}
                      />
                    ))}
                  </PinContainer>

                  {pinErr && (
                    <p style={{ color: '#C0392B', fontSize: '0.75rem', textAlign: 'center', margin: '0 0 1rem' }}>
                      {pinErr}
                    </p>
                  )}

                  <ActionBtn
                    onClick={() => submitPin()}
                    disabled={pinDigits.some(d => !d) || pinLoading}
                  >
                    {pinLoading ? '⏳ Verifying…' : 'Verify PIN'}
                  </ActionBtn>
                  <GhostActionBtn onClick={closeModal}>Cancel</GhostActionBtn>
                </>
              )}

              {/* ── Face ID login ── */}
              {screen === SCREEN.FACE && (
                <>
                  <BackBtn onClick={() => { stopFaceCamera(); openScreen(SCREEN.FORGOT_MENU); }}>← Back</BackBtn>
                  <ModalTitle>Face ID</ModalTitle>
                  <ModalSub>
                    Signing in as <strong>{email || '—'}</strong>
                  </ModalSub>

                  <CamBox $scanning={camOn}>
                    <CamVideo ref={videoRef} autoPlay playsInline muted />
                    {!camOn && (
                      <CamStartOverlay>
                        <CamStartBtn onClick={startFaceCamera} disabled={faceScanLoading}>
                          {faceScanLoading ? '⏳ Loading…' : '📷 Start Camera'}
                        </CamStartBtn>
                        {faceStatus && (
                          <p style={{ color: faceError ? '#C0392B' : 'rgba(255,255,255,0.75)', fontSize: '0.78rem', margin: 0, textAlign: 'center', padding: '0 1rem' }}>
                            {faceStatus}
                          </p>
                        )}
                      </CamStartOverlay>
                    )}
                    {camOn && <FaceGuide />}
                  </CamBox>

                  {camOn && (
                    <>
                      <FaceStatusBar $error={faceError}>{faceStatus}</FaceStatusBar>
                      {faceConf !== null && (
                        <ConfBar $pct={faceConf}><div /></ConfBar>
                      )}
                      <ActionBtn onClick={scanFace} disabled={faceScanLoading}>
                        {faceScanLoading ? '⏳ Scanning…' : '🔍 Scan Face'}
                      </ActionBtn>
                      <GhostActionBtn onClick={() => { stopFaceCamera(); }}>Stop Camera</GhostActionBtn>
                    </>
                  )}
                  {!camOn && <GhostActionBtn style={{ marginTop: '0.5rem' }} onClick={closeModal}>Cancel</GhostActionBtn>}
                </>
              )}

            </Modal>
          </Overlay>
        )}

      </Page>
    </>
  );
}
