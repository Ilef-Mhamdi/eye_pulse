// AdminDashboard.jsx – Ultra-Premium Command Center
// Real data, no mock numbers. Enhanced with elegant layout, full CRUD, live charts, and classy aesthetics.
// No white gap at top, harmonious spacing, animated background pattern.
// Updated: all analytics now show last 7 days (rolling week). No user creation, only active cameras.
// FIX: cameras now fetched from backend (/api/cameras) with live preview modal.

import React, { useState, useEffect, useCallback, useMemo, useRef } from 'react';
import styled, { keyframes, createGlobalStyle } from 'styled-components';
import { motion, AnimatePresence } from 'framer-motion';
import { useNavigate } from 'react-router-dom';
import withAuth from '../utils/withauth';
import useAuthAxios from '../utils/axiostoken';
import {
  LineChart, Line, AreaChart, Area, BarChart, Bar, PieChart, Pie, Cell,
  XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer
} from 'recharts';
import {
  FiUsers, FiUserCheck, FiUserX, FiShield, FiActivity, FiTrendingUp,
  FiClock, FiVideo, FiEye, FiBell, FiSearch, FiEdit2,
  FiTrash2, FiBarChart2, FiPieChart,
  FiArrowUp, FiArrowDown, FiLock, FiRefreshCw, FiCalendar, FiAlertTriangle,
  FiCpu, FiUpload, FiKey, FiShield as FiShieldSolid, FiMapPin, FiX
} from 'react-icons/fi';
import { FaChartLine, FaRegClock, FaCamera, FaShieldAlt, FaVideo } from 'react-icons/fa';
import logoImage from "./logo_eyepulse (1).png";
import cc1 from "./cc1.jpg";
import cc2 from "./cc2.jpg";
import cc3 from "./cc3.jpg";

// ======================
// GLOBAL STYLES & ANIMATIONS
// ======================
const GlobalStyle = createGlobalStyle`
  @import url('https://fonts.googleapis.com/css2?family=Playfair+Display:ital,wght@0,400;0,500;0,600;0,700;1,400&family=DM+Sans:opsz,wght@9..40,300;9..40,400;9..40,500;9..40,600;9..40,700&display=swap');

  :root {
    --cream: #FEFCF9;
    --cream-2: #F9F5EF;
    --cream-3: #F2EBE0;
    --gold: #C7A87B;
    --gold-light: #E8DBC8;
    --gold-dark: #8B6946;
    --ink: #2E241F;
    --ink-2: #5E4B38;
    --ink-3: #9B8A74;
    --ink-4: #B8A992;
    --white: #FFFFFF;
    --risk-high: #C0392B;
    --risk-med: #D68910;
    --risk-low: #1E8449;
    --success: #27AE60;
    --warning: #F39C12;
    --info: #2980B9;
  }

  * { margin: 0; padding: 0; box-sizing: border-box; }

  body {
    font-family: 'DM Sans', system-ui, sans-serif;
    background: var(--cream);
    overflow-x: hidden;
    color: var(--ink);
  }

  html {
    scroll-padding-top: 80px;
  }

  ::selection { background: rgba(199,168,123,0.25); color: var(--ink); }
  ::-webkit-scrollbar { width: 4px; }
  ::-webkit-scrollbar-track { background: var(--cream-3); }
  ::-webkit-scrollbar-thumb { background: var(--gold); border-radius: 4px; }
`;

const rotateSlow = keyframes`
  from { transform: rotate(0deg); }
  to { transform: rotate(360deg); }
`;

const fadeInUp = keyframes`
  from { opacity: 0; transform: translateY(28px); }
  to { opacity: 1; transform: translateY(0); }
`;

const shimmerGold = keyframes`
  0% { background-position: -200% center; }
  100% { background-position: 200% center; }
`;

const glowPulse = keyframes`
  0% { box-shadow: 0 0 0 0 rgba(199, 168, 123, 0.3); }
  70% { box-shadow: 0 0 0 6px rgba(199, 168, 123, 0); }
  100% { box-shadow: 0 0 0 0 rgba(199, 168, 123, 0); }
`;

const spin = keyframes`
  to { transform: rotate(360deg); }
`;

const modalFadeIn = keyframes`
  from { opacity: 0; backdrop-filter: blur(0px); }
  to { opacity: 1; backdrop-filter: blur(8px); }
`;

// ======================
// BACKGROUND PATTERN (animated icons grid)
// ======================
const BackgroundPattern = styled.div`
  position: fixed;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
  opacity: 0.04;
  pointer-events: none;
  overflow: hidden;
  z-index: 0;

  .pattern-grid {
    position: absolute;
    width: 200%;
    height: 200%;
    top: -50%;
    left: -50%;
    display: grid;
    grid-template-columns: repeat(12, 1fr);
    grid-template-rows: repeat(12, 1fr);
    animation: ${rotateSlow} 60s linear infinite;
  }

  .pattern-item {
    display: flex;
    align-items: center;
    justify-content: center;
    font-size: 1.8rem;
    color: var(--gold);
    filter: drop-shadow(0 0 2px rgba(199,168,123,0.2));
  }
`;

// ======================
// TOP BAR (gold animated line)
// ======================
const TopBar = styled.div`
  position: fixed;
  top: 0;
  left: 0;
  right: 0;
  height: 2px;
  background: linear-gradient(90deg, var(--gold), var(--gold-light), var(--gold-dark), var(--gold));
  background-size: 200% 100%;
  animation: ${shimmerGold} 3s linear infinite;
  z-index: 1001;
`;

// ======================
// NAVBAR (fixed, with blur) - UPDATED LINKS
// ======================
const NavBar = styled.nav`
  position: fixed;
  top: 0;
  left: 0;
  right: 0;
  z-index: 1000;
  padding: 1rem 2rem;
  background: ${props => props.$scrolled ? 'rgba(46, 36, 31, 0.98)' : 'rgba(46, 36, 31, 0.92)'};
  backdrop-filter: blur(16px);
  transition: all 0.4s cubic-bezier(0.2, 0.9, 0.4, 1.1);
  border-bottom: 1px solid rgba(199, 168, 123, 0.2);

  @media (max-width: 768px) {
    padding: 0.8rem 1.5rem;
  }
`;

const NavContent = styled.div`
  max-width: 1440px;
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
    height: 32px;
    width: auto;
  }

  span {
    font-family: 'Playfair Display', serif;
    font-size: 0.9rem;
    font-weight: 400;
    letter-spacing: 4px;
    color: var(--cream);
  }
`;

const NavLinks = styled.div`
  display: flex;
  gap: 2.5rem;
  align-items: center;

  @media (max-width: 768px) {
    display: none;
  }
`;

const NavLink = styled.a`
  color: rgba(239, 232, 223, 0.75);
  text-decoration: none;
  font-size: 0.7rem;
  font-weight: 500;
  letter-spacing: 2px;
  cursor: pointer;
  transition: color 0.3s ease;

  &:hover {
    color: var(--gold-light);
  }
`;

// ======================
// HERO SECTION (no gap)
// ======================
const HeroSection = styled.section`
  min-height: 70vh;
  position: relative;
  display: flex;
  align-items: center;
  justify-content: center;
  overflow: hidden;
  margin-top: 0;
  padding-top: 70px;
`;

const HeroCarousel = styled.div`
  position: absolute;
  inset: 0;
`;

const CarouselSlide = styled.div`
  position: absolute;
  inset: 0;
  opacity: ${p => p.$active ? 1 : 0};
  transition: opacity 1.4s cubic-bezier(0.4, 0, 0.2, 1);

  img {
    width: 100%;
    height: 100%;
    object-fit: cover;
    transform: scale(${p => p.$active ? "1.02" : "1.07"});
    transition: transform 8s ease;
    filter: brightness(0.45) saturate(0.7);
  }
`;

const HeroOverlay = styled.div`
  position: absolute;
  inset: 0;
  background: linear-gradient(to bottom, rgba(46, 36, 31, 0.4) 0%, rgba(46, 36, 31, 0.75) 100%);
  z-index: 1;
`;

const HeroContent = styled.div`
  position: relative;
  z-index: 2;
  text-align: center;
  max-width: 800px;
  animation: ${fadeInUp} 0.9s ease both;
`;

const HeroEyebrow = styled.div`
  display: inline-block;
  font-size: 0.7rem;
  letter-spacing: 4px;
  color: var(--gold-light);
  border: 1px solid rgba(199, 168, 123, 0.3);
  padding: 0.35rem 1.2rem;
  margin-bottom: 1.8rem;
  background: rgba(199, 168, 123, 0.06);
`;

