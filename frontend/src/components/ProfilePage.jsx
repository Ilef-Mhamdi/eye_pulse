// ProfilePage.jsx - Luxury redesign with fixed background image
import React, { useState, useEffect, useRef, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import styled, { keyframes, createGlobalStyle } from 'styled-components';
import { motion, AnimatePresence } from 'framer-motion';
import withAuth from "../utils/withauth";
import useAuthAxios from "../utils/axiostoken";
import { jwtDecode } from "jwt-decode";
import logoImage from "./logo_eyepulse (1).png";
import SecuritySettings from './SecuritySettings';

import {
  FiUser, FiMail, FiShield, FiCamera, FiPlus, FiTrash2, FiEdit2, FiSave,
  FiX, FiLock, FiKey, FiCheck, FiAlertCircle, FiActivity, FiClock, FiVideo,
  FiMapPin, FiSettings, FiLogOut, FiUpload, FiBell, FiEye, FiEyeOff,
  FiCalendar, FiTrendingUp, FiShare2, FiRefreshCw, FiDatabase, FiBarChart2,
  FiSun, FiMoon, FiMonitor, FiAward, FiStar, FiCpu, FiHardDrive, FiShieldOff,
  FiCheckCircle, FiDownload, FiGlobe, FiSmartphone, FiMonitor as FiDesktop,
  FiInfo, FiCopy, FiChevronLeft, FiChevronRight
} from 'react-icons/fi';

const profileBgImage = "/pexellllls.jpg";

// ======================
// GLOBAL FONTS
// ======================
const GlobalStyle = createGlobalStyle`
  @import url('https://fonts.googleapis.com/css2?family=Cormorant+Garamond:ital,wght@0,300;0,400;0,500;0,600;1,300;1,400&family=DM+Sans:wght@300;400;500;600&display=swap');
`;

// ======================
// ANIMATIONS
// ======================
const fadeInUp = keyframes`
  from { opacity: 0; transform: translateY(30px); }
  to { opacity: 1; transform: translateY(0); }
`;

const shimmer = keyframes`
  0% { background-position: -200% center; }
  100% { background-position: 200% center; }
`;

const pulse = keyframes`
  0% { box-shadow: 0 0 0 0 rgba(199, 168, 123, 0.4); }
  70% { box-shadow: 0 0 0 8px rgba(199, 168, 123, 0); }
  100% { box-shadow: 0 0 0 0 rgba(199, 168, 123, 0); }
`;

const spin = keyframes`
  to { transform: rotate(360deg); }
`;

const float = keyframes`
  0%, 100% { transform: translateY(0px); }
  50% { transform: translateY(-6px); }
`;

// ======================
// THEMES
// ======================
const lightTheme = {
  background: '#F8F4EE',
  surface: 'rgba(255,255,255,0.85)',
  surfaceHover: 'rgba(255,255,255,0.95)',
  surfaceGlass: 'rgba(255, 252, 249, 0.7)',
  text: '#1C160E',
  textSecondary: '#8C7B68',
  textMuted: '#B5A592',
  border: 'rgba(199, 168, 123, 0.18)',
  borderHover: 'rgba(199, 168, 123, 0.45)',
  accent: '#C7A87B',
  accentDark: '#A8885A',
  accentLight: '#EDE4D8',
  accentGold: '#D4AF7A',
  inputBg: 'rgba(255,255,255,0.9)',
  navBg: 'rgba(28, 22, 14, 0.92)',
  success: '#1A7A4A',
  error: '#C0392B',
  iconColor: '#C7A87B',
  divider: 'rgba(199, 168, 123, 0.12)',
};

const darkTheme = {
  background: '#13100C',
  surface: 'rgba(30, 25, 18, 0.85)',
  surfaceHover: 'rgba(40, 33, 24, 0.95)',
  surfaceGlass: 'rgba(30, 25, 18, 0.7)',
  text: '#F0EAE0',
  textSecondary: '#9A8A78',
  textMuted: '#6A5A4A',
  border: 'rgba(199, 168, 123, 0.14)',
  borderHover: 'rgba(199, 168, 123, 0.4)',
  accent: '#C7A87B',
  accentDark: '#D4B98A',
  accentLight: '#2A2018',
  accentGold: '#D4AF7A',
  inputBg: 'rgba(40, 33, 24, 0.9)',
  navBg: 'rgba(10, 8, 5, 0.95)',
  success: '#2ECC71',
  error: '#E74C3C',
  iconColor: '#C7A87B',
  divider: 'rgba(199, 168, 123, 0.08)',
};

// ======================
// STYLED COMPONENTS
// ======================

const PageContainer = styled.div`
  min-height: 100vh;
  background: ${p => p.theme.background};
  font-family: 'DM Sans', system-ui, sans-serif;
  position: relative;
  transition: background 0.4s ease;

  &::before {
    content: '';
    position: fixed;
    top: 0; left: 0; right: 0; bottom: 0;
    background: ${p => p.isDark
      ? 'radial-gradient(ellipse at 20% 20%, rgba(199,168,123,0.04) 0%, transparent 60%), radial-gradient(ellipse at 80% 80%, rgba(199,168,123,0.03) 0%, transparent 60%)'
      : 'radial-gradient(ellipse at 20% 20%, rgba(199,168,123,0.07) 0%, transparent 60%), radial-gradient(ellipse at 80% 80%, rgba(232,219,200,0.1) 0%, transparent 60%)'
    };
    pointer-events: none;
    z-index: 0;
  }
`;

// ── NAVBAR ──────────────────────────────────────────────
const NavBar = styled.nav`
  position: fixed;
  top: 0; left: 0; right: 0;
  z-index: 1000;
  padding: 1rem 3rem;
  background: ${p => p.$scrolled ? p.theme.navBg : 'transparent'};
  backdrop-filter: ${p => p.$scrolled ? 'blur(20px)' : 'none'};
  transition: all 0.5s cubic-bezier(0.16, 1, 0.3, 1);
  border-bottom: ${p => p.$scrolled ? `1px solid rgba(199, 168, 123, 0.15)` : 'none'};

  @media (max-width: 768px) { padding: 0.8rem 1.5rem; }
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
    height: 36px;
    width: auto;
    filter: drop-shadow(0 2px 8px rgba(0,0,0,0.3));
  }

  span {
    font-family: 'Cormorant Garamond', serif;
    font-size: 1.5rem;
    font-weight: 500;
    letter-spacing: 1.5px;
    background: linear-gradient(135deg, #FFFFFF 0%, #D4B98A 100%);
    -webkit-background-clip: text;
    background-clip: text;
    color: transparent;
  }
`;

const NavLinks = styled.div`
  display: flex;
  gap: 2.5rem;
  align-items: center;

  @media (max-width: 768px) { display: none; }
`;

const NavLink = styled.a`
  color: rgba(255,255,255,0.75);
  text-decoration: none;
  font-size: 0.8rem;
  font-weight: 500;
  letter-spacing: 1.5px;
  text-transform: uppercase;
  transition: all 0.3s ease;
  cursor: pointer;

  &:hover { color: #D4B98A; }
`;

const ThemeToggle = styled.button`
  background: rgba(255,255,255,0.06);
  border: 1px solid rgba(199, 168, 123, 0.3);
  border-radius: 2rem;
  padding: 0.45rem 1rem;
  cursor: pointer;
  color: rgba(255,255,255,0.75);
  font-size: 0.75rem;
  font-weight: 500;
  letter-spacing: 0.5px;
  transition: all 0.3s ease;
  display: flex;
  align-items: center;
  gap: 0.5rem;

  &:hover {
    background: rgba(199, 168, 123, 0.15);
    color: #D4B98A;
    border-color: rgba(199, 168, 123, 0.5);
  }
`;

// ── HERO HEADER ──────────────────────────────────────────────
const HeroContainer = styled.div`
  position: relative;
  width: 100%;
  height: 520px;
  overflow: hidden;
`;

const HeroBgImage = styled.img`
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  object-fit: cover;
  object-position: center 30%;
  display: block;
`;

const HeroBgFallback = styled.div`
  position: absolute;
  inset: 0;
  background: linear-gradient(135deg, #2A1F14 0%, #4A3728 40%, #1C1208 100%);
`;

const HeroOverlay = styled.div`
  position: absolute;
  inset: 0;
  background: 
    linear-gradient(to bottom, rgba(0,0,0,0.1) 0%, rgba(0,0,0,0.35) 60%, rgba(0,0,0,0.65) 100%),
    linear-gradient(135deg, rgba(0,0,0,0.3) 0%, transparent 50%);
`;

const HeroAccentLine = styled.div`
  position: absolute;
  bottom: 80px;
  left: 3rem;
  width: 60px;
  height: 1px;
  background: linear-gradient(90deg, #D4B98A, transparent);

  @media (max-width: 768px) { left: 1.5rem; }
`;

const HeroContent = styled.div`
  position: absolute;
  bottom: 100px;
  left: 3rem;
  right: 3rem;
  z-index: 2;

  @media (max-width: 768px) {
    bottom: 70px;
    left: 1.5rem;
    right: 1.5rem;
  }
`;

const HeroEyebrow = styled.div`
  font-size: 0.7rem;
  letter-spacing: 3px;
  text-transform: uppercase;
  color: #D4B98A;
  margin-bottom: 0.75rem;
  font-weight: 500;
`;

const HeroTitle = styled.h1`
  font-family: 'Cormorant Garamond', serif;
  font-size: clamp(2.2rem, 5vw, 3.8rem);
  font-weight: 300;
  line-height: 1.15;
  color: #FFFFFF;
  margin: 0 0 0.75rem 0;
  letter-spacing: -0.5px;

  em {
    font-style: italic;
    color: #E8D5B5;
  }
`;

const HeroSubtitle = styled.p`
  font-size: 0.9rem;
  color: rgba(255,255,255,0.7);
  margin: 0;
  font-weight: 300;
  max-width: 520px;
  line-height: 1.7;

  strong {
    color: #E8D5B5;
    font-weight: 500;
  }
`;

const HeroFade = styled.div`
  position: absolute;
  bottom: 0;
  left: 0; right: 0;
  height: 120px;
  background: linear-gradient(to bottom, transparent, ${p => p.bg});
  pointer-events: none;
`;

// ── PAGE CONTENT ──────────────────────────────────────────────
const ContentWrapper = styled.div`
  position: relative;
  z-index: 1;
  margin-top: -60px;
  padding: 0 2rem;

  @media (max-width: 768px) {
    padding: 0 1rem;
    margin-top: -40px;
  }
`;

const MainContent = styled.main`
  max-width: 1400px;
  margin: 0 auto;
  padding-bottom: 6rem;
  animation: ${fadeInUp} 0.7s ease both;
  animation-delay: 0.1s;
`;

// ── PROFILE IDENTITY BAR ──────────────────────────────────────────────
const IdentityBar = styled.div`
  display: flex;
  align-items: flex-end;
  gap: 2rem;
  margin-bottom: 3rem;
  flex-wrap: wrap;

  @media (max-width: 768px) {
    flex-direction: column;
    align-items: center;
    text-align: center;
    gap: 1.25rem;
  }
`;

const AvatarRing = styled.div`
  position: relative;
  cursor: pointer;
  flex-shrink: 0;
`;

const AvatarOuter = styled.div`
  width: 8px;
  height: 8px;
  border-radius: 50%;
  padding: 3px;
  background: linear-gradient(135deg, #D4B98A, #8C6C40);
  position: absolute;
  inset: -5px;
  z-index: 0;
`;

const AvatarWrapper = styled.div`
  width: 130px;
  height: 130px;
  border-radius: 50%;
  background: linear-gradient(135deg, ${p => p.theme.accentLight}, ${p => p.theme.accent});
  display: flex;
  align-items: center;
  justify-content: center;
  overflow: hidden;
  position: relative;
  z-index: 1;
  border: 3px solid ${p => p.theme.accent};
  box-shadow: 0 12px 40px rgba(0,0,0,0.2), 0 0 0 6px ${p => p.theme.background}, inset 0 1px 0 rgba(255,255,255,0.2);
  transition: all 0.4s cubic-bezier(0.16, 1, 0.3, 1);

  &:hover { transform: scale(1.04); }

  img { width: 100%; height: 100%; object-fit: cover; }
  svg { width: 52px; height: 52px; color: ${p => p.theme.accentDark}; }
`;

const AvatarOverlay = styled.div`
  position: absolute;
  inset: 0;
  background: rgba(0,0,0,0.55);
  border-radius: 50%;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 0.25rem;
  opacity: 0;
  transition: opacity 0.3s ease;
  z-index: 2;

  ${AvatarRing}:hover & { opacity: 1; }

  svg { color: white; }
  span {
    color: white;
    font-size: 0.65rem;
    letter-spacing: 1px;
    text-transform: uppercase;
    font-weight: 600;
  }
`;

const IdentityInfo = styled.div`
  flex: 1;
  padding-bottom: 0.5rem;
`;

const IdentityName = styled.h2`
  font-family: 'Cormorant Garamond', serif;
  font-size: clamp(1.8rem, 3vw, 2.8rem);
  font-weight: 400;
  color: ${p => p.theme.text};
  margin: 0 0 0.35rem 0;
  letter-spacing: -0.3px;
`;

const IdentityMeta = styled.div`
  display: flex;
  align-items: center;
  gap: 1rem;
  flex-wrap: wrap;
  color: ${p => p.theme.textSecondary};
  font-size: 0.85rem;
`;

const Pill = styled.span`
  display: inline-flex;
  align-items: center;
  gap: 5px;
  padding: 0.3rem 0.9rem;
  border-radius: 2rem;
  font-size: 0.7rem;
  font-weight: 600;
  letter-spacing: 0.8px;
  text-transform: uppercase;
  background: ${p => p.variant === 'gold'
    ? `linear-gradient(135deg, ${p.theme.accentLight}, rgba(199,168,123,0.2))`
    : `${p.theme.success}12`};
  color: ${p => p.variant === 'gold' ? p.theme.accentDark : p.theme.success};
  border: 1px solid ${p => p.variant === 'gold' ? `${p.theme.accent}40` : `${p.theme.success}30`};
`;

// ── DIVIDER ──────────────────────────────────────────────
const GoldDivider = styled.div`
  height: 1px;
  background: linear-gradient(90deg, transparent, ${p => p.theme.accent}60, transparent);
  margin: 2.5rem 0;
`;

// ── STATS GRID ──────────────────────────────────────────────
const StatsGrid = styled.div`
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(220px, 1fr));
  gap: 1.25rem;
  margin-bottom: 3rem;
`;

const StatCard = styled(motion.div)`
  background: ${p => p.theme.surface};
  backdrop-filter: blur(12px);
  border-radius: 1.5rem;
  padding: 1.75rem 1.5rem;
  border: 1px solid ${p => p.theme.border};
  transition: all 0.4s cubic-bezier(0.16, 1, 0.3, 1);
  position: relative;
  overflow: hidden;

  &::after {
    content: '';
    position: absolute;
    top: 0; left: 0; right: 0;
    height: 1px;
    background: linear-gradient(90deg, transparent, ${p => p.theme.accent}50, transparent);
    opacity: 0;
    transition: opacity 0.3s ease;
  }

  &:hover {
    transform: translateY(-8px);
    box-shadow: 0 20px 50px rgba(0,0,0,0.1), 0 0 0 1px ${p => p.theme.borderHover};
    background: ${p => p.theme.surfaceHover};

    &::after { opacity: 1; }
  }
`;

const StatIconBox = styled.div`
  width: 46px;
  height: 46px;
  border-radius: 12px;
  background: linear-gradient(135deg, ${p => p.theme.accentLight}, rgba(199,168,123,0.1));
  border: 1px solid ${p => p.theme.border};
  display: flex;
  align-items: center;
  justify-content: center;
  margin-bottom: 1.25rem;
  color: ${p => p.theme.accent};
`;

const StatValue = styled.div`
  font-family: 'Cormorant Garamond', serif;
  font-size: 2.5rem;
  font-weight: 500;
  color: ${p => p.theme.text};
  line-height: 1;
  margin-bottom: 0.3rem;
`;

const StatLabel = styled.div`
  font-size: 0.7rem;
  color: ${p => p.theme.textMuted};
  text-transform: uppercase;
  letter-spacing: 1.2px;
  font-weight: 600;
`;

const StatTrend = styled.div`
  display: flex;
  align-items: center;
  gap: 0.3rem;
  font-size: 0.7rem;
  margin-top: 0.875rem;
  color: ${p => p.$positive ? p.theme.success : p.theme.textMuted};
  font-weight: 500;
`;

// ── SECTION CARDS ──────────────────────────────────────────────
const SectionCard = styled.div`
  background: ${p => p.theme.surface};
  backdrop-filter: blur(12px);
  border-radius: 1.5rem;
  padding: 2.25rem;
  margin-bottom: 1.75rem;
  border: 1px solid ${p => p.theme.border};
  transition: all 0.3s ease;

  &:hover {
    border-color: ${p => p.theme.borderHover};
    box-shadow: 0 8px 40px rgba(0,0,0,0.06);
  }
`;

const SectionHeader = styled.div`
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 2rem;
  padding-bottom: 1.25rem;
  border-bottom: 1px solid ${p => p.theme.divider};
  flex-wrap: wrap;
  gap: 1rem;

  h2 {
    font-family: 'Cormorant Garamond', serif;
    font-size: 1.5rem;
    font-weight: 500;
    color: ${p => p.theme.text};
    margin: 0;
    display: flex;
    align-items: center;
    gap: 0.6rem;
    letter-spacing: 0.2px;

    svg { color: ${p => p.theme.accent}; }
  }
`;

const InfoRow = styled.div`
  display: flex;
  padding: 1.1rem 0;
  border-bottom: 1px solid ${p => p.theme.divider};
  align-items: flex-start;
  transition: background 0.2s ease;
  border-radius: 0.5rem;

  &:last-child { border-bottom: none; }
`;

const InfoLabel = styled.div`
  width: 180px;
  font-size: 0.78rem;
  font-weight: 600;
  letter-spacing: 0.8px;
  text-transform: uppercase;
  color: ${p => p.theme.textMuted};
  display: flex;
  align-items: center;
  gap: 0.5rem;
  padding-top: 0.2rem;
  flex-shrink: 0;

  svg { color: ${p => p.theme.accent}; }

  @media (max-width: 640px) { width: 100%; margin-bottom: 0.5rem; }
`;

const InfoValue = styled.div`
  flex: 1;
  color: ${p => p.theme.text};
  display: flex;
  align-items: center;
  gap: 0.75rem;
  flex-wrap: wrap;
  font-size: 0.9rem;
`;

const GhostButton = styled.button`
  background: none;
  border: 1px solid ${p => p.theme.border};
  color: ${p => p.theme.textSecondary};
  cursor: pointer;
  padding: 0.4rem 0.9rem;
  display: inline-flex;
  align-items: center;
  gap: 0.35rem;
  font-size: 0.72rem;
  font-weight: 600;
  letter-spacing: 0.5px;
  text-transform: uppercase;
  transition: all 0.25s ease;
  border-radius: 0.5rem;

  &:hover {
    color: ${p => p.theme.accent};
    border-color: ${p => p.theme.accent}60;
    background: ${p => p.theme.accentLight}50;
  }
`;

const Input = styled.input`
  padding: 0.6rem 1rem;
  border: 1px solid ${p => p.theme.border};
  border-radius: 0.75rem;
  font-size: 0.875rem;
  background: ${p => p.theme.inputBg};
  color: ${p => p.theme.text};
  font-family: 'DM Sans', sans-serif;
  transition: all 0.25s;

  &:focus {
    outline: none;
    border-color: ${p => p.theme.accent};
    box-shadow: 0 0 0 3px ${p => p.theme.accent}18;
  }
`;

const GoldButton = styled.button`
  padding: 0.55rem 1.4rem;
  background: linear-gradient(135deg, #D4B98A 0%, #C7A87B 50%, #A8885A 100%);
  border: none;
  border-radius: 0.75rem;
  font-size: 0.75rem;
  font-weight: 600;
  letter-spacing: 0.8px;
  text-transform: uppercase;
  color: #1C160E;
  cursor: pointer;
  transition: all 0.3s cubic-bezier(0.16, 1, 0.3, 1);
  display: inline-flex;
  align-items: center;
  gap: 0.5rem;
  box-shadow: 0 2px 12px rgba(199,168,123,0.3);

  &:hover {
    transform: translateY(-2px);
    box-shadow: 0 6px 20px rgba(199,168,123,0.4);
    background: linear-gradient(135deg, #DEC495 0%, #D4B98A 50%, #B8985A 100%);
  }

  &:disabled { opacity: 0.5; cursor: not-allowed; transform: none; }
`;

const CancelBtn = styled(GoldButton)`
  background: ${p => p.theme.accentLight};
  box-shadow: none;
  color: ${p => p.theme.textSecondary};

  &:hover {
    background: ${p => p.theme.border};
    box-shadow: none;
    color: ${p => p.theme.text};
  }
`;

// ── CAMERAS ──────────────────────────────────────────────
const CameraGrid = styled.div`
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(280px, 1fr));
  gap: 1.25rem;
`;

const CameraCard = styled(motion.div)`
  background: ${p => p.theme.surface};
  border-radius: 1.25rem;
  padding: 1.5rem;
  border: 1px solid ${p => p.theme.border};
  transition: all 0.35s cubic-bezier(0.16, 1, 0.3, 1);
  position: relative;

  &:hover {
    transform: translateY(-6px);
    box-shadow: 0 16px 40px rgba(0,0,0,0.1);
    border-color: ${p => p.theme.borderHover};
  }
`;

const CameraStatus = styled.span`
  position: absolute;
  top: 1.25rem;
  right: 1.25rem;
  width: 8px;
  height: 8px;
  border-radius: 50%;
  background: ${p => p.$online ? p.theme.success : p.theme.error};
  animation: ${p => p.$online ? pulse : 'none'} 2.5s ease-in-out infinite;
`;

const CameraIconBox = styled.div`
  width: 48px;
  height: 48px;
  background: linear-gradient(135deg, ${p => p.theme.accentLight}, rgba(199,168,123,0.1));
  border: 1px solid ${p => p.theme.border};
  border-radius: 1rem;
  display: flex;
  align-items: center;
  justify-content: center;
  margin-bottom: 1rem;
  color: ${p => p.theme.accent};
`;

const CameraName = styled.h3`
  font-family: 'Cormorant Garamond', serif;
  font-size: 1.15rem;
  font-weight: 500;
  color: ${p => p.theme.text};
  margin: 0 0 0.3rem 0;
`;

const CameraLocation = styled.p`
  font-size: 0.75rem;
  color: ${p => p.theme.textMuted};
  margin: 0 0 0.5rem 0;
  display: flex;
  align-items: center;
  gap: 0.3rem;
`;

const CameraActions = styled.div`
  display: flex;
  gap: 0.5rem;
  margin-top: 1rem;
  padding-top: 0.875rem;
  border-top: 1px solid ${p => p.theme.divider};
`;

const IconBtn = styled.button`
  background: none;
  border: none;
  padding: 0.4rem 0.6rem;
  cursor: pointer;
  color: ${p => p.theme.textMuted};
  transition: all 0.2s;
  border-radius: 0.5rem;
  display: inline-flex;
  align-items: center;
  gap: 0.3rem;
  font-size: 0.72rem;
  font-weight: 600;
  letter-spacing: 0.3px;
  text-transform: uppercase;

  &:hover {
    color: ${p => p.danger ? p.theme.error : p.theme.accent};
    background: ${p => p.danger ? `${p.theme.error}10` : p.theme.accentLight};
  }
`;

const AddCameraCard = styled(CameraCard)`
  border: 1.5px dashed ${p => p.theme.border};
  background: transparent;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  text-align: center;
  cursor: pointer;
  min-height: 180px;
  transition: all 0.3s ease;

  &:hover {
    border-color: ${p => p.theme.accent};
    background: ${p => p.theme.accentLight}30;
    transform: translateY(-4px);
  }
`;

// ── MODAL ──────────────────────────────────────────────
const ModalOverlay = styled.div`
  position: fixed;
  inset: 0;
  background: rgba(10, 8, 5, 0.85);
  backdrop-filter: blur(16px);
  z-index: 2000;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 2rem;
`;

const ModalContainer = styled(motion.div)`
  background: ${p => p.theme.surface};
  backdrop-filter: blur(20px);
  border-radius: 2rem;
  width: 90%;
  max-width: 480px;
  padding: 2.5rem;
  box-shadow: 0 30px 80px rgba(0,0,0,0.4);
  border: 1px solid ${p => p.theme.border};
`;

const ModalHeader = styled.div`
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 1.75rem;
  padding-bottom: 1.25rem;
  border-bottom: 1px solid ${p => p.theme.divider};

  h3 {
    font-family: 'Cormorant Garamond', serif;
    font-size: 1.5rem;
    font-weight: 500;
    color: ${p => p.theme.text};
    margin: 0;
  }
`;

const ModalInput = styled(Input)`
  width: 100%;
  margin-bottom: 1rem;
  box-sizing: border-box;
`;

// ── FEEDBACK BANNER ──────────────────────────────────────────────
const MessageBanner = styled(motion.div)`
  padding: 1rem 1.5rem;
  border-radius: 1rem;
  margin-bottom: 1.5rem;
  font-size: 0.85rem;
  font-weight: 500;
  display: flex;
  align-items: center;
  gap: 0.75rem;
  background: ${p => p.$type === 'success' ? `${p.theme.success}10` : `${p.theme.error}10`};
  color: ${p => p.$type === 'success' ? p.theme.success : p.theme.error};
  border: 1px solid ${p => p.$type === 'success' ? `${p.theme.success}30` : `${p.theme.error}30`};
  border-left: 3px solid ${p => p.$type === 'success' ? p.theme.success : p.theme.error};
`;

// ── ACTIVITY (IMPROVED) ──────────────────────────────────────────────
const ScrollableWrap = styled.div`
  position: relative;
`;

const ScrollableActivityContainer = styled.div`
  overflow-x: auto;
  scroll-behavior: smooth;
  -webkit-overflow-scrolling: touch;
  padding-bottom: 0.5rem;

  &::-webkit-scrollbar { height: 4px; }
  &::-webkit-scrollbar-track { background: ${p => p.theme.border}; border-radius: 2px; }
  &::-webkit-scrollbar-thumb { background: ${p => p.theme.accent}60; border-radius: 2px; }
`;

const ActivityRow = styled.div`
  display: flex;
  gap: 1rem;
  min-width: min-content;
`;

const ActivityItem = styled(motion.div)`
  flex: 0 0 auto;
  width: 360px;
  display: flex;
  flex-direction: column;
  gap: 0.875rem;
  padding: 1rem;
  border-radius: 1rem;
  background: ${p => p.theme.surfaceHover};
  border: 1px solid ${p => p.theme.border};
  transition: all 0.3s cubic-bezier(0.16, 1, 0.3, 1);
  cursor: pointer;

  &:hover {
    transform: translateY(-4px);
    box-shadow: 0 12px 24px rgba(0,0,0,0.12);
    border-color: ${p => p.theme.borderHover};
  }
`;

const ActivityIconBox = styled.div`
  width: 36px;
  height: 36px;
  background: ${p => p.theme.accentLight};
  border-radius: 0.75rem;
  display: flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
`;

const ActivityContent = styled.div`
  flex: 1;
  min-width: 0;

  p {
    margin: 0;
    font-size: 0.82rem;
    color: ${p => p.theme.text};
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
    font-weight: 500;
  }

  span {
    font-size: 0.68rem;
    color: ${p => p.theme.textMuted};
    display: block;
    margin-top: 0.2rem;
    letter-spacing: 0.3px;
  }
`;

const ScrollBtn = styled.button`
  position: absolute;
  top: 50%;
  transform: translateY(-50%);
  ${p => p.$dir === 'left' ? 'left: -14px;' : 'right: -14px;'}
  width: 32px;
  height: 32px;
  border-radius: 50%;
  background: ${p => p.theme.surface};
  border: 1px solid ${p => p.theme.border};
  color: ${p => p.theme.accent};
  cursor: pointer;
  display: flex;
  align-items: center;
  justify-content: center;
  z-index: 10;
  transition: all 0.2s;
  box-shadow: 0 2px 12px rgba(0,0,0,0.12);

  &:hover {
    background: ${p => p.theme.accent};
    color: white;
    transform: translateY(-50%) scale(1.1);
  }

  &:disabled { opacity: 0.3; cursor: not-allowed; }

  @media (max-width: 768px) { display: none; }
`;

// ── MISC ──────────────────────────────────────────────
const TwoColumnGrid = styled.div`
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(380px, 1fr));
  gap: 1.75rem;
  margin-bottom: 1.75rem;

  @media (max-width: 768px) { grid-template-columns: 1fr; }
`;

const CheckboxLabel = styled.label`
  display: flex;
  align-items: center;
  gap: 0.5rem;
  cursor: pointer;
  font-size: 0.85rem;
  color: ${p => p.theme.textSecondary};
  transition: color 0.2s;

  &:hover { color: ${p => p.theme.text}; }

  input {
    cursor: pointer;
    width: 16px;
    height: 16px;
    accent-color: ${p => p.theme.accent};
  }
`;

const SecurityBadge = styled.div`
  display: inline-flex;
  align-items: center;
  gap: 0.4rem;
  padding: 0.3rem 0.85rem;
  background: ${p => p.theme.success}10;
  border-radius: 2rem;
  font-size: 0.7rem;
  font-weight: 600;
  letter-spacing: 0.5px;
  text-transform: uppercase;
  color: ${p => p.theme.success};
  border: 1px solid ${p => p.theme.success}25;
`;

const ApiKeyCard = styled.div`
  background: ${p => p.theme.surfaceHover};
  border-radius: 1rem;
  padding: 1rem 1.25rem;
  width: 100%;
  border: 1px solid ${p => p.theme.border};
`;

const ApiKeyValue = styled.code`
  font-family: 'SF Mono', 'Fira Code', monospace;
  background: ${p => p.theme.inputBg};
  padding: 0.4rem 0.75rem;
  border-radius: 0.5rem;
  font-size: 0.78rem;
  word-break: break-all;
  color: ${p => p.theme.textSecondary};
  display: block;
  margin-bottom: 0.75rem;
  border: 1px solid ${p => p.theme.border};
`;

const SubscriptionCard = styled.div`
  background: linear-gradient(135deg, ${p => p.theme.accentLight} 0%, rgba(199,168,123,0.08) 100%);
  border-radius: 1.25rem;
  padding: 1.75rem;
  margin-top: 0.75rem;
  border: 1px solid ${p => p.theme.accent}25;
`;

const PlanFeature = styled.div`
  display: flex;
  align-items: center;
  gap: 0.5rem;
  padding: 0.4rem 0;
  font-size: 0.85rem;
  color: ${p => p.theme.textSecondary};
`;

const LoadingSpinner = styled.div`
  display: flex;
  flex-direction: column;
  justify-content: center;
  align-items: center;
  min-height: 100vh;
  gap: 1.5rem;

  div {
    width: 36px;
    height: 36px;
    border: 2px solid ${p => p.theme.border};
    border-top-color: ${p => p.theme.accent};
    border-radius: 50%;
    animation: ${spin} 0.7s linear infinite;
  }

  span {
    font-family: 'Cormorant Garamond', serif;
    font-size: 1.2rem;
    color: ${p => p.theme.textMuted};
    letter-spacing: 1px;
  }
`;

// ======================
// SAFE STORAGE UTILS
// ======================
const safeLocalStorage = {
  getItem: (key) => {
    try {
      return localStorage.getItem(key);
    } catch (e) {
      console.error('localStorage.getItem error:', e);
      return null;
    }
  },
  setItem: (key, value) => {
    try {
      localStorage.setItem(key, value);
    } catch (e) {
      console.error('localStorage.setItem error:', e);
    }
  },
  removeItem: (key) => {
    try {
      localStorage.removeItem(key);
    } catch (e) {
      console.error('localStorage.removeItem error:', e);
    }
  },
};

// ======================
// MAIN COMPONENT
// ======================
const ProfilePage = () => {
  const navigate = useNavigate();
  const axiosInstance = useAuthAxios();
  const fileInputRef = useRef(null);
  const scrollContainerRef = useRef(null);
  const [renderError, setRenderError] = useState(null);
  const abortControllerRef = useRef(new AbortController());

  const [scrolled, setScrolled] = useState(false);
  const [loading, setLoading] = useState(true);
  const [user, setUser] = useState(() => {
    const token = safeLocalStorage.getItem('authToken');
    if (token) {
      try {
        const decoded = jwtDecode(token);
        return {
          _id: decoded.userId || decoded.id,
          name: decoded.name || decoded.email?.split('@')[0] || 'User',
          email: decoded.email,
          role: decoded.role || 'user',
          avatar: null,
          memberSince: new Date(decoded.iat * 1000).getFullYear().toString(),
          plan: 'free',
          lastLogin: new Date().toLocaleString(),
          twoFactorEnabled: false
        };
      } catch (e) {
        return { name: 'User', email: 'user@example.com', role: 'user', avatar: null, memberSince: '2024', plan: 'free', lastLogin: new Date().toLocaleString() };
      }
    }
    return { name: 'User', email: 'user@example.com', role: 'user', avatar: null, memberSince: '2024', plan: 'free', lastLogin: new Date().toLocaleString() };
  });
  const [editingField, setEditingField] = useState(null);
  const [editValue, setEditValue] = useState('');
  const [showAddCameraModal, setShowAddCameraModal] = useState(false);
  const [newCamera, setNewCamera] = useState({ name: '', location: '', url: '' });
  const [cameras, setCameras] = useState([]);
  const [stats, setStats] = useState({
    totalVideos: 0, totalDetections: 0, activeCameras: 0, thisWeek: 0,
    accuracy: 0, storageUsed: 0, apiCalls: 0,
    detectionTrend: 0, videoTrend: 0, accuracyTrend: 0
  });
  const [message, setMessage] = useState(null);
  const [uploadingAvatar, setUploadingAvatar] = useState(false);
  const [recentActivity, setRecentActivity] = useState([]);
  const [isDarkMode, setIsDarkMode] = useState(false);
  const [notificationSettings, setNotificationSettings] = useState({
    emailAlerts: true, pushNotifications: true, weeklyReport: false,
    securityAlerts: true, marketingEmails: false, systemUpdates: true
  });
  const [twoFactorEnabled, setTwoFactorEnabled] = useState(false);
  const [sessionHistory, setSessionHistory] = useState([]);
  const [apiKey, setApiKey] = useState(null);
  const [showApiKey, setShowApiKey] = useState(false);
  const [generatingApiKey, setGeneratingApiKey] = useState(false);
  const [subscription, setSubscription] = useState(null);
  const [billingHistory, setBillingHistory] = useState([]);
  const [securityLogs, setSecurityLogs] = useState([]);
  const [savingPreferences, setSavingPreferences] = useState(false);
  const [canScrollLeft, setCanScrollLeft] = useState(false);
  const [canScrollRight, setCanScrollRight] = useState(false);
  const [imageLoaded, setImageLoaded] = useState(false);
  const [imageError, setImageError] = useState(false);

  const theme = isDarkMode ? darkTheme : lightTheme;

  useEffect(() => {
    const handleScroll = () => setScrolled(window.scrollY > 50);
    window.addEventListener('scroll', handleScroll);
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  useEffect(() => {
    const saved = safeLocalStorage.getItem('profileTheme');
    if (saved === 'dark') setIsDarkMode(true);
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    abortControllerRef.current = controller;

    const loadData = async () => {
      try {
        await fetchAllData();
      } catch (err) {
        if (err.name !== 'AbortError') {
          console.error('Error loading profile data:', err);
        }
      } finally {
        setLoading(false);
      }
    };

    const timeout = setTimeout(() => {
      setLoading(false);
    }, 3000);

    loadData();

    return () => {
      clearTimeout(timeout);
      controller.abort();
    };
  }, []);

  useEffect(() => {
    safeLocalStorage.setItem('profileTheme', isDarkMode ? 'dark' : 'light');
  }, [isDarkMode]);

  const checkScrollButtons = () => {
    if (scrollContainerRef.current) {
      const { scrollLeft, scrollWidth, clientWidth } = scrollContainerRef.current;
      setCanScrollLeft(scrollLeft > 0);
      setCanScrollRight(scrollLeft + clientWidth < scrollWidth - 10);
    }
  };

  useEffect(() => {
    checkScrollButtons();
    window.addEventListener('resize', checkScrollButtons);
    return () => window.removeEventListener('resize', checkScrollButtons);
  }, [recentActivity]);

  const scroll = (dir) => {
    if (scrollContainerRef.current) {
      scrollContainerRef.current.scrollTo({
        left: scrollContainerRef.current.scrollLeft + (dir === 'left' ? -300 : 300),
        behavior: 'smooth'
      });
      setTimeout(checkScrollButtons, 300);
    }
  };

  const fetchAllData = async () => {
    setLoading(true);
    try {
      if (!axiosInstance) {
        console.error('axios instance not available');
        fetchUserData();
        setCameras([]);
        setRecentActivity([]);
        setSessionHistory([]);
        setApiKey(null);
        setSubscription({ plan: 'free', features: [], nextBillingDate: null });
        setBillingHistory([]);
        setSecurityLogs([]);
        setLoading(false);
        return;
      }
      
      await fetchUserData();
      await fetchSecurityStatus();

      await Promise.race([
        Promise.all([
          fetchCameras().catch(e => { console.error('fetchCameras failed:', e); }),
          fetchStatsAndActivity().catch(e => { console.error('fetchStatsAndActivity failed:', e); }),
          fetchSessionHistory().catch(e => { console.error('fetchSessionHistory failed:', e); }),
          fetchApiKey().catch(e => { console.error('fetchApiKey failed:', e); }),
          fetchSubscription().catch(e => { console.error('fetchSubscription failed:', e); }),
          fetchBillingHistory().catch(e => { console.error('fetchBillingHistory failed:', e); }),
          fetchSecurityLogs().catch(e => { console.error('fetchSecurityLogs failed:', e); }),
          fetchNotificationSettings().catch(e => { console.error('fetchNotificationSettings failed:', e); })
        ]),
        new Promise((_, reject) => setTimeout(() => reject(new Error('Data fetch timeout')), 8000))
      ]);
    } catch (err) {
      console.error('Failed to fetch some data:', err);
    } finally {
      setLoading(false);
    }
  };

  const fetchUserData = async () => {
    try {
      const token = safeLocalStorage.getItem('authToken');
      if (token) {
        try {
          const decoded = jwtDecode(token);
          setUser({
            _id: decoded.userId || decoded.id,
            name: decoded.name || decoded.email?.split('@')[0] || 'User',
            email: decoded.email,
            role: decoded.role || 'user',
            avatar: null,
            memberSince: new Date(decoded.iat * 1000).getFullYear().toString(),
            plan: 'free',
            lastLogin: new Date().toLocaleString(),
            twoFactorEnabled: false
          });
        } catch (decodeErr) {
          console.error('Failed to decode token:', decodeErr);
          setUser({ name: 'User', email: 'user@example.com', role: 'user', avatar: null, memberSince: '2024', plan: 'free', lastLogin: new Date().toLocaleString() });
        }
      } else {
        setUser({ name: 'User', email: 'user@example.com', role: 'user', avatar: null, memberSince: '2024', plan: 'free', lastLogin: new Date().toLocaleString() });
      }
    } catch (e) {
      console.error('fetchUserData error:', e);
      setUser({ name: 'User', email: 'user@example.com', role: 'user', avatar: null, memberSince: '2024', plan: 'free', lastLogin: new Date().toLocaleString() });
    }
  };

  const fetchCameras = async () => {
    try {
      const r = await axiosInstance.get('/api/cameras', { timeout: 5000 });
      setCameras(r.data || []);
    } catch (e) {
      console.warn('Cameras fetch failed, using empty list:', e.message);
      setCameras([]);
    }
  };

  const fetchStatsAndActivity = async () => {
    try {
      const response = await axiosInstance.get('/api/historique', { timeout: 5000 });
      const events = response.data || [];
      const totalDetections = events.length;
      const uniqueVideos = new Set(events.map(e => e.videoId || e.videoName)).size;
      const thisWeek = events.filter(e => {
        const d = new Date(e.timestamp), w = new Date();
        w.setDate(w.getDate() - 7);
        return d >= w;
      }).length;
      const avgScore = events.length
        ? Math.round((events.reduce((s, e) => s + Number(e.score || 0), 0) / events.length) * 100) : 0;

      setStats({
        totalVideos: uniqueVideos, totalDetections, activeCameras: cameras.filter(c => c.status === 'online').length,
        thisWeek, accuracy: avgScore, storageUsed: Math.round((totalDetections * 0.5) / 1024),
        apiCalls: totalDetections * 2, detectionTrend: 12, videoTrend: 8, accuracyTrend: 5
      });

      setRecentActivity(events.slice(0, 20).map(e => ({
        _id: e._id,
        action: e.eventName || (e.score > 0.7 ? 'High Risk Detection' : e.score > 0.5 ? 'Medium Risk Alert' : 'Standard Detection'),
        description: e.description || `${e.classification || 'Activity'} detected in monitored area`,
        timestamp: e.timestamp,
        type: 'detection',
        score: e.score,
        severity: Number(e.score) > 0.7 ? 'high' : Number(e.score) > 0.5 ? 'medium' : 'low',
        cameraName: e.cameraName || e.cameraId || 'Unknown Camera',
        location: e.location || 'Main Entrance',
        duration: e.duration || '5s',
        objectType: e.classification || 'Motion'
      })));
    } catch (e) { 
      console.warn('Stats fetch failed, using empty activity:', e.message);
      setRecentActivity([]);
    }
  };

  const fetchSessionHistory = async () => {
    try { const r = await axiosInstance.get('/api/users/sessions', { timeout: 5000 }); setSessionHistory(r.data || []); }
    catch (e) { console.warn('Sessions fetch failed:', e.message); setSessionHistory([]); }
  };

  const fetchApiKey = async () => {
    try { const r = await axiosInstance.get('/api/users/api-key', { timeout: 5000 }); setApiKey(r.data?.apiKey || null); }
    catch (e) { console.warn('API key fetch failed:', e.message); setApiKey(null); }
  };

  const fetchSubscription = async () => {
    try { const r = await axiosInstance.get('/api/users/subscription', { timeout: 5000 }); setSubscription(r.data || { plan: 'free', features: [], nextBillingDate: null }); }
    catch (e) { console.warn('Subscription fetch failed:', e.message); setSubscription({ plan: 'free', features: ['Basic Detection', '5 Cameras', '7 Days History'], nextBillingDate: null }); }
  };

  const fetchBillingHistory = async () => {
    try { const r = await axiosInstance.get('/api/users/billing', { timeout: 5000 }); setBillingHistory(r.data || []); }
    catch (e) { console.warn('Billing history fetch failed:', e.message); setBillingHistory([]); }
  };

  const fetchSecurityLogs = async () => {
    try { const r = await axiosInstance.get('/api/users/security-logs', { timeout: 5000 }); setSecurityLogs(r.data || []); }
    catch (e) { console.warn('Security logs fetch failed:', e.message); setSecurityLogs([]); }
  };

  const fetchNotificationSettings = async () => {
    try { const r = await axiosInstance.get('/api/users/notifications', { timeout: 5000 }); setNotificationSettings(r.data || notificationSettings); }
    catch (e) { console.warn('Notification settings fetch failed:', e.message); }
  };

  const fetchSecurityStatus = async () => {
  try {
    const res = await axiosInstance.get('/api/security/preferences');
    // Store in localStorage so SignIn knows what methods are available
    localStorage.setItem('userHasPin', res.data.pinEnabled ? 'true' : 'false');
    localStorage.setItem('userHasFacial', res.data.facialEnabled ? 'true' : 'false');
    return res.data;
  } catch (e) {
    console.log('Security preferences not available');
    return null;
  }
};


  const handleUpdateField = async (field, value) => {
    try {
      const r = await axiosInstance.put('/api/users/profile', { [field]: value });
      setUser(r.data.user);
      showMessage('success', `${field} updated successfully`);
    } catch (e) {
      showMessage('error', `Failed to update ${field}.`);
    } finally {
      setEditingField(null); setEditValue('');
    }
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

  const handleAddCamera = async () => {
    if (!newCamera.name || !newCamera.url) { showMessage('error', 'Camera name and URL are required'); return; }
    try {
      const r = await axiosInstance.post('/api/cameras', newCamera);
      setCameras(prev => [...prev, r.data]);
      setShowAddCameraModal(false); setNewCamera({ name: '', location: '', url: '' });
      showMessage('success', 'Camera added successfully'); fetchStatsAndActivity();
    } catch (e) { showMessage('error', e.response?.data?.message || 'Failed to add camera'); }
  };

  const handleDeleteCamera = async (id) => {
    if (!window.confirm('Remove this camera?')) return;
    try {
      await axiosInstance.delete(`/api/cameras/${id}`);
      setCameras(prev => prev.filter(c => c._id !== id));
      showMessage('success', 'Camera removed'); fetchStatsAndActivity();
    } catch (e) { showMessage('error', 'Failed to remove camera'); }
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
      } else {
        await axiosInstance.post('/api/users/2fa/disable');
        setTwoFactorEnabled(false); showMessage('success', '2FA disabled');
      }
    } catch (e) { showMessage('error', 'Failed to update 2FA'); }
  };

  const handleGenerateApiKey = async () => {
    setGeneratingApiKey(true);
    try {
      const r = await axiosInstance.post('/api/users/api-key/regenerate');
      setApiKey(r.data.apiKey); showMessage('success', 'New API key generated');
    } catch (e) { showMessage('error', 'Failed to generate API key'); }
    finally { setGeneratingApiKey(false); }
  };

  const handleExportData = async () => {
    try {
      const r = await axiosInstance.get('/api/users/export-data', { responseType: 'blob' });
      const url = window.URL.createObjectURL(r.data);
      const a = document.createElement('a'); a.href = url;
      a.setAttribute('download', `eyepulse_data_${new Date().toISOString()}.json`);
      document.body.appendChild(a); a.click(); a.remove();
      window.URL.revokeObjectURL(url); showMessage('success', 'Data exported');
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
    if (d.includes('mobile') || d.includes('iphone') || d.includes('android'))
      return <FiSmartphone size={13} />;
    return <FiDesktop size={13} />;
  };

  if (renderError) {
    return (
      <PageContainer theme={theme} isDark={isDarkMode}>
        <GlobalStyle />
        <div style={{
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          minHeight: '100vh',
          padding: '2rem',
          textAlign: 'center'
        }}>
          <div style={{ fontSize: '3rem', marginBottom: '1rem' }}>⚠️</div>
          <h2 style={{ color: theme.text, marginBottom: '0.5rem' }}>Something went wrong</h2>
          <p style={{ color: theme.textSecondary, marginBottom: '2rem' }}>
            We encountered an error loading your profile.
          </p>
          <button onClick={() => {
            setRenderError(null);
            window.location.reload();
          }} style={{
            padding: '0.75rem 2rem',
            background: theme.accent,
            border: 'none',
            borderRadius: '2rem',
            color: theme.text,
            cursor: 'pointer',
            fontWeight: 600,
          }}>
            Refresh Page
          </button>
        </div>
      </PageContainer>
    );
  }

  if (loading) {
    return (
      <PageContainer theme={theme} isDark={isDarkMode}>
        <GlobalStyle />
        <LoadingSpinner theme={theme}>
          <div />
          <span>Loading your profile…</span>
        </LoadingSpinner>
      </PageContainer>
    );
  }

  const firstName = user?.name?.split(' ')[0] || user?.email?.split('@')[0] || 'there';

  try {
    return (
    <PageContainer theme={theme} isDark={isDarkMode}>
      <GlobalStyle />

      {/* NAV */}
      <NavBar $scrolled={scrolled} theme={theme}>
        <NavContent>
          <Logo onClick={() => navigate('/dashboard')}>
            <img src={logoImage} alt="EyePulse" />
            <span>EyePulse</span>
          </Logo>
          <NavLinks>
            <NavLink onClick={() => navigate('/dashboard')}>Home</NavLink>
            <NavLink onClick={() => navigate('/dashboard')}>Dashboard</NavLink>
            <NavLink onClick={() => navigate('/chatpage')}>AI Chat</NavLink>
            <ThemeToggle onClick={() => setIsDarkMode(!isDarkMode)}>
              {isDarkMode ? <FiSun size={13} /> : <FiMoon size={13} />}
              {isDarkMode ? 'Light' : 'Dark'}
            </ThemeToggle>
            <NavLink onClick={handleLogout} style={{ color: 'rgba(199,168,123,0.8)' }}>Sign Out</NavLink>
          </NavLinks>
        </NavContent>
      </NavBar>

      {/* ── HERO with REAL <img> tag ── */}
      <HeroContainer>
        <HeroBgFallback />

        <HeroBgImage
          src={profileBgImage}
          alt=""
          aria-hidden="true"
          onLoad={() => setImageLoaded(true)}
          onError={() => setImageError(true)}
          style={{ opacity: imageLoaded && !imageError ? 1 : 0, transition: 'opacity 0.6s ease' }}
        />

        <HeroOverlay />
        <HeroAccentLine />

        <HeroContent>
          <HeroEyebrow>— Security Dashboard</HeroEyebrow>
          <HeroTitle>
            Welcome back,<br />
            <em>{firstName}</em>
          </HeroTitle>
          <HeroSubtitle>
            Your system is running optimally — <strong>{stats.activeCameras} cameras</strong> active
            with <strong>{stats.thisWeek} detections</strong> this week.
          </HeroSubtitle>
        </HeroContent>

        <HeroFade bg={theme.background} />
      </HeroContainer>

      <ContentWrapper>
        <MainContent>
          {/* FEEDBACK */}
          <AnimatePresence>
            {message && (
              <MessageBanner
                initial={{ opacity: 0, y: -15 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -15 }}
                $type={message.type} theme={theme}
              >
                {message.type === 'success' ? <FiCheckCircle size={16} /> : <FiAlertCircle size={16} />}
                {message.text}
              </MessageBanner>
            )}
          </AnimatePresence>

          {/* IDENTITY BAR */}
          <IdentityBar>
            <AvatarRing onClick={() => fileInputRef.current?.click()}>
              <AvatarWrapper theme={theme}>
                {user?.avatar ? <img src={user.avatar} alt={user.name} /> : <FiUser />}
              </AvatarWrapper>
              <AvatarOverlay>
                <FiUpload size={20} />
                <span>Change</span>
              </AvatarOverlay>
              <input ref={fileInputRef} type="file" accept="image/*"
                style={{ display: 'none' }} onChange={handleAvatarUpload} disabled={uploadingAvatar} />
            </AvatarRing>

            <IdentityInfo theme={theme}>
              <IdentityName theme={theme}>{user?.name || firstName}</IdentityName>
              <IdentityMeta theme={theme}>
                <span style={{ display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
                  <FiMail size={13} /> {user?.email}
                </span>
                {user?.role && (
                  <Pill variant="gold" theme={theme}>
                    <FiShield size={10} /> {user.role}
                  </Pill>
                )}
                <Pill theme={theme}>
                  <FiCheckCircle size={10} /> Secure
                </Pill>
              </IdentityMeta>
            </IdentityInfo>
          </IdentityBar>

          {/* STATS */}
          <StatsGrid>
            {[
              { icon: <FiVideo size={20} />, value: stats.totalVideos, label: 'Videos Analysed', trend: stats.videoTrend, trendText: 'from last month' },
              { icon: <FiAlertCircle size={20} />, value: stats.totalDetections, label: 'Total Detections', trend: stats.detectionTrend, trendText: 'from last month' },
              { icon: <FiCamera size={20} />, value: stats.activeCameras, label: 'Active Cameras', trend: null, trendText: 'All systems operational' },
              { icon: <FiBarChart2 size={20} />, value: `${stats.accuracy}%`, label: 'Detection Accuracy', trend: stats.accuracyTrend, trendText: 'improvement' },
            ].map((s, i) => (
              <StatCard key={i} initial={{ opacity: 0, y: 24 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.08 }} theme={theme}>
                <StatIconBox theme={theme}>{s.icon}</StatIconBox>
                <StatValue theme={theme}>{s.value?.toLocaleString?.() ?? s.value}</StatValue>
                <StatLabel theme={theme}>{s.label}</StatLabel>
                <StatTrend $positive={!s.trend || s.trend > 0} theme={theme}>
                  <FiTrendingUp size={11} />
                  {s.trend !== null ? `${s.trend > 0 ? '+' : ''}${s.trend}% ${s.trendText}` : s.trendText}
                </StatTrend>
              </StatCard>
            ))}
          </StatsGrid>

          <GoldDivider theme={theme} />

          {/* TWO COL */}
          <TwoColumnGrid>
            {/* PERSONAL INFO */}
            <SectionCard theme={theme}>
              <SectionHeader theme={theme}>
                <h2><FiUser /> Personal Information</h2>
              </SectionHeader>

              {[
                {
                  field: 'name', label: 'Full Name', icon: <FiUser size={13} />,
                  value: user?.name, type: 'text'
                },
                {
                  field: 'email', label: 'Email Address', icon: <FiMail size={13} />,
                  value: user?.email, type: 'email'
                },
              ].map(({ field, label, icon, value, type }) => (
                <InfoRow key={field} theme={theme}>
                  <InfoLabel theme={theme}>{icon} {label}</InfoLabel>
                  <InfoValue theme={theme}>
                    {editingField === field ? (
                      <>
                        <Input type={type} value={editValue}
                          onChange={e => setEditValue(e.target.value)}
                          placeholder={value} autoFocus theme={theme} />
                        <GoldButton onClick={() => handleUpdateField(field, editValue)}>
                          <FiCheck size={13} /> Save
                        </GoldButton>
                        <CancelBtn onClick={() => { setEditingField(null); setEditValue(''); }} theme={theme}>
                          <FiX size={13} /> Cancel
                        </CancelBtn>
                      </>
                    ) : (
                      <>
                        <span>{value || 'Not set'}</span>
                        <GhostButton onClick={() => { setEditingField(field); setEditValue(value || ''); }} theme={theme}>
                          <FiEdit2 size={11} /> Edit
                        </GhostButton>
                      </>
                    )}
                  </InfoValue>
                </InfoRow>
              ))}

              <InfoRow theme={theme}>
                <InfoLabel theme={theme}><FiLock size={13} /> Security</InfoLabel>
                <InfoValue theme={theme}>
                  <GhostButton onClick={() => navigate('/reset-password')} theme={theme}><FiKey size={11} /> Change Password</GhostButton>
                  <GhostButton onClick={handleTwoFactorToggle} theme={theme}><FiShield size={11} /> {twoFactorEnabled ? 'Disable 2FA' : 'Enable 2FA'}</GhostButton>
                </InfoValue>
              </InfoRow>

              <InfoRow theme={theme}>
                <InfoLabel theme={theme}><FiCalendar size={13} /> Member Since</InfoLabel>
                <InfoValue theme={theme}>{user?.memberSince || '2024'}</InfoValue>
              </InfoRow>

              <InfoRow theme={theme}>
                <InfoLabel theme={theme}><FiCpu size={13} /> API Usage</InfoLabel>
                <InfoValue theme={theme}>{stats.apiCalls?.toLocaleString() || 0} calls this month</InfoValue>
              </InfoRow>
            </SectionCard>

            {/* RECENT ACTIVITY - IMPROVED VERSION */}
            <SectionCard theme={theme}>
              <SectionHeader theme={theme}>
                <h2><FiClock /> Recent Activity</h2>
                <div style={{ display: 'flex', gap: '0.75rem' }}>
                  <GhostButton onClick={fetchStatsAndActivity} theme={theme}>
                    <FiRefreshCw size={11} /> Refresh
                  </GhostButton>
                  <GhostButton theme={theme}>
                    <FiCalendar size={11} /> Filter
                  </GhostButton>
                </div>
              </SectionHeader>

              <ScrollableWrap>
                <ScrollBtn $dir="left" onClick={() => scroll('left')} disabled={!canScrollLeft} theme={theme}>
                  <FiChevronLeft size={16} />
                </ScrollBtn>

                <ScrollableActivityContainer ref={scrollContainerRef} onScroll={checkScrollButtons} theme={theme}>
                  <ActivityRow>
                    {recentActivity.length > 0 ? recentActivity.map((a, i) => (
                      <ActivityItem 
                        key={a._id || i} 
                        theme={theme}
                        initial={{ opacity: 0, scale: 0.95 }} 
                        animate={{ opacity: 1, scale: 1 }}
                        transition={{ delay: Math.min(i * 0.04, 0.4) }}
                        style={{ 
                          borderLeft: `4px solid ${getSeverityColor(a.score)}`
                        }}>
                        
                        {/* Header with icon and time */}
                        <div style={{ 
                          display: 'flex', 
                          justifyContent: 'space-between', 
                          alignItems: 'center',
                          width: '100%'
                        }}>
                          <ActivityIconBox theme={theme} style={{ width: '36px', height: '36px' }}>
                            {a.type === 'detection' ? (
                              <FiAlertCircle size={18} color={getSeverityColor(a.score)} />
                            ) : (
                              <FiVideo size={18} color={theme.accent} />
                            )}
                          </ActivityIconBox>
                          
                          <span style={{ 
                            fontSize: '0.7rem', 
                            color: theme.textMuted,
                            display: 'flex',
                            alignItems: 'center',
                            gap: '0.3rem'
                          }}>
                            <FiClock size={10} />
                            {new Date(a.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                          </span>
                        </div>

                        {/* Activity title/action */}
                        <div style={{ width: '100%' }}>
                          <h4 style={{ 
                            margin: 0, 
                            fontSize: '0.95rem', 
                            fontWeight: 600, 
                            color: theme.text,
                            fontFamily: 'DM Sans, sans-serif'
                          }}>
                            {a.action}
                          </h4>
                          
                          {/* Description */}
                          <p style={{ 
                            margin: '0.5rem 0 0', 
                            fontSize: '0.8rem', 
                            color: theme.textSecondary,
                            lineHeight: 1.4,
                            display: '-webkit-box',
                            WebkitLineClamp: 2,
                            WebkitBoxOrient: 'vertical',
                            overflow: 'hidden'
                          }}>
                            {a.description}
                          </p>
                        </div>

                        {/* Metadata grid */}
                        <div style={{ 
                          display: 'grid',
                          gridTemplateColumns: 'repeat(2, 1fr)',
                          gap: '0.5rem',
                          width: '100%',
                          marginTop: '0.25rem',
                          padding: '0.5rem 0',
                          borderTop: `1px solid ${theme.divider}`,
                          borderBottom: `1px solid ${theme.divider}`
                        }}>
                          <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', fontSize: '0.7rem', color: theme.textMuted }}>
                            <FiCamera size={10} />
                            <span>{a.cameraName || 'Unknown Camera'}</span>
                          </div>
                          <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', fontSize: '0.7rem', color: theme.textMuted }}>
                            <FiMapPin size={10} />
                            <span>{a.location || 'Unknown Location'}</span>
                          </div>
                          {a.objectType && (
                            <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', fontSize: '0.7rem', color: theme.textMuted }}>
                              <FiEye size={10} />
                              <span>{a.objectType}</span>
                            </div>
                          )}
                          {a.duration && (
                            <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', fontSize: '0.7rem', color: theme.textMuted }}>
                              <FiClock size={10} />
                              <span>{a.duration}</span>
                            </div>
                          )}
                        </div>

                        {/* Footer with confidence and date */}
                        <div style={{ 
                          display: 'flex', 
                          justifyContent: 'space-between', 
                          alignItems: 'center',
                          width: '100%',
                          fontSize: '0.7rem'
                        }}>
                          {a.score && (
                            <div style={{ 
                              display: 'flex', 
                              alignItems: 'center', 
                              gap: '0.4rem',
                              background: `${getSeverityColor(a.score)}10`,
                              padding: '0.2rem 0.5rem',
                              borderRadius: '1rem'
                            }}>
                              <FiTrendingUp size={10} color={getSeverityColor(a.score)} />
                              <span style={{ color: getSeverityColor(a.score), fontWeight: 500 }}>
                                {Math.round(a.score * 100)}% confidence
                              </span>
                            </div>
                          )}
                          
                          <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', color: theme.textMuted }}>
                            <FiCalendar size={10} />
                            {new Date(a.timestamp).toLocaleDateString([], { month: 'short', day: 'numeric', year: 'numeric' })}
                          </div>
                        </div>
                      </ActivityItem>
                    )) : (
                      <ActivityItem theme={theme} style={{ width: '100%', justifyContent: 'center', minWidth: '300px' }}>
                        <ActivityIconBox theme={theme}><FiInfo size={16} /></ActivityIconBox>
                        <ActivityContent theme={theme}>
                          <p>No recent activity</p>
                          <span>Your activity will appear here</span>
                        </ActivityContent>
                      </ActivityItem>
                    )}
                  </ActivityRow>
                </ScrollableActivityContainer>

                <ScrollBtn $dir="right" onClick={() => scroll('right')} disabled={!canScrollRight} theme={theme}>
                  <FiChevronRight size={16} />
                </ScrollBtn>
              </ScrollableWrap>
            </SectionCard>
          </TwoColumnGrid>

          {/* CAMERAS */}
          <SectionCard theme={theme}>
            <SectionHeader theme={theme}>
              <h2><FiCamera /> Cameras</h2>
              <GoldButton onClick={() => setShowAddCameraModal(true)}>
                <FiPlus size={13} /> Add Camera
              </GoldButton>
            </SectionHeader>

            <CameraGrid>
              {cameras.length > 0 ? cameras.map((cam, i) => (
                <CameraCard key={cam._id || i} theme={theme}
                  initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }}
                  transition={{ delay: i * 0.05 }}>
                  <CameraStatus $online={cam.status === 'online'} theme={theme} />
                  <CameraIconBox theme={theme}><FiCamera size={22} /></CameraIconBox>
                  <CameraName theme={theme}>{cam.name}</CameraName>
                  {cam.location && <CameraLocation theme={theme}><FiMapPin size={10} /> {cam.location}</CameraLocation>}
                  {cam.lastActive && <CameraLocation theme={theme}><FiClock size={10} /> {new Date(cam.lastActive).toLocaleString()}</CameraLocation>}
                  {cam.detections !== undefined && <CameraLocation theme={theme}><FiAlertCircle size={10} /> {cam.detections} detections</CameraLocation>}
                  <CameraActions theme={theme}>
                    <IconBtn danger onClick={() => handleDeleteCamera(cam._id)} theme={theme}><FiTrash2 size={13} /> Remove</IconBtn>
                    <IconBtn theme={theme}><FiEye size={13} /> View</IconBtn>
                    <IconBtn theme={theme}><FiShare2 size={13} /> Share</IconBtn>
                  </CameraActions>
                </CameraCard>
              )) : (
                <div style={{ textAlign: 'center', padding: '3rem', color: theme.textMuted, gridColumn: '1/-1' }}>
                  <FiCamera size={48} style={{ marginBottom: '1rem', opacity: 0.3 }} />
                  <p style={{ fontFamily: 'Cormorant Garamond, serif', fontSize: '1.2rem', margin: '0 0 0.5rem' }}>No cameras yet</p>
                  <p style={{ fontSize: '0.85rem' }}>Connect your first camera to get started</p>
                </div>
              )}

              <AddCameraCard onClick={() => setShowAddCameraModal(true)} theme={theme}>
                <CameraIconBox theme={theme} style={{ animation: 'float 3s ease-in-out infinite' }}>
                  <FiPlus size={24} />
                </CameraIconBox>
                <CameraName theme={theme} style={{ fontFamily: 'Cormorant Garamond, serif' }}>Add Camera</CameraName>
                <CameraLocation theme={theme}>Connect a surveillance camera</CameraLocation>
              </AddCameraCard>
            </CameraGrid>
          </SectionCard>

          {/* SUBSCRIPTION */}
          <SectionCard theme={theme}>
            <SectionHeader theme={theme}>
              <h2><FiAward /> Subscription & Billing</h2>
              <GhostButton onClick={() => navigate('/pricing')} theme={theme}>Upgrade Plan</GhostButton>
            </SectionHeader>

            <SubscriptionCard theme={theme}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem', flexWrap: 'wrap', gap: '0.75rem' }}>
                <div>
                  <h3 style={{ margin: 0, fontFamily: 'Cormorant Garamond, serif', fontSize: '1.4rem', fontWeight: 500, color: theme.accentDark }}>
                    {subscription?.plan === 'pro' ? 'Professional' : subscription?.plan === 'enterprise' ? 'Enterprise' : 'Free'} Plan
                  </h3>
                  <p style={{ margin: '0.25rem 0 0', fontSize: '0.8rem', color: theme.textMuted }}>
                    {subscription?.plan === 'free' ? 'Upgrade to unlock more features' :
                      subscription?.nextBillingDate ? `Next billing: ${new Date(subscription.nextBillingDate).toLocaleDateString()}` : 'Active subscription'}
                  </p>
                </div>
                <div style={{ fontFamily: 'Cormorant Garamond, serif', fontSize: '2rem', fontWeight: 400, color: theme.text }}>
                  {subscription?.plan === 'free' ? 'Free' : `$${subscription?.price}/mo`}
                </div>
              </div>
              {subscription?.features?.map((f, i) => (
                <PlanFeature key={i} theme={theme}><FiCheck size={13} color={theme.success} /> {f}</PlanFeature>
              ))}
            </SubscriptionCard>

            {billingHistory.length > 0 && (
              <>
                <h4 style={{ margin: '1.5rem 0 0.75rem', fontSize: '0.85rem', fontWeight: 600, letterSpacing: '0.8px', textTransform: 'uppercase', color: theme.textMuted }}>
                  Billing History
                </h4>
                <div style={{ overflowX: 'auto' }}>
                  <table style={{ width: '100%', fontSize: '0.82rem', borderCollapse: 'collapse' }}>
                    <thead>
                      <tr style={{ borderBottom: `1px solid ${theme.border}` }}>
                        {['Date', 'Description', 'Amount', 'Status'].map(h => (
                          <th key={h} style={{ textAlign: h === 'Amount' ? 'right' : h === 'Status' ? 'center' : 'left', padding: '0.75rem', fontWeight: 600, color: theme.textMuted, fontSize: '0.72rem', letterSpacing: '0.8px', textTransform: 'uppercase' }}>{h}</th>
                        ))}
                      </tr>
                    </thead>
                    <tbody>
                      {billingHistory.map((b, i) => (
                        <tr key={i} style={{ borderBottom: `1px solid ${theme.divider}` }}>
                          <td style={{ padding: '0.75rem', color: theme.textSecondary }}>{new Date(b.date).toLocaleDateString()}</td>
                          <td style={{ padding: '0.75rem', color: theme.text }}>{b.description}</td>
                          <td style={{ textAlign: 'right', padding: '0.75rem', color: theme.text }}>${b.amount}</td>
                          <td style={{ textAlign: 'center', padding: '0.75rem' }}>
                            <span style={{ padding: '0.2rem 0.75rem', borderRadius: '2rem', fontSize: '0.68rem', fontWeight: 600, letterSpacing: '0.5px', textTransform: 'uppercase', background: b.status === 'paid' ? `${theme.success}12` : `${theme.error}12`, color: b.status === 'paid' ? theme.success : theme.error }}>
                              {b.status}
                            </span>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </>
            )}
          </SectionCard>

          {/* API ACCESS */}
          <SectionCard theme={theme}>
            <SectionHeader theme={theme}><h2><FiKey /> API Access</h2></SectionHeader>

            <InfoRow theme={theme}>
              <InfoLabel theme={theme}><FiKey size={13} /> API Key</InfoLabel>
              <InfoValue theme={theme}>
                {apiKey ? (
                  <ApiKeyCard theme={theme}>
                    <ApiKeyValue theme={theme}>{showApiKey ? apiKey : '•'.repeat(48)}</ApiKeyValue>
                    <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
                      <GhostButton onClick={() => setShowApiKey(!showApiKey)} theme={theme}>
                        {showApiKey ? <FiEyeOff size={11} /> : <FiEye size={11} />} {showApiKey ? 'Hide' : 'Show'}
                      </GhostButton>
                      <GhostButton onClick={() => navigator.clipboard.writeText(apiKey)} theme={theme}><FiCopy size={11} /> Copy</GhostButton>
                      <GhostButton onClick={handleGenerateApiKey} disabled={generatingApiKey} theme={theme}><FiRefreshCw size={11} /> Regenerate</GhostButton>
                    </div>
                    <p style={{ fontSize: '0.7rem', color: theme.textMuted, marginTop: '0.75rem', marginBottom: 0 }}>Keep your API key secure and never share it publicly.</p>
                  </ApiKeyCard>
                ) : (
                  <GoldButton onClick={handleGenerateApiKey} disabled={generatingApiKey}><FiKey size={13} /> Generate API Key</GoldButton>
                )}
              </InfoValue>
            </InfoRow>

            <InfoRow theme={theme}>
              <InfoLabel theme={theme}><FiGlobe size={13} /> Endpoint</InfoLabel>
              <InfoValue theme={theme}>
                <code style={{ fontSize: '0.78rem', padding: '0.3rem 0.75rem', background: theme.accentLight, borderRadius: '0.5rem', color: theme.textSecondary, border: `1px solid ${theme.border}` }}>
                  https://api.eyepulse.com/v1
                </code>
                <GhostButton onClick={() => navigator.clipboard.writeText('https://api.eyepulse.com/v1')} theme={theme}><FiCopy size={11} /> Copy</GhostButton>
              </InfoValue>
            </InfoRow>
          </SectionCard>

          {/* PREFERENCES - UPDATED with Security Settings */}
          <SectionCard theme={theme}>
            <SectionHeader theme={theme}>
              <h2><FiSettings /> Preferences</h2>
            </SectionHeader>

            {/* ========== SECURITY SETTINGS COMPONENT ========== */}
            <SecuritySettings 
              theme={theme} 
              onSettingsChange={() => {
                // Refresh user data after security changes
                fetchUserData();
              }}
            />

            <GoldDivider theme={theme} />

            <InfoRow theme={theme}>
              <InfoLabel theme={theme}><FiBell size={13} /> Notifications</InfoLabel>
              <InfoValue theme={theme}>
                {[['emailAlerts', 'Email Alerts'], ['pushNotifications', 'Push Notifications'], ['weeklyReport', 'Weekly Report'], ['securityAlerts', 'Security Alerts']].map(([key, label]) => (
                  <CheckboxLabel key={key} theme={theme}>
                    <input type="checkbox" checked={notificationSettings[key]} onChange={() => handleNotificationChange(key)} disabled={savingPreferences} />
                    {label}
                  </CheckboxLabel>
                ))}
              </InfoValue>
            </InfoRow>

            <InfoRow theme={theme}>
              <InfoLabel theme={theme}><FiDatabase size={13} /> Data</InfoLabel>
              <InfoValue theme={theme}>
                <GhostButton onClick={handleExportData} theme={theme}><FiDownload size={11} /> Export Data</GhostButton>
                <GhostButton onClick={() => navigate('/privacy')} theme={theme}>Privacy Settings</GhostButton>
              </InfoValue>
            </InfoRow>

            <InfoRow theme={theme}>
              <InfoLabel theme={theme}><FiHardDrive size={13} /> Storage</InfoLabel>
              <InfoValue theme={theme}>
                <div style={{ width: '100%' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '0.5rem', fontSize: '0.82rem', color: theme.textSecondary }}>
                    <span>{stats.storageUsed || 0} GB used</span>
                    <span>{subscription?.plan === 'pro' ? '1000' : subscription?.plan === 'enterprise' ? '5000' : '100'} GB total</span>
                  </div>
                  <div style={{ width: '100%', height: '4px', background: theme.border, borderRadius: '2px', overflow: 'hidden' }}>
                    <div style={{ width: `${((stats.storageUsed || 0) / (subscription?.plan === 'pro' ? 1000 : 100)) * 100}%`, height: '100%', background: `linear-gradient(90deg, ${theme.accentLight}, ${theme.accent})`, borderRadius: '2px', transition: 'width 0.6s ease' }} />
                  </div>
                </div>
              </InfoValue>
            </InfoRow>

            <InfoRow theme={theme}>
              <InfoLabel theme={theme}><FiMonitor size={13} /> Display</InfoLabel>
              <InfoValue theme={theme}>
                <GhostButton onClick={() => setIsDarkMode(!isDarkMode)} theme={theme}>
                  {isDarkMode ? <FiSun size={11} /> : <FiMoon size={11} />} {isDarkMode ? 'Light Mode' : 'Dark Mode'}
                </GhostButton>
              </InfoValue>
            </InfoRow>

            <InfoRow theme={theme}>
              <InfoLabel theme={theme}><FiShield size={13} /> Sessions</InfoLabel>
              <InfoValue theme={theme}>
                <div style={{ width: '100%' }}>
                  <p style={{ margin: '0 0 0.75rem', fontSize: '0.82rem', color: theme.textSecondary }}>{sessionHistory.filter(s => s.active).length} active session(s)</p>
                  {sessionHistory.filter(s => s.active).map(sess => (
                    <div key={sess._id} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '0.75rem 1rem', background: theme.surfaceHover, borderRadius: '0.875rem', marginBottom: '0.5rem', border: `1px solid ${theme.border}` }}>
                      <div>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', fontSize: '0.85rem', fontWeight: 600, color: theme.text }}>
                          {getDeviceIcon(sess.device)} {sess.device}
                        </div>
                        <div style={{ fontSize: '0.7rem', color: theme.textMuted, marginTop: '0.2rem' }}>{sess.location}</div>
                      </div>
                      <GhostButton onClick={() => handleRevokeSession(sess._id)} style={{ color: theme.error, borderColor: `${theme.error}30` }} theme={theme}><FiX size={11} /> Revoke</GhostButton>
                    </div>
                  ))}
                </div>
              </InfoValue>
            </InfoRow>

            <InfoRow theme={theme}>
              <InfoLabel theme={theme}><FiLogOut size={13} /> Session</InfoLabel>
              <InfoValue theme={theme}>
                <GhostButton onClick={handleLogout} style={{ color: theme.error, borderColor: `${theme.error}30` }} theme={theme}><FiLogOut size={11} /> Sign Out</GhostButton>
              </InfoValue>
            </InfoRow>
          </SectionCard>

          {/* SECURITY LOGS */}
          {securityLogs.length > 0 && (
            <SectionCard theme={theme}>
              <SectionHeader theme={theme}>
                <h2><FiShieldOff /> Security Logs</h2>
                <GhostButton onClick={fetchSecurityLogs} theme={theme}><FiRefreshCw size={11} /> Refresh</GhostButton>
              </SectionHeader>
              <div style={{ maxHeight: '320px', overflowY: 'auto' }}>
                {securityLogs.slice(0, 10).map((log, i) => (
                  <div key={i} style={{ padding: '0.875rem 0', borderBottom: `1px solid ${theme.divider}` }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '0.3rem' }}>
                      <strong style={{ fontSize: '0.85rem', color: theme.text }}>{log.event}</strong>
                      <span style={{ fontSize: '0.7rem', color: theme.textMuted }}>{new Date(log.timestamp).toLocaleString()}</span>
                    </div>
                    <div style={{ fontSize: '0.78rem', color: theme.textMuted }}>{log.details}</div>
                  </div>
                ))}
              </div>
            </SectionCard>
          )}
        </MainContent>
      </ContentWrapper>

      {/* ADD CAMERA MODAL */}
      <AnimatePresence>
        {showAddCameraModal && (
          <ModalOverlay onClick={() => setShowAddCameraModal(false)}>
            <ModalContainer
              initial={{ opacity: 0, scale: 0.93, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.93, y: 20 }}
              transition={{ type: 'spring', damping: 25, stiffness: 300 }}
              onClick={e => e.stopPropagation()}
              theme={theme}
            >
              <ModalHeader theme={theme}>
                <h3>Add Camera</h3>
                <IconBtn onClick={() => setShowAddCameraModal(false)} theme={theme}><FiX size={20} /></IconBtn>
              </ModalHeader>

              {['Camera Name *', 'Location (Optional)', 'RTSP / IP Camera URL *'].map((placeholder, i) => {
                const key = ['name', 'location', 'url'][i];
                return (
                  <ModalInput key={key} type="text" placeholder={placeholder}
                    value={newCamera[key]} onChange={e => setNewCamera(p => ({ ...p, [key]: e.target.value }))} theme={theme} />
                );
              })}

              <GoldButton onClick={handleAddCamera} style={{ width: '100%', justifyContent: 'center', marginTop: '0.5rem', padding: '0.875rem' }}>
                <FiPlus size={15} /> Add Camera
              </GoldButton>
            </ModalContainer>
          </ModalOverlay>
        )}
      </AnimatePresence>
    </PageContainer>
    );
  } catch (error) {
    console.error('ProfilePage render error:', error);
    setRenderError(error.message);
    return null;
  }
};

export default withAuth(ProfilePage, ['admin', 'user']);