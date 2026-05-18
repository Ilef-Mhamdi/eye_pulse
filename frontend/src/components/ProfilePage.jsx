// ProfilePage.jsx – Cinematic Full‑Screen Hero with Fixed Video Background + Dashboard Below
import React, { useState, useEffect, useRef, useCallback, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import styled, { keyframes, createGlobalStyle } from 'styled-components';
import { motion, AnimatePresence } from 'framer-motion';
import withAuth from "../utils/withauth";
import logoImage from "./logo_eyepulse (1).png";
import useAuthAxios from "../utils/axiostoken";
import { jwtDecode } from "jwt-decode";
import SecuritySettings from './SecuritySettings';

// 🔽 YOUR REAL VIDEO – adjust path if needed
import surveillanceVideo from "./videos/surveillance.mp4";

import {
  FiUser, FiMail, FiShield, FiCamera, FiPlus, FiTrash2, FiEdit2, FiSave,
  FiX, FiLock, FiKey, FiCheck, FiAlertCircle, FiActivity, FiClock, FiVideo,
  FiMapPin, FiSettings, FiLogOut, FiUpload, FiEye, FiEyeOff,
  FiCalendar, FiShare2, FiRefreshCw, FiDatabase, FiBarChart2,
  FiSun, FiMoon, FiMonitor, FiAward, FiStar, FiCpu, FiHardDrive, FiShieldOff,
  FiCheckCircle, FiGlobe, FiSmartphone, FiMonitor as FiDesktop,
  FiInfo, FiCopy, FiChevronLeft, FiChevronRight, FiChevronDown, FiArrowUp, FiTrendingUp,
  FiGrid, FiMenu, FiHeart, FiZap, FiHelpCircle, FiLifeBuoy, FiBookOpen,
  FiCreditCard, FiServer, FiLink, FiSliders, FiRadio, FiTarget
} from 'react-icons/fi';
import { FaRegClock, FaShieldAlt, FaChartLine, FaRocket, FaServer, FaBrain, FaNetworkWired, FaIdCard, FaUserCircle, FaPlug, FaQrcode } from 'react-icons/fa';

// ======================
// GLOBAL STYLES & KEYFRAMES
// ======================
const GlobalStyle = createGlobalStyle`
  @import url('https://fonts.googleapis.com/css2?family=Inter:ital,wght@0,300;0,400;0,500;0,600;0,700;0,800;1,400&family=Cormorant+Garamond:ital,wght@0,400;0,500;0,600;0,700;1,400;1,500;1,600&display=swap');

  *, *::before, *::after {
    margin: 0;
    padding: 0;
    box-sizing: border-box;
  }

  html {
    height: 100%;
    overflow-x: hidden;
    scroll-behavior: smooth;
  }

  body {
    height: 100%;
    margin: 0;
    padding: 0;
    overflow-x: hidden;
    font-family: 'Inter', system-ui, -apple-system, sans-serif;
    background: ${p => p.theme?.background || '#F9F6F0'};
    color: ${p => p.theme?.text || '#2E241F'};
  }

  #root {
    min-height: 100%;
    display: flex;
    flex-direction: column;
  }

  ::-webkit-scrollbar { width: 5px; height: 5px; }
  ::-webkit-scrollbar-track { background: rgba(199, 168, 123, 0.08); border-radius: 10px; }
  ::-webkit-scrollbar-thumb { background: #D6C5A9; border-radius: 10px; }
  ::selection { background: rgba(214, 197, 169, 0.25); color: #2E241F; }
`;

const shimmerGold = keyframes`
  0% { background-position: -200% center; }
  100% { background-position: 200% center; }
`;

const glowPulse = keyframes`
  0% { box-shadow: 0 0 0 0 rgba(214, 197, 169, 0.4); }
  70% { box-shadow: 0 0 0 15px rgba(214, 197, 169, 0); }
  100% { box-shadow: 0 0 0 0 rgba(214, 197, 169, 0); }
`;

const floatText = keyframes`
  0% { transform: translateY(0px); opacity: 0.9; }
  50% { transform: translateY(-8px); opacity: 1; }
  100% { transform: translateY(0px); opacity: 0.9; }
`;

const fadeInUp = keyframes`
  from { opacity: 0; transform: translateY(30px); filter: blur(2px); }
  to { opacity: 1; transform: translateY(0); filter: blur(0); }
`;

const spin = keyframes`
  to { transform: rotate(360deg); }
`;

const modalFadeIn = keyframes`
  from { opacity: 0; backdrop-filter: blur(0px); }
  to { opacity: 1; backdrop-filter: blur(24px); }
`;

// ======================
// BEIGE LUXURY THEMES
// ======================
const champagneTheme = {
  background: '#FAF6F0',
  surface: 'rgba(255, 253, 250, 0.96)',
  surfaceHover: 'rgba(255, 253, 250, 1)',
  surfaceGlass: 'rgba(255, 252, 245, 0.88)',
  surfaceGlassHeavy: 'rgba(255, 252, 245, 0.96)',
  text: '#2E241F',
  textSecondary: '#8B7355',
  textMuted: '#C4B5A0',
  border: 'rgba(214, 197, 169, 0.25)',
  borderHover: 'rgba(214, 197, 169, 0.5)',
  accent: '#D6C5A9',
  accentDark: '#BFAF91',
  accentLight: '#EFE5D5',
  accentGold: '#D6C5A9',
  inputBg: 'rgba(255, 255, 255, 0.98)',
  navBg: 'rgba(46, 36, 31, 0.92)',
  success: '#8B6B4A',
  error: '#B76E6E',
  warning: '#D4A373',
  iconColor: '#D6C5A9',
  divider: 'rgba(214, 197, 169, 0.12)',
  shadow: '0 20px 35px -12px rgba(0,0,0,0.06), 0 0 0 1px rgba(214,197,169,0.06)',
  shadowHover: '0 30px 45px -12px rgba(0,0,0,0.1), 0 0 0 1px rgba(214,197,169,0.12)',
  shadowGlow: '0 0 15px rgba(214,197,169,0.2)',
};

const taupeTheme = {
  background: '#EBE3D5',
  surface: 'rgba(235, 227, 213, 0.96)',
  surfaceHover: 'rgba(235, 227, 213, 1)',
  surfaceGlass: 'rgba(235, 227, 213, 0.88)',
  surfaceGlassHeavy: 'rgba(235, 227, 213, 0.96)',
  text: '#2C2418',
  textSecondary: '#7A684E',
  textMuted: '#B5A282',
  border: 'rgba(191, 175, 145, 0.3)',
  borderHover: 'rgba(191, 175, 145, 0.6)',
  accent: '#CBB99C',
  accentDark: '#A8906D',
  accentLight: '#E8DDCD',
  accentGold: '#CBB99C',
  inputBg: 'rgba(255, 255, 255, 0.95)',
  navBg: 'rgba(44, 36, 24, 0.92)',
  success: '#8B6B4A',
  error: '#B76E6E',
  warning: '#D4A373',
  iconColor: '#CBB99C',
  divider: 'rgba(191, 175, 145, 0.15)',
  shadow: '0 20px 35px -12px rgba(0,0,0,0.08), 0 0 0 1px rgba(191,175,145,0.08)',
  shadowHover: '0 30px 45px -12px rgba(0,0,0,0.12), 0 0 0 1px rgba(191,175,145,0.15)',
  shadowGlow: '0 0 12px rgba(191,175,145,0.2)',
};

// ======================
// ✅ FIXED: CINEMATIC VIDEO BACKGROUND
// position: fixed, z-index: 0, full viewport, never scrolls
// ======================
const FixedVideoBackground = styled.div`
  position: fixed;
  top: 0;
  left: 0;
  width: 100vw;
  height: 100vh;
  min-height: 100vh; 
  overflow: hidden;
  z-index: 0;
  background: #0a0a0a;
  padding: 0;
`;

// ✅ FIXED: GPU-promoted video element, no sub-pixel gaps
const HeroVideo = styled.video`
  position: absolute;
  top: 0;
  left: 0;
  width: 100vw;
  height: 100%;
  min-height: 100vh;
  object-fit: cover;
  object-position: center center;
  display: block;
  margin: 0;
  padding: 0;

  will-change: transform;
`;

// ✅ FIXED: HeroSection — transparent, min-height 100vh, no overflow hidden
const HeroSection = styled.section`
  position: relative;
  width: 100%;
  min-height: 100vh;
  z-index: 1;
  margin: 0;
  padding: 0;
  background: transparent;
  display: flex;
  flex-direction: column;
`;

// ✅ FIXED: Overlay uses absolute inset 0, z-index 2, pointer-events none
const HeroOverlay = styled.div`
  position: absolute;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
  background: radial-gradient(
    ellipse at center,
    rgba(235, 222, 200, 0.35) 0%,
    rgba(20, 14, 10, 0.55) 100%
  );
  backdrop-filter: blur(1.5px);
  z-index: 2;
  pointer-events: none;
`;

// ✅ FIXED: HeroContent z-index 3 — above overlay, centered with min-height
const HeroContent = styled.div`
  position: relative;
  z-index: 3;
  flex: 1;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  text-align: center;
  padding: 0 2rem;
  color: #2E241F;
  min-height: 100vh;
`;

const HeroTitle = styled(motion.h1)`
  font-family: 'Cormorant Garamond', serif;
  font-size: clamp(2rem, 6vw, 5rem);
  font-weight: 500;
  letter-spacing: -0.02em;
  margin-bottom: 0.5rem;
  background: linear-gradient(135deg, #FFFFFF 30%, #D6C5A9 70%);
  background-clip: text;
  -webkit-background-clip: text;
  color: transparent;
  text-shadow: none;
`;

const HeroSubtitle = styled(motion.p)`
  font-size: clamp(0.9rem, 2vw, 1.2rem);
  font-weight: 400;
  letter-spacing: 3px;
  text-transform: uppercase;
  color: rgba(255, 255, 255, 0.8);
  margin-bottom: 1rem;
  word-break: keep-all;
`;

const HeroTagline = styled(motion.div)`
  font-size: clamp(0.7rem, 1.5vw, 0.9rem);
  font-weight: 500;
  letter-spacing: 6px;
  color: ${p => p.theme.accentDark};
  background: rgba(255, 252, 245, 0.12);
  backdrop-filter: blur(8px);
  padding: 0.4rem 1.2rem;
  border-radius: 2rem;
  display: inline-block;
  margin-bottom: 2rem;
  border: 1px solid rgba(214, 197, 169, 0.5);
  color: #D6C5A9;
`;

const CTAGlowButton = styled(motion.button)`
  background: linear-gradient(135deg, #D6C5A9 0%, #BFAF91 100%);
  border: none;
  padding: 0.9rem 2.2rem;
  border-radius: 3rem;
  font-size: 0.9rem;
  font-weight: 600;
  letter-spacing: 1.5px;
  text-transform: uppercase;
  color: #2E241F;
  cursor: pointer;
  display: inline-flex;
  align-items: center;
  gap: 0.6rem;
  box-shadow: 0 8px 25px rgba(191, 175, 145, 0.3);
  transition: all 0.3s cubic-bezier(0.2, 0.9, 0.4, 1);
  margin-top: 1rem;

  &:hover {
    transform: translateY(-3px);
    box-shadow: 0 15px 35px rgba(191, 175, 145, 0.5);
    background: linear-gradient(135deg, #EFE5D5 0%, #D6C5A9 50%, #BFAF91 100%);
    letter-spacing: 2px;
  }
`;

// ✅ FIXED: ScrollHint z-index 3, white text for visibility on dark video
const ScrollHint = styled(motion.div)`
  position: absolute;
  bottom: 2rem;
  left: 0;
  right: 0;
  text-align: center;
  font-size: 0.7rem;
  color: rgba(255, 255, 255, 0.7);
  z-index: 3;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 0.3rem;
  cursor: pointer;
  letter-spacing: 2px;
  text-transform: uppercase;
  svg {
    animation: ${floatText} 1.5s infinite;
    color: rgba(214, 197, 169, 0.9);
  }
`;

// ✅ FIXED: DashboardContainer — solid background, z-index 5, covers fixed video on scroll
const DashboardContainer = styled.div`
  position: relative;
  z-index: 5;
  background: ${p => p.theme.background};
  margin-top: 0;

  padding-top: 2rem;
  min-height: 100vh;
  transition: background 0.4s ease;
  isolation: isolate;

`;

// ======================
// REST OF STYLED COMPONENTS (unchanged)
// ======================
const TopBar = styled.div`
  position: fixed;
  top: 0;
  left: 0;
  right: 0;
  height: 2px;
  background: linear-gradient(90deg, ${p => p.theme.accent}, ${p => p.theme.accentDark}, ${p => p.theme.accent});
  background-size: 200% 100%;
  animation: ${shimmerGold} 4s linear infinite;
  z-index: 1001;
`;

const NavBar = styled.nav`
  position: fixed;
  top: 0;
  left: 0;
  right: 0;
  z-index: 1000;
  padding: 0.8rem 2.5rem;
  background: ${p => p.$scrolled ? p.theme.navBg : 'transparent'};
  backdrop-filter: ${p => p.$scrolled ? 'blur(24px)' : 'none'};
  transition: all 0.3s cubic-bezier(0.2, 0.9, 0.4, 1);
  border-bottom: ${p => p.$scrolled ? `1px solid rgba(214, 197, 169, 0.12)` : 'none'};

  @media (max-width: 768px) { padding: 0.6rem 1.2rem; }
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
  gap: 10px;
  cursor: pointer;
  img { height: 30px; width: auto; transition: transform 0.2s ease; &:hover { transform: scale(1.02); } }
  span {
    font-family: 'Cormorant Garamond', serif;
    font-size: 1.1rem;
    font-weight: 500;
    letter-spacing: 2px;
    background: linear-gradient(135deg, #FFFFFF 0%, #D6C5A9 100%);
    -webkit-background-clip: text;
    background-clip: text;
    color: transparent;
  }
`;

const NavLinks = styled.div`
  display: flex;
  gap: 1.5rem;
  align-items: center;
  @media (max-width: 768px) { display: none; }
`;

const NavLink = styled.a`
  color: rgba(255, 255, 255, 0.75);
  text-decoration: none;
  font-size: 0.65rem;
  font-weight: 500;
  letter-spacing: 1.5px;
  text-transform: uppercase;
  transition: all 0.3s ease;
  cursor: pointer;
  &:hover { color: #D6C5A9; letter-spacing: 2px; }
`;

const ThemeToggle = styled.button`
  background: rgba(255, 255, 255, 0.08);
  border: 1px solid rgba(214, 197, 169, 0.4);
  border-radius: 2rem;
  padding: 0.3rem 1rem;
  cursor: pointer;
  color: rgba(255, 255, 255, 0.9);
  font-size: 0.65rem;
  font-weight: 500;
  letter-spacing: 0.5px;
  transition: all 0.3s ease;
  display: flex;
  align-items: center;
  gap: 0.4rem;
  backdrop-filter: blur(4px);
  &:hover {
    background: rgba(214, 197, 169, 0.25);
    color: #EFE5D5;
    border-color: rgba(214, 197, 169, 0.8);
    transform: translateY(-1px);
  }
`;

const LiveClock = styled.div`
  font-family: 'Inter', monospace;
  font-size: 0.7rem;
  font-weight: 500;
  color: ${p => p.theme.accent};
  background: rgba(214, 197, 169, 0.15);
  padding: 0.25rem 0.8rem;
  border-radius: 40px;
  letter-spacing: 0.5px;
  display: inline-flex;
  align-items: center;
  gap: 6px;
  backdrop-filter: blur(4px);
`;

const ProfileHeaderCard = styled.div`
  max-width: 1400px;
  margin: 0 auto 1.5rem;
  padding: 0 1.5rem;
  position: relative;
  z-index: 2;
  @media (max-width: 768px) { padding: 0 1rem; }
`;

const IdentityGlass = styled.div`
  display: flex;
  align-items: flex-end;
  gap: 1.5rem;
  flex-wrap: wrap;
  background: ${p => p.theme.surfaceGlassHeavy};
  backdrop-filter: blur(24px);
  border-radius: 2rem;
  padding: 1rem 2rem;
  border: 1px solid ${p => p.theme.border};
  box-shadow: ${p => p.theme.shadow};
  transition: all 0.3s cubic-bezier(0.2, 0.9, 0.4, 1);
  &:hover {
    box-shadow: ${p => p.theme.shadowHover};
    border-color: ${p => p.theme.borderHover};
  }
  @media (max-width: 768px) {
    flex-direction: column;
    align-items: center;
    text-align: center;
    padding: 1.2rem;
    gap: 0.8rem;
  }
`;

const AvatarRing = styled.div`
  position: relative;
  cursor: pointer;
  flex-shrink: 0;
  margin-top: -55px;
  @media (max-width: 768px) { margin-top: -40px; }

  &::before {
    content: '';
    position: absolute;
    inset: -8px;
    border-radius: 50%;
    background: linear-gradient(135deg, ${p => p.theme.accent}, ${p => p.theme.accentDark});
    opacity: 0.5;
    z-index: 0;
    transition: all 0.3s ease;
    filter: blur(3px);
  }
  &:hover::before { opacity: 0.8; transform: scale(1.02); animation: ${glowPulse} 1.5s infinite; }
`;

const AvatarWrapper = styled.div`
  width: 90px;
  height: 90px;
  border-radius: 50%;
  background: linear-gradient(135deg, ${p => p.theme.accentLight}, ${p => p.theme.accent});
  display: flex;
  align-items: center;
  justify-content: center;
  overflow: hidden;
  position: relative;
  z-index: 1;
  border: 3px solid ${p => p.theme.background};
  box-shadow: 0 12px 25px rgba(0, 0, 0, 0.1);
  transition: all 0.3s cubic-bezier(0.16, 1, 0.3, 1);
  &:hover { transform: scale(1.02); }
  img { width: 100%; height: 100%; object-fit: cover; }
  svg { width: 36px; height: 36px; color: ${p => p.theme.accentDark}; }
`;

const AvatarOverlay = styled.div`
  position: absolute;
  inset: 0;
  background: rgba(0, 0, 0, 0.5);
  border-radius: 50%;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 0.2rem;
  opacity: 0;
  transition: opacity 0.3s ease;
  z-index: 2;
  backdrop-filter: blur(4px);
  ${AvatarRing}:hover & { opacity: 1; }
  svg { color: white; font-size: 14px; }
  span { color: white; font-size: 0.5rem; letter-spacing: 1px; text-transform: uppercase; font-weight: 600; }
`;

const IdentityInfo = styled.div` flex: 1; `;

const IdentityName = styled.h2`
  font-family: 'Cormorant Garamond', serif;
  font-size: clamp(1.4rem, 4vw, 2rem);
  font-weight: 500;
  color: ${p => p.theme.text};
  margin: 0 0 0.2rem 0;
  letter-spacing: -0.3px;
`;

const IdentityMeta = styled.div`
  display: flex;
  align-items: center;
  gap: 0.6rem;
  flex-wrap: wrap;
  color: ${p => p.theme.textSecondary};
  font-size: 0.7rem;
`;

const Pill = styled.span`
  display: inline-flex;
  align-items: center;
  gap: 5px;
  padding: 0.2rem 0.7rem;
  border-radius: 2rem;
  font-size: 0.55rem;
  font-weight: 600;
  letter-spacing: 0.6px;
  text-transform: uppercase;
  background: ${p =>
    p.variant === 'gold'
      ? `linear-gradient(135deg, ${p.theme.accentLight}, rgba(214,197,169,0.2))`
      : p.variant === 'success'
      ? `${p.theme.success}12`
      : `${p.theme.accentLight}40`};
  color: ${p =>
    p.variant === 'gold'
      ? p.theme.accentDark
      : p.variant === 'success'
      ? p.theme.success
      : p.theme.textSecondary};
  border: 1px solid ${p =>
    p.variant === 'gold'
      ? `${p.theme.accent}40`
      : p.variant === 'success'
      ? `${p.theme.success}30`
      : `${p.theme.border}`};
`;

const WelcomeMessage = styled.div`
  margin-top: 0.3rem;
  font-size: 0.7rem;
  color: ${p => p.theme.textSecondary};
  border-left: 3px solid ${p => p.theme.accent};
  padding-left: 0.7rem;
  background: ${p => p.theme.accentLight}30;
  border-radius: 0 6px 6px 0;
  strong { color: ${p => p.theme.accentDark}; font-weight: 600; }
`;

const LayoutContainer = styled.div`
  max-width: 1400px;
  margin: 0 auto 2rem;
  padding: 0 1.5rem;
  display: flex;
  gap: 1.8rem;
  position: relative;
  z-index: 2;

  @media (max-width: 1024px) {
    flex-direction: column;
    gap: 1.2rem;
    padding: 0 1rem;
  }
`;

const Sidebar = styled.aside`
  width: 260px;
  flex-shrink: 0;
  background: ${p => p.theme.surfaceGlass};
  backdrop-filter: blur(20px);
  border-radius: 1.5rem;
  border: 1px solid ${p => p.theme.border};
  padding: 1rem 0.6rem;
  height: fit-content;
  position: sticky;
  top: 90px;
  transition: all 0.3s ease;
  overflow-y: auto;
  max-height: calc(100vh - 160px);

  @media (max-width: 1024px) {
    width: 100%;
    position: relative;
    top: 0;
    overflow-x: auto;
    padding: 0.6rem;
    white-space: nowrap;
    display: flex;
    gap: 0.4rem;
    max-height: none;
    &::-webkit-scrollbar { display: none; }
  }
`;

const SidebarNav = styled.div`
  display: flex;
  flex-direction: column;
  gap: 0.2rem;

  @media (max-width: 1024px) {
    flex-direction: row;
    gap: 0.4rem;
  }
`;

const SidebarItem = styled(motion.button)`
  display: flex;
  align-items: center;
  gap: 0.7rem;
  padding: 0.6rem 0.9rem;
  width: 100%;
  background: ${p => p.$active ? `${p.theme.accentLight}80` : 'transparent'};
  border: 1px solid ${p => p.$active ? p.theme.accent : 'transparent'};
  border-radius: 0.9rem;
  color: ${p => p.$active ? p.theme.accentDark : p.theme.textSecondary};
  font-size: 0.75rem;
  font-weight: ${p => p.$active ? '600' : '500'};
  cursor: pointer;
  transition: all 0.2s ease;
  white-space: nowrap;

  svg {
    font-size: 1rem;
    color: ${p => p.$active ? p.theme.accent : p.theme.textMuted};
  }

  &:hover {
    background: ${p => p.theme.accentLight}60;
    border-color: ${p => p.theme.borderHover};
    color: ${p => p.theme.text};
    transform: translateX(4px);
  }

  @media (max-width: 1024px) {
    width: auto;
    padding: 0.4rem 0.9rem;
    &:hover { transform: translateY(-2px); }
  }
`;

const MainPanel = styled.div`
  flex: 1;
  min-width: 0;
  animation: ${fadeInUp} 0.4s ease;
  overflow-y: auto;
  max-height: calc(100vh - 160px);
  padding-right: 0.3rem;

  &::-webkit-scrollbar { width: 4px; }

  @media (max-width: 1024px) {
    max-height: none;
    overflow-y: visible;
  }
`;

const LuxCard = styled(motion.div)`
  background: ${p => p.theme.surfaceGlass};
  backdrop-filter: blur(16px);
  border-radius: 1.2rem;
  padding: 1rem 1.2rem;
  border: 1px solid ${p => p.theme.border};
  transition: all 0.3s cubic-bezier(0.2, 0.9, 0.4, 1);
  box-shadow: ${p => p.theme.shadow};
  margin-bottom: 1.2rem;

  &:hover {
    border-color: ${p => p.theme.borderHover};
    box-shadow: ${p => p.theme.shadowHover};
  }
`;

const CardHeader = styled.div`
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 0.8rem;
  padding-bottom: 0.5rem;
  border-bottom: 1px solid ${p => p.theme.divider};

  h3 {
    font-family: 'Cormorant Garamond', serif;
    font-size: 1.1rem;
    font-weight: 500;
    color: ${p => p.theme.text};
    display: flex;
    align-items: center;
    gap: 0.4rem;
    margin: 0;
    svg { color: ${p => p.theme.accent}; font-size: 0.9rem; }
  }
`;

const InfoRow = styled.div`
  display: flex;
  padding: 0.5rem 0;
  align-items: center;
  border-bottom: 1px solid ${p => p.theme.divider};
  &:last-child { border-bottom: none; }
  @media (max-width: 640px) { flex-direction: column; align-items: flex-start; gap: 0.3rem; }
`;

const InfoLabel = styled.div`
  width: 110px;
  font-size: 0.55rem;
  font-weight: 600;
  letter-spacing: 0.8px;
  text-transform: uppercase;
  color: ${p => p.theme.textMuted};
  display: flex;
  align-items: center;
  gap: 0.4rem;
  svg { color: ${p => p.theme.accent}; font-size: 0.65rem; }
  @media (max-width: 640px) { width: 100%; }
`;

const InfoValue = styled.div`
  flex: 1;
  color: ${p => p.theme.text};
  display: flex;
  align-items: center;
  gap: 0.5rem;
  flex-wrap: wrap;
  font-size: 0.75rem;
`;

const ElegantButton = styled.button`
  background: none;
  border: 1px solid ${p => p.theme.border};
  color: ${p => p.theme.textSecondary};
  cursor: pointer;
  padding: 0.25rem 0.7rem;
  display: inline-flex;
  align-items: center;
  gap: 0.3rem;
  font-size: 0.55rem;
  font-weight: 600;
  letter-spacing: 0.5px;
  text-transform: uppercase;
  transition: all 0.2s ease;
  border-radius: 0.6rem;
  backdrop-filter: blur(4px);
  &:hover {
    color: ${p => p.theme.accent};
    border-color: ${p => p.theme.accent}80;
    background: ${p => p.theme.accentLight}40;
    transform: translateY(-1px);
  }
`;

const GoldButton = styled.button`
  padding: 0.35rem 0.9rem;
  background: linear-gradient(135deg, #D6C5A9 0%, #BFAF91 100%);
  border: none;
  border-radius: 0.7rem;
  font-size: 0.6rem;
  font-weight: 600;
  letter-spacing: 0.8px;
  text-transform: uppercase;
  color: #2E241F;
  cursor: pointer;
  transition: all 0.3s cubic-bezier(0.16, 1, 0.3, 1);
  display: inline-flex;
  align-items: center;
  gap: 0.4rem;
  box-shadow: 0 1px 5px rgba(191, 175, 145, 0.2);
  &:hover {
    transform: translateY(-2px);
    box-shadow: 0 8px 20px rgba(191, 175, 145, 0.3);
    background: linear-gradient(135deg, #EFE5D5 0%, #D6C5A9 50%, #BFAF91 100%);
    letter-spacing: 1px;
  }
  &:disabled { opacity: 0.5; cursor: not-allowed; transform: none; }
`;

const Input = styled.input`
  padding: 0.45rem 0.7rem;
  border: 1px solid ${p => p.theme.border};
  border-radius: 0.7rem;
  font-size: 0.75rem;
  background: ${p => p.theme.inputBg};
  color: ${p => p.theme.text};
  font-family: 'Inter', sans-serif;
  transition: all 0.2s;
  &:focus {
    outline: none;
    border-color: ${p => p.theme.accent};
    box-shadow: 0 0 0 2px ${p => p.theme.accent}20;
  }
`;

const StatsGrid = styled.div`
  display: grid;
  grid-template-columns: repeat(2, 1fr);
  gap: 0.8rem;
  margin-bottom: 1rem;
  @media (max-width: 640px) { grid-template-columns: 1fr; }
`;

const StatCard = styled(motion.div)`
  background: ${p => p.theme.surfaceGlass};
  backdrop-filter: blur(16px);
  border-radius: 1rem;
  padding: 0.6rem 0.8rem;
  border: 1px solid ${p => p.theme.border};
  transition: all 0.3s ease;
  &:hover { transform: translateY(-2px); border-color: ${p => p.theme.borderHover}; }
  .value { font-family: 'Cormorant Garamond', serif; font-size: 1.4rem; font-weight: 500; color: ${p => p.theme.text}; }
  .label { font-size: 0.55rem; color: ${p => p.theme.textMuted}; text-transform: uppercase; letter-spacing: 0.5px; }
`;

const ActivityTimeline = styled.div`
  display: flex;
  flex-direction: column;
  gap: 0.6rem;
  max-height: 280px;
  overflow-y: auto;
  padding-right: 0.2rem;
`;

const ActivityItem = styled(motion.div)`
  display: flex;
  gap: 0.7rem;
  padding: 0.6rem;
  border-radius: 0.9rem;
  background: ${p => p.theme.surfaceHover};
  border: 1px solid ${p => p.theme.border};
  transition: all 0.2s ease;
  cursor: pointer;
  &:hover { transform: translateX(4px); border-color: ${p => p.theme.borderHover}; background: ${p => p.theme.surface}; }
  .icon { width: 32px; height: 32px; background: ${p => p.theme.accentLight}; border-radius: 0.7rem; display: flex; align-items: center; justify-content: center; color: ${p => p.theme.accent}; }
  .content p { margin: 0; font-size: 0.75rem; font-weight: 500; }
  .content small { font-size: 0.55rem; color: ${p => p.theme.textMuted}; display: block; margin-top: 0.15rem; }
`;

const CameraGrid = styled.div`
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(240px, 1fr));
  gap: 0.8rem;
  margin-top: 0.6rem;
  max-height: 280px;
  overflow-y: auto;
  padding-right: 0.2rem;
`;

const CameraCard = styled(motion.div)`
  background: ${p => p.theme.surfaceGlass};
  border-radius: 1rem;
  padding: 0.7rem;
  border: 1px solid ${p => p.theme.border};
  transition: all 0.3s ease;
  position: relative;
  &:hover { transform: translateY(-2px); box-shadow: ${p => p.theme.shadowHover}; }
  .status-dot {
    position: absolute;
    top: 0.6rem;
    right: 0.6rem;
    width: 7px;
    height: 7px;
    border-radius: 50%;
    background: ${p => p.$online ? p.theme.success : p.theme.error};
  }
`;

const SecurityScoreRing = styled.div`
  position: relative;
  width: 80px;
  height: 80px;
  margin: 0 auto;
  svg { transform: rotate(-90deg); width: 100%; height: 100%; }
  circle { fill: none; stroke-width: 6; stroke-linecap: round; }
  .bg { stroke: ${p => p.theme.border}; }
  .progress {
    stroke: ${p => p.theme.accent};
    stroke-dasharray: 264;
    stroke-dashoffset: ${p => 264 - (264 * p.$score) / 100};
    transition: stroke-dashoffset 0.6s ease;
  }
  .inner {
    position: absolute;
    inset: 0;
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    font-family: 'Cormorant Garamond', serif;
    font-size: 1.1rem;
    font-weight: 600;
    color: ${p => p.theme.text};
    span { font-size: 0.45rem; color: ${p => p.theme.textMuted}; }
  }
`;

const ModalOverlay = styled.div`
  position: fixed;
  inset: 0;
  background: rgba(250, 246, 240, 0.92);
  backdrop-filter: blur(20px);
  z-index: 2000;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 1.5rem;
  animation: ${modalFadeIn} 0.2s ease;
`;

const ModalContainer = styled(motion.div)`
  background: ${p => p.theme.surfaceGlassHeavy};
  backdrop-filter: blur(24px);
  border-radius: 1.5rem;
  width: 90%;
  max-width: 460px;
  padding: 1.2rem;
  box-shadow: 0 25px 50px rgba(0, 0, 0, 0.15);
  border: 1px solid ${p => p.theme.border};
`;

const ModalHeader = styled.div`
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 1rem;
  h3 { font-size: 1rem; font-weight: 600; color: ${p => p.theme.text}; margin: 0; }
`;

const VideoPreview = styled.video`
  width: 100%;
  border-radius: 0.7rem;
  margin: 0.5rem 0;
  border: 1px solid ${p => p.theme.border};
  background: #000;
`;

const LoadingSpinner = styled.div`
  display: flex;
  flex-direction: column;
  justify-content: center;
  align-items: center;
  min-height: 100vh;
  gap: 1rem;
  div {
    width: 42px;
    height: 42px;
    border: 2px solid ${p => p.theme.border};
    border-top-color: ${p => p.theme.accent};
    border-radius: 50%;
    animation: ${spin} 0.8s linear infinite;
  }
  span {
    font-family: 'Cormorant Garamond', serif;
    font-size: 0.9rem;
    color: ${p => p.theme.textMuted};
    letter-spacing: 1px;
  }
`;

const MessageBanner = styled(motion.div)`
  padding: 0.5rem 1rem;
  border-radius: 0.7rem;
  margin-bottom: 1rem;
  font-size: 0.7rem;
  font-weight: 500;
  display: flex;
  align-items: center;
  gap: 0.5rem;
  background: ${p => p.$type === 'success' ? `${p.theme.success}10` : `${p.theme.error}10`};
  color: ${p => p.$type === 'success' ? p.theme.success : p.theme.error};
  border: 1px solid ${p => p.$type === 'success' ? `${p.theme.success}30` : `${p.theme.error}30`};
  border-left: 3px solid ${p => p.$type === 'success' ? p.theme.success : p.theme.error};
`;

const HealthMetric = styled.div`
  display: flex;
  justify-content: space-between;
  padding: 0.4rem 0;
  border-bottom: 1px dashed ${p => p.theme.divider};
  &:last-child { border-bottom: none; }
  .label { font-size: 0.6rem; color: ${p => p.theme.textMuted}; display: flex; align-items: center; gap: 0.3rem; }
  .value { font-size: 0.7rem; font-weight: 500; color: ${p => p.theme.text}; font-family: monospace; }
`;

const ViewModal = styled(ModalContainer)`
  max-width: 720px;
  .video-container { video, img { width: 100%; border-radius: 0.8rem; background: #000; } }
`;

// ======================
// UTILITIES
// ======================
const safeLocalStorage = {
  getItem: (key) => { try { return localStorage.getItem(key); } catch(e) { return null; } },
  setItem: (key, value) => { try { localStorage.setItem(key, value); } catch(e) {} },
  removeItem: (key) => { try { localStorage.removeItem(key); } catch(e) {} },
};

// ======================
// UNIFIED SECURITY MODULE
// ======================
const UnifiedSecurityModule = ({ theme, securityScore, twoFactorEnabled, handleTwoFactorToggle, sessionHistory, handleRevokeSession }) => {
  return (
    <LuxCard theme={theme}>
      <CardHeader theme={theme}>
        <h3><FaShieldAlt /> Security Command Center</h3>
        <Pill variant="gold" theme={theme}>
          {twoFactorEnabled ? '2FA Active' : '2FA Inactive'}
        </Pill>
      </CardHeader>

      <div style={{ display: 'flex', gap: '1.5rem', flexWrap: 'wrap', marginBottom: '1rem' }}>
        <div style={{ flex: '0 0 auto', textAlign: 'center' }}>
          <SecurityScoreRing $score={securityScore} theme={theme}>
            <svg viewBox="0 0 100 100" width="80" height="80">
              <circle className="bg" cx="50" cy="50" r="42" />
              <circle className="progress" cx="50" cy="50" r="42" />
            </svg>
            <div className="inner" style={{ fontSize: '1.1rem' }}>{securityScore}<span style={{ fontSize: '0.5rem' }}>Score</span></div>
          </SecurityScoreRing>
        </div>

        <div style={{ flex: 1, minWidth: '160px' }}>
          <InfoRow theme={theme}>
            <InfoLabel theme={theme}><FiLock size={10} /> Two-Factor Auth</InfoLabel>
            <InfoValue theme={theme}>
              <GoldButton onClick={handleTwoFactorToggle} style={{ padding: '0.25rem 0.7rem', fontSize: '0.55rem' }}>
                {twoFactorEnabled ? 'Disable 2FA' : 'Enable 2FA'}
              </GoldButton>
            </InfoValue>
          </InfoRow>
          <InfoRow theme={theme}>
            <InfoLabel theme={theme}><FiShield size={10} /> Active Sessions</InfoLabel>
            <InfoValue theme={theme}>{sessionHistory.filter(s => s.active).length} devices</InfoValue>
          </InfoRow>
          <InfoRow theme={theme}>
            <InfoLabel theme={theme}><FiClock size={10} /> Last Security Check</InfoLabel>
            <InfoValue theme={theme}>Today, {new Date().toLocaleTimeString()}</InfoValue>
          </InfoRow>
        </div>
      </div>

      <div style={{ marginTop: '0.5rem', borderTop: `1px solid ${theme.divider}`, paddingTop: '0.8rem' }}>
        <SecuritySettings theme={theme} onSettingsChange={() => {}} compact />
      </div>

      {sessionHistory.filter(s => s.active).length > 0 && (
        <div style={{ marginTop: '0.8rem' }}>
          <div style={{ fontSize: '0.6rem', fontWeight: 600, marginBottom: '0.4rem', color: theme.textMuted }}>Active Sessions</div>
          {sessionHistory.filter(s => s.active).slice(0, 2).map(session => (
            <InfoRow key={session._id} theme={theme} style={{ padding: '0.3rem 0' }}>
              <InfoLabel theme={theme} style={{ width: '80px' }}>{session.device || 'Device'}</InfoLabel>
              <InfoValue theme={theme}>
                {session.location || '—'}
                <ElegantButton onClick={() => handleRevokeSession(session._id)} style={{ padding: '0.15rem 0.5rem' }}>Revoke</ElegantButton>
              </InfoValue>
            </InfoRow>
          ))}
          {sessionHistory.filter(s => s.active).length > 2 && (
            <div style={{ fontSize: '0.55rem', textAlign: 'right', marginTop: '0.2rem' }}>
              +{sessionHistory.filter(s => s.active).length - 2} more
            </div>
          )}
        </div>
      )}
    </LuxCard>
  );
};

// ======================
// MAIN COMPONENT
// ======================
const ProfilePage = () => {
  const navigate = useNavigate();
  const axiosInstance = useAuthAxios();
  const fileInputRef = useRef(null);
  const dashboardRef = useRef(null);
  const [scrolled, setScrolled] = useState(false);
  const [loading, setLoading] = useState(true);
  const [currentTime, setCurrentTime] = useState(new Date());
  const [user, setUser] = useState({ name: '', email: '', role: 'user', avatar: null, memberSince: '', lastLogin: '' });
  const [editingField, setEditingField] = useState(null);
  const [editValue, setEditValue] = useState('');
  const [showAddCameraModal, setShowAddCameraModal] = useState(false);
  const [showViewCameraModal, setShowViewCameraModal] = useState(false);
  const [selectedCamera, setSelectedCamera] = useState(null);
  const [newCamera, setNewCamera] = useState({ name: '', location: '', url: '', type: 'ip' });
  const [cameras, setCameras] = useState([]);
  const [stats, setStats] = useState({ totalVideos: 0, totalDetections: 0, activeCameras: 0, thisWeek: 0, accuracy: 0 });
  const [message, setMessage] = useState(null);
  const [uploadingAvatar, setUploadingAvatar] = useState(false);
  const [recentActivity, setRecentActivity] = useState([]);
  const [themeMode, setThemeMode] = useState('champagne');
  const [twoFactorEnabled, setTwoFactorEnabled] = useState(false);
  const [sessionHistory, setSessionHistory] = useState([]);
  const [savingPreferences, setSavingPreferences] = useState(false);
  const [webcamStream, setWebcamStream] = useState(null);
  const [viewStream, setViewStream] = useState(null);
  const videoPreviewRef = useRef(null);
  const viewVideoRef = useRef(null);
  const [lastUpdated, setLastUpdated] = useState(new Date());
  const [weeklyTrends, setWeeklyTrends] = useState([0, 0, 0, 0, 0, 0, 0]);
  const [securityScore, setSecurityScore] = useState(70);
  const [systemMetrics, setSystemMetrics] = useState({ uptime: null, cpu: null, memory: null, latency: null, status: 'unknown' });
  const [activeTab, setActiveTab] = useState('personalInfo');

  const theme = themeMode === 'champagne' ? champagneTheme : taupeTheme;

  const sidebarItems = [
    { id: 'personalInfo', label: 'Personal Information', icon: <FiUser /> },
    { id: 'statistics', label: 'Statistics & Activity', icon: <FiBarChart2 /> },
    { id: 'securityPrivacy', label: 'Security & Privacy', icon: <FiShield /> },
    { id: 'preferences', label: 'Preferences', icon: <FiSliders /> },
    { id: 'connectedCameras', label: 'Connected Cameras', icon: <FiCamera /> },
    { id: 'recentActivity', label: 'Recent Activity', icon: <FiActivity /> },
    { id: 'helpSupport', label: 'Help & Support', icon: <FiLifeBuoy /> },
  ];

  const scrollToDashboard = () => {
    dashboardRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  useEffect(() => {
    const handleScroll = () => setScrolled(window.scrollY > 30);
    window.addEventListener('scroll', handleScroll);
    const clockInterval = setInterval(() => setCurrentTime(new Date()), 1000);
    return () => {
      window.removeEventListener('scroll', handleScroll);
      clearInterval(clockInterval);
    };
  }, []);

  useEffect(() => {
    const saved = safeLocalStorage.getItem('profileThemeMode');
    if (saved === 'taupe') setThemeMode('taupe');
    else setThemeMode('champagne');
  }, []);

  useEffect(() => {
    const loadData = async () => {
      try {
        await fetchAllData();
      } catch (err) {
        console.error('Error loading profile data:', err);
      } finally { setLoading(false); }
    };
    loadData();
  }, []);

  useEffect(() => { safeLocalStorage.setItem('profileThemeMode', themeMode); }, [themeMode]);

  useEffect(() => {
    if (newCamera.type === 'webcam' && showAddCameraModal) startWebcamPreview();
    else if (newCamera.type !== 'webcam' && webcamStream) {
      webcamStream.getTracks().forEach(track => track.stop());
      setWebcamStream(null);
    }
    return () => { if (webcamStream) webcamStream.getTracks().forEach(track => track.stop()); };
  }, [newCamera.type, showAddCameraModal]);

  useEffect(() => {
    if (showViewCameraModal && selectedCamera) {
      if (selectedCamera.type === 'webcam' || selectedCamera.url === 'webcam://live') {
        navigator.mediaDevices.getUserMedia({ video: true })
          .then(stream => { setViewStream(stream); if (viewVideoRef.current) viewVideoRef.current.srcObject = stream; })
          .catch(err => showMessage('error', 'Cannot access webcam: ' + err.message));
      } else {
        if (viewVideoRef.current) viewVideoRef.current.src = selectedCamera.url;
      }
    }
    return () => {
      if (viewStream) { viewStream.getTracks().forEach(track => track.stop()); setViewStream(null); }
      if (viewVideoRef.current) viewVideoRef.current.src = '';
    };
  }, [showViewCameraModal, selectedCamera]);

  const fetchAllData = async () => {
    setLoading(true);
    try {
      await fetchUserData();
      await fetchSecurityStatus();
      await Promise.all([
        fetchCameras().catch(e => console.error('fetchCameras failed:', e)),
        fetchStatsAndActivity().catch(e => console.error('fetchStatsAndActivity failed:', e)),
        fetchSessionHistory().catch(e => console.error('fetchSessionHistory failed:', e)),
        fetchSystemHealth().catch(e => console.error('fetchSystemHealth failed:', e))
      ]);
      setLastUpdated(new Date());
    } catch (err) { console.error('Failed to fetch some data:', err); }
    finally { setLoading(false); }
  };

  const fetchUserData = async () => {
    try {
      const token = safeLocalStorage.getItem('authToken');
      if (token) {
        const decoded = jwtDecode(token);
        setUser({
          _id: decoded.userId || decoded.id,
          name: decoded.name || decoded.email?.split('@')[0] || 'User',
          email: decoded.email,
          role: decoded.role || 'user',
          avatar: null,
          memberSince: new Date(decoded.iat * 1000).getFullYear().toString(),
          lastLogin: new Date().toLocaleString(),
        });
      }
    } catch (e) { console.error('fetchUserData error:', e); }
  };

  const fetchCameras = async () => {
    try {
      const r = await axiosInstance.get('/api/cameras', { timeout: 5000 });
      setCameras(r.data || []);
    } catch (e) { console.warn('Cameras fetch failed:', e.message); setCameras([]); }
  };

  const fetchStatsAndActivity = async () => {
    try {
      const response = await axiosInstance.get('/api/historique', { timeout: 5000 });
      const events = response.data || [];
      const totalDetections = events.length;
      const uniqueVideos = new Set(events.map(e => e.videoId || e.videoName)).size;
      const thisWeek = events.filter(e => { const d = new Date(e.timestamp), w = new Date(); w.setDate(w.getDate() - 7); return d >= w; }).length;
      const avgScore = events.length ? Math.round((events.reduce((s, e) => s + Number(e.score || 0), 0) / events.length) * 100) : 0;
      const activeCamerasCount = cameras.filter(c => c.status === 'online').length;
      setStats({ totalVideos: uniqueVideos, totalDetections, activeCameras: activeCamerasCount, thisWeek, accuracy: avgScore });
      setRecentActivity(events.slice(0, 12).map(e => ({
        _id: e._id,
        action: e.eventName || (e.score > 0.7 ? 'High Risk Detection' : e.score > 0.5 ? 'Medium Risk Alert' : 'Standard Detection'),
        description: e.description || `${e.classification || 'Activity'} detected`,
        timestamp: e.timestamp,
        score: e.score,
        severity: Number(e.score) > 0.7 ? 'high' : Number(e.score) > 0.5 ? 'medium' : 'low',
        cameraName: e.cameraName || e.cameraId || 'Unknown Camera',
        location: e.location || 'Main Entrance',
      })));
      const last7Days = [...Array(7)].map((_, i) => {
        const d = new Date(); d.setDate(d.getDate() - i); d.setHours(0, 0, 0, 0); return d;
      }).reverse();
      const trends = last7Days.map(day => events.filter(e => {
        const eventDate = new Date(e.timestamp); eventDate.setHours(0, 0, 0, 0);
        return eventDate.getTime() === day.getTime();
      }).length);
      setWeeklyTrends(trends);
      let score = 65;
      if (twoFactorEnabled) score += 10;
      if (activeCamerasCount > 0) score += 5;
      if (avgScore > 70) score += 5;
      if (sessionHistory.filter(s => s.active).length <= 2) score += 5;
      if (totalDetections > 100) score += 5;
      setSecurityScore(Math.min(score, 98));
    } catch (e) { console.warn('Stats fetch failed:', e.message); setRecentActivity([]); }
  };

  const fetchSessionHistory = async () => {
    try { const r = await axiosInstance.get('/api/users/sessions', { timeout: 5000 }); setSessionHistory(r.data || []); }
    catch (e) { console.warn('Sessions fetch failed:', e.message); setSessionHistory([]); }
  };

  const fetchSecurityStatus = async () => {
    try {
      const res = await axiosInstance.get('/api/security/preferences');
      localStorage.setItem('userHasPin', res.data.pinEnabled ? 'true' : 'false');
      localStorage.setItem('userHasFacial', res.data.facialEnabled ? 'true' : 'false');
      if (res.data.twoFactorEnabled !== undefined) setTwoFactorEnabled(res.data.twoFactorEnabled);
      return res.data;
    } catch (e) { console.log('Security preferences not available'); return null; }
  };

  const fetchSystemHealth = async () => {
    try {
      const startTime = performance.now();
      const res = await axiosInstance.get('/api/health', { timeout: 3000 });
      const latency = Math.round(performance.now() - startTime);
      setSystemMetrics({
        uptime: res.data.uptime || null,
        cpu: res.data.cpuUsage !== undefined ? `${res.data.cpuUsage}%` : null,
        memory: res.data.memoryUsage !== undefined ? `${res.data.memoryUsage}%` : null,
        latency: `${latency}ms`,
        status: res.data.status || 'ok'
      });
    } catch (e) {
      console.warn('System health endpoint not available:', e.message);
      setSystemMetrics({ uptime: null, cpu: null, memory: null, latency: null, status: 'unavailable' });
    }
  };

  const handleUpdateField = async (field, value) => {
    try {
      const r = await axiosInstance.put('/api/users/profile', { [field]: value });
      setUser(r.data.user);
      showMessage('success', `${field} updated successfully`);
    } catch (e) { showMessage('error', `Failed to update ${field}.`); }
    finally { setEditingField(null); setEditValue(''); }
  };

  const showMessage = (type, text) => {
    setMessage({ type, text });
    setTimeout(() => setMessage(null), 3000);
  };

  const handleAvatarUpload = async (e) => {
    const file = e.target.files[0];
    if (!file) return;
    if (!file.type.startsWith('image/')) { showMessage('error', 'Please upload an image file'); return; }
    if (file.size > 5 * 1024 * 1024) { showMessage('error', 'Image must be less than 5MB'); return; }
    setUploadingAvatar(true);
    try {
      const fd = new FormData(); fd.append('avatar', file);
      const r = await axiosInstance.post('/api/users/avatar', fd, { headers: { 'Content-Type': 'multipart/form-data' } });
      setUser(prev => ({ ...prev, avatar: r.data.avatar }));
      showMessage('success', 'Profile picture updated');
    } catch (e) { showMessage('error', 'Failed to upload profile picture'); }
    finally { setUploadingAvatar(false); }
  };

  const startWebcamPreview = async () => {
    if (newCamera.type !== 'webcam') return;
    try {
      if (webcamStream) webcamStream.getTracks().forEach(track => track.stop());
      const stream = await navigator.mediaDevices.getUserMedia({ video: true });
      setWebcamStream(stream);
      if (videoPreviewRef.current) videoPreviewRef.current.srcObject = stream;
    } catch (err) { showMessage('error', 'Could not access webcam: ' + err.message); }
  };

  const handleAddCamera = async () => {
    if (!newCamera.name) { showMessage('error', 'Camera name is required'); return; }
    let cameraData = { name: newCamera.name, location: newCamera.location };
    if (newCamera.type === 'ip' || newCamera.type === 'phone') {
      if (!newCamera.url) { showMessage('error', 'Camera URL is required'); return; }
      cameraData.url = newCamera.url;
      cameraData.type = 'ip';
    } else if (newCamera.type === 'webcam') {
      cameraData.url = 'webcam://live';
      cameraData.type = 'webcam';
    }
    try {
      const r = await axiosInstance.post('/api/cameras', cameraData);
      setCameras(prev => [...prev, r.data]);
      setShowAddCameraModal(false);
      setNewCamera({ name: '', location: '', url: '', type: 'ip' });
      if (webcamStream) { webcamStream.getTracks().forEach(track => track.stop()); setWebcamStream(null); }
      showMessage('success', 'Camera added successfully');
      fetchStatsAndActivity();
    } catch (e) { showMessage('error', e.response?.data?.message || 'Failed to add camera'); }
  };

  const handleDeleteCamera = async (id) => {
    if (!window.confirm('Remove this camera?')) return;
    try {
      await axiosInstance.delete(`/api/cameras/${id}`);
      setCameras(prev => prev.filter(c => c._id !== id));
      showMessage('success', 'Camera removed');
      fetchStatsAndActivity();
    } catch (e) { showMessage('error', 'Failed to remove camera'); }
  };

  const handleViewCamera = (camera) => {
    setSelectedCamera(camera);
    setShowViewCameraModal(true);
  };

  const handleLogout = () => {
    safeLocalStorage.removeItem('authToken');
    safeLocalStorage.removeItem('refreshToken');
    navigate('/login');
  };

  const handleTwoFactorToggle = async () => {
    try {
      if (!twoFactorEnabled) {
        await axiosInstance.post('/api/users/2fa/setup');
        showMessage('success', '2FA setup initiated. Check your email.');
        setTwoFactorEnabled(true);
      } else {
        await axiosInstance.post('/api/users/2fa/disable');
        setTwoFactorEnabled(false);
        showMessage('success', '2FA disabled');
      }
    } catch (e) { showMessage('error', 'Failed to update 2FA'); }
  };

  const handleRevokeSession = async (id) => {
    if (!window.confirm('Revoke this session?')) return;
    try {
      await axiosInstance.delete(`/api/users/sessions/${id}`);
      setSessionHistory(prev => prev.filter(s => s._id !== id));
      showMessage('success', 'Session revoked');
    } catch (e) { showMessage('error', 'Failed to revoke session'); }
  };

  const getSeverityColor = (score) => {
    if (score > 0.7) return '#B76E6E';
    if (score > 0.5) return '#D4A373';
    return '#8B6B4A';
  };

  if (loading) {
    return (
      <div style={{ background: '#FAF6F0', minHeight: '100vh' }}>
        <GlobalStyle theme={theme} />
        <LoadingSpinner theme={theme}>
          <div /><span>Loading your secure environment</span>
        </LoadingSpinner>
      </div>
    );
  }

  const firstName = user?.name?.split(' ')[0] || user?.email?.split('@')[0] || 'there';
  const onlineCameras = cameras.filter(c => c.status === 'online').length;
  const maxTrend = Math.max(...weeklyTrends, 1);

  const renderContent = () => {
    switch (activeTab) {
      case 'personalInfo':
        return (
          <LuxCard theme={theme}>
            <CardHeader theme={theme}><h3><FiUser /> Profile Details</h3></CardHeader>
            {[
              { field: 'name', label: 'Full Name', icon: <FiUser size={11} />, value: user?.name, type: 'text' },
              { field: 'email', label: 'Email Address', icon: <FiMail size={11} />, value: user?.email, type: 'email' },
            ].map(({ field, label, icon, value, type }) => (
              <InfoRow key={field} theme={theme}>
                <InfoLabel theme={theme}>{icon} {label}</InfoLabel>
                <InfoValue theme={theme}>
                  {editingField === field ? (
                    <>
                      <Input type={type} value={editValue} onChange={e => setEditValue(e.target.value)} placeholder={value} autoFocus theme={theme} />
                      <GoldButton onClick={() => handleUpdateField(field, editValue)}><FiCheck size={11} /> Save</GoldButton>
                      <ElegantButton onClick={() => { setEditingField(null); setEditValue(''); }} theme={theme}><FiX size={11} /></ElegantButton>
                    </>
                  ) : (
                    <>
                      <span>{value || 'Not set'}</span>
                      <ElegantButton onClick={() => { setEditingField(field); setEditValue(value || ''); }} theme={theme}><FiEdit2 size={10} /> Edit</ElegantButton>
                    </>
                  )}
                </InfoValue>
              </InfoRow>
            ))}
            <InfoRow theme={theme}><InfoLabel theme={theme}><FiCalendar size={11} /> Member Since</InfoLabel><InfoValue theme={theme}>{user?.memberSince || '2024'}</InfoValue></InfoRow>
            <InfoRow theme={theme}><InfoLabel theme={theme}><FiRefreshCw size={11} /> Last Sync</InfoLabel><InfoValue theme={theme}>{lastUpdated.toLocaleTimeString()}</InfoValue></InfoRow>
            <div style={{ marginTop: '0.6rem' }}><ElegantButton onClick={() => navigate('/reset-password')} theme={theme}><FiKey size={10} /> Change Password</ElegantButton></div>
          </LuxCard>
        );

      case 'statistics':
        return (
          <>
            <StatsGrid>
              {[
                { value: stats.totalVideos, label: 'Videos Analyzed', trend: `${stats.accuracy}% acc` },
                { value: stats.totalDetections, label: 'Total Detections', trend: `+${stats.thisWeek} this week` },
                { value: stats.activeCameras, label: 'Active Sensors', trend: `${cameras.length - onlineCameras} offline` },
                { value: `${stats.accuracy}%`, label: 'Detection Accuracy', trend: 'Real-time' },
              ].map((s, i) => (
                <StatCard key={i} theme={theme}>
                  <div className="value">{s.value?.toLocaleString?.() ?? s.value}</div>
                  <div className="label">{s.label}</div>
                  <div style={{ fontSize: '0.5rem', color: theme.accent, marginTop: '0.15rem' }}>{s.trend}</div>
                </StatCard>
              ))}
            </StatsGrid>
            <LuxCard theme={theme}>
              <CardHeader theme={theme}><h3><FaChartLine /> Detection Trends (7d)</h3></CardHeader>
              {['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].map((day, idx) => (
                <div key={idx} style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', marginBottom: '0.3rem' }}>
                  <span style={{ fontSize: '0.55rem', width: '32px', color: theme.textMuted }}>{day}</span>
                  <div style={{ flex: 1, height: '5px', background: theme.border, borderRadius: '3px', overflow: 'hidden' }}>
                    <div style={{ width: `${(weeklyTrends[idx] / maxTrend) * 100}%`, height: '100%', background: theme.accent, borderRadius: '3px' }} />
                  </div>
                  <span style={{ fontSize: '0.55rem', color: theme.textSecondary }}>{weeklyTrends[idx]}</span>
                </div>
              ))}
            </LuxCard>
            <LuxCard theme={theme}>
              <CardHeader theme={theme}><h3><FaServer /> System Health</h3></CardHeader>
              <HealthMetric theme={theme}><span className="label"><FaServer size={10} /> Status</span><span className="value">{systemMetrics.status === 'ok' ? 'Operational' : systemMetrics.status === 'unavailable' ? 'Unavailable' : 'Degraded'}</span></HealthMetric>
              <HealthMetric theme={theme}><span className="label"><FiActivity size={10} /> API Latency</span><span className="value">{systemMetrics.latency || '—'}</span></HealthMetric>
              <HealthMetric theme={theme}><span className="label"><FiCpu size={10} /> CPU Load</span><span className="value">{systemMetrics.cpu || '—'}</span></HealthMetric>
              <HealthMetric theme={theme}><span className="label"><FiHardDrive size={10} /> Memory</span><span className="value">{systemMetrics.memory || '—'}</span></HealthMetric>
            </LuxCard>
          </>
        );

      case 'securityPrivacy':
        return (
          <UnifiedSecurityModule
            theme={theme}
            securityScore={securityScore}
            twoFactorEnabled={twoFactorEnabled}
            handleTwoFactorToggle={handleTwoFactorToggle}
            sessionHistory={sessionHistory}
            handleRevokeSession={handleRevokeSession}
          />
        );

      case 'preferences':
        return (
          <LuxCard theme={theme}>
            <CardHeader theme={theme}><h3><FiSliders /> Interface Preferences</h3></CardHeader>
            <InfoRow theme={theme}><InfoLabel theme={theme}><FiMoon size={11} /> Color Palette</InfoLabel><InfoValue theme={theme}><GoldButton onClick={() => setThemeMode(themeMode === 'champagne' ? 'taupe' : 'champagne')}>{themeMode === 'champagne' ? 'Switch to Taupe' : 'Switch to Champagne'}</GoldButton></InfoValue></InfoRow>
            <InfoRow theme={theme}><InfoLabel theme={theme}><FiMonitor size={11} /> Dashboard Default</InfoLabel><InfoValue theme={theme}><ElegantButton>Compact View (Coming)</ElegantButton></InfoValue></InfoRow>
          </LuxCard>
        );

      case 'connectedCameras':
        return (
          <LuxCard theme={theme}>
            <CardHeader theme={theme}>
              <h3><FiCamera /> Connected Cameras</h3>
              <GoldButton onClick={() => setShowAddCameraModal(true)}><FiPlus size={11} /> Add Camera</GoldButton>
            </CardHeader>
            <CameraGrid>
              {cameras.length > 0 ? cameras.map((cam, i) => (
                <CameraCard key={cam._id || i} theme={theme} $online={cam.status === 'online'} initial={{ opacity: 0, scale: 0.96 }} animate={{ opacity: 1, scale: 1 }}>
                  <div className="status-dot" />
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '0.5rem' }}>
                    <div style={{ width: '36px', height: '36px', background: theme.accentLight, borderRadius: '0.8rem', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                      <FiCamera size={16} color={theme.accent} />
                    </div>
                    <div>
                      <h4 style={{ margin: 0, fontSize: '0.8rem' }}>{cam.name}</h4>
                      {cam.location && <small style={{ color: theme.textMuted }}><FiMapPin size={8} /> {cam.location}</small>}
                    </div>
                  </div>
                  <div style={{ display: 'flex', gap: '0.4rem' }}>
                    <ElegantButton onClick={() => handleViewCamera(cam)} theme={theme}><FiEye size={10} /> Live</ElegantButton>
                    <ElegantButton onClick={() => handleDeleteCamera(cam._id)} theme={theme} style={{ color: theme.error, borderColor: `${theme.error}30` }}><FiTrash2 size={10} /> Remove</ElegantButton>
                  </div>
                </CameraCard>
              )) : (
                <div style={{ textAlign: 'center', padding: '1.5rem', color: theme.textMuted, gridColumn: '1/-1' }}>
                  <FiCamera size={36} style={{ marginBottom: '0.6rem', opacity: 0.3 }} />
                  <p>No connected sensors</p>
                  <p style={{ fontSize: '0.6rem' }}>Deploy your first surveillance node</p>
                </div>
              )}
            </CameraGrid>
            <div style={{ marginTop: '0.8rem', borderTop: `1px solid ${theme.divider}`, paddingTop: '0.6rem' }}>
              <InfoRow theme={theme}>
                <InfoLabel theme={theme}><FaPlug size={10} /> Integrations</InfoLabel>
                <InfoValue theme={theme}>
                  <ElegantButton>Google Drive (Soon)</ElegantButton>
                  <ElegantButton>Dropbox (Soon)</ElegantButton>
                </InfoValue>
              </InfoRow>
            </div>
          </LuxCard>
        );

      case 'recentActivity':
        return (
          <LuxCard theme={theme}>
            <CardHeader theme={theme}>
              <h3><FiActivity /> Activity Timeline</h3>
              <ElegantButton onClick={fetchStatsAndActivity}><FiRefreshCw size={11} /></ElegantButton>
            </CardHeader>
            <ActivityTimeline>
              {recentActivity.length > 0 ? recentActivity.map((a, i) => (
                <ActivityItem key={a._id || i} theme={theme} initial={{ opacity: 0, x: -8 }} animate={{ opacity: 1, x: 0 }}>
                  <div className="icon"><FiAlertCircle size={13} color={getSeverityColor(a.score)} /></div>
                  <div className="content">
                    <p>{a.action}</p>
                    <small>{a.cameraName} • {new Date(a.timestamp).toLocaleString()}</small>
                    {a.score && <small style={{ color: getSeverityColor(a.score), marginTop: '2px', display: 'block' }}>Confidence: {Math.round(a.score * 100)}%</small>}
                  </div>
                </ActivityItem>
              )) : (
                <div style={{ textAlign: 'center', padding: '1.2rem', color: theme.textMuted }}>
                  <FiInfo size={24} /><p>No recent activity</p>
                </div>
              )}
            </ActivityTimeline>
          </LuxCard>
        );

      case 'helpSupport':
        return (
          <LuxCard theme={theme}>
            <CardHeader theme={theme}><h3><FiLifeBuoy /> Help & Support</h3></CardHeader>
            <InfoRow theme={theme}><InfoLabel theme={theme}><FiBookOpen size={10} /> Documentation</InfoLabel><InfoValue theme={theme}><ElegantButton onClick={() => window.open('https://docs.eyepulse.com', '_blank')}>View Guides</ElegantButton></InfoValue></InfoRow>
            <InfoRow theme={theme}><InfoLabel theme={theme}><FiMail size={10} /> Support Email</InfoLabel><InfoValue theme={theme}>support@eyepulse.com</InfoValue></InfoRow>
            <InfoRow theme={theme}><InfoLabel theme={theme}><FiGlobe size={10} /> Community</InfoLabel><InfoValue theme={theme}><ElegantButton>Join Discord</ElegantButton></InfoValue></InfoRow>
            <InfoRow theme={theme}><InfoLabel theme={theme}><FiAlertCircle size={10} /> Report Issue</InfoLabel><InfoValue theme={theme}><ElegantButton>Open Ticket</ElegantButton></InfoValue></InfoRow>
          </LuxCard>
        );

      default:
        return null;
    }
  };

  return (
    <>
      <GlobalStyle theme={theme} />

      {/* ✅ Fixed video background — z-index 0, position fixed, never moves, covers full viewport */}
      <FixedVideoBackground>
        <HeroVideo autoPlay loop muted playsInline poster="/videos/poster.jpg">
          <source src={surveillanceVideo} type="video/mp4" />
        </HeroVideo>
      </FixedVideoBackground>

      {/* ✅ Hero section — transparent, z-index 1, min-height 100vh, scrolls away to reveal dashboard */}
      <HeroSection>
        {/* ✅ Overlay — z-index 2, absolute inset 0, pointer-events none */}
        <HeroOverlay />

        {/* ✅ Hero content — z-index 3, centered with flex + min-height 100vh */}
        <HeroContent>
          <HeroTagline
            theme={theme}
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.2 }}
          >
            <FiRadio size={12} style={{ marginRight: '6px' }} /> ACTIVE SURVEILLANCE GRID
          </HeroTagline>

          <HeroTitle
            initial={{ opacity: 0, y: 30 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.4 }}
          >
            Welcome back, {firstName}
          </HeroTitle>

          <HeroSubtitle
            initial={{ opacity: 0, y: 30 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.6 }}
          >
            Your AI Surveillance Command Center
          </HeroSubtitle>

          <HeroSubtitle
            style={{ fontSize: '0.8rem', letterSpacing: '4px', marginTop: '-0.5rem' }}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 0.8 }}
          >
            MONITORING. DETECTION. PROTECTION.
          </HeroSubtitle>

          <CTAGlowButton
            onClick={scrollToDashboard}
            whileHover={{ scale: 1.05 }}
            whileTap={{ scale: 0.98 }}
          >
            <FiTarget size={16} /> ENTER YOUR CONTROL CENTER
          </CTAGlowButton>
        </HeroContent>

        {/* ✅ Scroll hint — z-index 3, absolute bottom */}
        <ScrollHint
          onClick={scrollToDashboard}
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 1.2 }}
        >
          <FiChevronDown size={20} />
          <span>Explore Dashboard</span>
        </ScrollHint>
      </HeroSection>

      {/* ✅ Dashboard — z-index 5, solid background, slides over fixed video on scroll */}
      <DashboardContainer ref={dashboardRef} theme={theme}>
        <TopBar theme={theme} />

        <NavBar $scrolled={scrolled} theme={theme}>
          <NavContent>
            <Logo onClick={() => navigate('/dashboard')}>
              <img src={logoImage} alt="EyePulse" />
              <span>EYEPULSE</span>
            </Logo>
            <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
              <LiveClock theme={theme}>
                <FaRegClock size={11} />
                {currentTime.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' })}
              </LiveClock>
              <NavLinks>
                <NavLink onClick={() => navigate('/dashboard')}>Insights</NavLink>
                <NavLink onClick={() => navigate('/dashboard')}>Monitor</NavLink>
                <NavLink onClick={() => navigate('/chatpage')}>AI Core</NavLink>
                <ThemeToggle onClick={() => setThemeMode(themeMode === 'champagne' ? 'taupe' : 'champagne')}>
                  {themeMode === 'champagne' ? <FiMoon size={12} /> : <FiSun size={12} />}
                  {themeMode === 'champagne' ? 'Taupe Mode' : 'Champagne Mode'}
                </ThemeToggle>
                <NavLink onClick={handleLogout} style={{ color: 'rgba(214,197,169,0.8)' }}>Exit</NavLink>
              </NavLinks>
            </div>
          </NavContent>
        </NavBar>

        <ProfileHeaderCard>
          <IdentityGlass theme={theme}>
            <AvatarRing onClick={() => fileInputRef.current?.click()}>
              <AvatarWrapper theme={theme}>
                {user?.avatar ? <img src={user.avatar} alt={user.name} /> : <FiUser size={32} />}
              </AvatarWrapper>
              <AvatarOverlay>
                <FiUpload size={13} />
                <span>Update</span>
              </AvatarOverlay>
              <input
                ref={fileInputRef}
                type="file"
                accept="image/*"
                style={{ display: 'none' }}
                onChange={handleAvatarUpload}
                disabled={uploadingAvatar}
              />
            </AvatarRing>

            <IdentityInfo theme={theme}>
              <IdentityName theme={theme}>{user?.name || firstName}</IdentityName>
              <IdentityMeta theme={theme}>
                <span style={{ display: 'flex', alignItems: 'center', gap: '0.3rem' }}>
                  <FiMail size={11} /> {user?.email}
                </span>
                {user?.role && (
                  <Pill variant="gold" theme={theme}><FiShield size={8} /> {user.role}</Pill>
                )}
                <Pill variant="success" theme={theme}><FiCheckCircle size={8} /> Verified</Pill>
              </IdentityMeta>
              <WelcomeMessage theme={theme}>
                <strong>{firstName}</strong>, your security ecosystem is operational — <strong>{stats.activeCameras} active nodes</strong> with <strong>{stats.thisWeek} alerts</strong> this week.
              </WelcomeMessage>
            </IdentityInfo>
          </IdentityGlass>
        </ProfileHeaderCard>

        <LayoutContainer>
          <Sidebar theme={theme}>
            <SidebarNav>
              {sidebarItems.map(item => (
                <SidebarItem
                  key={item.id}
                  $active={activeTab === item.id}
                  onClick={() => setActiveTab(item.id)}
                  theme={theme}
                  whileHover={{ scale: 1.02 }}
                  whileTap={{ scale: 0.98 }}
                >
                  {item.icon} <span>{item.label}</span>
                </SidebarItem>
              ))}
            </SidebarNav>
          </Sidebar>

          <MainPanel>
            <AnimatePresence>
              {message && (
                <MessageBanner
                  initial={{ opacity: 0, y: -10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -10 }}
                  $type={message.type}
                  theme={theme}
                >
                  {message.type === 'success' ? <FiCheckCircle size={14} /> : <FiAlertCircle size={14} />}
                  {message.text}
                </MessageBanner>
              )}
            </AnimatePresence>
            {renderContent()}
          </MainPanel>
        </LayoutContainer>
      </DashboardContainer>

      {/* Add Camera Modal */}
      <AnimatePresence>
        {showAddCameraModal && (
          <ModalOverlay onClick={() => { setShowAddCameraModal(false); if (webcamStream) webcamStream.getTracks().forEach(t => t.stop()); }}>
            <ModalContainer
              initial={{ opacity: 0, scale: 0.95, y: 15 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 15 }}
              onClick={e => e.stopPropagation()}
              theme={theme}
            >
              <ModalHeader theme={theme}>
                <h3>Deploy New Node</h3>
                <ElegantButton onClick={() => setShowAddCameraModal(false)}><FiX size={16} /></ElegantButton>
              </ModalHeader>

              <div style={{ display: 'flex', gap: '0.6rem', marginBottom: '0.6rem', flexWrap: 'wrap' }}>
                <label style={{ display: 'flex', alignItems: 'center', gap: '0.3rem', fontSize: '0.7rem' }}>
                  <input type="radio" name="cameraType" value="ip" checked={newCamera.type === 'ip'} onChange={() => setNewCamera(p => ({ ...p, type: 'ip', url: '' }))} /> IP Camera
                </label>
                <label style={{ display: 'flex', alignItems: 'center', gap: '0.3rem', fontSize: '0.7rem' }}>
                  <input type="radio" name="cameraType" value="webcam" checked={newCamera.type === 'webcam'} onChange={() => setNewCamera(p => ({ ...p, type: 'webcam', url: '' }))} /> Local Webcam
                </label>
                <label style={{ display: 'flex', alignItems: 'center', gap: '0.3rem', fontSize: '0.7rem' }}>
                  <input type="radio" name="cameraType" value="phone" checked={newCamera.type === 'phone'} onChange={() => setNewCamera(p => ({ ...p, type: 'phone', url: '' }))} /> 📱 Phone Camera
                </label>
              </div>

              {newCamera.type === 'phone' && (
                <div style={{ background: `${theme.accentLight}30`, borderRadius: '0.7rem', padding: '0.6rem', marginBottom: '0.6rem', fontSize: '0.65rem', borderLeft: `3px solid ${theme.accent}` }}>
                  <strong><FiSmartphone size={10} /> Turn your phone into IP camera:</strong>
                  <ol style={{ margin: '0.3rem 0 0 1rem' }}>
                    <li>Install IP Webcam (Android) or DroidCam (iOS)</li>
                    <li>Start server → get URL like http://192.168.1.x:8080/video</li>
                    <li>Same Wi-Fi required</li>
                  </ol>
                </div>
              )}

              <Input type="text" placeholder="Node Name *" value={newCamera.name} onChange={e => setNewCamera(p => ({ ...p, name: e.target.value }))} theme={theme} style={{ width: '100%', marginBottom: '0.5rem' }} />
              <Input type="text" placeholder="Location" value={newCamera.location} onChange={e => setNewCamera(p => ({ ...p, location: e.target.value }))} theme={theme} style={{ width: '100%', marginBottom: '0.5rem' }} />
              {(newCamera.type === 'ip' || newCamera.type === 'phone') && (
                <Input type="text" placeholder="Stream URL *" value={newCamera.url} onChange={e => setNewCamera(p => ({ ...p, url: e.target.value }))} theme={theme} style={{ width: '100%', marginBottom: '0.5rem' }} />
              )}
              {newCamera.type === 'webcam' && (
                <div>
                  {webcamStream
                    ? <VideoPreview ref={videoPreviewRef} autoPlay muted playsInline />
                    : <ElegantButton onClick={startWebcamPreview}>Preview Webcam</ElegantButton>}
                </div>
              )}

              <GoldButton onClick={handleAddCamera} style={{ width: '100%', justifyContent: 'center', marginTop: '0.5rem' }}>
                <FiPlus size={11} /> Deploy Node
              </GoldButton>
            </ModalContainer>
          </ModalOverlay>
        )}
      </AnimatePresence>

      {/* View Camera Modal */}
      <AnimatePresence>
        {showViewCameraModal && selectedCamera && (
          <ModalOverlay onClick={() => { setShowViewCameraModal(false); if (viewStream) viewStream.getTracks().forEach(t => t.stop()); setViewStream(null); }}>
            <ViewModal
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              onClick={e => e.stopPropagation()}
              theme={theme}
            >
              <ModalHeader theme={theme}>
                <h3>{selectedCamera.name} • Live Feed</h3>
                <ElegantButton onClick={() => { setShowViewCameraModal(false); if (viewStream) viewStream.getTracks().forEach(t => t.stop()); setViewStream(null); }}>
                  <FiX size={16} />
                </ElegantButton>
              </ModalHeader>
              <div className="video-container">
                {selectedCamera.type === 'webcam' || selectedCamera.url === 'webcam://live'
                  ? <video ref={viewVideoRef} autoPlay playsInline muted style={{ width: '100%', borderRadius: '0.8rem' }} />
                  : <video ref={viewVideoRef} controls style={{ width: '100%', borderRadius: '0.8rem' }} />}
              </div>
              <p style={{ fontSize: '0.55rem', color: theme.textMuted, marginTop: '0.5rem', textAlign: 'center' }}>
                Encrypted stream • {selectedCamera.location || 'No location data'}
              </p>
            </ViewModal>
          </ModalOverlay>
        )}
      </AnimatePresence>
    </>
  );
};

export default withAuth(ProfilePage, ['admin', 'user']);