const HeroTitle = styled.h1`
  font-family: 'Playfair Display', serif;
  font-size: 3.8rem;
  font-weight: 500;
  color: #fff;
  line-height: 1.08;
  letter-spacing: -1px;
  margin-bottom: 1rem;

  .gold {
    background: linear-gradient(120deg, #E8DBC8, #C7A87B, #E8DBC8);
    background-size: 200% auto;
    -webkit-background-clip: text;
    background-clip: text;
    color: transparent;
    animation: ${shimmerGold} 5s linear infinite;
    font-style: italic;
  }

  @media (max-width: 768px) {
    font-size: 2.5rem;
  }
`;

const HeroSubtitle = styled.p`
  font-size: 0.95rem;
  color: rgba(255, 255, 255, 0.8);
  line-height: 1.75;
  max-width: 550px;
  margin: 0 auto;
  font-weight: 300;
`;

const CarouselDots = styled.div`
  position: absolute;
  bottom: 2rem;
  left: 50%;
  transform: translateX(-50%);
  display: flex;
  gap: 10px;
  z-index: 3;
`;

const Dot = styled.button`
  width: ${p => p.$active ? "24px" : "6px"};
  height: 6px;
  border-radius: 3px;
  background: ${p => p.$active ? "var(--gold)" : "rgba(232, 219, 200, 0.35)"};
  border: none;
  cursor: pointer;
  transition: all 0.4s ease;
`;

// ======================
// LAYOUT COMPONENTS
// ======================
const MaxWidth = styled.div`
  max-width: 1440px;
  margin: 0 auto;
  padding: 0 2rem;
  position: relative;
  z-index: 1;

  @media (max-width: 768px) {
    padding: 0 1.5rem;
  }
`;

const Section = styled.section`
  margin-bottom: 3rem;
`;

const SectionTitle = styled.h2`
  font-family: 'Playfair Display', serif;
  font-size: 1.8rem;
  font-weight: 500;
  color: var(--ink);
  margin-bottom: 0.5rem;
  letter-spacing: -0.3px;

  span {
    color: var(--gold);
    font-style: italic;
  }
`;

const SectionSubtitle = styled.p`
  color: var(--ink-3);
  font-size: 0.85rem;
  margin-bottom: 2rem;
  border-left: 2px solid var(--gold);
  padding-left: 1rem;
  font-weight: 400;
`;

// ======================
// STATS CARDS
// ======================
const StatsGrid = styled.div`
  display: grid;
  grid-template-columns: repeat(4, 1fr);
  gap: 1.5rem;
  margin-bottom: 2.5rem;

  @media (max-width: 1024px) {
    grid-template-columns: repeat(2, 1fr);
  }

  @media (max-width: 640px) {
    grid-template-columns: 1fr;
  }
`;

const StatCard = styled(motion.div)`
  background: var(--white);
  border-radius: 24px;
  padding: 1.5rem;
  border: 1px solid rgba(199, 168, 123, 0.15);
  transition: all 0.3s ease;
  position: relative;
  overflow: hidden;
  box-shadow: 0 4px 12px rgba(0, 0, 0, 0.02);

  &::after {
    content: '';
    position: absolute;
    bottom: 0;
    left: 0;
    width: 0;
    height: 3px;
    background: linear-gradient(90deg, var(--gold), var(--gold-light));
    transition: width 0.3s ease;
  }

  &:hover {
    transform: translateY(-4px);
    box-shadow: 0 20px 30px -12px rgba(46, 36, 31, 0.15);
    border-color: rgba(199, 168, 123, 0.3);
    &::after {
      width: 100%;
    }
  }

  .icon {
    width: 48px;
    height: 48px;
    background: linear-gradient(135deg, var(--cream-3), var(--cream-2));
    border-radius: 16px;
    display: flex;
    align-items: center;
    justify-content: center;
    margin-bottom: 1rem;

    svg {
      font-size: 1.3rem;
      color: var(--gold-dark);
    }
  }

  .number {
    font-family: 'Playfair Display', serif;
    font-size: 2.2rem;
    font-weight: 500;
    color: var(--ink);
    margin-bottom: 0.2rem;
    letter-spacing: -0.5px;
  }

  .label {
    font-size: 0.65rem;
    text-transform: uppercase;
    letter-spacing: 1.5px;
    color: var(--ink-3);
    font-weight: 600;
  }

  .trend {
    font-size: 0.7rem;
    margin-top: 0.75rem;
    display: flex;
    align-items: center;
    gap: 0.3rem;
    padding-top: 0.5rem;
    border-top: 1px solid rgba(199, 168, 123, 0.1);
    color: ${props => props.$positive ? '#10b981' : '#ef4444'};
  }
`;

// ======================
// TODAY'S ACTIVITY CARD
// ======================
const TodayCard = styled.div`
  background: linear-gradient(135deg, var(--white), var(--cream-2));
  border-radius: 24px;
  padding: 1.2rem 1.8rem;
  margin-bottom: 2rem;
  border: 1px solid rgba(199, 168, 123, 0.2);
  display: flex;
  justify-content: space-between;
  align-items: center;
  flex-wrap: wrap;
  gap: 1rem;
  box-shadow: 0 4px 12px rgba(0, 0, 0, 0.02);
  transition: all 0.3s ease;

  .label {
    font-size: 0.7rem;
    letter-spacing: 1.5px;
    text-transform: uppercase;
    color: var(--ink-3);
    font-weight: 600;
  }

  .value {
    font-size: 2rem;
    font-family: 'Playfair Display', serif;
    font-weight: 600;
    color: var(--gold);
  }

  .unit {
    font-size: 0.7rem;
    color: var(--ink-4);
    margin-left: 4px;
  }
`;

// ======================
// CHARTS GRID
// ======================
const ChartsGrid = styled.div`
  display: grid;
  grid-template-columns: repeat(2, 1fr);
  gap: 1.5rem;
  margin-bottom: 2.5rem;

  @media (max-width: 1024px) {
    grid-template-columns: 1fr;
  }
`;

const ChartCard = styled(motion.div)`
  background: var(--white);
  border-radius: 24px;
  border: 1px solid rgba(199, 168, 123, 0.15);
  overflow: hidden;
  transition: all 0.3s ease;
  box-shadow: 0 4px 12px rgba(0, 0, 0, 0.02);

  &:hover {
    box-shadow: 0 12px 24px -12px rgba(46, 36, 31, 0.12);
    border-color: rgba(199, 168, 123, 0.3);
  }

  .head {
    padding: 1rem 1.5rem;
    background: var(--cream-2);
    border-bottom: 1px solid rgba(199, 168, 123, 0.1);
    display: flex;
    justify-content: space-between;
    align-items: center;

    h3 {
      font-size: 0.8rem;
      font-weight: 600;
      color: var(--ink);
      display: flex;
      align-items: center;
      gap: 0.5rem;

      svg {
        color: var(--gold);
        font-size: 0.9rem;
      }
    }

    button {
      background: transparent;
      border: none;
      color: var(--ink-4);
      cursor: pointer;
      padding: 0.25rem;
      border-radius: 8px;
      transition: all 0.2s ease;

      &:hover {
        color: var(--gold);
        background: rgba(199, 168, 123, 0.1);
      }
    }
  }

  .body {
    padding: 1rem;
    height: 260px;
  }
`;

// ======================
// PERSONNEL SECTION (Card Grid)
// ======================
const PersonnelGrid = styled.div`
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(340px, 1fr));
  gap: 1.5rem;
  margin-bottom: 2rem;
`;

const UserCard = styled(motion.div)`
  background: var(--white);
  border-radius: 20px;
  border: 1px solid rgba(199, 168, 123, 0.15);
  padding: 1rem;
  display: flex;
  align-items: center;
  gap: 1rem;
  transition: all 0.2s ease;

  &:hover {
    transform: translateY(-2px);
    box-shadow: 0 12px 20px -10px rgba(0, 0, 0, 0.08);
    border-color: rgba(199, 168, 123, 0.25);
  }

  .avatar {
    width: 52px;
    height: 52px;
    background: linear-gradient(135deg, var(--cream-3), var(--cream-2));
    border-radius: 18px;
    display: flex;
    align-items: center;
    justify-content: center;
    font-size: 1.3rem;
    font-weight: 600;
    color: var(--gold-dark);
  }

  .info {
    flex: 1;

    h4 {
      font-size: 0.9rem;
      font-weight: 600;
      margin-bottom: 0.2rem;
      color: var(--ink);
    }

    .email {
      font-size: 0.7rem;
      color: var(--ink-4);
    }

    .badge-row {
      display: flex;
      gap: 8px;
      margin-top: 6px;

      span {
        font-size: 0.6rem;
        padding: 0.2rem 0.6rem;
        border-radius: 40px;
        background: var(--cream-3);
        color: var(--ink-3);
      }

      .admin {
        background: rgba(199, 168, 123, 0.2);
        color: var(--gold-dark);
      }

      .active {
        background: #e8f5e9;
        color: #22c55e;
      }

      .blocked {
        background: #fee2e2;
        color: #ef4444;
      }
    }
  }

  .actions {
    display: flex;
    gap: 6px;

    button {
      padding: 6px;
      background: rgba(199, 168, 123, 0.08);
      border: none;
      border-radius: 10px;
      cursor: pointer;
      color: var(--ink-4);
      transition: all 0.2s ease;

      &:hover {
        background: rgba(199, 168, 123, 0.2);
        color: var(--gold);
      }

      &.danger:hover {
        background: #fee2e2;
        color: #ef4444;
      }
    }
  }
`;

