// AdminDashboard.jsx - Professional Refinement (keeping YOUR design)
// Only MINOR changes to elevate the existing aesthetic

import React, { useState, useEffect, useCallback } from 'react';
import styled, { keyframes, css } from 'styled-components';
import { motion, AnimatePresence } from 'framer-motion';
import { useNavigate } from 'react-router-dom';
import withAuth from '../utils/withauth';
import useAuthAxios from '../utils/axiostoken';
import {
  LineChart, Line, AreaChart, Area, BarChart, Bar, PieChart, Pie, Cell,
  XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer
} from 'recharts';
import { 
  FiUsers, FiUserCheck, FiUserX, FiShield, FiActivity, 
  FiTrendingUp, FiClock, FiVideo, FiEye, FiBell,
  FiSearch, FiPlus, FiEdit2, FiTrash2, FiUserPlus, FiChevronRight,
  FiBarChart2, FiPieChart, FiArrowUp, FiArrowDown,
  FiLock, FiRefreshCw, FiSettings, FiLogOut, FiGrid, FiList,
  FiMoreVertical, FiDownload, FiFilter, FiCalendar
} from 'react-icons/fi';
import { FaShieldAlt, FaCamera, FaChartLine, FaCrown, FaUserShield } from 'react-icons/fa';
import logoImage from "./logo_eyepulse (1).png";

// ======================
// REFINED ANIMATIONS - More subtle, less "cute"
// ======================
const fadeInUp = keyframes`
  from { opacity: 0; transform: translateY(20px); }
  to { opacity: 1; transform: translateY(0); }
`;

const fadeInLeft = keyframes`
  from { opacity: 0; transform: translateX(-20px); }
  to { opacity: 1; transform: translateX(0); }
`;

const fadeInRight = keyframes`
  from { opacity: 0; transform: translateX(20px); }
  to { opacity: 1; transform: translateX(0); }
`;

const slideIn = keyframes`
  from { opacity: 0; transform: translateY(15px); }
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

// REMOVED: floatSlow, rotateSlow, borderGlow - these made it feel "cute"

// ======================
// NAVIGATION BAR STYLES - EXACTLY FROM VIDEOPROCESSINGPAGE
// ======================

const NavBar = styled.nav`
  position: fixed;
  top: 0;
  left: 0;
  right: 0;
  z-index: 1000;
  padding: 0.8rem 3rem;
  background: ${props => props.$scrolled ? 'rgba(46, 36, 31, 0.92)' : 'rgba(46, 36, 31, 0.8)'};
  backdrop-filter: blur(${props => props.$scrolled ? '16px' : '10px'});
  transition: all 0.4s cubic-bezier(0.2, 0.9, 0.4, 1.1);
  border-bottom: 1px solid rgba(199, 168, 123, 0.2);
 
  @media (max-width: 768px) {
    padding: 0.8rem 1.5rem;
  }
`;

const NavContent = styled.div`
  max-width: 1600px;
  margin: 0 auto;
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 2rem;
  flex-wrap: wrap;
