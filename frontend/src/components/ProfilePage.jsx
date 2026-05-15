// ProfilePage.jsx – Refined Luxurious Profile Hub (Real Backend Data, Harmonious Layout)
// Updated: Added "Phone Camera" option with setup instructions for IP Webcam apps.
import React, { useState, useEffect, useRef, useCallback, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import styled, { keyframes, createGlobalStyle, css } from 'styled-components';
import { motion, AnimatePresence } from 'framer-motion';
import withAuth from "../utils/withauth";
import useAuthAxios from "../utils/axiostoken";
import { jwtDecode } from "jwt-decode";
import logoImage from "./logo_eyepulse (1).png";
import SecuritySettings from './SecuritySettings';
import backgroundPic from "./pexels-jakubzerdzicki-16746378.jpg";

import {
  FiUser, FiMail, FiShield, FiCamera, FiPlus, FiTrash2, FiEdit2, FiSave,
  FiX, FiLock, FiKey, FiCheck, FiAlertCircle, FiActivity, FiClock, FiVideo,
  FiMapPin, FiSettings, FiLogOut, FiUpload, FiBell, FiEye, FiEyeOff,
  FiCalendar, FiShare2, FiRefreshCw, FiDatabase, FiBarChart2,
  FiSun, FiMoon, FiMonitor, FiAward, FiStar, FiCpu, FiHardDrive, FiShieldOff,
  FiCheckCircle, FiDownload, FiGlobe, FiSmartphone, FiMonitor as FiDesktop,
  FiInfo, FiCopy, FiChevronLeft, FiChevronRight, FiArrowUp, FiTrendingUp,
  FiGrid, FiMenu, FiHeart, FiZap
} from 'react-icons/fi';
import { FaRegClock, FaShieldAlt, FaChartLine, FaRocket, FaServer, FaBrain, FaNetworkWired } from 'react-icons/fa';

// ======================
// GLOBAL STYLES – Inspired by VideoProcessingPage
// ======================
const GlobalStyle = createGlobalStyle`
  @import url('https://fonts.googleapis.com/css2?family=Inter:ital,wght@0,300;0,400;0,500;0,600;0,700;0,800;1,400&family=Cormorant+Garamond:ital,wght@0,400;0,500;0,600;0,700;1,400;1,500;1,600&display=swap');

  * {
    margin: 0;
    padding: 0;
    box-sizing: border-box;
  }

  body {
    font-family: 'Inter', system-ui, -apple-system, sans-serif;
    background: ${p => p.theme?.background || '#F9F6F0'};
    overflow-x: hidden;
    color: ${p => p.theme?.text || '#1C160E'};
    -webkit-font-smoothing: antialiased;
  }

  ::-webkit-scrollbar {
    width: 5px;
    height: 5px;
  }
  ::-webkit-scrollbar-track {
    background: rgba(199, 168, 123, 0.08);
    border-radius: 10px;
  }
  ::-webkit-scrollbar-thumb {
    background: #C7A87B;
    border-radius: 10px;
  }
  ::selection {
    background: rgba(199, 168, 123, 0.25);
    color: #2E241F;
  }
`;

const shimmerGold = keyframes`
  0% { background-position: -200% center; }
  100% { background-position: 200% center; }
`;

const glowPulse = keyframes`
  0% { box-shadow: 0 0 0 0 rgba(199, 168, 123, 0.4); }
  70% { box-shadow: 0 0 0 8px rgba(199, 168, 123, 0); }
  100% { box-shadow: 0 0 0 0 rgba(199, 168, 123, 0); }
`;

const spin = keyframes`
  to { transform: rotate(360deg); }
`;

const fadeInUp = keyframes`
  from { opacity: 0; transform: translateY(30px); filter: blur(2px); }
  to { opacity: 1; transform: translateY(0); filter: blur(0); }
`;

const modalFadeIn = keyframes`
  from { opacity: 0; backdrop-filter: blur(0px); }
  to { opacity: 1; backdrop-filter: blur(24px); }
`;

// ======================
// THEMES – Luxurious & Consistent
// ======================
const lightTheme = {
  background: '#F9F6F0',
  surface: 'rgba(255,255,255,0.96)',
  surfaceHover: 'rgba(255,255,255,1)',
  surfaceGlass: 'rgba(255, 252, 249, 0.88)',
  surfaceGlassHeavy: 'rgba(255, 252, 249, 0.96)',
  text: '#1A1510',
  textSecondary: '#7E6F5C',
  textMuted: '#B2A18C',
  border: 'rgba(199, 168, 123, 0.25)',
  borderHover: 'rgba(199, 168, 123, 0.5)',
  accent: '#C7A87B',
  accentDark: '#A8885A',
  accentLight: '#F5EDE3',
  accentGold: '#D4AF7A',
  inputBg: 'rgba(255,255,255,0.98)',
  navBg: 'rgba(26, 21, 16, 0.92)',
  success: '#1A7A4A',
  error: '#C0392B',
  warning: '#E67E22',
  iconColor: '#C7A87B',
  divider: 'rgba(199, 168, 123, 0.12)',
  shadow: '0 20px 35px -12px rgba(0,0,0,0.06), 0 0 0 1px rgba(199,168,123,0.06)',
  shadowHover: '0 30px 45px -12px rgba(0,0,0,0.1), 0 0 0 1px rgba(199,168,123,0.12)',
  shadowGlow: '0 0 15px rgba(199,168,123,0.2)',
};

const darkTheme = {
  background: '#12100C',
  surface: 'rgba(30, 25, 18, 0.96)',
  surfaceHover: 'rgba(40, 33, 24, 1)',
  surfaceGlass: 'rgba(30, 25, 18, 0.88)',
  surfaceGlassHeavy: 'rgba(30, 25, 18, 0.96)',
  text: '#F0EAE0',
  textSecondary: '#9A8A78',
  textMuted: '#6A5A4A',
  border: 'rgba(199, 168, 123, 0.2)',
  borderHover: 'rgba(199, 168, 123, 0.45)',
  accent: '#C7A87B',
  accentDark: '#D4B98A',
  accentLight: '#2A2018',
  accentGold: '#D4AF7A',
  inputBg: 'rgba(40, 33, 24, 0.98)',
  navBg: 'rgba(10, 8, 5, 0.96)',
  success: '#2ECC71',
  error: '#E74C3C',
  warning: '#F39C12',
  iconColor: '#C7A87B',
  divider: 'rgba(199, 168, 123, 0.08)',
  shadow: '0 20px 35px -12px rgba(0,0,0,0.3), 0 0 0 1px rgba(199,168,123,0.08)',
  shadowHover: '0 30px 45px -12px rgba(0,0,0,0.4), 0 0 0 1px rgba(199,168,123,0.15)',
  shadowGlow: '0 0 12px rgba(199,168,123,0.15)',
};

// ======================
// STYLED COMPONENTS – Harmonious & Pro
// ======================
const PageContainer = styled.div`
  min-height: 100vh;
  background: ${p => p.theme.background};
  font-family: 'Inter', sans-serif;
  position: relative;
  transition: background 0.4s ease;
  overflow-x: hidden;
  
  &::before {
    content: '';
    position: fixed;
    top: 0; left: 0; right: 0; bottom: 0;
    background: ${p => p.$isDark
      ? 'radial-gradient(circle at 20% 30%, rgba(199,168,123,0.02) 0%, transparent 60%)'
      : 'radial-gradient(circle at 20% 30%, rgba(199,168,123,0.03) 0%, transparent 60%)'
    };
    pointer-events: none;
    z-index: 0;
  }
`;

const TopBar = styled.div`
  position: fixed;
  top: 0;
  left: 0;
  right: 0;
  height: 2px;
  background: linear-gradient(90deg, ${p => p.theme.accent}, ${p => p.theme.accentGold}, ${p => p.theme.accentDark}, ${p => p.theme.accent});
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
  border-bottom: ${p => p.$scrolled ? `1px solid rgba(199, 168, 123, 0.12)` : 'none'};
  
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
    background: linear-gradient(135deg, #FFFFFF 0%, #D4B98A 100%);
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
  color: rgba(255,255,255,0.75);
  text-decoration: none;
  font-size: 0.65rem;
  font-weight: 500;
  letter-spacing: 1.5px;
  text-transform: uppercase;
  transition: all 0.3s ease;
  cursor: pointer;
  &:hover { color: #D4B98A; letter-spacing: 2px; }
`;

const ThemeToggle = styled.button`
  background: rgba(255,255,255,0.05);
  border: 1px solid rgba(199, 168, 123, 0.3);
  border-radius: 2rem;
  padding: 0.3rem 1rem;
  cursor: pointer;
  color: rgba(255,255,255,0.75);
  font-size: 0.65rem;
  font-weight: 500;
  letter-spacing: 0.5px;
  transition: all 0.3s ease;
  display: flex;
  align-items: center;
  gap: 0.4rem;
  backdrop-filter: blur(4px);
  &:hover {
    background: rgba(199, 168, 123, 0.2);
    color: #D4B98A;
    border-color: rgba(199, 168, 123, 0.6);
    transform: translateY(-1px);
  }
`;

const LiveClock = styled.div`
  font-family: 'Inter', monospace;
  font-size: 0.7rem;
  font-weight: 500;
  color: ${p => p.theme.accent};
  background: rgba(199, 168, 123, 0.1);
  padding: 0.25rem 0.8rem;
  border-radius: 40px;
  letter-spacing: 0.5px;
  display: inline-flex;
  align-items: center;
  gap: 6px;
  backdrop-filter: blur(4px);
`;

const HeroSection = styled.div`
  position: relative;
  width: 100%;
  height: 280px;
  overflow: hidden;
  background: ${p => p.theme.surface};
  
  &::after {
    content: '';
    position: absolute;
    inset: 0;
    background: linear-gradient(to bottom, rgba(0,0,0,0.2) 0%, rgba(0,0,0,0.6) 100%);
    pointer-events: none;
  }
`;

const HeroImage = styled.img`
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  object-fit: cover;
  object-position: center 20%;
  transition: transform 8s ease;
  &:hover { transform: scale(1.02); }
`;

const ProfileHeaderCard = styled.div`
  max-width: 1400px;
  margin: -70px auto 0;
  padding: 0 1.5rem;
  position: relative;
  z-index: 2;
  @media (max-width: 768px) { margin-top: -50px; padding: 0 1rem; }
`;

const IdentityGlass = styled.div`
  display: flex;
  align-items: flex-end;
  gap: 1.5rem;
  flex-wrap: wrap;
  background: ${p => p.theme.surfaceGlassHeavy};
  backdrop-filter: blur(24px);
  border-radius: 2rem;
  padding: 1.2rem 2rem;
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
    padding: 1.5rem;
    gap: 0.8rem;
  }
`;

const AvatarRing = styled.div`
  position: relative;
  cursor: pointer;
  flex-shrink: 0;
  margin-top: -60px;
  @media (max-width: 768px) { margin-top: -45px; }
  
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
  width: 110px;
  height: 110px;
  border-radius: 50%;
  background: linear-gradient(135deg, ${p => p.theme.accentLight}, ${p => p.theme.accent});
  display: flex;
  align-items: center;
  justify-content: center;
  overflow: hidden;
  position: relative;
  z-index: 1;
  border: 3px solid ${p => p.theme.background};
  box-shadow: 0 12px 25px rgba(0,0,0,0.15);
  transition: all 0.3s cubic-bezier(0.16, 1, 0.3, 1);
  &:hover { transform: scale(1.02); }
  img { width: 100%; height: 100%; object-fit: cover; }
  svg { width: 44px; height: 44px; color: ${p => p.theme.accentDark}; }
`;

const AvatarOverlay = styled.div`
  position: absolute;
  inset: 0;
  background: rgba(0,0,0,0.6);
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
  svg { color: white; font-size: 18px; }
  span { color: white; font-size: 0.6rem; letter-spacing: 1px; text-transform: uppercase; font-weight: 600; }
`;

const IdentityInfo = styled.div` flex: 1; `;
const IdentityName = styled.h2`
  font-family: 'Cormorant Garamond', serif;
  font-size: clamp(1.8rem, 4vw, 2.5rem);
  font-weight: 500;
  color: ${p => p.theme.text};
  margin: 0 0 0.2rem 0;
  letter-spacing: -0.3px;
`;
const IdentityMeta = styled.div`
  display: flex;
  align-items: center;
  gap: 0.8rem;
  flex-wrap: wrap;
  color: ${p => p.theme.textSecondary};
  font-size: 0.8rem;
`;
const Pill = styled.span`
  display: inline-flex;
  align-items: center;
  gap: 5px;
  padding: 0.2rem 0.8rem;
  border-radius: 2rem;
  font-size: 0.6rem;
  font-weight: 600;
  letter-spacing: 0.6px;
  text-transform: uppercase;
  background: ${p => p.variant === 'gold' ? `linear-gradient(135deg, ${p.theme.accentLight}, rgba(199,168,123,0.2))` : p.variant === 'success' ? `${p.theme.success}12` : `${p.theme.accentLight}40`};
  color: ${p => p.variant === 'gold' ? p.theme.accentDark : p.variant === 'success' ? p.theme.success : p.theme.textSecondary};
  border: 1px solid ${p => p.variant === 'gold' ? `${p.theme.accent}40` : p.variant === 'success' ? `${p.theme.success}30` : `${p.theme.border}`};
`;

const WelcomeMessage = styled.div`
  margin-top: 0.6rem;
  font-size: 0.8rem;
  color: ${p => p.theme.textSecondary};
  border-left: 3px solid ${p => p.theme.accent};
  padding-left: 0.8rem;
  background: ${p => p.theme.accentLight}30;
  border-radius: 0 6px 6px 0;
  strong { color: ${p => p.theme.accentDark}; font-weight: 600; }
`;

const ContentWrapper = styled.div`
  position: relative;
  z-index: 1;
  margin-top: 2rem;
  padding: 0 1.5rem 4rem;
  @media (max-width: 768px) { padding: 0 1rem 3rem; }
`;

const MainContent = styled.main`
  max-width: 1400px;
  margin: 0 auto;
  animation: ${fadeInUp} 0.6s ease both;
`;

const StatsGrid = styled.div`
  display: grid;
  grid-template-columns: repeat(4, 1fr);
  gap: 1.2rem;
  margin-bottom: 2rem;
  @media (max-width: 1024px) { grid-template-columns: repeat(2, 1fr); }
  @media (max-width: 640px) { grid-template-columns: 1fr; }
`;

const StatCard = styled(motion.div)`
  background: ${p => p.theme.surfaceGlass};
  backdrop-filter: blur(16px);
  border-radius: 1.5rem;
  padding: 1rem 1.2rem;
  border: 1px solid ${p => p.theme.border};
  transition: all 0.3s cubic-bezier(0.2, 0.9, 0.4, 1);
  position: relative;
  overflow: hidden;
  
  &::before {
    content: '';
    position: absolute;
    top: 0; left: 0;
    width: 100%;
    height: 2px;
    background: linear-gradient(90deg, ${p => p.theme.accent}, ${p => p.theme.accentGold});
    opacity: 0;
    transition: opacity 0.3s;
  }
  &:hover {
    transform: translateY(-3px);
    box-shadow: ${p => p.theme.shadowHover};
    border-color: ${p => p.theme.borderHover};
    &::before { opacity: 1; }
  }
`;

const StatIcon = styled.div`
  width: 40px;
  height: 40px;
  border-radius: 1rem;
  background: ${p => p.theme.accentLight};
  border: 1px solid ${p => p.theme.border};
  display: flex;
  align-items: center;
  justify-content: center;
  margin-bottom: 0.8rem;
  color: ${p => p.theme.accent};
  svg { font-size: 1.1rem; }
`;

const StatValue = styled.div`
  font-family: 'Cormorant Garamond', serif;
  font-size: 1.8rem;
  font-weight: 500;
  color: ${p => p.theme.text};
  line-height: 1.2;
  margin-bottom: 0.2rem;
`;

const StatLabel = styled.div`
  font-size: 0.6rem;
  color: ${p => p.theme.textMuted};
  text-transform: uppercase;
  letter-spacing: 0.8px;
  font-weight: 600;
`;

const GridLayout = styled.div`
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: 1.5rem;
  margin-bottom: 1.5rem;
  @media (max-width: 1200px) { grid-template-columns: repeat(2, 1fr); }
  @media (max-width: 768px) { grid-template-columns: 1fr; }
`;

const LuxCard = styled(motion.div)`
  background: ${p => p.theme.surfaceGlass};
  backdrop-filter: blur(16px);
  border-radius: 1.5rem;
  padding: 1.2rem 1.4rem;
  border: 1px solid ${p => p.theme.border};
  transition: all 0.3s cubic-bezier(0.2, 0.9, 0.4, 1);
  box-shadow: ${p => p.theme.shadow};
  height: fit-content;
  
  &:hover {
    border-color: ${p => p.theme.borderHover};
    box-shadow: ${p => p.theme.shadowHover};
  }
`;

const CardHeader = styled.div`
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 1rem;
  padding-bottom: 0.6rem;
  border-bottom: 1px solid ${p => p.theme.divider};
  
  h3 {
    font-family: 'Cormorant Garamond', serif;
    font-size: 1.2rem;
    font-weight: 500;
    color: ${p => p.theme.text};
    display: flex;
    align-items: center;
    gap: 0.4rem;
    margin: 0;
    svg { color: ${p => p.theme.accent}; font-size: 1rem; }
  }
`;

const SecurityScoreRing = styled.div`
  position: relative;
  width: 100px;
  height: 100px;
  margin: 0 auto 1rem;
  
  svg {
    transform: rotate(-90deg);
    width: 100%;
    height: 100%;
  }
  circle {
    fill: none;
    stroke-width: 7;
    stroke-linecap: round;
  }
  .bg { stroke: ${p => p.theme.border}; }
  .progress { stroke: ${p => p.theme.accent}; stroke-dasharray: 283; stroke-dashoffset: ${p => 283 - (283 * p.$score) / 100}; transition: stroke-dashoffset 0.6s ease; }
  .inner {
    position: absolute;
    inset: 0;
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    font-family: 'Cormorant Garamond', serif;
    font-size: 1.5rem;
    font-weight: 600;
    color: ${p => p.theme.text};
    span { font-size: 0.6rem; color: ${p => p.theme.textMuted}; margin-top: 2px; }
  }
`;

const InfoRow = styled.div`
  display: flex;
  padding: 0.7rem 0;
  align-items: center;
  border-bottom: 1px solid ${p => p.theme.divider};
  &:last-child { border-bottom: none; }
  @media (max-width: 640px) { flex-direction: column; align-items: flex-start; gap: 0.4rem; }
`;

const InfoLabel = styled.div`
  width: 110px;
  font-size: 0.6rem;
  font-weight: 600;
  letter-spacing: 0.8px;
  text-transform: uppercase;
  color: ${p => p.theme.textMuted};
  display: flex;
  align-items: center;
  gap: 0.4rem;
  svg { color: ${p => p.theme.accent}; font-size: 0.7rem; }
  @media (max-width: 640px) { width: 100%; }
`;

const InfoValue = styled.div`
  flex: 1;
  color: ${p => p.theme.text};
  display: flex;
  align-items: center;
  gap: 0.6rem;
  flex-wrap: wrap;
  font-size: 0.8rem;
`;

const ElegantButton = styled.button`
  background: none;
  border: 1px solid ${p => p.theme.border};
  color: ${p => p.theme.textSecondary};
  cursor: pointer;
  padding: 0.3rem 0.8rem;
  display: inline-flex;
  align-items: center;
  gap: 0.4rem;
  font-size: 0.6rem;
  font-weight: 600;
  letter-spacing: 0.5px;
  text-transform: uppercase;
  transition: all 0.2s ease;
  border-radius: 0.7rem;
  backdrop-filter: blur(4px);
  &:hover { color: ${p => p.theme.accent}; border-color: ${p => p.theme.accent}80; background: ${p => p.theme.accentLight}40; transform: translateY(-1px); }
`;

const GoldButton = styled.button`
  padding: 0.4rem 1rem;
  background: linear-gradient(135deg, #D4B98A 0%, #C7A87B 50%, #A8885A 100%);
  border: none;
  border-radius: 0.8rem;
  font-size: 0.65rem;
  font-weight: 600;
  letter-spacing: 0.8px;
  text-transform: uppercase;
  color: #1C160E;
  cursor: pointer;
  transition: all 0.3s cubic-bezier(0.16, 1, 0.3, 1);
  display: inline-flex;
  align-items: center;
  gap: 0.5rem;
  box-shadow: 0 1px 5px rgba(199,168,123,0.2);
  &:hover { transform: translateY(-2px); box-shadow: 0 8px 20px rgba(199,168,123,0.3); background: linear-gradient(135deg, #DEC495 0%, #D4B98A 50%, #B8985A 100%); letter-spacing: 1px; }
  &:disabled { opacity: 0.5; cursor: not-allowed; transform: none; }
`;

const Input = styled.input`
  padding: 0.5rem 0.8rem;
  border: 1px solid ${p => p.theme.border};
  border-radius: 0.8rem;
  font-size: 0.8rem;
  background: ${p => p.theme.inputBg};
  color: ${p => p.theme.text};
  font-family: 'Inter', sans-serif;
  transition: all 0.2s;
  &:focus { outline: none; border-color: ${p => p.theme.accent}; box-shadow: 0 0 0 2px ${p => p.theme.accent}20; }
`;

const ActivityTimeline = styled.div`
  display: flex;
  flex-direction: column;
  gap: 0.8rem;
  max-height: 380px;
  overflow-y: auto;
  padding-right: 0.2rem;
  &::-webkit-scrollbar { width: 3px; }
`;

const ActivityItem = styled(motion.div)`
  display: flex;
  gap: 0.8rem;
  padding: 0.8rem;
  border-radius: 1rem;
  background: ${p => p.theme.surfaceHover};
  border: 1px solid ${p => p.theme.border};
  transition: all 0.2s ease;
  cursor: pointer;
  &:hover { transform: translateX(4px); border-color: ${p => p.theme.borderHover}; background: ${p => p.theme.surface}; }
`;

const ActivityIcon = styled.div`
  width: 36px;
  height: 36px;
  background: ${p => p.theme.accentLight};
  border-radius: 0.8rem;
  display: flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
  color: ${p => p.theme.accent};
  svg { font-size: 1rem; }
`;

const ActivityContent = styled.div`
  flex: 1;
  p { margin: 0; font-size: 0.8rem; font-weight: 500; color: ${p => p.theme.text}; }
  small { font-size: 0.6rem; color: ${p => p.theme.textMuted}; display: block; margin-top: 0.2rem; }
`;

const CameraGrid = styled.div`
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(260px, 1fr));
  gap: 1.2rem;
  margin-top: 0.8rem;
`;

const CameraCard = styled(motion.div)`
  background: ${p => p.theme.surfaceGlass};
  backdrop-filter: blur(12px);
  border-radius: 1.2rem;
  padding: 1rem;
  border: 1px solid ${p => p.theme.border};
  transition: all 0.3s cubic-bezier(0.16, 1, 0.3, 1);
  position: relative;
  &:hover { transform: translateY(-3px); box-shadow: ${p => p.theme.shadowHover}; border-color: ${p => p.theme.borderHover}; }
`;

const CameraStatus = styled.span`
  position: absolute;
  top: 0.8rem;
  right: 0.8rem;
  width: 8px;
  height: 8px;
  border-radius: 50%;
  background: ${p => p.$online ? p.theme.success : p.theme.error};
  animation: ${p => p.$online ? css`${glowPulse} 2s infinite` : 'none'};
  box-shadow: 0 0 0 1px ${p => p.theme.surface};
`;

const ModalOverlay = styled.div`
  position: fixed;
  inset: 0;
  background: rgba(10, 8, 5, 0.8);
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
  padding: 1.5rem;
  box-shadow: 0 25px 50px rgba(0,0,0,0.3);
  border: 1px solid ${p => p.theme.border};
`;

const ModalHeader = styled.div`
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 1rem;
  padding-bottom: 0.5rem;
  border-bottom: 1px solid ${p => p.theme.divider};
  h3 { font-family: 'Cormorant Garamond', serif; font-size: 1.3rem; font-weight: 500; color: ${p => p.theme.text}; margin: 0; }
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
  span { font-family: 'Cormorant Garamond', serif; font-size: 0.9rem; color: ${p => p.theme.textMuted}; letter-spacing: 1px; }
`;

const MessageBanner = styled(motion.div)`
  padding: 0.6rem 1.2rem;
  border-radius: 0.8rem;
  margin-bottom: 1.2rem;
  font-size: 0.75rem;
  font-weight: 500;
  display: flex;
  align-items: center;
  gap: 0.6rem;
  background: ${p => p.$type === 'success' ? `${p.theme.success}10` : `${p.theme.error}10`};
  color: ${p => p.$type === 'success' ? p.theme.success : p.theme.error};
  border: 1px solid ${p => p.$type === 'success' ? `${p.theme.success}30` : `${p.theme.error}30`};
  border-left: 3px solid ${p => p.$type === 'success' ? p.theme.success : p.theme.error};
`;

const VideoPreview = styled.video`
  width: 100%;
  border-radius: 0.8rem;
  margin: 0.6rem 0;
  border: 1px solid ${p => p.theme.border};
  background: #000;
`;

const ViewModal = styled(ModalContainer)`
  max-width: 720px;
  .video-container {
    position: relative;
    video, img { width: 100%; border-radius: 0.8rem; background: #000; }
  }
`;

const SystemHealthCard = styled(LuxCard)`
  background: linear-gradient(135deg, ${p => p.theme.surfaceGlass}, ${p => p.theme.surfaceGlassHeavy});
  position: relative;
  overflow: hidden;
`;

const HealthMetric = styled.div`
  display: flex;
  justify-content: space-between;
  align-items: baseline;
  padding: 0.5rem 0;
  border-bottom: 1px dashed ${p => p.theme.divider};
  &:last-child { border-bottom: none; }
  .label { font-size: 0.65rem; color: ${p => p.theme.textMuted}; text-transform: uppercase; font-weight: 600; letter-spacing: 0.5px; display: flex; align-items: center; gap: 0.3rem; }
  .value { font-size: 0.85rem; font-weight: 500; color: ${p => p.theme.text}; font-family: monospace; }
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
// MAIN COMPONENT
// ======================
const ProfilePage = () => {
  const navigate = useNavigate();
  const axiosInstance = useAuthAxios();
  const fileInputRef = useRef(null);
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
  const [isDarkMode, setIsDarkMode] = useState(false);
  const [notificationSettings, setNotificationSettings] = useState({ emailAlerts: true, pushNotifications: true, weeklyReport: false, securityAlerts: true });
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

  const theme = isDarkMode ? darkTheme : lightTheme;

  // Scroll & clock effect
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
    const saved = safeLocalStorage.getItem('profileTheme');
    if (saved === 'dark') setIsDarkMode(true);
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

  useEffect(() => { safeLocalStorage.setItem('profileTheme', isDarkMode ? 'dark' : 'light'); }, [isDarkMode]);

  useEffect(() => {
    if (newCamera.type === 'webcam' && showAddCameraModal) {
      startWebcamPreview();
    } else if (newCamera.type !== 'webcam' && webcamStream) {
      webcamStream.getTracks().forEach(track => track.stop());
      setWebcamStream(null);
    }
    return () => {
      if (webcamStream) webcamStream.getTracks().forEach(track => track.stop());
    };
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
        fetchNotificationSettings().catch(e => console.error('fetchNotificationSettings failed:', e)),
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
      setStats({
        totalVideos: uniqueVideos,
        totalDetections,
        activeCameras: activeCamerasCount,
        thisWeek,
        accuracy: avgScore,
      });
      setRecentActivity(events.slice(0, 10).map(e => ({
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
        const d = new Date();
        d.setDate(d.getDate() - i);
        d.setHours(0,0,0,0);
        return d;
      }).reverse();
      const trends = last7Days.map(day => {
        return events.filter(e => {
          const eventDate = new Date(e.timestamp);
          eventDate.setHours(0,0,0,0);
          return eventDate.getTime() === day.getTime();
        }).length;
      });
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

  const fetchNotificationSettings = async () => {
    try {
      const r = await axiosInstance.get('/api/users/notifications', { timeout: 5000 });
      setNotificationSettings(r.data || notificationSettings);
    } catch (e) { console.warn('Notification settings fetch failed:', e.message); }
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
      setSystemMetrics({
        uptime: null,
        cpu: null,
        memory: null,
        latency: null,
        status: 'unavailable'
      });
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
      cameraData.type = 'ip';  // store as IP camera (phone streams are IP based)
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

  const handleNotificationChange = async (setting) => {
    const newVal = !notificationSettings[setting];
    setNotificationSettings(prev => ({ ...prev, [setting]: newVal }));
    setSavingPreferences(true);
    try {
      await axiosInstance.put('/api/users/notifications', { [setting]: newVal });
      showMessage('success', 'Preferences updated');
    } catch (e) {
      setNotificationSettings(prev => ({ ...prev, [setting]: !newVal }));
      showMessage('error', 'Failed to update preferences');
    } finally { setSavingPreferences(false); }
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

  const handleExportData = async () => {
    try {
      const r = await axiosInstance.get('/api/users/export-data', { responseType: 'blob' });
      const url = window.URL.createObjectURL(r.data);
      const a = document.createElement('a'); a.href = url;
      a.setAttribute('download', `eyepulse_data_${new Date().toISOString()}.json`);
      document.body.appendChild(a); a.click(); a.remove();
      window.URL.revokeObjectURL(url);
      showMessage('success', 'Data exported');
    } catch (e) { showMessage('error', 'Failed to export data'); }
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
    if (score > 0.7) return '#C0392B';
    if (score > 0.5) return '#E67E22';
    return '#1A7A4A';
  };

  const getDeviceIcon = (device = '') => {
    const d = device.toLowerCase();
    if (d.includes('mobile') || d.includes('iphone') || d.includes('android')) return <FiSmartphone size={11} />;
    return <FiDesktop size={11} />;
  };

  if (loading) {
    return (
      <PageContainer theme={theme} $isDark={isDarkMode}>
        <GlobalStyle theme={theme} />
        <LoadingSpinner theme={theme}>
          <div /><span>Loading your secure environment</span>
        </LoadingSpinner>
      </PageContainer>
    );
  }

  const firstName = user?.name?.split(' ')[0] || user?.email?.split('@')[0] || 'there';
  const maxTrend = Math.max(...weeklyTrends, 1);
  const onlineCameras = cameras.filter(c => c.status === 'online').length;
  const healthItems = [
    { label: 'System Status', value: systemMetrics.status === 'ok' ? 'Operational' : systemMetrics.status === 'unavailable' ? 'Unavailable' : 'Degraded', icon: <FaServer size={11} /> },
    { label: 'API Latency', value: systemMetrics.latency || '—', icon: <FiActivity size={11} /> },
    { label: 'Active Sensors', value: `${onlineCameras}/${cameras.length}`, icon: <FiCamera size={11} /> },
    { label: 'Last Sync', value: lastUpdated.toLocaleTimeString(), icon: <FaRegClock size={11} /> },
  ];

  return (
    <PageContainer theme={theme} $isDark={isDarkMode}>
      <GlobalStyle theme={theme} />
      <TopBar theme={theme} />

      <NavBar $scrolled={scrolled} theme={theme}>
        <NavContent>
          <Logo onClick={() => navigate('/dashboard')}>
            <img src={logoImage} alt="EyePulse" />
            <span>EYEPULSE</span>
          </Logo>
          <div style={{ display: 'flex', alignItems: 'center', gap: '1.2rem' }}>
            <LiveClock theme={theme}>
              <FaRegClock size={11} />
              {currentTime.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' })}
            </LiveClock>
            <NavLinks>
              <NavLink onClick={() => navigate('/dashboard')}>Insights</NavLink>
              <NavLink onClick={() => navigate('/dashboard')}>Monitor</NavLink>
              <NavLink onClick={() => navigate('/chatpage')}>AI Core</NavLink>
              <ThemeToggle onClick={() => setIsDarkMode(!isDarkMode)}>
                {isDarkMode ? <FiSun size={12} /> : <FiMoon size={12} />}
                {isDarkMode ? 'Luminous' : 'Nocturnal'}
              </ThemeToggle>
              <NavLink onClick={handleLogout} style={{ color: 'rgba(199,168,123,0.8)' }}>Exit</NavLink>
            </NavLinks>
          </div>
        </NavContent>
      </NavBar>

      <HeroSection>
        <HeroImage src={backgroundPic} alt="Cover" />
      </HeroSection>

      <ProfileHeaderCard>
        <IdentityGlass theme={theme}>
          <AvatarRing onClick={() => fileInputRef.current?.click()}>
            <AvatarWrapper theme={theme}>{user?.avatar ? <img src={user.avatar} alt={user.name} /> : <FiUser size={40} />}</AvatarWrapper>
            <AvatarOverlay><FiUpload size={16} /><span>Update</span></AvatarOverlay>
            <input ref={fileInputRef} type="file" accept="image/*" style={{ display: 'none' }} onChange={handleAvatarUpload} disabled={uploadingAvatar} />
          </AvatarRing>
          <IdentityInfo theme={theme}>
            <IdentityName theme={theme}>{user?.name || firstName}</IdentityName>
            <IdentityMeta theme={theme}>
              <span style={{ display: 'flex', alignItems: 'center', gap: '0.4rem' }}><FiMail size={12} /> {user?.email}</span>
              {user?.role && (<Pill variant="gold" theme={theme}><FiShield size={9} /> {user.role}</Pill>)}
              <Pill variant="success" theme={theme}><FiCheckCircle size={9} /> Verified</Pill>
            </IdentityMeta>
            <WelcomeMessage theme={theme}>
              <strong>{firstName}</strong>, your security ecosystem is operational — <strong>{stats.activeCameras} active nodes</strong> with <strong>{stats.thisWeek} alerts</strong> this week.
            </WelcomeMessage>
          </IdentityInfo>
        </IdentityGlass>
      </ProfileHeaderCard>

      <ContentWrapper>
        <MainContent>
          <AnimatePresence>
            {message && (
              <MessageBanner initial={{ opacity: 0, y: -10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -10 }} $type={message.type} theme={theme}>
                {message.type === 'success' ? <FiCheckCircle size={16} /> : <FiAlertCircle size={16} />}
                {message.text}
              </MessageBanner>
            )}
          </AnimatePresence>

          <StatsGrid>
            {[
              { icon: <FiVideo size={16} />, value: stats.totalVideos, label: 'Videos Analyzed', trend: `${stats.totalDetections > 0 ? '+' : ''}${Math.round(stats.accuracy)}% acc` },
              { icon: <FiActivity size={16} />, value: stats.totalDetections, label: 'Total Detections', trend: `+${stats.thisWeek} this week` },
              { icon: <FiCamera size={16} />, value: stats.activeCameras, label: 'Active Sensors', trend: `${cameras.length - onlineCameras} offline` },
              { icon: <FiBarChart2 size={16} />, value: `${stats.accuracy}%`, label: 'Detection Accuracy', trend: 'Real-time' },
            ].map((s, i) => (
              <StatCard key={i} initial={{ opacity: 0, y: 15 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.05 }} theme={theme}>
                <StatIcon theme={theme}>{s.icon}</StatIcon>
                <StatValue theme={theme}>{s.value?.toLocaleString?.() ?? s.value}</StatValue>
                <StatLabel theme={theme}>{s.label}</StatLabel>
                <div style={{ fontSize: '0.55rem', color: theme.accent, marginTop: '0.3rem' }}>{s.trend}</div>
              </StatCard>
            ))}
          </StatsGrid>

          <GridLayout>
            {/* Security Posture Card */}
            <LuxCard theme={theme}>
              <CardHeader theme={theme}>
                <h3><FaShieldAlt /> Security Posture</h3>
                <ElegantButton onClick={fetchAllData} theme={theme}><FiRefreshCw size={11} /></ElegantButton>
              </CardHeader>
              <SecurityScoreRing $score={securityScore} theme={theme}>
                <svg viewBox="0 0 100 100">
                  <circle className="bg" cx="50" cy="50" r="45" />
                  <circle className="progress" cx="50" cy="50" r="45" />
                </svg>
                <div className="inner">
                  {securityScore}<span>Score</span>
                </div>
              </SecurityScoreRing>
              <div style={{ textAlign: 'center', marginTop: '0.3rem' }}>
                <Pill variant="gold" theme={theme} style={{ margin: '0 auto', display: 'inline-flex' }}>
                  {twoFactorEnabled ? '2FA Active' : '2FA Inactive'}
                </Pill>
              </div>
              <div style={{ marginTop: '1rem' }}>
                <InfoRow theme={theme}>
                  <InfoLabel theme={theme}><FiLock size={11} /> MFA Status</InfoLabel>
                  <InfoValue theme={theme}>
                    <GoldButton onClick={handleTwoFactorToggle} style={{ padding: '0.25rem 0.8rem', fontSize: '0.6rem' }}>
                      {twoFactorEnabled ? 'Disable 2FA' : 'Enable 2FA'}
                    </GoldButton>
                  </InfoValue>
                </InfoRow>
                <InfoRow theme={theme}>
                  <InfoLabel theme={theme}><FiShield size={11} /> Active Sessions</InfoLabel>
                  <InfoValue theme={theme}>{sessionHistory.filter(s => s.active).length} devices connected</InfoValue>
                </InfoRow>
              </div>
            </LuxCard>

            {/* Profile Details Card */}
            <LuxCard theme={theme}>
              <CardHeader theme={theme}>
                <h3><FiUser /> Profile Details</h3>
              </CardHeader>
              {[
                { field: 'name', label: 'Full Name', icon: <FiUser size={12} />, value: user?.name, type: 'text' },
                { field: 'email', label: 'Email Address', icon: <FiMail size={12} />, value: user?.email, type: 'email' },
              ].map(({ field, label, icon, value, type }) => (
                <InfoRow key={field} theme={theme}>
                  <InfoLabel theme={theme}>{icon} {label}</InfoLabel>
                  <InfoValue theme={theme}>
                    {editingField === field ? (
                      <>
                        <Input type={type} value={editValue} onChange={e => setEditValue(e.target.value)} placeholder={value} autoFocus theme={theme} />
                        <GoldButton onClick={() => handleUpdateField(field, editValue)}><FiCheck size={12} /> Save</GoldButton>
                        <ElegantButton onClick={() => { setEditingField(null); setEditValue(''); }} theme={theme}><FiX size={12} /></ElegantButton>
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
              <InfoRow theme={theme}>
                <InfoLabel theme={theme}><FiCalendar size={11} /> Member Since</InfoLabel>
                <InfoValue theme={theme}>{user?.memberSince || '2024'}</InfoValue>
              </InfoRow>
              <InfoRow theme={theme}>
                <InfoLabel theme={theme}><FiRefreshCw size={11} /> Last Sync</InfoLabel>
                <InfoValue theme={theme}>{lastUpdated.toLocaleTimeString()}</InfoValue>
              </InfoRow>
              <div style={{ marginTop: '0.8rem' }}>
                <ElegantButton onClick={() => navigate('/reset-password')} theme={theme}><FiKey size={10} /> Change Password</ElegantButton>
              </div>
            </LuxCard>

            {/* System Status Card */}
            <SystemHealthCard theme={theme}>
              <CardHeader theme={theme}>
                <h3><FaServer /> System Status</h3>
                <ElegantButton onClick={fetchSystemHealth} theme={theme}><FiRefreshCw size={11} /></ElegantButton>
              </CardHeader>
              {healthItems.map((item, idx) => (
                <HealthMetric key={idx} theme={theme}>
                  <span className="label">{item.icon} {item.label}</span>
                  <span className="value">{item.value}</span>
                </HealthMetric>
              ))}
              {systemMetrics.cpu && systemMetrics.memory && (
                <>
                  <HealthMetric theme={theme}>
                    <span className="label"><FiCpu size={11} /> CPU Load</span>
                    <span className="value">{systemMetrics.cpu}</span>
                  </HealthMetric>
                  <HealthMetric theme={theme}>
                    <span className="label"><FiHardDrive size={11} /> Memory</span>
                    <span className="value">{systemMetrics.memory}</span>
                  </HealthMetric>
                </>
              )}
              <div style={{ marginTop: '0.6rem', textAlign: 'center' }}>
                <Pill variant="gold" theme={theme} style={{ fontSize: '0.55rem' }}>
                  {systemMetrics.status === 'ok' ? 'All systems nominal' : systemMetrics.status === 'unavailable' ? 'Metrics unavailable' : 'Degraded performance'}
                </Pill>
              </div>
            </SystemHealthCard>
          </GridLayout>

          <GridLayout>
            <LuxCard theme={theme}>
              <CardHeader theme={theme}>
                <h3><FaChartLine /> Detection Trends</h3>
                <ElegantButton onClick={fetchStatsAndActivity} theme={theme}><FiRefreshCw size={11} /></ElegantButton>
              </CardHeader>
              <div style={{ marginBottom: '0.6rem' }}>
                {['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].map((day, idx) => (
                  <div key={idx} style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', marginBottom: '0.3rem' }}>
                    <span style={{ fontSize: '0.55rem', width: '32px', color: theme.textMuted }}>{day}</span>
                    <div style={{ flex: 1, height: '6px', background: theme.border, borderRadius: '3px', overflow: 'hidden' }}>
                      <div style={{ width: `${(weeklyTrends[idx] / maxTrend) * 100}%`, height: '100%', background: theme.accent, borderRadius: '3px', transition: 'width 0.4s ease' }} />
                    </div>
                    <span style={{ fontSize: '0.55rem', color: theme.textSecondary }}>{weeklyTrends[idx]}</span>
                  </div>
                ))}
              </div>
              <div style={{ textAlign: 'center', marginTop: '0.3rem' }}>
                <small style={{ color: theme.textMuted, fontSize: '0.6rem' }}>Last 7 days • Real detections</small>
              </div>
            </LuxCard>

            <LuxCard theme={theme}>
              <CardHeader theme={theme}>
                <h3><FaBrain /> Threat Intelligence</h3>
              </CardHeader>
              <div style={{ textAlign: 'center', marginBottom: '0.8rem' }}>
                <div style={{ position: 'relative', display: 'inline-block' }}>
                  <FiShield size={48} style={{ color: theme.accent, opacity: 0.5 }} />
                </div>
                <div style={{ marginTop: '0.3rem', fontSize: '0.75rem', color: theme.textSecondary }}>
                  <strong style={{ color: theme.accent }}>Real-time risk scoring</strong> active
                </div>
              </div>
              <InfoRow theme={theme}>
                <InfoLabel theme={theme}>High Risk</InfoLabel>
                <InfoValue theme={theme}>{recentActivity.filter(a => a.score > 0.7).length} events</InfoValue>
              </InfoRow>
              <InfoRow theme={theme}>
                <InfoLabel theme={theme}>Medium Risk</InfoLabel>
                <InfoValue theme={theme}>{recentActivity.filter(a => a.score > 0.5 && a.score <= 0.7).length} events</InfoValue>
              </InfoRow>
              <InfoRow theme={theme}>
                <InfoLabel theme={theme}>Accuracy Trend</InfoLabel>
                <InfoValue theme={theme}>{stats.accuracy}% average confidence</InfoValue>
              </InfoRow>
            </LuxCard>
          </GridLayout>

          {/* Surveillance Nodes Section */}
          <LuxCard theme={theme} style={{ marginBottom: '1.5rem' }}>
            <CardHeader theme={theme}>
              <h3><FiCamera /> Surveillance Nodes</h3>
              <GoldButton onClick={() => setShowAddCameraModal(true)}><FiPlus size={12} /> Deploy Node</GoldButton>
            </CardHeader>
            <CameraGrid>
              {cameras.length > 0 ? cameras.map((cam, i) => (
                <CameraCard key={cam._id || i} theme={theme} initial={{ opacity: 0, scale: 0.96 }} animate={{ opacity: 1, scale: 1 }} transition={{ delay: i * 0.04 }}>
                  <CameraStatus $online={cam.status === 'online'} theme={theme} />
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem', marginBottom: '0.6rem' }}>
                    <div style={{ width: '40px', height: '40px', background: theme.accentLight, borderRadius: '1rem', display: 'flex', alignItems: 'center', justifyContent: 'center', color: theme.accent }}>
                      <FiCamera size={18} />
                    </div>
                    <div>
                      <h4 style={{ margin: 0, fontSize: '0.9rem', fontWeight: 600, color: theme.text }}>{cam.name}</h4>
                      {cam.location && <small style={{ color: theme.textMuted, display: 'flex', alignItems: 'center', gap: '0.2rem', fontSize: '0.6rem' }}><FiMapPin size={9} /> {cam.location}</small>}
                    </div>
                  </div>
                  <div style={{ display: 'flex', gap: '0.5rem', marginTop: '0.2rem' }}>
                    <ElegantButton onClick={() => handleViewCamera(cam)} theme={theme}><FiEye size={11} /> Live View</ElegantButton>
                    <ElegantButton onClick={() => handleDeleteCamera(cam._id)} theme={theme} style={{ color: theme.error, borderColor: `${theme.error}30` }}><FiTrash2 size={11} /> Remove</ElegantButton>
                  </div>
                </CameraCard>
              )) : (
                <div style={{ textAlign: 'center', padding: '2rem', color: theme.textMuted, gridColumn: '1/-1' }}>
                  <FiCamera size={42} style={{ marginBottom: '0.8rem', opacity: 0.3 }} />
                  <p style={{ fontFamily: 'Cormorant Garamond, serif', fontSize: '1rem', margin: '0 0 0.3rem' }}>No connected sensors</p>
                  <p style={{ fontSize: '0.7rem' }}>Deploy your first surveillance node</p>
                </div>
              )}
            </CameraGrid>
          </LuxCard>

          {/* Two Column: Recent Activity + Renforcer Sécurité (only PIN and Face ID) */}
          <GridLayout>
            <LuxCard theme={theme}>
              <CardHeader theme={theme}>
                <h3><FiActivity /> Recent Activity</h3>
                <ElegantButton onClick={fetchStatsAndActivity} theme={theme}><FiRefreshCw size={11} /></ElegantButton>
              </CardHeader>
              <ActivityTimeline>
                {recentActivity.length > 0 ? recentActivity.map((a, i) => (
                  <ActivityItem key={a._id || i} theme={theme} initial={{ opacity: 0, x: -8 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: Math.min(i * 0.02, 0.2) }}>
                    <ActivityIcon theme={theme}><FiAlertCircle size={14} color={getSeverityColor(a.score)} /></ActivityIcon>
                    <ActivityContent theme={theme}>
                      <p>{a.action}</p>
                      <small>{a.cameraName} • {new Date(a.timestamp).toLocaleString()}</small>
                      {a.score && <small style={{ color: getSeverityColor(a.score), marginTop: '2px', display: 'block' }}>Confidence: {Math.round(a.score * 100)}%</small>}
                    </ActivityContent>
                  </ActivityItem>
                )) : (
                  <div style={{ textAlign: 'center', padding: '1.5rem', color: theme.textMuted }}>
                    <FiInfo size={28} style={{ marginBottom: '0.6rem', opacity: 0.4 }} />
                    <p style={{ fontSize: '0.75rem' }}>No recent activity</p>
                  </div>
                )}
              </ActivityTimeline>
            </LuxCard>

            {/* Renforcer Sécurité – Only PIN and Face ID (no notifications, export, dark mode, sessions, sign out) */}
            <LuxCard theme={theme}>
              <CardHeader theme={theme}>
                <h3><FiShield /> Renforcer Sécurité</h3>
                <ElegantButton onClick={fetchAllData} theme={theme}><FiRefreshCw size={11} /></ElegantButton>
              </CardHeader>
              <SecuritySettings theme={theme} onSettingsChange={() => fetchUserData()} />
            </LuxCard>
          </GridLayout>
        </MainContent>
      </ContentWrapper>

      {/* Add Camera Modal with Phone Camera Option */}
      <AnimatePresence>
        {showAddCameraModal && (
          <ModalOverlay onClick={() => { setShowAddCameraModal(false); if (webcamStream) webcamStream.getTracks().forEach(t => t.stop()); }}>
            <ModalContainer initial={{ opacity: 0, scale: 0.95, y: 15 }} animate={{ opacity: 1, scale: 1, y: 0 }} exit={{ opacity: 0, scale: 0.95, y: 15 }} onClick={e => e.stopPropagation()} theme={theme}>
              <ModalHeader theme={theme}>
                <h3>Deploy New Node</h3>
                <ElegantButton onClick={() => setShowAddCameraModal(false)} theme={theme}><FiX size={18} /></ElegantButton>
              </ModalHeader>
              <div style={{ display: 'flex', gap: '0.8rem', marginBottom: '0.8rem', flexWrap: 'wrap' }}>
                <label style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', fontSize: '0.75rem' }}>
                  <input type="radio" name="cameraType" value="ip" checked={newCamera.type === 'ip'} onChange={() => setNewCamera(p => ({ ...p, type: 'ip', url: '' }))} /> IP Camera
                </label>
                <label style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', fontSize: '0.75rem' }}>
                  <input type="radio" name="cameraType" value="webcam" checked={newCamera.type === 'webcam'} onChange={() => setNewCamera(p => ({ ...p, type: 'webcam', url: '' }))} /> Local Webcam
                </label>
                <label style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', fontSize: '0.75rem' }}>
                  <input type="radio" name="cameraType" value="phone" checked={newCamera.type === 'phone'} onChange={() => setNewCamera(p => ({ ...p, type: 'phone', url: '' }))} /> 📱 Phone Camera
                </label>
              </div>

              {newCamera.type === 'phone' && (
                <div style={{ background: theme.accentLight + '30', borderRadius: '0.8rem', padding: '0.8rem', marginBottom: '0.8rem', fontSize: '0.7rem', borderLeft: `3px solid ${theme.accent}` }}>
                  <strong style={{ display: 'flex', alignItems: 'center', gap: '0.3rem' }}><FiSmartphone /> Turn your phone into an IP camera:</strong>
                  <ol style={{ margin: '0.5rem 0 0 1rem', color: theme.textSecondary }}>
                    <li>Install <strong>IP Webcam</strong> (Android) or <strong>IP Cam Viewer / DroidCam</strong> (iOS/Android).</li>
                    <li>Open the app, start the server → you'll get a URL like <code>http://192.168.1.xxx:8080/video</code>.</li>
                    <li>Ensure your phone and this PC are on the <strong>same Wi‑Fi</strong>.</li>
                    <li>Copy that URL into the field below.</li>
                  </ol>
                  <div style={{ marginTop: '0.5rem', fontSize: '0.6rem', background: theme.surface, padding: '0.3rem', borderRadius: '0.5rem' }}>
                    💡 <strong>Tip:</strong> On Android, <strong>“IP Webcam”</strong> by Pavel Khlebovich is free and works perfectly. After starting, the app shows the URL at the bottom.
                  </div>
                </div>
              )}

              <Input
                type="text"
                placeholder="Node Name *"
                value={newCamera.name}
                onChange={e => setNewCamera(p => ({ ...p, name: e.target.value }))}
                theme={theme}
                style={{ width: '100%', marginBottom: '0.6rem' }}
              />
              <Input
                type="text"
                placeholder="Location (e.g., Living Room, Office, Phone Stand)"
                value={newCamera.location}
                onChange={e => setNewCamera(p => ({ ...p, location: e.target.value }))}
                theme={theme}
                style={{ width: '100%', marginBottom: '0.6rem' }}
              />
              
              {(newCamera.type === 'ip' || newCamera.type === 'phone') && (
                <>
                  <Input
                    type="text"
                    placeholder="Stream URL (RTSP / MJPEG / HLS) *"
                    value={newCamera.url}
                    onChange={e => setNewCamera(p => ({ ...p, url: e.target.value }))}
                    theme={theme}
                    style={{ width: '100%', marginBottom: '0.6rem' }}
                  />
                  {newCamera.type === 'phone' && newCamera.url && (
                    <div style={{ fontSize: '0.6rem', color: theme.textMuted, marginTop: '-0.3rem', marginBottom: '0.4rem' }}>
                      Example URLs: <code>http://192.168.1.100:8080/video</code> or <code>http://192.168.1.100:8080/shot.jpg</code>
                    </div>
                  )}
                </>
              )}

              {newCamera.type === 'webcam' && (
                <div>
                  {webcamStream ? (
                    <VideoPreview ref={videoPreviewRef} autoPlay muted playsInline />
                  ) : (
                    <ElegantButton onClick={startWebcamPreview} theme={theme}>Preview Webcam</ElegantButton>
                  )}
                </div>
              )}

              <GoldButton onClick={handleAddCamera} style={{ width: '100%', justifyContent: 'center', marginTop: '0.6rem' }}>
                <FiPlus size={12} /> Deploy Node
              </GoldButton>
            </ModalContainer>
          </ModalOverlay>
        )}
      </AnimatePresence>

      {/* View Camera Modal */}
      <AnimatePresence>
        {showViewCameraModal && selectedCamera && (
          <ModalOverlay onClick={() => { setShowViewCameraModal(false); if (viewStream) viewStream.getTracks().forEach(t => t.stop()); setViewStream(null); }}>
            <ViewModal initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.95 }} onClick={e => e.stopPropagation()} theme={theme}>
              <ModalHeader theme={theme}>
                <h3>{selectedCamera.name} • Live Feed</h3>
                <ElegantButton onClick={() => { setShowViewCameraModal(false); if (viewStream) viewStream.getTracks().forEach(t => t.stop()); setViewStream(null); }} theme={theme}><FiX size={18} /></ElegantButton>
              </ModalHeader>
              <div className="video-container">
                {selectedCamera.type === 'webcam' || selectedCamera.url === 'webcam://live' ? (
                  <video ref={viewVideoRef} autoPlay playsInline muted style={{ width: '100%', borderRadius: '0.8rem', background: '#000' }} />
                ) : (
                  <video ref={viewVideoRef} controls style={{ width: '100%', borderRadius: '0.8rem' }} />
                )}
              </div>
              <p style={{ fontSize: '0.6rem', color: theme.textMuted, marginTop: '0.6rem', textAlign: 'center' }}>Encrypted stream • {selectedCamera.location || 'No location data'}</p>
            </ViewModal>
          </ModalOverlay>
        )}
      </AnimatePresence>
    </PageContainer>
  );
};

export default withAuth(ProfilePage, ['admin', 'user']);