// ======================
// CAMERA STRIP (ENHANCED: GLASS CARDS WITH BLUR EFFECTS)
// ======================
const CamerasGrid = styled.div`
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(280px, 1fr));
  gap: 1.5rem;
  margin-bottom: 2rem;
`;

const CameraGlassCard = styled(motion.div)`
  background: ${props => props.$active ? 'rgba(255, 250, 240, 0.75)' : 'rgba(210, 195, 175, 0.45)'};
  backdrop-filter: blur(${props => props.$active ? '6px' : '10px'});
  border-radius: 28px;
  border: 1px solid ${props => props.$active ? 'rgba(199, 168, 123, 0.6)' : 'rgba(199, 168, 123, 0.2)'};
  padding: 1.2rem;
  transition: all 0.3s cubic-bezier(0.2, 0.9, 0.4, 1.1);
  cursor: pointer;
  box-shadow: 0 8px 20px rgba(0, 0, 0, 0.02);
  
  &:hover {
    transform: translateY(-6px);
    background: ${props => props.$active ? 'rgba(255, 250, 240, 0.9)' : 'rgba(210, 195, 175, 0.65)'};
    border-color: rgba(199, 168, 123, 0.7);
    box-shadow: 0 20px 30px -12px rgba(0, 0, 0, 0.12);
  }

  .cam-header {
    display: flex;
    justify-content: space-between;
    align-items: center;
    margin-bottom: 1rem;
    
    svg {
      font-size: 1.8rem;
      color: ${props => props.$active ? 'var(--gold-dark)' : 'var(--ink-4)'};
      filter: drop-shadow(0 2px 4px rgba(0,0,0,0.05));
    }
  }
  
  .cam-name {
    font-weight: 700;
    font-size: 1rem;
    color: ${props => props.$active ? 'var(--ink)' : 'var(--ink-3)'};
    margin-bottom: 0.2rem;
    letter-spacing: -0.2px;
  }
  
  .cam-location {
    font-size: 0.7rem;
    color: var(--ink-4);
    display: flex;
    align-items: center;
    gap: 0.3rem;
    margin-bottom: 0.9rem;
  }
  
  .status-badge {
    display: inline-flex;
    align-items: center;
    gap: 6px;
    padding: 0.2rem 0.7rem;
    border-radius: 40px;
    font-size: 0.6rem;
    font-weight: 600;
    letter-spacing: 0.5px;
    background: ${props => props.$active ? 'rgba(199, 168, 123, 0.2)' : 'rgba(100, 80, 60, 0.15)'};
    color: ${props => props.$active ? 'var(--gold-dark)' : 'var(--ink-4)'};
    
    .dot {
      width: 8px;
      height: 8px;
      border-radius: 50%;
      background: ${props => props.$active ? '#22c55e' : 'var(--ink-4)'};
      animation: ${props => props.$active ? glowPulse : 'none'} 1.5s infinite;
    }
  }
`;

// ======================
// INFO GRID (Alerts & Activity)
// ======================
const InfoGrid = styled.div`
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 1.5rem;
  margin-bottom: 2rem;

  @media (max-width: 768px) {
    grid-template-columns: 1fr;
  }
`;

const InfoCard = styled.div`
  background: var(--white);
  border-radius: 20px;
  border: 1px solid rgba(199, 168, 123, 0.15);
  overflow: hidden;
  transition: all 0.2s ease;

  .head {
    padding: 0.8rem 1.2rem;
    background: var(--cream-2);
    border-bottom: 1px solid rgba(199, 168, 123, 0.1);
    font-weight: 600;
    font-size: 0.75rem;
    display: flex;
    align-items: center;
    gap: 8px;

    svg {
      color: var(--gold);
    }
  }

  .list {
    max-height: 300px;
    overflow-y: auto;

    .item {
      padding: 0.8rem 1.2rem;
      border-bottom: 1px solid rgba(199, 168, 123, 0.06);
      display: flex;
      gap: 10px;
      transition: background 0.2s;

      &:hover {
        background: rgba(199, 168, 123, 0.02);
      }

      .icon {
        font-size: 1rem;
        color: var(--gold);
      }

      .content {
        flex: 1;

        .title {
          font-size: 0.75rem;
          font-weight: 500;
          color: var(--ink-2);
        }

        .time {
          font-size: 0.6rem;
          color: var(--ink-4);
          margin-top: 2px;
        }
      }
    }
  }
`;

// ======================
// MODALS
// ======================
const ModalOverlay = styled.div`
  position: fixed;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
  background: rgba(46, 36, 31, 0.85);
  backdrop-filter: blur(8px);
  display: flex;
  align-items: center;
  justify-content: center;
  z-index: 2000;
  animation: ${modalFadeIn} 0.2s ease;
`;

const ModalContainer = styled(motion.div)`
  background: var(--white);
  border-radius: 28px;
  width: 90%;
  max-width: 500px;
  max-height: 90vh;
  overflow-y: auto;
  position: relative;
  box-shadow: 0 30px 50px -20px rgba(0, 0, 0, 0.3);
  border: 1px solid rgba(199, 168, 123, 0.2);

  .head {
    padding: 1.2rem 1.5rem;
    border-bottom: 1px solid rgba(199, 168, 123, 0.1);
    display: flex;
    justify-content: space-between;
    align-items: center;

    h3 {
      font-family: 'Playfair Display', serif;
      font-size: 1.1rem;
      color: var(--ink);
      margin: 0;
      font-weight: 500;
    }

    button {
      background: transparent;
      border: none;
      font-size: 1.2rem;
      cursor: pointer;
      color: var(--ink-4);
      transition: all 0.2s ease;
      width: 32px;
      height: 32px;
      border-radius: 50%;
      display: flex;
      align-items: center;
      justify-content: center;

      &:hover {
        background: var(--cream-3);
        color: #ef4444;
      }
    }
  }

  .body {
    padding: 1.5rem;
  }

  .footer {
    padding: 1rem 1.5rem 1.5rem;
    display: flex;
    gap: 1rem;

    button {
      flex: 1;
      padding: 0.7rem;
      border-radius: 14px;
      font-weight: 600;
      cursor: pointer;
      transition: all 0.2s ease;
      font-size: 0.75rem;
      letter-spacing: 1px;
      border: none;
    }
  }
`;

// View Modal for Camera Preview
const ViewModal = styled(ModalContainer)`
  max-width: 720px;
  .video-container {
    video, img {
      width: 100%;
      border-radius: 0.8rem;
      background: #000;
    }
  }
`;

const FormGroup = styled.div`
  margin-bottom: 1rem;
`;

const Label = styled.label`
  display: block;
  font-size: 0.65rem;
  font-weight: 600;
  text-transform: uppercase;
  color: var(--gold-dark);
  margin-bottom: 0.35rem;
  letter-spacing: 1px;
`;

const Input = styled.input`
  width: 100%;
  padding: 0.7rem 1rem;
  border: 1px solid var(--cream-3);
  border-radius: 14px;
  font-size: 0.85rem;
  transition: all 0.2s ease;
  font-family: 'DM Sans', sans-serif;

  &:focus {
    outline: none;
    border-color: var(--gold);
    box-shadow: 0 0 0 3px rgba(199, 168, 123, 0.1);
  }
`;

const Select = styled.select`
  width: 100%;
  padding: 0.7rem 1rem;
  border: 1px solid var(--cream-3);
  border-radius: 14px;
  font-size: 0.85rem;
  background: white;
  font-family: 'DM Sans', sans-serif;

  &:focus {
    outline: none;
    border-color: var(--gold);
  }
`;

// ======================
// UTILITY COMPONENTS
// ======================
const LoadingSpinner = styled.div`
  width: 32px;
  height: 32px;
  border: 2px solid rgba(199, 168, 123, 0.2);
  border-top-color: var(--gold);
  border-radius: 50%;
  animation: ${spin} 0.8s linear infinite;
  margin: 2rem auto;
`;

const SkeletonLoader = styled.div`
  width: 100%;
  height: 100%;
  background: linear-gradient(90deg, var(--cream-2) 25%, var(--cream-3) 50%, var(--cream-2) 75%);
  background-size: 200% 100%;
  animation: ${shimmerGold} 1.5s infinite;
  border-radius: 12px;
`;