`;

const Logo = styled.div`
  display: flex;
  align-items: center;
  gap: 12px;
 
  img {
    height: 38px;
    width: auto;
  }
 
  span {
    font-size: 1.3rem;
    font-weight: 500;
    background: linear-gradient(135deg, #F7EFE2 0%, #E8DBC8 100%);
    -webkit-background-clip: text;
    background-clip: text;
    color: transparent;
    letter-spacing: 0.5px;
  }
`;

const NavLinks = styled.div`
  display: flex;
  gap: 2rem;
  align-items: center;
 
  @media (max-width: 768px) {
    display: none;
  }
`;

const NavLink = styled.a`
  color: #EFE8DF;
  text-decoration: none;
  font-size: 0.9rem;
  font-weight: 500;
  transition: all 0.3s ease;
  cursor: pointer;
  position: relative;
  letter-spacing: 0.3px;
 
  &::after {
    content: '';
    position: absolute;
    bottom: -4px;
    left: 0;
    width: 0;
    height: 2px;
    background: linear-gradient(90deg, #E8DBC8, #F5EAD8);
    transition: width 0.3s ease;
  }
 
  &:hover {
    color: #FDF7F0;
   
    &::after {
      width: 100%;
    }
  }
`;

// ======================
// REFINED STYLED COMPONENTS - Same structure, just polished
// ======================

const PageContainer = styled.div`
  min-height: 100vh;
  background: linear-gradient(135deg, #F8F6F3 0%, #F2EFEA 100%);
  font-family: 'Inter', 'Plus Jakarta Sans', -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif;
  position: relative;
  
  &::before {
    content: '';
    position: fixed;
    top: 0;
    left: 0;
    right: 0;
    bottom: 0;
    background-image: 
      radial-gradient(circle at 20% 30%, rgba(199, 168, 123, 0.03) 1px, transparent 1px),
      radial-gradient(circle at 80% 70%, rgba(199, 168, 123, 0.03) 1px, transparent 1px);
    background-size: 50px 50px;
    pointer-events: none;
  }
`;

const TopBar = styled.div`
  position: fixed;
  top: 0;
  left: 0;
  right: 0;
  height: 3px;
  background: linear-gradient(90deg, #C7A87B, #E8DBC8, #D9C6B0, #C7A87B);
  background-size: 200% 100%;
  animation: ${shimmerGold} 3s linear infinite;
  z-index: 1001;
`;

const MainWrapper = styled.div`
  padding-top: 90px;
  max-width: 1600px;
  margin: 0 auto;
  padding: 2rem;
  position: relative;
  z-index: 1;
  
  @media (max-width: 768px) {
    padding: 1.25rem;
  }
`;

// Hero Slider - Keeping yours, just refined shadow
const HeroSlider = styled.div`
  position: relative;
  margin-bottom: 2rem;
  border-radius: 1rem;
  overflow: hidden;
  height: 300px;
  box-shadow: 0 8px 30px rgba(0, 0, 0, 0.06);
  animation: ${fadeInUp} 0.5s ease;
`;

const SlideContainer = styled.div`
  position: relative;
  width: 100%;
  height: 100%;
`;

const SlideImage = styled.div`
  position: absolute;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
  background-image: url('https://images.unsplash.com/photo-1557597774-9d273605dfa9?w=1600');
  background-size: cover;
  background-position: center;
  transition: transform 8s ease;
  
  ${SlideContainer}:hover & {
    transform: scale(1.03);
  }
`;

const SlideOverlay = styled.div`
  position: absolute;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
  background: linear-gradient(135deg, 
    rgba(46, 36, 31, 0.4) 0%, 
    rgba(46, 36, 31, 0.2) 100%);
`;

const SlideContent = styled.div`
  position: relative;
  z-index: 2;
  height: 100%;
  display: flex;
  flex-direction: column;
  justify-content: center;
  padding: 0 3rem;
  
  @media (max-width: 768px) {
    padding: 0 1.5rem;
  }
`;

const SlideTitle = styled.h2`
  font-size: 2rem;
  font-weight: 600;
  margin-bottom: 0.5rem;
  letter-spacing: -0.5px;
  color: #FFFFFF;
  
  @media (max-width: 768px) {
    font-size: 1.3rem;
  }
`;

const SlideSubtitle = styled.p`
  font-size: 0.9rem;
  max-width: 500px;
  line-height: 1.5;
  color: rgba(255, 255, 255, 0.9);
`;

const SlideMetric = styled.div`
  position: absolute;
  bottom: 1.5rem;
  right: 2rem;
  text-align: right;
  background: rgba(255, 255, 255, 0.95);
  backdrop-filter: blur(8px);
  padding: 0.6rem 1.2rem;
  border-radius: 0.75rem;
  border-left: 3px solid #C7A87B;
  box-shadow: 0 2px 10px rgba(0, 0, 0, 0.05);
  
  .big-number {
    font-size: 1.6rem;
    font-weight: 700;
    color: #C7A87B;
    line-height: 1;
  }
  
  .label {
    font-size: 0.6rem;
    text-transform: uppercase;
    letter-spacing: 1px;
    color: #8B7355;
  }
`;

const SliderDots = styled.div`
  position: absolute;
  bottom: 1rem;
  left: 50%;
  transform: translateX(-50%);
  display: flex;
  gap: 0.6rem;
  z-index: 3;
`;

const Dot = styled.button`
  width: 8px;
  height: 8px;
  border-radius: 50%;
  background: ${props => props.$active ? '#C7A87B' : 'rgba(255,255,255,0.5)'};
  border: none;
  cursor: pointer;
  transition: all 0.2s ease;
  
  &:hover {
    transform: scale(1.2);
    background: #C7A87B;
  }
`;

// Header Card - Refined, less glassy
const HeaderCard = styled.div`
  background: #FFFFFF;
  border-radius: 1rem;
  padding: 1rem 2rem;
  margin-bottom: 2rem;
  display: flex;
  justify-content: space-between;
  align-items: center;
  flex-wrap: wrap;
  gap: 1rem;
  box-shadow: 0 2px 12px rgba(0, 0, 0, 0.03);
  border: 1px solid rgba(199, 168, 123, 0.12);
  animation: ${fadeInUp} 0.5s ease;
`;

const LogoSection = styled.div`
  display: flex;
  align-items: center;
  gap: 1rem;
`;

const LogoImg = styled.div`
  display: flex;
  align-items: center;
  justify-content: center;
  
  img {
    height: 42px;
    width: auto;
    object-fit: contain;
  }
  
  @media (max-width: 768px) {
    img {
      height: 36px;
    }
  }
`;

const TitleSection = styled.div`
  h1 {
    font-size: 1.2rem;
    font-weight: 600;
    color: #2D2D2D;
    margin: 0;
    letter-spacing: -0.3px;
  }
  p {
    font-size: 0.65rem;
    color: #C7A87B;
    margin: 0.2rem 0 0;
    letter-spacing: 0.5px;
    font-weight: 500;
  }
`;

const AdminInfo = styled.div`
  display: flex;
  align-items: center;
  gap: 0.75rem;
  background: rgba(199, 168, 123, 0.06);
  padding: 0.4rem 1rem;
  border-radius: 2rem;
  border: 1px solid rgba(199, 168, 123, 0.12);
  
  svg {
    color: #C7A87B;
    font-size: 0.85rem;
  }
  
  span {
    font-size: 0.75rem;
    font-weight: 500;
    color: #5E4B38;
  }
  
  .status-dot {
    width: 7px;
    height: 7px;
    border-radius: 50%;
    background: #22c55e;
    animation: ${glowPulse} 1.5s infinite;
  }
`;

// Stats Grid - Refined, removed the scale animation
const StatsGrid = styled.div`
  display: grid;
  grid-template-columns: repeat(4, 1fr);
  gap: 1.5rem;
  margin-bottom: 2rem;
  
  @media (max-width: 1024px) {
    grid-template-columns: repeat(2, 1fr);
  }
  
  @media (max-width: 640px) {
    grid-template-columns: 1fr;
  }
`;

const StatCard = styled.div`
  background: #FFFFFF;
  border-radius: 1rem;
  padding: 1.25rem;
  border: 1px solid rgba(199, 168, 123, 0.1);
  transition: all 0.25s ease;
  animation: ${slideIn} 0.4s ease;
  animation-fill-mode: both;
  
  &:nth-child(1) { animation-delay: 0s; }
  &:nth-child(2) { animation-delay: 0.05s; }
  &:nth-child(3) { animation-delay: 0.1s; }
  &:nth-child(4) { animation-delay: 0.15s; }
  
  &:hover {
    transform: translateY(-2px);
    box-shadow: 0 8px 20px rgba(0, 0, 0, 0.04);
    border-color: rgba(199, 168, 123, 0.2);
  }
`;

const StatIconWrapper = styled.div`
  width: 44px;
  height: 44px;
  background: linear-gradient(135deg, #E8DBC8, #D9C6B0);
  border-radius: 0.75rem;
  display: flex;
  align-items: center;
  justify-content: center;
  margin-bottom: 0.75rem;
  
  svg {
    font-size: 1.3rem;
    color: #5E4B38;
  }
`;

const StatNumber = styled.div`
  font-size: 1.8rem;
  font-weight: 700;
  color: #2D2D2D;
  margin-bottom: 0.2rem;
  letter-spacing: -0.5px;
`;

const StatLabel = styled.div`
  font-size: 0.7rem;
  text-transform: uppercase;
  letter-spacing: 0.5px;
  color: #8B8B8B;
  font-weight: 500;
`;

const StatTrend = styled.div`
  font-size: 0.7rem;
  margin-top: 0.5rem;
  color: ${props => props.$positive ? '#10b981' : '#ef4444'};
  display: flex;
  align-items: center;
  gap: 0.25rem;
  padding-top: 0.5rem;
  border-top: 1px solid rgba(199, 168, 123, 0.08);
`;

// Charts Grid - Refined borders
const ChartsGrid = styled.div`
  display: grid;
  grid-template-columns: repeat(2, 1fr);
  gap: 1.5rem;
  margin-bottom: 2rem;
  
  @media (max-width: 1024px) {
    grid-template-columns: 1fr;
  }
`;

const ChartCard = styled.div`
  background: #FFFFFF;
  border-radius: 1rem;
  border: 1px solid rgba(199, 168, 123, 0.1);
  overflow: hidden;
  transition: all 0.25s ease;
  animation: ${fadeInUp} 0.5s ease;
  
  &:hover {
    box-shadow: 0 6px 16px rgba(0, 0, 0, 0.04);
    border-color: rgba(199, 168, 123, 0.18);
  }
`;

const ChartHeader = styled.div`
  padding: 1rem 1.25rem;
  border-bottom: 1px solid rgba(199, 168, 123, 0.08);
  display: flex;
  justify-content: space-between;
  align-items: center;
  background: #FEFCF9;
  
  h3 {
    font-size: 0.8rem;
    font-weight: 600;
    color: #2D2D2D;
    display: flex;
    align-items: center;
    gap: 0.5rem;
    
    svg {
      color: #C7A87B;
      font-size: 0.9rem;
    }
  }
  
  .refresh-btn {
    background: transparent;
    border: none;
    color: #B8B8B8;
    cursor: pointer;
    padding: 0.25rem;
    border-radius: 0.25rem;
    transition: all 0.2s ease;
    
    &:hover {
      color: #C7A87B;
      background: rgba(199, 168, 123, 0.08);
    }
  }
  
  .date-range {
    font-size: 0.65rem;
    color: #C7A87B;
    background: rgba(199, 168, 123, 0.08);
    padding: 0.2rem 0.6rem;
    border-radius: 1rem;
  }
`;

const ChartContainer = styled.div`
  padding: 1rem;
  height: 260px;
`;

// Two Column Layout
const TwoColumnLayout = styled.div`
  display: grid;
  grid-template-columns: 1fr 360px;
  gap: 1.5rem;
  
  @media (max-width: 1024px) {
    grid-template-columns: 1fr;
  }
`;

// User Management - Refined table
const UserManagementCard = styled.div`
  background: #FFFFFF;
  border-radius: 1rem;
  border: 1px solid rgba(199, 168, 123, 0.1);
  overflow: hidden;
  animation: ${fadeInRight} 0.5s ease;
`;

const CardHeader = styled.div`
  padding: 1rem 1.25rem;
  border-bottom: 1px solid rgba(199, 168, 123, 0.08);
  display: flex;
  justify-content: space-between;
  align-items: center;
  flex-wrap: wrap;
  gap: 1rem;
  background: #FEFCF9;
  
  h2 {
    font-size: 0.85rem;
    font-weight: 600;
    color: #2D2D2D;
    display: flex;
    align-items: center;
    gap: 0.5rem;
    
    svg {
      color: #C7A87B;
      font-size: 1rem;
    }
  }
`;

const AddButton = styled.button`
  background: linear-gradient(135deg, #C7A87B, #b89a6e);
  border: none;
  padding: 0.45rem 1.2rem;
  border-radius: 2rem;
  font-weight: 600;
  font-size: 0.75rem;
  color: white;
  cursor: pointer;
  display: flex;
  align-items: center;
  gap: 0.5rem;
  transition: all 0.2s ease;
  box-shadow: 0 1px 4px rgba(199, 168, 123, 0.2);
  
  &:hover {
    transform: translateY(-1px);
    box-shadow: 0 4px 12px rgba(199, 168, 123, 0.25);
  }
`;

const SearchBar = styled.div`
  padding: 1rem 1.25rem;
  border-bottom: 1px solid rgba(199, 168, 123, 0.06);
  position: relative;
  
  svg {
    position: absolute;
    left: 2rem;
    top: 50%;
    transform: translateY(-50%);
    color: #C7A87B;
    font-size: 0.85rem;
    opacity: 0.6;
  }
  
  input {
    width: 100%;
    padding: 0.6rem 1rem 0.6rem 2.25rem;
    border: 1px solid rgba(199, 168, 123, 0.15);
    border-radius: 0.75rem;
    font-size: 0.8rem;
    background: #FFFFFF;
    transition: all 0.2s ease;
    
    &:focus {
      outline: none;
      border-color: #C7A87B;
      box-shadow: 0 0 0 2px rgba(199, 168, 123, 0.08);
    }
    
    &::placeholder {
      color: #C8C8C8;
    }
  }
`;

const UserTable = styled.table`
  width: 100%;
  border-collapse: collapse;
`;

const Th = styled.th`
  text-align: left;
  padding: 0.75rem 1rem;
  background: #FEFCF9;
  color: #8B8B8B;
  font-size: 0.65rem;
  font-weight: 600;
  text-transform: uppercase;
  letter-spacing: 0.5px;
  border-bottom: 1px solid rgba(199, 168, 123, 0.08);
`;

const Td = styled.td`
  padding: 0.75rem 1rem;
  color: #4A4A4A;
  font-size: 0.8rem;
  border-bottom: 1px solid rgba(199, 168, 123, 0.04);
  vertical-align: middle;
  
  tr:hover & {
    background: rgba(199, 168, 123, 0.02);
  }
`;

const UserAvatar = styled.div`
  width: 34px;
  height: 34px;
  background: linear-gradient(135deg, #E8DBC8, #D9C6B0);
  border-radius: 0.75rem;
  display: flex;
  align-items: center;
  justify-content: center;
  font-weight: 600;
  color: #5E4B38;
  font-size: 0.8rem;
`;

const UserInfo = styled.div`
  display: flex;
  align-items: center;
  gap: 0.75rem;
`;

const RoleBadge = styled.span`
  display: inline-block;
  padding: 0.2rem 0.6rem;
  border-radius: 2rem;
  font-size: 0.65rem;
  font-weight: 600;
  background: ${props => props.$admin ? '#E8DBC8' : '#F5F2ED'};
  color: ${props => props.$admin ? '#5E4B38' : '#8B8B8B'};
`;

const StatusBadge = styled.span`
  display: inline-flex;
  align-items: center;
  gap: 0.35rem;
  padding: 0.2rem 0.6rem;
  border-radius: 2rem;
  font-size: 0.65rem;
  font-weight: 600;
  background: ${props => props.$active ? '#e8f5e9' : '#f5f5f5'};
  color: ${props => props.$active ? '#22c55e' : '#999'};
  
  .dot {
    width: 5px;
    height: 5px;
    border-radius: 50%;
    background: currentColor;
  }
`;

const ActionGroup = styled.div`
  display: flex;
  gap: 0.3rem;
  flex-wrap: wrap;
`;

const ActionBtn = styled.button`
  background: rgba(199, 168, 123, 0.06);
  border: none;
  padding: 0.35rem 0.55rem;
  border-radius: 0.5rem;
  cursor: pointer;
  color: ${props => props.$danger ? '#ef4444' : '#B8B8B8'};
  transition: all 0.2s ease;
  
  &:hover {
    background: ${props => props.$danger ? '#fee2e2' : 'rgba(199, 168, 123, 0.15)'};
    color: ${props => props.$danger ? '#dc2626' : '#C7A87B'};
  }
`;

// Sidebar Components
const Sidebar = styled.div`
  display: flex;
  flex-direction: column;
  gap: 1.5rem;
  animation: ${fadeInLeft} 0.5s ease;
`;

const CameraSection = styled.div`
  background: #FFFFFF;
  border-radius: 1rem;
  border: 1px solid rgba(199, 168, 123, 0.1);
  overflow: hidden;
`;

const CameraItem = styled.div`
  padding: 0.8rem 1rem;
  display: flex;
  align-items: center;
  gap: 0.75rem;
  border-bottom: 1px solid rgba(199, 168, 123, 0.06);
  transition: all 0.2s ease;
  cursor: pointer;
  position: relative;
  
  &::before {
    content: '';
    position: absolute;
    left: 0;
    top: 0;
    bottom: 0;
    width: 2px;
    background: ${props => props.$active ? '#22c55e' : 'transparent'};
  }
  
  &:hover {
    background: rgba(199, 168, 123, 0.02);
    transform: translateX(2px);
  }
  
  .camera-icon {
    width: 32px;
    height: 32px;
    background: rgba(199, 168, 123, 0.08);
    border-radius: 0.6rem;
    display: flex;
    align-items: center;
    justify-content: center;
    
    svg {
      font-size: 0.9rem;
      color: ${props => props.$active ? '#22c55e' : '#B8B8B8'};
    }
  }
  
  .camera-info {
    flex: 1;
    
    strong {
      display: block;
      font-size: 0.8rem;
      color: #2D2D2D;
      font-weight: 600;
    }
    
    span {
      font-size: 0.6rem;
      color: #B8B8B8;
    }
  }
`;

const CameraPlaceholder = styled.div`
  background: rgba(199, 168, 123, 0.03);
  border-radius: 0.75rem;
  margin: 1rem;
  padding: 1rem;
  text-align: center;
  border: 1px dashed rgba(199, 168, 123, 0.25);
  cursor: pointer;
  transition: all 0.2s ease;
  
  svg {
    font-size: 1.4rem;
    color: #C7A87B;
    margin-bottom: 0.5rem;
    opacity: 0.5;
  }
  
  p {
    font-size: 0.7rem;
    color: #B8B8B8;
    margin: 0;
  }
  
  &:hover {
    background: rgba(199, 168, 123, 0.06);
    border-color: rgba(199, 168, 123, 0.4);
    
    svg {
      opacity: 0.8;
    }
  }
`;

const ActivityLog = styled.div`
  background: #FFFFFF;
  border-radius: 1rem;
  border: 1px solid rgba(199, 168, 123, 0.1);
  overflow: hidden;
`;

const ActivityItem = styled.div`
  padding: 0.75rem 1rem;
  display: flex;
  align-items: center;
  gap: 0.75rem;
  border-bottom: 1px solid rgba(199, 168, 123, 0.06);
  transition: all 0.2s ease;
  
  &:hover {
    background: rgba(199, 168, 123, 0.02);
  }
  
  .activity-icon {
    width: 30px;
    height: 30px;
    background: rgba(199, 168, 123, 0.08);
    border-radius: 0.5rem;
    display: flex;
    align-items: center;
    justify-content: center;
    
    svg {
      font-size: 0.8rem;
      color: #C7A87B;
    }
  }
`;

const ActivityText = styled.div`
  flex: 1;
  
  .action {
    font-size: 0.75rem;
    color: #4A4A4A;
    font-weight: 500;
  }
  
  .time {
    font-size: 0.6rem;
    color: #B8B8B8;
    margin-top: 0.2rem;
  }
`;

// Modal - Refined
const ModalOverlay = styled.div`
  position: fixed;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
  background: rgba(0, 0, 0, 0.6);
  backdrop-filter: blur(4px);
  display: flex;
  align-items: center;
  justify-content: center;
  z-index: 2000;
  animation: ${fadeInUp} 0.2s ease;
`;

const ModalContainer = styled.div`
  background: #FFFFFF;
  border-radius: 1rem;
  width: 90%;
  max-width: 500px;
  max-height: 90vh;
  overflow-y: auto;
  position: relative;
  box-shadow: 0 20px 40px rgba(0, 0, 0, 0.15);
  border: 1px solid rgba(199, 168, 123, 0.2);
`;

const ModalHeader = styled.div`
  padding: 1.2rem 1.5rem;
  border-bottom: 1px solid rgba(199, 168, 123, 0.1);
  display: flex;
  justify-content: space-between;
  align-items: center;
  
  h3 {
    font-size: 1rem;
    color: #2D2D2D;
    margin: 0;
    font-weight: 600;
  }
  
  button {
    background: transparent;
    border: none;
    font-size: 1.2rem;
    cursor: pointer;
    color: #B8B8B8;
    transition: all 0.2s ease;
    
    &:hover {
      color: #ef4444;
    }
  }
`;

const ModalBody = styled.div`
  padding: 1.5rem;
`;

const FormGroup = styled.div`
  margin-bottom: 1rem;
`;

const Label = styled.label`
  display: block;
  font-size: 0.7rem;
  font-weight: 600;
  text-transform: uppercase;
  color: #C7A87B;
  margin-bottom: 0.35rem;
  letter-spacing: 0.5px;
`;

const Input = styled.input`
  width: 100%;
  padding: 0.7rem 1rem;
  border: 1.5px solid #EFE8DF;
  border-radius: 0.75rem;
  font-size: 0.85rem;
  transition: all 0.2s ease;
  
  &:focus {
    outline: none;
    border-color: #C7A87B;
    box-shadow: 0 0 0 2px rgba(199, 168, 123, 0.08);
  }
`;

const Select = styled.select`
  width: 100%;
  padding: 0.7rem 1rem;
  border: 1.5px solid #EFE8DF;
  border-radius: 0.75rem;
  font-size: 0.85rem;
  background: white;
  
  &:focus {
    outline: none;
    border-color: #C7A87B;
  }
`;

const ModalFooter = styled.div`
  padding: 1rem 1.5rem 1.5rem;
  display: flex;
  gap: 1rem;
  
  button {
    flex: 1;
    padding: 0.7rem;
    border-radius: 0.75rem;
    font-weight: 600;
    cursor: pointer;
    transition: all 0.2s ease;
  }
`;

const SubmitBtn = styled.button`
  background: linear-gradient(135deg, #C7A87B, #b89a6e);
  border: none;
  color: white;
  
  &:hover {
    transform: translateY(-1px);
    box-shadow: 0 4px 12px rgba(199, 168, 123, 0.25);
  }
`;

const CancelBtn = styled.button`
  background: #F5F2ED;
  border: 1px solid #EFE8DF;
  color: #8B8B8B;
  
  &:hover {
    background: #EDE7DF;
  }
`;

const EmptyState = styled.tr`
  td {
    text-align: center;
    padding: 2.5rem;
    color: #B8B8B8;
    
    svg {
      font-size: 2rem;
      margin-bottom: 0.5rem;
      opacity: 0.4;
    }
    
    div {
      margin-top: 0.5rem;
      font-size: 0.8rem;
    }
  }
`;

// Custom Tooltip
const CustomTooltip = ({ active, payload, label }) => {
  if (active && payload && payload.length) {
    return (
      <div style={{
        background: '#FFFFFF',
        border: '1px solid rgba(199, 168, 123, 0.2)',
        borderRadius: '8px',
        padding: '8px 16px',
        boxShadow: '0 4px 12px rgba(0,0,0,0.06)'
      }}>
        <p style={{ color: '#C7A87B', margin: 0, fontSize: '10px', fontWeight: 600 }}>{label}</p>
        <p style={{ color: '#2D2D2D', margin: '6px 0 0', fontSize: '18px', fontWeight: 700 }}>
          {payload[0].value}
        </p>
      </div>
    );
  }
  return null;
};

// ======================
// MAIN COMPONENT - EXACTLY THE SAME AS YOURS
// ======================
const AdminDashboard = () => {
  const navigate = useNavigate();
  const [scrolled, setScrolled] = useState(false);
  const [users, setUsers] = useState([]);
  const [filteredUsers, setFilteredUsers] = useState([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [showModal, setShowModal] = useState(false);
  const [editingUser, setEditingUser] = useState(null);
  const [formData, setFormData] = useState({ name: '', email: '', password: '', role: 'user' });
  const [activities, setActivities] = useState([]);
  const [stats, setStats] = useState({ total: 0, active: 0, admins: 0, blocked: 0, growthRate: 12 });
  const [currentSlide, setCurrentSlide] = useState(0);
  const [isLoading, setIsLoading] = useState(false);
  const axiosInstance = useAuthAxios();

  // Chart data states - using fallback data initially
  const [userGrowthData, setUserGrowthData] = useState([
    { day: 'Mon', users: 124 },
    { day: 'Tue', users: 138 },
    { day: 'Wed', users: 142 },
    { day: 'Thu', users: 156 },
    { day: 'Fri', users: 168 },
    { day: 'Sat', users: 175 },
    { day: 'Sun', users: 182 },
  ]);
  
  const [activityTypeData, setActivityTypeData] = useState([
    { type: 'Logins', count: 284 },
    { type: 'Uploads', count: 156 },
    { type: 'Analyses', count: 189 },
    { type: 'Alerts', count: 67 },
  ]);
  
  const [weeklyActiveData, setWeeklyActiveData] = useState([
    { day: 'Mon', active: 48 },
    { day: 'Tue', active: 52 },
    { day: 'Wed', active: 61 },
    { day: 'Thu', active: 58 },
    { day: 'Fri', active: 67 },
    { day: 'Sat', active: 44 },
    { day: 'Sun', active: 39 },
  ]);
  
  const [roleDistribution, setRoleDistribution] = useState([
    { name: 'Administrators', value: 2, color: '#C7A87B' },
    { name: 'Users', value: 48, color: '#E8DBC8' }
  ]);

  const [cameras] = useState([
    { id: 1, name: 'Main Entrance', location: 'Front Door', status: 'online' },
    { id: 2, name: 'Executive Wing', location: 'East Corridor', status: 'online' },
    { id: 3, name: 'Server Room', location: 'Data Center', status: 'offline' },
    { id: 4, name: 'Loading Dock', location: 'North Exit', status: 'online' },
    { id: 5, name: 'Parking Structure', location: 'Level B2', status: 'online' },
  ]);

  const sliderContent = [
    {
      title: "AI-Powered Surveillance Intelligence",
      subtitle: "Real-time anomaly detection with 99.7% accuracy. Your security, enhanced by artificial intelligence.",
      metric: "99.7%",
      metricLabel: "Detection Accuracy"
    },
    {
      title: "Enterprise Security Command Center",
      subtitle: "Centralized control over your entire surveillance network. Monitor, analyze, and respond instantly.",
      metric: "24/7",
      metricLabel: "Active Monitoring"
    },
    {
      title: "Advanced Threat Detection",
      subtitle: "Proactive security alerts and detailed analytics. Stay ahead of potential threats.",
      metric: "< 2s",
      metricLabel: "Alert Response"
    }
  ];

  // Handle scroll for navbar
  useEffect(() => {
    const handleScroll = () => setScrolled(window.scrollY > 50);
    window.addEventListener('scroll', handleScroll);
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  // Generate fallback data from users
  const generateFallbackDataFromUsers = useCallback((usersList) => {
    const days = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
    const baseUsers = Math.max(usersList.length, 80);
    const growth = days.map((day, i) => ({
      day,
      users: Math.max(50, baseUsers - 30 + (i * 10) + Math.floor(Math.random() * 15))
    }));
    setUserGrowthData(growth);

    setActivityTypeData([
      { type: 'Logins', count: Math.max(120, Math.floor(usersList.length * 2.5)) },
      { type: 'Uploads', count: Math.max(45, Math.floor(usersList.length * 1.2)) },
      { type: 'Analyses', count: Math.max(78, Math.floor(usersList.length * 1.5)) },
      { type: 'Alerts', count: Math.max(23, Math.floor(usersList.length * 0.4)) },
    ]);

    setWeeklyActiveData([
      { day: 'Mon', active: Math.max(35, Math.floor(usersList.length * 0.4)) },
      { day: 'Tue', active: Math.max(38, Math.floor(usersList.length * 0.45)) },
      { day: 'Wed', active: Math.max(42, Math.floor(usersList.length * 0.5)) },
      { day: 'Thu', active: Math.max(40, Math.floor(usersList.length * 0.48)) },
      { day: 'Fri', active: Math.max(45, Math.floor(usersList.length * 0.52)) },
      { day: 'Sat', active: Math.max(28, Math.floor(usersList.length * 0.35)) },
      { day: 'Sun', active: Math.max(22, Math.floor(usersList.length * 0.3)) },
    ]);

    const adminCount = usersList.filter(u => u.role === 'admin').length || 2;
    setRoleDistribution([
      { name: 'Administrators', value: adminCount, color: '#C7A87B' },
      { name: 'Users', value: Math.max(usersList.length - adminCount, 48), color: '#E8DBC8' }
    ]);
  }, []);

  // Fetch analytics from backend
  const fetchAnalytics = useCallback(async () => {
    setIsLoading(true);
    try {
      const statsRes = await axiosInstance.get('http://localhost:5001/api/users/admin/user-stats');
      if (statsRes.data) {
        setStats({
          total: statsRes.data.total,
          active: statsRes.data.active,
          admins: statsRes.data.admins,
          blocked: statsRes.data.blocked,
          growthRate: statsRes.data.growthRate || 12
        });
      }

      const analyticsRes = await axiosInstance.get('http://localhost:5001/api/users/admin/stats');
      if (analyticsRes.data) {
        if (analyticsRes.data.userGrowth?.length) setUserGrowthData(analyticsRes.data.userGrowth);
        if (analyticsRes.data.roleDistribution?.length) setRoleDistribution(analyticsRes.data.roleDistribution);
        if (analyticsRes.data.weeklyActive?.length) setWeeklyActiveData(analyticsRes.data.weeklyActive);
        if (analyticsRes.data.activityMetrics?.length) setActivityTypeData(analyticsRes.data.activityMetrics);
      }
    } catch (err) {
      console.log('Backend not available, using fallback data');
      if (users.length > 0) {
        generateFallbackDataFromUsers(users);
      }
    } finally {
      setIsLoading(false);
    }
  }, [axiosInstance, users, generateFallbackDataFromUsers]);

  useEffect(() => {
    fetchUsers();
    
    const interval = setInterval(() => {
      setCurrentSlide(prev => (prev + 1) % sliderContent.length);
    }, 6000);
    return () => clearInterval(interval);
  }, []);

  useEffect(() => {
    const filtered = users.filter(user =>
      user.name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      user.email?.toLowerCase().includes(searchTerm.toLowerCase())
    );
    setFilteredUsers(filtered);
  }, [searchTerm, users]);

  useEffect(() => {
    if (users.length > 0) {
      fetchAnalytics();
      const activeCount = users.filter(u => u.isActive && !u.isBlocked).length;
      const adminCount = users.filter(u => u.role === 'admin').length;
      const blockedCount = users.filter(u => u.isBlocked).length;
      setStats(prev => ({
        ...prev,
        total: users.length,
        active: activeCount,
        admins: adminCount,
        blocked: blockedCount
      }));
    } else {
      generateFallbackDataFromUsers([]);
    }
  }, [users, fetchAnalytics, generateFallbackDataFromUsers]);

  const fetchUsers = async () => {
    try {
      const res = await axiosInstance.get('http://localhost:5001/api/users');
      setUsers(res.data);
      setFilteredUsers(res.data);
      
      addActivity('Dashboard initialized', 'system');
    } catch (err) {
      console.log('Backend not available, using demo data');
      setUsers([]);
      setFilteredUsers([]);
    }
  };

  const addActivity = (action, type = 'user') => {
    const newActivity = {
      id: Date.now(),
      action,
      type,
      time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      date: new Date().toLocaleDateString('en-US', { month: 'short', day: 'numeric' })
    };
    setActivities(prev => [newActivity, ...prev].slice(0, 15));
  };

  const handleInputChange = (e) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      if (editingUser) {
        const updateData = { name: formData.name, email: formData.email, role: formData.role };
        if (formData.password?.trim()) {
          updateData.password = formData.password;
        }
        
        await axiosInstance.put(`http://localhost:5001/api/users/${editingUser._id}`, updateData);
        addActivity(`Updated profile: ${formData.name}`, 'edit');
      } else {
        await axiosInstance.post('http://localhost:5001/api/users/addUser', formData);
        addActivity(`New enrollment: ${formData.name}`, 'create');
      }
      await fetchUsers();
      closeModal();
    } catch (err) {
      alert(err.response?.data?.error || 'Error saving user');
    }
  };

  const handleDeleteUser = async (user) => {
    if (window.confirm(`Permanently delete ${user.name}? This action cannot be undone.`)) {
      try {
        await axiosInstance.delete(`http://localhost:5001/api/users/${user._id}`);
        addActivity(`Removed user: ${user.name}`, 'delete');
        await fetchUsers();
      } catch (err) {
        alert('Error deleting user');
      }
    }
  };

  const handleBlockUser = async (user) => {
    try {
      await axiosInstance.patch(`http://localhost:5001/api/users/${user._id}/block`, { isBlocked: !user.isBlocked });
      const action = user.isBlocked ? 'unblocked' : 'restricted';
      addActivity(`${action} user: ${user.name}`, 'security');
      await fetchUsers();
    } catch (err) {
      alert('Error updating user status');
    }
  };

  const handleMakeAdmin = async (user) => {
    const newRole = user.role === 'admin' ? 'user' : 'admin';
    try {
      await axiosInstance.put(`http://localhost:5001/api/users/${user._id}`, { role: newRole });
      addActivity(`${newRole === 'admin' ? 'Promoted to administrator' : 'Demoted'}: ${user.name}`, 'role');
      await fetchUsers();
    } catch (err) {
      alert('Error updating user role');
    }
  };

  const openModal = (user = null) => {
    if (user) {
      setEditingUser(user);
      setFormData({ name: user.name, email: user.email, password: '', role: user.role || 'user' });
    } else {
      setEditingUser(null);
      setFormData({ name: '', email: '', password: '', role: 'user' });
    }
    setShowModal(true);
  };

  const closeModal = () => {
    setShowModal(false);
    setEditingUser(null);
    setFormData({ name: '', email: '', password: '', role: 'user' });
  };

  const connectCamera = (camera) => {
    addActivity(`Camera accessed: ${camera.name}`, 'camera');
    alert(`Connecting to "${camera.name}"\nRTSP stream configuration ready.`);
  };

  const refreshAnalytics = () => {
    fetchAnalytics();
    addActivity('Analytics data refreshed', 'system');
  };

  const scrollToSection = (sectionId) => {
    const section = document.getElementById(sectionId);
    if (section) section.scrollIntoView({ behavior: 'smooth' });
  };

  return (
    <PageContainer>
      <NavBar $scrolled={scrolled}>
        <NavContent>
          <Logo>
            <img src={logoImage} alt="EyePulse" />
            <span>EyePulse</span>
          </Logo>
          <NavLinks>
            <NavLink onClick={() => scrollToSection('hero')}>Dashboard</NavLink>
            <NavLink onClick={() => scrollToSection('stats')}>Analytics</NavLink>
            <NavLink onClick={() => scrollToSection('personnel')}>Personnel</NavLink>
            <NavLink onClick={() => navigate('/video-processing')}>Analysis</NavLink>
            <NavLink onClick={() => navigate('/profile')}>Profile</NavLink>
          </NavLinks>
        </NavContent>
      </NavBar>
      
      <TopBar />
      
      <MainWrapper>
        {/* Hero Slider */}
        <HeroSlider id="hero">
          <SlideContainer>
            <SlideImage />
            <SlideOverlay />
            <SlideContent>
              <SlideTitle>{sliderContent[currentSlide].title}</SlideTitle>
              <SlideSubtitle>{sliderContent[currentSlide].subtitle}</SlideSubtitle>
              <SlideMetric>
                <div className="big-number">{sliderContent[currentSlide].metric}</div>
                <div className="label">{sliderContent[currentSlide].metricLabel}</div>
              </SlideMetric>
            </SlideContent>
            <SliderDots>
              {sliderContent.map((_, idx) => (
                <Dot key={idx} $active={currentSlide === idx} onClick={() => setCurrentSlide(idx)} />
              ))}
            </SliderDots>
          </SlideContainer>
        </HeroSlider>

        {/* Header */}
        <HeaderCard>
          <LogoSection>
            <LogoImg>
              <img src={logoImage} alt="EyePulse" />
            </LogoImg>
            <TitleSection>
              <h1>EYEPULSE COMMAND CENTER</h1>
              <p>SECURITY INTELLIGENCE PLATFORM</p>
            </TitleSection>
          </LogoSection>
          <AdminInfo>
            <FaShieldAlt size={14} />
            <span>Master Administrator</span>
            <span className="status-dot" />
            <span>System Online</span>
          </AdminInfo>
        </HeaderCard>

        {/* Stats Grid */}
        <StatsGrid id="stats">
          <StatCard>
            <StatIconWrapper><FiUsers /></StatIconWrapper>
            <StatNumber>{stats.total}</StatNumber>
            <StatLabel>Total Personnel</StatLabel>
            <StatTrend $positive>
              <FiArrowUp size={10} /> +{stats.growthRate}% this quarter
            </StatTrend>
          </StatCard>
          
          <StatCard>
            <StatIconWrapper><FiUserCheck /></StatIconWrapper>
            <StatNumber>{stats.active}</StatNumber>
            <StatLabel>Active Operators</StatLabel>
            <StatTrend $positive>
              <FiActivity size={10} /> {Math.round((stats.active / stats.total) * 100) || 0}% engagement
            </StatTrend>
          </StatCard>
          
          <StatCard>
            <StatIconWrapper><FiShield /></StatIconWrapper>
            <StatNumber>{stats.admins}</StatNumber>
            <StatLabel>Command Staff</StatLabel>
            <StatTrend>
              <FiLock size={10} /> Full clearance
            </StatTrend>
          </StatCard>
          
          <StatCard>
            <StatIconWrapper><FiUserX /></StatIconWrapper>
            <StatNumber>{stats.blocked}</StatNumber>
            <StatLabel>Restricted Access</StatLabel>
            <StatTrend>
              <FiLock size={10} /> Security hold
            </StatTrend>
          </StatCard>
        </StatsGrid>

        {/* Charts Grid */}
        <ChartsGrid id="charts">
          <ChartCard>
            <ChartHeader>
              <h3><FaChartLine /> User Growth Trajectory</h3>
              <div style={{ display: 'flex', gap: '0.5rem', alignItems: 'center' }}>
                <span className="date-range">Last 7 days</span>
                <button className="refresh-btn" onClick={refreshAnalytics}>
                  <FiRefreshCw size={12} />
                </button>
              </div>
            </ChartHeader>
            <ChartContainer>
              {isLoading ? (
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', height: '100%' }}>
                  <FiRefreshCw size={24} style={{ animation: 'spin 1s linear infinite' }} />
                </div>
              ) : (
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={userGrowthData}>
                    <defs>
                      <linearGradient id="areaGradient" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="#C7A87B" stopOpacity={0.12}/>
                        <stop offset="95%" stopColor="#C7A87B" stopOpacity={0}/>
                      </linearGradient>
                    </defs>
                    <CartesianGrid strokeDasharray="3 3" stroke="rgba(199, 168, 123, 0.08)" />
                    <XAxis dataKey="day" stroke="#B8B8B8" fontSize={10} tickLine={false} axisLine={false} />
                    <YAxis stroke="#B8B8B8" fontSize={10} tickLine={false} axisLine={false} />
                    <Tooltip content={<CustomTooltip />} />
                    <Area 
                      type="monotone" 
                      dataKey="users" 
                      stroke="#C7A87B" 
                      strokeWidth={2} 
                      fill="url(#areaGradient)"
                      dot={{ fill: '#C7A87B', r: 3, strokeWidth: 2, stroke: '#FFFFFF' }}
                    />
                  </AreaChart>
                </ResponsiveContainer>
              )}
            </ChartContainer>
          </ChartCard>

          <ChartCard>
            <ChartHeader>
              <h3><FiBarChart2 /> Platform Activity Metrics</h3>
              <span className="date-range">30-day analytics</span>
            </ChartHeader>
            <ChartContainer>
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={activityTypeData} layout="vertical">
                  <CartesianGrid strokeDasharray="3 3" stroke="rgba(199, 168, 123, 0.08)" />
                  <XAxis type="number" stroke="#B8B8B8" fontSize={10} tickLine={false} axisLine={false} />
                  <YAxis dataKey="type" type="category" stroke="#B8B8B8" fontSize={10} tickLine={false} width={55} />
                  <Tooltip content={<CustomTooltip />} />
                  <Bar dataKey="count" fill="#C7A87B" radius={[0, 6, 6, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </ChartContainer>
          </ChartCard>

          <ChartCard>
            <ChartHeader>
              <h3><FiPieChart /> Access Hierarchy</h3>
              <span className="date-range">Role distribution</span>
            </ChartHeader>
            <ChartContainer>
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={roleDistribution}
                    cx="50%"
                    cy="50%"
                    innerRadius={50}
                    outerRadius={85}
                    paddingAngle={5}
                    dataKey="value"
                    stroke="#FFFFFF"
                    strokeWidth={2}
                  >
                    {roleDistribution.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={entry.color} />
                    ))}
                  </Pie>
                  <Tooltip content={<CustomTooltip />} />
                  <Legend 
                    formatter={(value) => <span style={{ color: '#8B8B8B', fontSize: '11px' }}>{value}</span>}
                    iconType="circle"
                    iconSize={7}
                  />
                </PieChart>
              </ResponsiveContainer>
            </ChartContainer>
          </ChartCard>

          <ChartCard>
            <ChartHeader>
              <h3><FiActivity /> Active Session Trend</h3>
              <span className="date-range">Weekly overview</span>
            </ChartHeader>
            <ChartContainer>
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={weeklyActiveData}>
                  <CartesianGrid strokeDasharray="3 3" stroke="rgba(199, 168, 123, 0.08)" />
                  <XAxis dataKey="day" stroke="#B8B8B8" fontSize={10} tickLine={false} axisLine={false} />
                  <YAxis stroke="#B8B8B8" fontSize={10} tickLine={false} axisLine={false} />
                  <Tooltip content={<CustomTooltip />} />
                  <Line 
                    type="monotone" 
                    dataKey="active" 
                    stroke="#C7A87B" 
                    strokeWidth={2} 
                    dot={{ fill: '#C7A87B', r: 3, strokeWidth: 2, stroke: '#FFFFFF' }}
                    activeDot={{ r: 5, fill: '#C7A87B', stroke: '#FFFFFF', strokeWidth: 2 }}
                  />
                </LineChart>
              </ResponsiveContainer>
            </ChartContainer>
          </ChartCard>
        </ChartsGrid>

        {/* Main Two Column Layout */}
        <TwoColumnLayout id="personnel">
          {/* User Management */}
          <UserManagementCard>
            <CardHeader>
              <h2><FiUsers /> Personnel Management Console</h2>
              <AddButton onClick={() => openModal()}>
                <FiUserPlus /> Enlist Operator
              </AddButton>
            </CardHeader>
            
            <SearchBar>
              <FiSearch />
              <input
                type="text"
                placeholder="Search by identity or credentials..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
              />
            </SearchBar>
            
            <div style={{ overflowX: 'auto' }}>
              <UserTable>
                <thead>
                  <tr>
                    <Th>Identity</Th>
                    <Th>Contact</Th>
                    <Th>Clearance</Th>
                    <Th>Status</Th>
                    <Th>Actions</Th>
                  </tr>
                </thead>
                <tbody>
                  {filteredUsers.length === 0 ? (
                    <EmptyState>
                      <td colSpan="5">
                        <FiUserX size={28} />
                        <div>No personnel records found</div>
                      </td>
                    </EmptyState>
                  ) : (
                    filteredUsers.map(user => (
                      <tr key={user._id}>
                        <Td>
                          <UserInfo>
                            <UserAvatar>{user.name?.charAt(0).toUpperCase()}</UserAvatar>
                            <span style={{ fontWeight: 500 }}>{user.name}</span>
                          </UserInfo>
                        </Td>
                        <Td style={{ color: '#8B8B8B' }}>{user.email}</Td>
                        <Td>
                          <RoleBadge $admin={user.role === 'admin'}>
                            {user.role === 'admin' ? 'Command' : 'Operator'}
                          </RoleBadge>
                        </Td>
                        <Td>
                          <StatusBadge $active={user.isActive && !user.isBlocked}>
                            <span className="dot" />
                            {user.isBlocked ? 'Restricted' : (user.isActive ? 'Active' : 'Inactive')}
                          </StatusBadge>
                        </Td>
                        <Td>
                          <ActionGroup>
                            <ActionBtn onClick={() => openModal(user)} title="Edit profile">
                              <FiEdit2 size={14} />
                            </ActionBtn>
                            <ActionBtn onClick={() => handleMakeAdmin(user)} title="Change role">
                              <FiShield size={14} />
                            </ActionBtn>
                            <ActionBtn onClick={() => handleBlockUser(user)} title="Block/Unblock">
                              <FiUserX size={14} />
                            </ActionBtn>
                            <ActionBtn onClick={() => handleDeleteUser(user)} $danger title="Delete">
                              <FiTrash2 size={14} />
                            </ActionBtn>
                          </ActionGroup>
                        </Td>
                      </tr>
                    ))
                  )}
                </tbody>
              </UserTable>
            </div>
          </UserManagementCard>

          {/* Sidebar */}
          <Sidebar>
            <CameraSection>
              <CardHeader>
                <h2><FiVideo /> Surveillance Network</h2>
                <AddButton onClick={() => alert('Camera deployment wizard')} style={{ padding: '0.4rem 1rem' }}>
                  <FiPlus /> Deploy
                </AddButton>
              </CardHeader>
              
              {cameras.map(camera => (
                <CameraItem key={camera.id} $active={camera.status === 'online'} onClick={() => connectCamera(camera)}>
                  <div className="camera-icon"><FiVideo /></div>
                  <div className="camera-info">
                    <strong>{camera.name}</strong>
                    <span>{camera.location} • {camera.status}</span>
                  </div>
                  <FiChevronRight size={12} style={{ color: '#C8C8C8' }} />
                </CameraItem>
              ))}
              
              <CameraPlaceholder onClick={() => alert('Connect new IP camera - RTSP/ONVIF')}>
                <FiPlus />
                <p>Deploy New Camera Node</p>
              </CameraPlaceholder>
            </CameraSection>

            <ActivityLog>
              <CardHeader>
                <h2><FiClock /> Audit Trail</h2>
              </CardHeader>
              
              {activities.length === 0 ? (
                <div style={{ padding: '2rem', textAlign: 'center' }}>
                  <FiBell size={24} style={{ color: '#C8C8C8', opacity: 0.5 }} />
                  <p style={{ fontSize: '0.7rem', color: '#C8C8C8', marginTop: '0.5rem' }}>No recent activity</p>
                </div>
              ) : (
                activities.map(activity => (
                  <ActivityItem key={activity.id}>
                    <div className="activity-icon">
                      {activity.type === 'create' ? <FiUserPlus /> :
                       activity.type === 'delete' ? <FiUserX /> :
                       activity.type === 'edit' ? <FiEdit2 /> :
                       activity.type === 'security' ? <FiShield /> :
                       activity.type === 'camera' ? <FiVideo /> : <FiActivity />}
                    </div>
                    <ActivityText>
                      <div className="action">{activity.action}</div>
                      <div className="time">{activity.time} • {activity.date}</div>
                    </ActivityText>
                  </ActivityItem>
                ))
              )}
            </ActivityLog>
          </Sidebar>
        </TwoColumnLayout>
      </MainWrapper>

      {/* Modal */}
      {showModal && (
        <ModalOverlay onClick={closeModal}>
          <ModalContainer onClick={(e) => e.stopPropagation()}>
            <ModalHeader>
              <h3>{editingUser ? 'Edit Personnel Record' : 'New Operator Enrollment'}</h3>
              <button onClick={closeModal}>✕</button>
            </ModalHeader>
            <form onSubmit={handleSubmit}>
              <ModalBody>
                <FormGroup>
                  <Label>Full Name</Label>
                  <Input name="name" value={formData.name} onChange={handleInputChange} placeholder="Enter full name" required />
                </FormGroup>
                <FormGroup>
                  <Label>Email Address</Label>
                  <Input type="email" name="email" value={formData.email} onChange={handleInputChange} placeholder="operator@eyepulse.com" required />
                </FormGroup>
                <FormGroup>
                  <Label>{editingUser ? 'New Password (optional)' : 'Temporary Password'}</Label>
                  <Input type="password" name="password" value={formData.password} onChange={handleInputChange} placeholder={editingUser ? 'Leave blank to keep current' : 'Enter temporary password'} required={!editingUser} />
                </FormGroup>
                <FormGroup>
                  <Label>Security Clearance</Label>
                  <Select name="role" value={formData.role} onChange={handleInputChange}>
                    <option value="user">Standard Operator</option>
                    <option value="admin">Command Administrator</option>
                  </Select>
                </FormGroup>
              </ModalBody>
              <ModalFooter>
                <CancelBtn type="button" onClick={closeModal}>Cancel</CancelBtn>
                <SubmitBtn type="submit">{editingUser ? 'Update Record' : 'Enroll Operator'}</SubmitBtn>
              </ModalFooter>
            </form>
          </ModalContainer>
        </ModalOverlay>
      )}
    </PageContainer>
  );
};


export default withAuth(AdminDashboard, ["admin"]);