const LiveClock = styled.div`
  font-family: 'DM Sans', monospace;
  font-size: 0.75rem;
  font-weight: 500;
  color: var(--gold);
  background: rgba(199, 168, 123, 0.1);
  padding: 0.3rem 0.8rem;
  border-radius: 40px;
  letter-spacing: 1px;
  display: inline-flex;
  align-items: center;
  gap: 6px;
`;

const SystemStatus = styled.div`
  display: flex;
  align-items: center;
  gap: 8px;
  background: rgba(199, 168, 123, 0.08);
  padding: 0.3rem 0.8rem;
  border-radius: 40px;
  font-size: 0.7rem;
  color: var(--ink-3);

  .dot {
    width: 8px;
    height: 8px;
    border-radius: 50%;
    background: #22c55e;
    animation: ${glowPulse} 1.5s infinite;
  }
`;

const CustomTooltip = ({ active, payload, label }) => {
  if (active && payload && payload.length) {
    return (
      <div style={{
        background: 'var(--white)',
        border: '1px solid rgba(199, 168, 123, 0.2)',
        borderRadius: '12px',
        padding: '8px 16px',
        boxShadow: '0 8px 20px rgba(0,0,0,0.06)'
      }}>
        <p style={{ color: 'var(--gold-dark)', margin: 0, fontSize: '10px', fontWeight: 600 }}>{label}</p>
        <p style={{ color: 'var(--ink)', margin: '6px 0 0', fontSize: '18px', fontWeight: 700 }}>
          {payload[0].value}
        </p>
      </div>
    );
  }
  return null;
};

const carouselImages = [
  { url: cc1, text: "Command Center" },
  { url: cc2, text: "Real-time Intelligence" },
  { url: cc3, text: "Global Security Network" },
];

// ======================
// MAIN COMPONENT
// ======================
const AdminDashboard = () => {
  const navigate = useNavigate();
  const [scrolled, setScrolled] = useState(false);
  const [currentSlide, setCurrentSlide] = useState(0);
  const [users, setUsers] = useState([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [showModal, setShowModal] = useState(false);
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const [userToDelete, setUserToDelete] = useState(null);
  const [editingUser, setEditingUser] = useState(null);
  const [formData, setFormData] = useState({ name: '', email: '', password: '', role: 'user' });
  const [stats, setStats] = useState({ total: 0, active: 0, admins: 0, blocked: 0, growthRate: 0 });
  const [isLoading, setIsLoading] = useState(false);
  const [isAnalyticsLoading, setIsAnalyticsLoading] = useState(true);
  const axiosInstance = useAuthAxios();

  // Camera state
  const [cameras, setCameras] = useState([]);
  const [loadingCameras, setLoadingCameras] = useState(true);
  const [showViewCameraModal, setShowViewCameraModal] = useState(false);
  const [selectedCamera, setSelectedCamera] = useState(null);
  const viewVideoRef = useRef(null);
  const [viewStream, setViewStream] = useState(null);

  // Chart data states (last 7 days / weekly)
  const [userGrowthData, setUserGrowthData] = useState([]);
  const [activityTypeData, setActivityTypeData] = useState([]);
  const [weeklyActiveData, setWeeklyActiveData] = useState([]);
  const [roleDistribution, setRoleDistribution] = useState([]);
  const [riskLevelData, setRiskLevelData] = useState([]);
  const [dailyDetectionData, setDailyDetectionData] = useState([]);
  const [hourlyActivityData, setHourlyActivityData] = useState([]);

  const [historyEvents, setHistoryEvents] = useState([]);
  const [recentAlerts, setRecentAlerts] = useState([]);
  const [todayEventCount, setTodayEventCount] = useState(0);
  const [currentTime, setCurrentTime] = useState(new Date());
  const [lastUpdated, setLastUpdated] = useState(new Date());

  // Ref to prevent multiple simultaneous fetches
  const fetchingRef = useRef(false);

  // Background pattern icons (animated grid)
  const patternIcons = useMemo(() => {
    const icons = [<FiShieldSolid />, <FiLock />, <FiKey />, <FaCamera />, <FiEye />, <FiActivity />];
    return Array(144).fill().map((_, i) => icons[i % icons.length]);
  }, []);

  // Memoize filtered users
  const filteredUsers = useMemo(() => {
    if (!searchTerm) return users;
    return users.filter(user =>
      user.name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      user.email?.toLowerCase().includes(searchTerm.toLowerCase())
    );
  }, [users, searchTerm]);

  // Compute active cameras count from backend
  const activeCamerasCount = useMemo(() => {
    return cameras.filter(cam => cam.status === 'online').length;
  }, [cameras]);

  const formatDateKey = (date) => {
    const d = new Date(date);
    return d.toLocaleDateString('en-US', { weekday: 'short' });
  };

  const getISODate = (date) => date.toISOString().split('T')[0];

  const getHourLabel = (hour) => `${hour}:00`;

  // Compute analytics for last 7 days
  const computeRealAnalytics = useCallback((usersList, historyList) => {
    // Last 7 days range
    const now = new Date();
    const sevenDaysAgo = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
    const last7Days = [];
    for (let i = 6; i >= 0; i--) {
      const d = new Date();
      d.setDate(d.getDate() - i);
      last7Days.push(formatDateKey(d));
    }

    // --- User growth (cumulative over last 7 days) ---
    const userCountByDay = {};
    last7Days.forEach(day => { userCountByDay[day] = 0; });
    usersList.forEach(user => {
      if (user.createdAt) {
        const createdDate = new Date(user.createdAt);
        if (createdDate >= sevenDaysAgo) {
          const dayKey = formatDateKey(createdDate);
          if (userCountByDay[dayKey] !== undefined) userCountByDay[dayKey]++;
        }
      }
    });
    let cumulative = 0;
    const growthData = last7Days.map(day => {
      cumulative += userCountByDay[day];
      return { day, users: cumulative };
    });
    setUserGrowthData(growthData);

    // --- Role distribution (all-time, not time-limited) ---
    const adminCount = usersList.filter(u => u.role === 'admin').length;
    const regularCount = usersList.length - adminCount;
    setRoleDistribution([
      { name: 'Command Staff', value: adminCount, color: 'var(--gold)' },
      { name: 'Operators', value: regularCount, color: 'var(--gold-light)' }
    ]);

    // --- Weekly active users (last 7 days) ---
    const activeByDay = {};
    last7Days.forEach(day => { activeByDay[day] = new Set(); });
    historyList.forEach(event => {
      if (event.timestamp && event.userId) {
        const eventDate = new Date(event.timestamp);
        if (eventDate >= sevenDaysAgo) {
          const dayKey = formatDateKey(eventDate);
          if (activeByDay[dayKey]) activeByDay[dayKey].add(event.userId);
        }
      }
    });
    const weeklyActive = last7Days.map(day => ({
      day,
      active: activeByDay[day]?.size || 0
    }));
    setWeeklyActiveData(weeklyActive);

    // --- Activity metrics (last 7 days) ---
    let logins = 0, uploads = 0, analyses = 0, alertsCount = 0;
    historyList.forEach(event => {
      if (event.timestamp) {
        const eventDate = new Date(event.timestamp);
        if (eventDate >= sevenDaysAgo) {
          if (event.type === 'login') logins++;
          else if (event.type === 'upload') uploads++;
          else if (event.type === 'analysis') analyses++;
          if (event.score && event.score > 0.6) alertsCount++;
        }
      }
    });
    setActivityTypeData([
      { type: 'Logins', count: logins },
      { type: 'Uploads', count: uploads },
      { type: 'Analyses', count: analyses },
      { type: 'Alerts', count: alertsCount },
    ]);

    // --- Risk level distribution (last 7 days) ---
    let highRisk = 0, mediumRisk = 0, lowRisk = 0;
    historyList.forEach(event => {
      if (event.timestamp) {
        const eventDate = new Date(event.timestamp);
        if (eventDate >= sevenDaysAgo) {
          const score = event.score || 0;
          if (score > 0.7) highRisk++;
          else if (score > 0.5) mediumRisk++;
          else if (score > 0) lowRisk++;
        }
      }
    });
    setRiskLevelData([
      { level: 'High Risk', count: highRisk, color: 'var(--risk-high)' },
      { level: 'Medium Risk', count: mediumRisk, color: 'var(--risk-med)' },
      { level: 'Low Risk', count: lowRisk, color: 'var(--gold)' }
    ]);

    // --- Daily detection volume (last 7 days) ---
    const dailyCountMap = {};
    last7Days.forEach(day => { dailyCountMap[day] = 0; });
    historyList.forEach(event => {
      if (event.timestamp) {
        const eventDate = new Date(event.timestamp);
        if (eventDate >= sevenDaysAgo) {
          const dayKey = formatDateKey(eventDate);
          if (dailyCountMap[dayKey] !== undefined) dailyCountMap[dayKey]++;
        }
      }
    });
    const dailyData = last7Days.map(day => ({ day, detections: dailyCountMap[day] || 0 }));
    setDailyDetectionData(dailyData);

    // --- Hourly activity (last 24h) ---
    const hourlyMap = {};
    for (let i = 0; i < 24; i++) hourlyMap[i] = 0;
    const twentyFourHoursAgo = new Date(now.getTime() - 24 * 60 * 60 * 1000);
    historyList.forEach(event => {
      if (event.timestamp) {
        const eventDate = new Date(event.timestamp);
        if (eventDate >= twentyFourHoursAgo && eventDate <= now) {
          const hour = eventDate.getHours();
          hourlyMap[hour] = (hourlyMap[hour] || 0) + 1;
        }
      }
    });
    const hourlyData = [];
    for (let i = 0; i < 24; i++) {
      hourlyData.push({ hour: getHourLabel(i), count: hourlyMap[i] });
    }
    setHourlyActivityData(hourlyData);

    // --- Today's event count ---
    const todayStr = getISODate(now);
    const todayEvents = historyList.filter(e => {
      if (!e.timestamp) return false;
      const eventDate = getISODate(new Date(e.timestamp));
      return eventDate === todayStr;
    });
    setTodayEventCount(todayEvents.length);

    // --- Growth rate (last 7 days vs previous 7 days) ---
    const fourteenDaysAgo = new Date(now.getTime() - 14 * 24 * 60 * 60 * 1000);
    const recentWeekCount = usersList.filter(u => u.createdAt && new Date(u.createdAt) >= sevenDaysAgo).length;
    const previousWeekCount = usersList.filter(u => u.createdAt && new Date(u.createdAt) >= fourteenDaysAgo && new Date(u.createdAt) < sevenDaysAgo).length;
    const growthRate = previousWeekCount > 0 ? Math.round(((recentWeekCount - previousWeekCount) / previousWeekCount) * 100) : recentWeekCount > 0 ? 100 : 0;

    // Recent alerts (last 5 with score > 0.65, from last 7 days)
    const alertsList = historyList
      .filter(e => e.score && e.score > 0.65 && (!e.timestamp || new Date(e.timestamp) >= sevenDaysAgo))
      .slice(0, 5)
      .map(e => ({
        id: e._id,
        title: e.eventName || 'Anomaly Detected',
        severity: e.score > 0.8 ? 'high' : 'medium',
        time: e.timestamp ? new Date(e.timestamp).toLocaleTimeString() : 'recent'
      }));
    setRecentAlerts(alertsList);

    setLastUpdated(new Date());
    return { growthRate };
  }, []);

  const fetchHistoryEvents = useCallback(async () => {
    try {
      const res = await axiosInstance.get('/api/historique');
      const events = res.data || [];
      setHistoryEvents(events);
      return events;
    } catch (err) {
      console.log('History events not available');
      return [];
    }
  }, [axiosInstance]);

  // Fetch cameras from backend
  const fetchCameras = useCallback(async () => {
    setLoadingCameras(true);
    try {
      const res = await axiosInstance.get('/api/cameras');
      setCameras(res.data || []);
    } catch (err) {
      console.log('Failed to fetch cameras:', err);
      setCameras([]);
    } finally {
      setLoadingCameras(false);
    }
  }, [axiosInstance]);

  const fetchUsers = useCallback(async () => {
    if (fetchingRef.current) return;
    fetchingRef.current = true;
    setIsLoading(true);
    try {
      const res = await axiosInstance.get('http://localhost:5001/api/users');
      const usersData = res.data || [];
      setUsers(usersData);

      const activeCount = usersData.filter(u => u.isActive && !u.isBlocked).length;
      const adminCount = usersData.filter(u => u.role === 'admin').length;
      const blockedCount = usersData.filter(u => u.isBlocked).length;

      setStats(prev => ({
        ...prev,
        total: usersData.length,
        active: activeCount,
        admins: adminCount,
        blocked: blockedCount
      }));

      const history = await fetchHistoryEvents();
      const { growthRate } = computeRealAnalytics(usersData, history);
      setStats(prev => ({ ...prev, growthRate }));

      return usersData;
    } catch (err) {
      console.log('Backend not available');
      setUsers([]);
      return [];
    } finally {
      setIsLoading(false);
      setIsAnalyticsLoading(false);
      fetchingRef.current = false;
    }
  }, [axiosInstance, fetchHistoryEvents, computeRealAnalytics]);

  const refreshAnalyticsOnly = useCallback(async () => {
    if (users.length === 0) return;
    setIsAnalyticsLoading(true);
    try {
      const history = await fetchHistoryEvents();
      const { growthRate } = computeRealAnalytics(users, history);
      setStats(prev => ({ ...prev, growthRate }));
    } catch (err) {
      console.log('Analytics refresh failed');
    } finally {
      setIsAnalyticsLoading(false);
    }
  }, [users, fetchHistoryEvents, computeRealAnalytics]);

  useEffect(() => {
    fetchUsers();
    fetchCameras();
    const scrollHandler = () => setScrolled(window.scrollY > 50);
    window.addEventListener('scroll', scrollHandler);
    const clockInterval = setInterval(() => setCurrentTime(new Date()), 1000);
    const carouselInterval = setInterval(() => setCurrentSlide(prev => (prev + 1) % carouselImages.length), 5000);
    const analyticsInterval = setInterval(() => refreshAnalyticsOnly(), 60000);

    return () => {
      window.removeEventListener('scroll', scrollHandler);
      clearInterval(clockInterval);
      clearInterval(carouselInterval);
      clearInterval(analyticsInterval);
    };
  }, [fetchUsers, refreshAnalyticsOnly, fetchCameras]);

  // CRUD Handlers (only edit, block, delete - no create)
  const handleInputChange = (e) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!editingUser) return;
    try {
      const updateData = { name: formData.name, email: formData.email, role: formData.role };
      if (formData.password?.trim()) updateData.password = formData.password;
      await axiosInstance.put(`http://localhost:5001/api/users/${editingUser._id}`, updateData);
      await fetchUsers();
      closeModal();
    } catch (err) {
      alert(err.response?.data?.error || 'Error updating user');
    }
  };

  const confirmDelete = (user) => {
    setUserToDelete(user);
    setShowDeleteConfirm(true);
  };

  const handleDeleteUser = async () => {
    if (!userToDelete) return;
    try {
      await axiosInstance.delete(`http://localhost:5001/api/users/${userToDelete._id}`);
      await fetchUsers();
      setShowDeleteConfirm(false);
      setUserToDelete(null);
    } catch (err) {
      alert('Error deleting user');
    }
  };

  const handleBlockUser = async (user) => {
    try {
      await axiosInstance.patch(`http://localhost:5001/api/users/${user._id}/block`, { isBlocked: !user.isBlocked });
      await fetchUsers();
    } catch (err) {
      alert('Error updating user status');
    }
  };

  const handleMakeAdmin = async (user) => {
    const newRole = user.role === 'admin' ? 'user' : 'admin';
    try {
      await axiosInstance.put(`http://localhost:5001/api/users/${user._id}`, { role: newRole });
      await fetchUsers();
    } catch (err) {
      alert('Error updating user role');
    }
  };

  const openModal = (user) => {
    setEditingUser(user);
    setFormData({ name: user.name, email: user.email, password: '', role: user.role || 'user' });
    setShowModal(true);
  };

  const closeModal = () => {
    setShowModal(false);
    setEditingUser(null);
    setFormData({ name: '', email: '', password: '', role: 'user' });
  };

  // Camera interaction: open live view modal
  const handleViewCamera = (camera) => {
    if (camera.status !== 'online') {
      alert(`Camera "${camera.name}" is offline. Please check network connection.`);
      return;
    }
    setSelectedCamera(camera);
    setShowViewCameraModal(true);
  };

  // Clean up stream when modal closes
  useEffect(() => {
    return () => {
      if (viewStream) {
        viewStream.getTracks().forEach(track => track.stop());
        setViewStream(null);
      }
    };
  }, [viewStream]);

  useEffect(() => {
    if (showViewCameraModal && selectedCamera) {
      if (selectedCamera.type === 'webcam' || selectedCamera.url === 'webcam://live') {
        navigator.mediaDevices.getUserMedia({ video: true })
          .then(stream => {
            setViewStream(stream);
            if (viewVideoRef.current) viewVideoRef.current.srcObject = stream;
          })
          .catch(err => alert('Cannot access webcam: ' + err.message));
      } else {
        // IP or phone camera - just set src
        if (viewVideoRef.current) viewVideoRef.current.src = selectedCamera.url;
      }
    }
    return () => {
      if (viewStream) {
        viewStream.getTracks().forEach(track => track.stop());
        setViewStream(null);
      }
      if (viewVideoRef.current) viewVideoRef.current.src = '';
    };
  }, [showViewCameraModal, selectedCamera, viewStream]);

  const scrollToSection = (sectionId) => {
    const section = document.getElementById(sectionId);
    if (section) section.scrollIntoView({ behavior: 'smooth' });
  };

  // Logout handler
  const handleLogout = () => {
    localStorage.removeItem('authToken');
    navigate('/login');
  };

  const recentActivity = useMemo(() => {
    return historyEvents
      .sort((a, b) => new Date(b.timestamp) - new Date(a.timestamp))
      .slice(0, 8)
      .map(event => {
        let icon = <FiActivity />;
        let actionText = '';
        switch (event.type) {
          case 'login':
            icon = <FiUserCheck />;
            actionText = `Login: ${event.userEmail || event.userId || 'Unknown'}`;
            break;
          case 'upload':
            icon = <FiUpload />;
            actionText = `Upload: ${event.fileName || 'video'}`;
            break;
          case 'analysis':
            icon = <FiCpu />;
            actionText = `Analysis: risk score ${event.score || 'N/A'}`;
            break;
          default:
            icon = <FiBell />;
            actionText = event.eventName || 'System event';
        }
        const time = event.timestamp ? new Date(event.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : 'recent';
        return {
          id: event._id,
          icon,
          text: actionText,
          time
        };
      });
  }, [historyEvents]);

  return (
    <>
      <GlobalStyle />
      <BackgroundPattern>
        <div className="pattern-grid">
          {patternIcons.map((icon, idx) => (
            <div key={idx} className="pattern-item">{icon}</div>
          ))}
        </div>
      </BackgroundPattern>

      <NavBar $scrolled={scrolled}>
        <NavContent>
          <Logo onClick={() => scrollToSection('hero')}>
            <img src={logoImage} alt="EyePulse" />
            <span>EYEPULSE</span>
          </Logo>
          <NavLinks>
            <NavLink onClick={() => navigate('/analysis')}>HOME</NavLink>
            <NavLink onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}>DASHBOARD</NavLink>
            <NavLink onClick={() => navigate('/profile')}>PROFILE</NavLink>
            <NavLink onClick={() => navigate('/chatpage')}>AI CHAT</NavLink>
            <NavLink as="button" onClick={handleLogout} style={{ background: 'none', border: 'none', cursor: 'pointer' }}>LOGOUT</NavLink>
          </NavLinks>
        </NavContent>
      </NavBar>

      <TopBar />

      <HeroSection id="hero">
        <HeroCarousel>
          {carouselImages.map((image, idx) => (
            <CarouselSlide key={idx} $active={currentSlide === idx}>
              <img src={image.url} alt={image.text} />
            </CarouselSlide>
          ))}
        </HeroCarousel>
        <HeroOverlay />
        <HeroContent>
          <HeroEyebrow>SECURITY COMMAND CENTER</HeroEyebrow>
          <HeroTitle>
            Centralized <span className="gold">Intelligence</span>
          </HeroTitle>
          <HeroSubtitle>
            Real-time threat detection, personnel management, and global surveillance analytics — all from a single command hub.
          </HeroSubtitle>
        </HeroContent>
        <CarouselDots>
          {carouselImages.map((_, idx) => (
            <Dot key={idx} $active={currentSlide === idx} onClick={() => setCurrentSlide(idx)} />
          ))}
        </CarouselDots>
      </HeroSection>

      <MaxWidth>
        {/* Top Status Bar */}
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', margin: '1rem 0 1.5rem', flexWrap: 'wrap', gap: '0.75rem' }}>
          <SystemStatus>
            <span className="dot" />
            All systems operational
          </SystemStatus>
          <div style={{ display: 'flex', gap: '1rem', alignItems: 'center' }}>
            <div style={{ fontSize: '0.7rem', color: 'var(--ink-4)', fontFamily: 'monospace' }}>
              <FiRefreshCw size={10} style={{ marginRight: '4px' }} /> Last sync: {lastUpdated.toLocaleTimeString()}
            </div>
            <LiveClock>
              <FaRegClock size={12} />
              {currentTime.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' })}
            </LiveClock>
          </div>
        </div>

        <TodayCard>
          <div>
            <div className="label">Today's Security Events</div>
            <div><span className="value">{todayEventCount}</span><span className="unit">detections</span></div>
          </div>
          <FiCalendar size={28} style={{ color: 'var(--gold)', opacity: 0.6 }} />
        </TodayCard>

        {/* STATS GRID */}
        <Section id="stats">
          <StatsGrid>
            <StatCard initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0 }}>
              <div className="icon"><FiUsers /></div>
              <div className="number">{stats.total}</div>
              <div className="label">Total Personnel</div>
              <div className="trend" $positive={stats.growthRate >= 0}>
                <FiArrowUp size={10} /> +{Math.abs(stats.growthRate)}% week-over-week
              </div>
            </StatCard>

            <StatCard initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.05 }}>
              <div className="icon"><FiUserCheck /></div>
              <div className="number">{stats.active}</div>
              <div className="label">Active Operators</div>
              <div className="trend" $positive>
                <FiActivity size={10} /> {stats.total ? Math.round((stats.active / stats.total) * 100) : 0}% engagement
              </div>
            </StatCard>

            <StatCard initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 }}>
              <div className="icon"><FiShield /></div>
              <div className="number">{stats.admins}</div>
              <div className="label">Command Staff</div>
              <div className="trend">
                <FiLock size={10} /> Full clearance
              </div>
            </StatCard>

            <StatCard initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.15 }}>
              <div className="icon"><FiUserX /></div>
              <div className="number">{stats.blocked}</div>
              <div className="label">Restricted Access</div>
              <div className="trend">
                <FiLock size={10} /> Security hold
              </div>
            </StatCard>
          </StatsGrid>
        </Section>

        {/* CHARTS SECTION - LAST 7 DAYS */}
        <Section id="analytics">
          <SectionTitle>Analytics <span>Dashboard</span></SectionTitle>
          <SectionSubtitle>Rolling 7‑day intelligence – real metrics from your backend, no mock data.</SectionSubtitle>

          <ChartsGrid>
            <ChartCard as={motion.div} initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.2 }}>
              <div className="head">
                <h3><FaChartLine /> User Growth (Last 7 Days)</h3>
                <button onClick={refreshAnalyticsOnly}><FiRefreshCw size={12} /></button>
              </div>
              <div className="body">
                {isAnalyticsLoading ? (
                  <SkeletonLoader />
                ) : userGrowthData.length > 0 ? (
                  <ResponsiveContainer width="100%" height="100%">
                    <AreaChart data={userGrowthData}>
                      <defs>
                        <linearGradient id="areaGradient" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="5%" stopColor="var(--gold)" stopOpacity={0.12} />
                          <stop offset="95%" stopColor="var(--gold)" stopOpacity={0} />
                        </linearGradient>
                      </defs>
                      <CartesianGrid strokeDasharray="3 3" stroke="rgba(199, 168, 123, 0.08)" />
                      <XAxis dataKey="day" stroke="var(--ink-4)" fontSize={10} tickLine={false} axisLine={false} />
                      <YAxis stroke="var(--ink-4)" fontSize={10} tickLine={false} axisLine={false} />
                      <Tooltip content={<CustomTooltip />} />
                      <Area type="monotone" dataKey="users" stroke="var(--gold)" strokeWidth={2} fill="url(#areaGradient)" dot={{ fill: 'var(--gold)', r: 3, strokeWidth: 2, stroke: 'var(--white)' }} />
                    </AreaChart>
                  </ResponsiveContainer>
                ) : (
                  <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', height: '100%', color: 'var(--ink-4)' }}>No user growth data</div>
                )}
              </div>
            </ChartCard>

            <ChartCard as={motion.div} initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.25 }}>
              <div className="head">
                <h3><FiBarChart2 /> Platform Activity (Last 7 Days)</h3>
              </div>
              <div className="body">
                {isAnalyticsLoading ? (
                  <SkeletonLoader />
                ) : activityTypeData.length > 0 ? (
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={activityTypeData} layout="vertical">
                      <CartesianGrid strokeDasharray="3 3" stroke="rgba(199, 168, 123, 0.08)" />
                      <XAxis type="number" stroke="var(--ink-4)" fontSize={10} tickLine={false} axisLine={false} />
                      <YAxis dataKey="type" type="category" stroke="var(--ink-4)" fontSize={10} tickLine={false} width={55} />
                      <Tooltip content={<CustomTooltip />} />
                      <Bar dataKey="count" fill="var(--gold)" radius={[0, 8, 8, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                ) : (
                  <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', height: '100%', color: 'var(--ink-4)' }}>No activity data</div>
                )}
              </div>
            </ChartCard>

            <ChartCard as={motion.div} initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.3 }}>
              <div className="head">
                <h3><FiPieChart /> Access Hierarchy</h3>
              </div>
              <div className="body">
                {isAnalyticsLoading ? (
                  <SkeletonLoader />
                ) : roleDistribution.length > 0 ? (
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie data={roleDistribution} cx="50%" cy="50%" innerRadius={45} outerRadius={80} paddingAngle={4} dataKey="value" stroke="var(--white)" strokeWidth={2}>
                        {roleDistribution.map((entry, index) => (
                          <Cell key={`cell-${index}`} fill={entry.color} />
                        ))}
                      </Pie>
                      <Tooltip content={<CustomTooltip />} />
                      <Legend formatter={(value) => <span style={{ color: 'var(--ink-3)', fontSize: '11px' }}>{value}</span>} iconType="circle" iconSize={7} />
                    </PieChart>
                  </ResponsiveContainer>
                ) : (
                  <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', height: '100%', color: 'var(--ink-4)' }}>No role data</div>
                )}
              </div>
            </ChartCard>

            <ChartCard as={motion.div} initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.35 }}>
              <div className="head">
                <h3><FiActivity /> Active Session Trend (Last 7 Days)</h3>
              </div>
              <div className="body">
                {isAnalyticsLoading ? (
                  <SkeletonLoader />
                ) : weeklyActiveData.length > 0 ? (
                  <ResponsiveContainer width="100%" height="100%">
                    <LineChart data={weeklyActiveData}>
                      <CartesianGrid strokeDasharray="3 3" stroke="rgba(199, 168, 123, 0.08)" />
                      <XAxis dataKey="day" stroke="var(--ink-4)" fontSize={10} tickLine={false} axisLine={false} />
                      <YAxis stroke="var(--ink-4)" fontSize={10} tickLine={false} axisLine={false} />
                      <Tooltip content={<CustomTooltip />} />
                      <Line type="monotone" dataKey="active" stroke="var(--gold)" strokeWidth={2} dot={{ fill: 'var(--gold)', r: 3, strokeWidth: 2, stroke: 'var(--white)' }} activeDot={{ r: 5, fill: 'var(--gold)', stroke: 'var(--white)', strokeWidth: 2 }} />
                    </LineChart>
                  </ResponsiveContainer>
                ) : (
                  <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', height: '100%', color: 'var(--ink-4)' }}>No activity data</div>
                )}
              </div>
            </ChartCard>

            <ChartCard as={motion.div} initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.4 }}>
              <div className="head">
                <h3><FiAlertTriangle /> Risk Score Distribution (Last 7 Days)</h3>
              </div>
              <div className="body">
                {isAnalyticsLoading ? (
                  <SkeletonLoader />
                ) : riskLevelData.length > 0 && riskLevelData.some(d => d.count > 0) ? (
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie data={riskLevelData} cx="50%" cy="50%" innerRadius={40} outerRadius={80} paddingAngle={4} dataKey="count" stroke="var(--white)" strokeWidth={2}>
                        {riskLevelData.map((entry, idx) => (
                          <Cell key={`risk-${idx}`} fill={entry.color} />
                        ))}
                      </Pie>
                      <Tooltip content={<CustomTooltip />} />
                      <Legend formatter={(value) => <span style={{ color: 'var(--ink-3)', fontSize: '11px' }}>{value}</span>} iconType="circle" iconSize={7} />
                    </PieChart>
                  </ResponsiveContainer>
                ) : (
                  <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', height: '100%', color: 'var(--ink-4)' }}>No risk events</div>
                )}
              </div>
            </ChartCard>

            <ChartCard as={motion.div} initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.45 }}>
              <div className="head">
                <h3><FiCalendar /> Daily Detection Volume (Last 7 Days)</h3>
              </div>
              <div className="body">
                {isAnalyticsLoading ? (
                  <SkeletonLoader />
                ) : dailyDetectionData.length > 0 && dailyDetectionData.some(d => d.detections > 0) ? (
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={dailyDetectionData}>
                      <CartesianGrid strokeDasharray="3 3" stroke="rgba(199, 168, 123, 0.08)" />
                      <XAxis dataKey="day" stroke="var(--ink-4)" fontSize={10} tickLine={false} axisLine={false} />
                      <YAxis stroke="var(--ink-4)" fontSize={10} tickLine={false} axisLine={false} />
                      <Tooltip content={<CustomTooltip />} />
                      <Bar dataKey="detections" fill="var(--gold)" radius={[4, 4, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                ) : (
                  <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', height: '100%', color: 'var(--ink-4)' }}>No detection events</div>
                )}
              </div>
            </ChartCard>

            <ChartCard as={motion.div} initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.5 }}>
              <div className="head">
                <h3><FiClock /> Hourly Activity (Last 24h)</h3>
              </div>
              <div className="body">
                {isAnalyticsLoading ? (
                  <SkeletonLoader />
                ) : hourlyActivityData.length > 0 && hourlyActivityData.some(h => h.count > 0) ? (
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={hourlyActivityData}>
                      <CartesianGrid strokeDasharray="3 3" stroke="rgba(199, 168, 123, 0.08)" />
                      <XAxis dataKey="hour" stroke="var(--ink-4)" fontSize={9} tickLine={false} axisLine={false} interval={3} />
                      <YAxis stroke="var(--ink-4)" fontSize={10} tickLine={false} axisLine={false} />
                      <Tooltip content={<CustomTooltip />} />
                      <Bar dataKey="count" fill="var(--gold-light)" radius={[4, 4, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                ) : (
                  <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', height: '100%', color: 'var(--ink-4)' }}>No hourly activity data</div>
                )}
              </div>
            </ChartCard>
          </ChartsGrid>
        </Section>

        {/* PERSONNEL SECTION (No Add User) */}
        <Section id="personnel">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem', flexWrap: 'wrap', gap: '1rem' }}>
            <SectionTitle>Personnel <span>Management</span></SectionTitle>
          </div>

          <div style={{ marginBottom: '1.5rem', maxWidth: 320 }}>
            <div style={{ position: 'relative' }}>
              <FiSearch style={{ position: 'absolute', left: 12, top: '50%', transform: 'translateY(-50%)', color: 'var(--gold)', opacity: 0.6 }} />
              <input
                type="text"
                placeholder="Search by name or email..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                style={{ width: '100%', padding: '0.6rem 1rem 0.6rem 2.2rem', border: '1px solid rgba(199,168,123,0.2)', borderRadius: 40, background: 'var(--white)', fontSize: '0.8rem', transition: 'all 0.2s' }}
                onFocus={e => e.target.style.borderColor = 'var(--gold)'}
                onBlur={e => e.target.style.borderColor = 'rgba(199,168,123,0.2)'}
              />
            </div>
          </div>

          {isLoading ? (
            <LoadingSpinner />
          ) : (
            <PersonnelGrid>
              {filteredUsers.map(user => (
                <UserCard key={user._id} initial={{ opacity: 0, scale: 0.96 }} animate={{ opacity: 1, scale: 1 }}>
                  <div className="avatar">{user.name?.charAt(0).toUpperCase()}</div>
                  <div className="info">
                    <h4>{user.name}</h4>
                    <div className="email">{user.email}</div>
                    <div className="badge-row">
                      <span className={user.role === 'admin' ? 'admin' : ''}>{user.role === 'admin' ? 'Command' : 'Operator'}</span>
                      <span className={user.isBlocked ? 'blocked' : 'active'}>{user.isBlocked ? 'Restricted' : (user.isActive ? 'Active' : 'Inactive')}</span>
                    </div>
                  </div>
                  <div className="actions">
                    <button onClick={() => openModal(user)} title="Edit profile"><FiEdit2 size={14} /></button>
                    <button onClick={() => handleMakeAdmin(user)} title="Change role"><FiShield size={14} /></button>
                    <button onClick={() => handleBlockUser(user)} title="Block/Unblock"><FiLock size={14} /></button>
                    <button className="danger" onClick={() => confirmDelete(user)} title="Delete"><FiTrash2 size={14} /></button>
                  </div>
                </UserCard>
              ))}
              {filteredUsers.length === 0 && (
                <div style={{ textAlign: 'center', color: 'var(--ink-4)', padding: '2rem', gridColumn: '1/-1' }}>
                  <FiUserX size={28} style={{ opacity: 0.5, marginBottom: '0.5rem' }} />
                  <div>No personnel records found</div>
                </div>
              )}
            </PersonnelGrid>
          )}
        </Section>

        {/* ENHANCED CAMERA SECTION - Glassmorphic Grid with Real Cameras */}
        <div style={{ marginBottom: '2rem' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end', marginBottom: '1.2rem', flexWrap: 'wrap' }}>
            <div>
              <SectionTitle>Active <span>Surveillance Network</span></SectionTitle>
              <SectionSubtitle>Real-time camera status • Glass matrix interface</SectionSubtitle>
            </div>
            <div style={{ display: 'flex', gap: '1rem', alignItems: 'center' }}>
              <div style={{ fontSize: '0.7rem', background: 'rgba(199,168,123,0.1)', padding: '0.2rem 0.7rem', borderRadius: '40px', color: 'var(--gold-dark)' }}>
                {activeCamerasCount} / {cameras.length} active
              </div>
              <button onClick={fetchCameras} style={{ background: 'transparent', border: 'none', color: 'var(--gold)', cursor: 'pointer' }} title="Refresh cameras">
                <FiRefreshCw size={14} />
              </button>
            </div>
          </div>
          
          {loadingCameras ? (
            <div style={{ display: 'flex', justifyContent: 'center', padding: '2rem' }}>
              <LoadingSpinner />
            </div>
          ) : cameras.length === 0 ? (
            <div style={{ textAlign: 'center', color: 'var(--ink-4)', padding: '2rem', background: 'rgba(255,255,255,0.5)', borderRadius: '28px' }}>
              <FaCamera size={32} style={{ opacity: 0.5, marginBottom: '1rem' }} />
              <div>No cameras connected. Go to Profile → Connected Cameras to add surveillance nodes.</div>
            </div>
          ) : (
            <CamerasGrid>
              {cameras.map(camera => (
                <CameraGlassCard
                  key={camera._id}
                  $active={camera.status === 'online'}
                  onClick={() => handleViewCamera(camera)}
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.3 }}
                  whileHover={{ scale: 1.01 }}
                >
                  <div className="cam-header">
                    {camera.status === 'online' ? <FaVideo /> : <FaCamera style={{ opacity: 0.5 }} />}
                    <div className="status-badge">
                      <div className="dot" />
                      {camera.status === 'online' ? 'ACTIVE' : 'INACTIVE'}
                    </div>
                  </div>
                  <div className="cam-name">{camera.name}</div>
                  <div className="cam-location">
                    <FiMapPin size={10} /> {camera.location || 'No location set'}
                  </div>
                  {camera.status !== 'online' && (
                    <div style={{ fontSize: '0.6rem', color: 'var(--ink-4)', marginTop: '0.5rem', borderTop: '1px dashed rgba(0,0,0,0.05)', paddingTop: '0.5rem' }}>
                      Offline • Check connection
                    </div>
                  )}
                </CameraGlassCard>
              ))}
            </CamerasGrid>
          )}
        </div>

        {/* ALERTS & ACTIVITY FEED */}
        <InfoGrid>
          <InfoCard>
            <div className="head"><FiBell /> Recent Alerts</div>
            <div className="list">
              {recentAlerts.length ? recentAlerts.map(alert => (
                <div key={alert.id} className="item">
                  <div className="icon"><FiAlertTriangle /></div>
                  <div className="content">
                    <div className="title">{alert.title}</div>
                    <div className="time">{alert.time}</div>
                  </div>
                </div>
              )) : (
                <div style={{ padding: '1rem', textAlign: 'center', color: 'var(--ink-4)' }}>
                  <FiBell size={24} style={{ opacity: 0.5, marginBottom: '0.5rem' }} />
                  <div>No recent alerts</div>
                </div>
              )}
            </div>
          </InfoCard>

          <InfoCard>
            <div className="head"><FiClock /> Real‑Time Activity Feed</div>
            <div className="list">
              {recentActivity.length ? recentActivity.map(activity => (
                <div key={activity.id} className="item">
                  <div className="icon">{activity.icon}</div>
                  <div className="content">
                    <div className="title">{activity.text}</div>
                    <div className="time">{activity.time}</div>
                  </div>
                </div>
              )) : (
                <div style={{ padding: '1rem', textAlign: 'center', color: 'var(--ink-4)' }}>
                  <FiActivity size={24} style={{ opacity: 0.5, marginBottom: '0.5rem' }} />
                  <div>No recent activity</div>
                </div>
              )}
            </div>
          </InfoCard>
        </InfoGrid>
      </MaxWidth>

      {/* Edit User Modal (only edit, no create) */}
      <AnimatePresence>
        {showModal && editingUser && (
          <ModalOverlay onClick={closeModal}>
            <ModalContainer
              initial={{ opacity: 0, y: 30, scale: 0.96 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 30, scale: 0.96 }}
              onClick={(e) => e.stopPropagation()}
            >
              <div className="head">
                <h3>Edit Personnel Record</h3>
                <button onClick={closeModal}>✕</button>
              </div>
              <form onSubmit={handleSubmit}>
                <div className="body">
                  <FormGroup>
                    <Label>Full Name</Label>
                    <Input name="name" value={formData.name} onChange={handleInputChange} placeholder="Enter full name" required />
                  </FormGroup>
                  <FormGroup>
                    <Label>Email Address</Label>
                    <Input type="email" name="email" value={formData.email} onChange={handleInputChange} placeholder="operator@eyepulse.com" required />
                  </FormGroup>
                  <FormGroup>
                    <Label>New Password (optional)</Label>
                    <Input type="password" name="password" value={formData.password} onChange={handleInputChange} placeholder="Leave blank to keep current" />
                  </FormGroup>
                  <FormGroup>
                    <Label>Security Clearance</Label>
                    <Select name="role" value={formData.role} onChange={handleInputChange}>
                      <option value="user">Standard Operator</option>
                      <option value="admin">Command Administrator</option>
                    </Select>
                  </FormGroup>
                </div>
                <div className="footer">
                  <button type="button" onClick={closeModal} style={{ background: 'var(--cream-3)', color: 'var(--ink-3)' }}>Cancel</button>
                  <button type="submit" style={{ background: 'var(--gold)', color: 'white' }}>Update Record</button>
                </div>
              </form>
            </ModalContainer>
          </ModalOverlay>
        )}
      </AnimatePresence>

      {/* Delete Confirmation Modal */}
      <AnimatePresence>
        {showDeleteConfirm && userToDelete && (
          <ModalOverlay onClick={() => setShowDeleteConfirm(false)}>
            <ModalContainer
              initial={{ opacity: 0, y: 30, scale: 0.96 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 30, scale: 0.96 }}
              onClick={(e) => e.stopPropagation()}
              style={{ maxWidth: '400px' }}
            >
              <div className="head">
                <h3>Confirm Deletion</h3>
                <button onClick={() => setShowDeleteConfirm(false)}>✕</button>
              </div>
              <div className="body">
                <p>Are you sure you want to permanently delete <strong>{userToDelete.name}</strong>? This action cannot be undone.</p>
              </div>
              <div className="footer">
                <button type="button" onClick={() => setShowDeleteConfirm(false)} style={{ background: 'var(--cream-3)', color: 'var(--ink-3)' }}>Cancel</button>
                <button type="button" onClick={handleDeleteUser} style={{ background: '#ef4444', color: 'white' }}>Delete</button>
              </div>
            </ModalContainer>
          </ModalOverlay>
        )}
      </AnimatePresence>

      {/* Camera Live View Modal */}
      <AnimatePresence>
        {showViewCameraModal && selectedCamera && (
          <ModalOverlay onClick={() => { setShowViewCameraModal(false); if (viewStream) viewStream.getTracks().forEach(t => t.stop()); setViewStream(null); }}>
            <ViewModal
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              onClick={(e) => e.stopPropagation()}
            >
              <div className="head">
                <h3>{selectedCamera.name} • Live Feed</h3>
                <button onClick={() => { setShowViewCameraModal(false); if (viewStream) viewStream.getTracks().forEach(t => t.stop()); setViewStream(null); }}>
                  <FiX size={18} />
                </button>
              </div>
              <div className="video-container">
                {(selectedCamera.type === 'webcam' || selectedCamera.url === 'webcam://live') ? (
                  <video ref={viewVideoRef} autoPlay playsInline muted style={{ width: '100%', borderRadius: '0.8rem' }} />
                ) : (
                  <video ref={viewVideoRef} controls style={{ width: '100%', borderRadius: '0.8rem' }} />
                )}
              </div>
              <div style={{ padding: '0.8rem 1.2rem 1.2rem', fontSize: '0.65rem', color: 'var(--ink-4)', textAlign: 'center' }}>
                Encrypted stream • {selectedCamera.location || 'No location data'}
              </div>
            </ViewModal>
          </ModalOverlay>
        )}
      </AnimatePresence>
    </>
  );
};

export default withAuth(AdminDashboard, ["admin"]);