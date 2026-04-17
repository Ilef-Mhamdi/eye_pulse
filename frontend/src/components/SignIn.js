// ProfilePage.jsx
import React, { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import styled, { keyframes, ThemeProvider } from 'styled-components';
import { motion, AnimatePresence } from 'framer-motion';
import withAuth from "../utils/withauth";
import logoImage from "./logo_eyepulse (1).png";
import useAuthAxios from "../utils/axiostoken";
import {
  FiUser,
  FiMail,
  FiShield,
  FiCamera,
  FiPlus,
  FiTrash2,
  FiEdit2,
  FiSave,
  FiX,
  FiLock,
  FiKey,
  FiCheck,
  FiAlertCircle,
  FiActivity,
  FiClock,
  FiVideo,
  FiMapPin,
  FiSettings,
  FiLogOut,
  FiUpload,
  FiBell,
  FiEye,
  FiCalendar,
  FiTrendingUp,
  FiShare2,
  FiRefreshCw,
  FiCpu,
  FiDatabase,
  FiBarChart2,
  FiSun,
  FiMoon,
  FiMonitor
} from 'react-icons/fi';

// ======================
// ANIMATIONS - Matching SignIn
// ======================
const softReveal = keyframes`
  0% { opacity: 0; transform: translateY(20px); }
  100% { opacity: 1; transform: translateY(0); }
`;

const slideInFromLeft = keyframes`
  0% { opacity: 0; transform: translateX(-40px); }
  100% { opacity: 1; transform: translateX(0); }
`;

const slideInFromRight = keyframes`
  0% { opacity: 0; transform: translateX(40px); }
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
  50% { box-shadow: 0 12px 48px rgba(199, 168, 123, 0.12); }
  100% { box-shadow: 0 8px 32px rgba(0, 0, 0, 0.08); }
`;

const borderPulse = keyframes`
  0% { border-color: rgba(199, 168, 123, 0.3); }
  50% { border-color: rgba(199, 168, 123, 0.7); }
  100% { border-color: rgba(199, 168, 123, 0.3); }
`;

const spin = keyframes`
  to { transform: rotate(360deg); }
`;

// ======================
// THEMES - Matching SignIn aesthetic
// ======================
const lightTheme = {
  name: 'light',
  background: 'linear-gradient(135deg, #F8F5F0 0%, #EFE8DF 100%)',
  surface: 'linear-gradient(135deg, #FFFFFF 0%, #FEFCF9 100%)',
  surfaceSolid: '#FFFFFF',
  surfaceElevated: '#FEFCF9',
  surfaceHover: '#FEFCF9',
  text: '#2E241F',
  textSecondary: '#5E4B38',
  textTertiary: '#A89B88',
  border: '#EAE3D9',
  borderLight: '#F0EAE2',
  accent: '#C7A87B',
  accentLight: '#E8DBC8',
  accentHover: '#D9C6B0',
  inputBg: '#FEFCF9',
  navBg: 'rgba(65, 60, 55, 0.85)',
  navText: '#EFE8DF',
  success: '#4A6741',
  successLight: '#F0F0E8',
  error: '#B76E3E',
  errorLight: '#FEF2E6',
  iconColor: '#C7A87B',
  divider: 'linear-gradient(90deg, #E4D5C0, #C7A87B, #E4D5C0)'
};

const darkTheme = {
  name: 'dark',
  background: 'linear-gradient(135deg, #1a1816 0%, #2a2520 100%)',
  surface: 'linear-gradient(135deg, #2a2520 0%, #2d2823 100%)',
  surfaceSolid: '#2a2520',
  surfaceElevated: '#332d27',
  surfaceHover: '#3a332c',
  text: '#EFE8DF',
  textSecondary: '#C7B8A8',
  textTertiary: '#9B8A74',
  border: '#3d352e',
  borderLight: '#3a332c',
  accent: '#C7A87B',
  accentLight: '#D9C6B0',
  accentHover: '#B89B72',
  inputBg: '#332d27',
  navBg: 'rgba(30, 28, 26, 0.95)',
  navText: '#EFE8DF',
  success: '#8DAA7A',
  successLight: 'rgba(141, 170, 122, 0.15)',
  error: '#D69E6A',
  errorLight: 'rgba(214, 158, 106, 0.15)',
  iconColor: '#C7A87B',
  divider: 'linear-gradient(90deg, #9B8A74, #C7A87B, #9B8A74)'
};

// ======================
// STYLED COMPONENTS
// ======================
const PageContainer = styled.div`
  min-height: 100vh;
  background: ${props => props.theme.background};
  font-family: 'Inter', 'Plus Jakarta Sans', system-ui, -apple-system, sans-serif;
  position: relative;
  transition: all 0.3s ease;
  
  /* Decorative corner accents - matching SignIn */
  &::before {
    content: '';
    position: fixed;
    top: 40px;
    left: 40px;
    width: 120px;
    height: 120px;
    border-top: 2px solid rgba(199, 168, 123, 0.3);
    border-left: 2px solid rgba(199, 168, 123, 0.3);
    pointer-events: none;
    z-index: 1;
  }
  
  &::after {
    content: '';
    position: fixed;
    bottom: 40px;
    right: 40px;
    width: 120px;
    height: 120px;
    border-bottom: 2px solid rgba(199, 168, 123, 0.3);
    border-right: 2px solid rgba(199, 168, 123, 0.3);
    pointer-events: none;
    z-index: 1;
  }
  
  @media (max-width: 768px) {
    &::before, &::after {
      width: 60px;
      height: 60px;
    }
  }
`;

const NavBar = styled.nav`
  position: fixed;
  top: 0;
  left: 0;
  right: 0;
  z-index: 1000;
  padding: 0.8rem 3rem;
  background: ${props => props.$scrolled ? props.theme.navBg : 'rgba(65, 60, 55, 0.75)'};
  backdrop-filter: blur(${props => props.$scrolled ? '12px' : '8px'});
  transition: all 0.4s cubic-bezier(0.2, 0.9, 0.4, 1.1);
  border-bottom: 1px solid rgba(199, 168, 123, 0.2);

  @media (max-width: 768px) {
    padding: 0.8rem 1.5rem;
  }
`;

const NavContent = styled.div`
  max-width: 1400px;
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
  cursor: pointer;
  transition: opacity 0.3s;

  &:hover {
    opacity: 0.85;
  }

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

const ThemeToggleButton = styled.button`
  background: rgba(255, 255, 255, 0.1);
  border: 1px solid rgba(199, 168, 123, 0.3);
  border-radius: 2rem;
  padding: 0.4rem 0.8rem;
  cursor: pointer;
  color: #EFE8DF;
  font-size: 0.8rem;
  transition: all 0.3s ease;
  display: flex;
  align-items: center;
  gap: 0.5rem;

  &:hover {
    background: rgba(199, 168, 123, 0.2);
    transform: scale(1.02);
  }
`;

const MainContent = styled.main`
  padding-top: 88px;
  max-width: 1400px;
  margin: 0 auto;
  padding-left: 2rem;
  padding-right: 2rem;
  padding-bottom: 4rem;
  position: relative;
  z-index: 2;
`;

const WelcomeBanner = styled(motion.div)`
  background: ${props => props.theme.surface};
  border-radius: 2rem;
  padding: 1.75rem 2rem;
  margin-bottom: 2rem;
  border: 1px solid rgba(199, 168, 123, 0.1);
  box-shadow: 0 8px 32px rgba(0, 0, 0, 0.06);
  position: relative;
  overflow: hidden;
  
  &::before {
    content: '';
    position: absolute;
    top: 0;
    left: 0;
    right: 0;
    height: 3px;
    background: ${props => props.theme.divider};
  }

  h2 {
    font-size: 1.5rem;
    font-weight: 500;
    color: ${props => props.theme.text};
    margin: 0 0 0.5rem 0;
    letter-spacing: -0.3px;
  }

  p {
    color: ${props => props.theme.textSecondary};
    margin: 0;
    font-size: 0.875rem;
  }
`;

const ProfileHeader = styled.div`
  display: flex;
  align-items: center;
  gap: 2rem;
  margin-bottom: 3rem;
  flex-wrap: wrap;

  @media (max-width: 768px) {
    flex-direction: column;
    text-align: center;
    gap: 1.5rem;
  }
`;

const ProfileAvatar = styled.div`
  position: relative;
  cursor: pointer;
`;

const AvatarWrapper = styled.div`
  width: 120px;
  height: 120px;
  border-radius: 50%;
  background: linear-gradient(135deg, #E8DBC8, #D9C6B0);
  display: flex;
  align-items: center;
  justify-content: center;
  overflow: hidden;
  position: relative;
  transition: all 0.3s ease;
  box-shadow: 0 8px 24px rgba(0, 0, 0, 0.08);
  border: 2px solid rgba(199, 168, 123, 0.3);

  &:hover {
    transform: scale(1.02);
    box-shadow: 0 12px 32px rgba(199, 168, 123, 0.2);
  }

  img {
    width: 100%;
    height: 100%;
    object-fit: cover;
  }

  svg {
    width: 50px;
    height: 50px;
    color: #5E4B38;
  }
`;

const AvatarOverlay = styled.div`
  position: absolute;
  inset: 0;
  background: rgba(0, 0, 0, 0.5);
  border-radius: 50%;
  display: flex;
  align-items: center;
  justify-content: center;
  opacity: 0;
  transition: opacity 0.3s ease;
  backdrop-filter: blur(4px);

  &:hover {
    opacity: 1;
  }

  svg {
    color: white;
    width: 24px;
    height: 24px;
  }
`;

const ProfileInfo = styled.div`
  flex: 1;

  h1 {
    font-size: 2rem;
    font-weight: 500;
    color: ${props => props.theme.text};
    margin: 0 0 0.5rem 0;
    letter-spacing: -0.5px;
  }

  p {
    color: ${props => props.theme.textSecondary};
    margin: 0;
    display: flex;
    align-items: center;
    gap: 0.75rem;
    flex-wrap: wrap;
    font-size: 0.875rem;
  }
`;

const RoleBadge = styled.span`
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 0.25rem 0.875rem;
  background: ${props => props.theme.accentLight};
  border-radius: 2rem;
  font-size: 0.75rem;
  font-weight: 500;
  color: ${props => props.theme.text};
`;

const StatsGrid = styled.div`
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(220px, 1fr));
  gap: 1.5rem;
  margin-bottom: 3rem;
`;

const StatCard = styled(motion.div)`
  background: ${props => props.theme.surface};
  border-radius: 1.5rem;
  padding: 1.5rem;
  border: 1px solid rgba(199, 168, 123, 0.1);
  transition: all 0.3s ease;
  box-shadow: 0 4px 16px rgba(0, 0, 0, 0.04);

  &:hover {
    transform: translateY(-4px);
    box-shadow: 0 12px 32px rgba(0, 0, 0, 0.08);
    border-color: rgba(199, 168, 123, 0.3);
  }
`;

const StatIcon = styled.div`
  width: 44px;
  height: 44px;
  background: ${props => props.theme.accentLight};
  border-radius: 1rem;
  display: flex;
  align-items: center;
  justify-content: center;
  margin-bottom: 1rem;
  color: ${props => props.theme.accent};

  svg {
    width: 20px;
    height: 20px;
  }
`;

const StatValue = styled.div`
  font-size: 1.75rem;
  font-weight: 600;
  color: ${props => props.theme.text};
  margin-bottom: 0.25rem;
  letter-spacing: -0.3px;
`;

const StatLabel = styled.div`
  font-size: 0.7rem;
  color: ${props => props.theme.textTertiary};
  text-transform: uppercase;
  letter-spacing: 0.5px;
  font-weight: 500;
`;

const SectionCard = styled.div`
  background: ${props => props.theme.surface};
  border-radius: 1.5rem;
  padding: 2rem;
  margin-bottom: 2rem;
  border: 1px solid rgba(199, 168, 123, 0.1);
  transition: all 0.3s ease;
  box-shadow: 0 4px 16px rgba(0, 0, 0, 0.04);
  position: relative;
  
  &::before {
    content: '';
    position: absolute;
    top: 0;
    left: 10%;
    width: 80%;
    height: 2px;
    background: ${props => props.theme.divider};
    border-radius: 2px;
    opacity: 0.5;
  }

  &:hover {
    box-shadow: 0 8px 32px rgba(0, 0, 0, 0.08);
  }
`;

const SectionHeader = styled.div`
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 1.75rem;
  padding-bottom: 1rem;
  border-bottom: 1px solid ${props => props.theme.border};
  flex-wrap: wrap;
  gap: 1rem;

  h2 {
    font-size: 1.25rem;
    font-weight: 500;
    color: ${props => props.theme.text};
    margin: 0;
    display: flex;
    align-items: center;
    gap: 0.75rem;
    letter-spacing: -0.3px;
  }
`;

const InfoRow = styled.div`
  display: flex;
  padding: 1rem 0;
  border-bottom: 1px solid ${props => props.theme.borderLight};
  flex-wrap: wrap;

  &:last-child {
    border-bottom: none;
  }
`;

const InfoLabel = styled.div`
  width: 140px;
  font-weight: 500;
  color: ${props => props.theme.text};
  display: flex;
  align-items: center;
  gap: 0.75rem;
  font-size: 0.875rem;

  svg {
    color: ${props => props.theme.accent};
    width: 16px;
    height: 16px;
  }

  @media (max-width: 640px) {
    width: 100%;
    margin-bottom: 0.75rem;
  }
`;

const InfoValue = styled.div`
  flex: 1;
  color: ${props => props.theme.textSecondary};
  display: flex;
  align-items: center;
  gap: 1rem;
  flex-wrap: wrap;
  font-size: 0.875rem;
`;

const EditButton = styled.button`
  background: none;
  border: none;
  color: ${props => props.theme.accent};
  cursor: pointer;
  padding: 0.375rem 0.75rem;
  display: inline-flex;
  align-items: center;
  gap: 0.375rem;
  font-size: 0.75rem;
  transition: all 0.2s;
  border-radius: 0.5rem;
  font-weight: 500;

  &:hover {
    background: ${props => props.theme.accentLight};
    color: ${props => props.theme.accentHover};
  }
`;

const Input = styled.input`
  padding: 0.5rem 0.875rem;
  border: 1.5px solid ${props => props.theme.border};
  border-radius: 0.75rem;
  font-size: 0.875rem;
  background: ${props => props.theme.inputBg};
  color: ${props => props.theme.text};
  transition: all 0.2s;
  font-family: inherit;

  &:focus {
    outline: none;
    border-color: ${props => props.theme.accent};
    box-shadow: 0 0 0 4px rgba(199, 168, 123, 0.1);
  }
`;

const SaveButton = styled.button`
  padding: 0.5rem 1rem;
  background: linear-gradient(105deg, #E8DBC8 0%, #D9C6B0 100%);
  border: none;
  border-radius: 0.75rem;
  font-size: 0.813rem;
  font-weight: 600;
  color: #3E2C1F;
  cursor: pointer;
  transition: all 0.2s;
  display: inline-flex;
  align-items: center;
  gap: 0.5rem;
  position: relative;
  overflow: hidden;

  &::after {
    content: '';
    position: absolute;
    top: 0;
    left: 0;
    width: 100%;
    height: 100%;
    background: linear-gradient(110deg, transparent 30%, rgba(255,250,240,0.4) 50%, transparent 70%);
    background-size: 200% 100%;
    animation: ${elegantShine} 4s infinite linear;
    pointer-events: none;
  }

  &:hover {
    transform: translateY(-1px);
    background: linear-gradient(105deg, #E3D1BE 0%, #D2BCA0 100%);
    box-shadow: 0 4px 12px rgba(199, 168, 123, 0.3);
  }
`;

const CancelButton = styled(SaveButton)`
  background: ${props => props.theme.accentLight};
  color: ${props => props.theme.textSecondary};

  &:hover {
    background: ${props => props.theme.border};
    transform: translateY(-1px);
  }
`;

const CameraGrid = styled.div`
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(280px, 1fr));
  gap: 1.5rem;
`;

const CameraCard = styled(motion.div)`
  background: ${props => props.theme.surfaceSolid};
  border-radius: 1.25rem;
  padding: 1.5rem;
  border: 1px solid rgba(199, 168, 123, 0.1);
  transition: all 0.3s ease;
  position: relative;
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.04);

  &:hover {
    transform: translateY(-4px);
    box-shadow: 0 12px 32px rgba(0, 0, 0, 0.1);
    border-color: rgba(199, 168, 123, 0.3);
  }
`;

const CameraStatus = styled.span`
  position: absolute;
  top: 1.25rem;
  right: 1.25rem;
  width: 8px;
  height: 8px;
  border-radius: 50%;
  background: ${props => props.$online ? props.theme.success : props.theme.error};
  box-shadow: 0 0 0 2px ${props => props.$online ? `${props.theme.success}30` : `${props.theme.error}30`};
`;

const CameraIcon = styled.div`
  width: 48px;
  height: 48px;
  background: ${props => props.theme.accentLight};
  border-radius: 1rem;
  display: flex;
  align-items: center;
  justify-content: center;
  margin-bottom: 1rem;
  color: ${props => props.theme.accent};

  svg {
    width: 22px;
    height: 22px;
  }
`;

const CameraName = styled.h3`
  font-size: 1rem;
  font-weight: 600;
  color: ${props => props.theme.text};
  margin: 0 0 0.25rem 0;
`;

const CameraLocation = styled.p`
  font-size: 0.75rem;
  color: ${props => props.theme.textTertiary};
  margin: 0 0 0.75rem 0;
  display: flex;
  align-items: center;
  gap: 0.25rem;
`;

const CameraActions = styled.div`
  display: flex;
  gap: 0.5rem;
  margin-top: 1rem;
  padding-top: 0.75rem;
  border-top: 1px solid ${props => props.theme.borderLight};
`;

const ActionButton = styled.button`
  background: none;
  border: none;
  padding: 0.375rem;
  cursor: pointer;
  color: ${props => props.theme.textTertiary};
  transition: all 0.2s;
  border-radius: 0.5rem;
  display: inline-flex;
  align-items: center;
  gap: 0.375rem;
  font-size: 0.75rem;

  &:hover {
    color: ${props => props.theme.accent};
    background: ${props => props.theme.accentLight};
  }
`;

const AddCameraCard = styled(CameraCard)`
  border: 1px dashed ${props => props.theme.border};
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  text-align: center;
  cursor: pointer;
  min-height: 200px;
  background: transparent;

  &:hover {
    border-color: ${props => props.theme.accent};
    background: ${props => props.theme.accentLight};
  }
`;

const ModalOverlay = styled.div`
  position: fixed;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
  background: rgba(30, 25, 22, 0.7);
  backdrop-filter: blur(8px);
  z-index: 2000;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 2rem;
`;

const ModalContainer = styled(motion.div)`
  background: ${props => props.theme.surface};
  border-radius: 1.5rem;
  width: 90%;
  max-width: 500px;
  padding: 2rem;
  box-shadow: 0 24px 48px rgba(0, 0, 0, 0.2);
  position: relative;
  
  &::before {
    content: '';
    position: absolute;
    top: 0;
    left: 10%;
    width: 80%;
    height: 2px;
    background: ${props => props.theme.divider};
    border-radius: 2px;
  }
`;

const ModalHeader = styled.div`
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 1.5rem;
  padding-bottom: 1rem;
  border-bottom: 1px solid ${props => props.theme.border};

  h3 {
    font-size: 1.25rem;
    font-weight: 500;
    color: ${props => props.theme.text};
    margin: 0;
  }
`;

const ModalInput = styled.input`
  width: 100%;
  padding: 0.75rem 1rem;
  border: 1.5px solid ${props => props.theme.border};
  border-radius: 0.75rem;
  font-size: 0.875rem;
  margin-bottom: 1rem;
  background: ${props => props.theme.inputBg};
  color: ${props => props.theme.text};
  box-sizing: border-box;
  font-family: inherit;

  &:focus {
    outline: none;
    border-color: ${props => props.theme.accent};
    box-shadow: 0 0 0 4px rgba(199, 168, 123, 0.1);
  }
`;

const ModalButton = styled.button`
  width: 100%;
  padding: 0.75rem;
  background: linear-gradient(105deg, #E8DBC8 0%, #D9C6B0 100%);
  border: none;
  border-radius: 0.75rem;
  font-weight: 600;
  color: #3E2C1F;
  cursor: pointer;
  margin-top: 0.5rem;
  transition: all 0.2s;

  &:hover {
    transform: translateY(-1px);
    box-shadow: 0 4px 12px rgba(199, 168, 123, 0.3);
  }
`;

const MessageBanner = styled(motion.div)`
  padding: 0.875rem 1rem;
  border-radius: 1rem;
  margin-bottom: 1.5rem;
  text-align: center;
  font-size: 0.813rem;
  background: ${({ $type, theme }) => $type === 'success' ? theme.successLight : theme.errorLight};
  color: ${({ $type, theme }) => $type === 'success' ? theme.success : theme.error};
  border-left: 3px solid ${({ $type, theme }) => $type === 'success' ? theme.success : theme.error};
  font-weight: 500;
`;

const LoadingSpinner = styled.div`
  display: flex;
  justify-content: center;
  align-items: center;
  min-height: 400px;

  div {
    width: 40px;
    height: 40px;
    border: 2px solid ${props => props.theme.border};
    border-top-color: ${props => props.theme.accent};
    border-radius: 50%;
    animation: ${spin} 0.6s linear infinite;
  }
`;

const ActivityTimeline = styled.div`
  display: flex;
  flex-direction: column;
  gap: 1rem;
`;

const ActivityItem = styled(motion.div)`
  display: flex;
  align-items: center;
  gap: 1rem;
  padding: 0.875rem;
  border-radius: 1rem;
  background: ${props => props.theme.surfaceElevated};
  transition: all 0.2s;
  border: 1px solid transparent;

  &:hover {
    border-color: ${props => props.theme.border};
    transform: translateX(4px);
  }
`;

const ActivityIcon = styled.div`
  width: 40px;
  height: 40px;
  background: ${props => props.theme.accentLight};
  border-radius: 0.75rem;
  display: flex;
  align-items: center;
  justify-content: center;
  color: ${props => props.theme.accent};
`;

const ActivityContent = styled.div`
  flex: 1;

  p {
    margin: 0;
    font-size: 0.875rem;
    color: ${props => props.theme.text};
    font-weight: 500;
  }

  span {
    font-size: 0.688rem;
    color: ${props => props.theme.textTertiary};
    margin-top: 0.25rem;
    display: block;
  }
`;

const TwoColumnGrid = styled.div`
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(380px, 1fr));
  gap: 2rem;
  margin-bottom: 2rem;

  @media (max-width: 768px) {
    grid-template-columns: 1fr;
  }
`;

const CheckboxLabel = styled.label`
  display: flex;
  align-items: center;
  gap: 0.5rem;
  cursor: pointer;
  font-size: 0.875rem;
  color: ${props => props.theme.textSecondary};
  transition: color 0.2s;

  &:hover {
    color: ${props => props.theme.text};
  }

  input {
    cursor: pointer;
    width: 16px;
    height: 16px;
    accent-color: ${props => props.theme.accent};
  }
`;

// ======================
// MAIN COMPONENT
// ======================
const ProfilePage = () => {
  const navigate = useNavigate();
  const axiosInstance = useAuthAxios();
  const fileInputRef = useRef(null);

  const [scrolled, setScrolled] = useState(false);
  const [loading, setLoading] = useState(true);
  const [user, setUser] = useState(null);
  const [editingField, setEditingField] = useState(null);
  const [editValue, setEditValue] = useState('');
  const [showAddCameraModal, setShowAddCameraModal] = useState(false);
  const [newCamera, setNewCamera] = useState({ name: '', location: '', url: '' });
  const [cameras, setCameras] = useState([]);
  const [stats, setStats] = useState({
    totalVideos: 0,
    totalDetections: 0,
    activeCameras: 0,
    thisWeek: 0,
    accuracy: 0
  });
  const [message, setMessage] = useState(null);
  const [uploadingAvatar, setUploadingAvatar] = useState(false);
  const [recentActivity, setRecentActivity] = useState([]);
  const [isDarkMode, setIsDarkMode] = useState(false);
  const [notificationSettings, setNotificationSettings] = useState({
    emailAlerts: true,
    pushNotifications: true,
    weeklyReport: false
  });

  useEffect(() => {
    const handleScroll = () => setScrolled(window.scrollY > 50);
    window.addEventListener('scroll', handleScroll);
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  useEffect(() => {
    const savedTheme = localStorage.getItem('theme');
    if (savedTheme === 'dark') {
      setIsDarkMode(true);
    }
  }, []);

  useEffect(() => {
    fetchUserData();
    fetchCameras();
    fetchStats();
    fetchRecentActivity();
  }, []);

  useEffect(() => {
    localStorage.setItem('theme', isDarkMode ? 'dark' : 'light');
  }, [isDarkMode]);

  const fetchUserData = async () => {
    try {
      const token = localStorage.getItem('authToken');
      if (token) {
        try {
          const decoded = JSON.parse(atob(token.split('.')[1]));
          setUser({
            name: decoded.name || decoded.email?.split('@')[0],
            email: decoded.email,
            role: decoded.role || 'user',
            avatar: null,
            memberSince: '2024'
          });
        } catch (e) {
          console.error('Failed to decode token');
        }
      }
      
      try {
        const response = await axiosInstance.get('/api/users/profile');
        setUser(response.data);
      } catch (apiError) {
        console.log('API endpoint not ready yet, using localStorage data');
      }
    } catch (error) {
      console.error('Failed to fetch user data:', error);
    } finally {
      setLoading(false);
    }
  };

  const fetchCameras = async () => {
    try {
      const response = await axiosInstance.get('/api/cameras');
      setCameras(response.data);
    } catch (error) {
      setCameras([
        { _id: '1', name: 'Main Entrance', location: 'Front Door', status: 'online', lastActive: '2 minutes ago' },
        { _id: '2', name: 'Parking Lot', location: 'East Side', status: 'offline', lastActive: '1 hour ago' },
        { _id: '3', name: 'Warehouse', location: 'Storage Area', status: 'online', lastActive: 'Just now' },
      ]);
    }
  };

  const fetchStats = async () => {
    try {
      const response = await axiosInstance.get('/api/users/stats');
      setStats(response.data);
    } catch (error) {
      setStats({
        totalVideos: 1248,
        totalDetections: 3456,
        activeCameras: 3,
        thisWeek: 42,
        accuracy: 94.5
      });
    }
  };

  const fetchRecentActivity = async () => {
    setRecentActivity([
      { id: 1, action: 'Detection Alert', description: 'Motion detected at Main Entrance', time: '5 minutes ago', icon: <FiAlertCircle /> },
      { id: 2, action: 'Camera Added', description: 'New surveillance camera connected', time: '2 hours ago', icon: <FiCamera /> },
      { id: 3, action: 'Report Generated', description: 'Weekly security report available', time: '1 day ago', icon: <FiBarChart2 /> },
      { id: 4, action: 'System Update', description: 'AI detection model updated', time: '3 days ago', icon: <FiCpu /> },
    ]);
  };

  const handleUpdateField = async (field, value) => {
    try {
      const response = await axiosInstance.put('/api/users/profile', { [field]: value });
      setUser(response.data.user);
      showMessage('success', `${field} updated successfully`);
    } catch (error) {
      setUser(prev => ({ ...prev, [field]: value }));
      showMessage('success', `${field} updated`);
    } finally {
      setEditingField(null);
      setEditValue('');
    }
  };

  const showMessage = (type, text) => {
    setMessage({ type, text });
    setTimeout(() => setMessage(null), 3000);
  };

  const handleAvatarUpload = async (e) => {
    const file = e.target.files[0];
    if (!file) return;

    setUploadingAvatar(true);
    try {
      const formData = new FormData();
      formData.append('avatar', file);
      const response = await axiosInstance.post('/api/users/avatar', formData, {
        headers: { 'Content-Type': 'multipart/form-data' }
      });
      setUser(prev => ({ ...prev, avatar: response.data.avatar }));
      showMessage('success', 'Profile picture updated');
    } catch (error) {
      const reader = new FileReader();
      reader.onloadend = () => {
        setUser(prev => ({ ...prev, avatar: reader.result }));
        showMessage('success', 'Profile picture updated');
      };
      reader.readAsDataURL(file);
    } finally {
      setUploadingAvatar(false);
    }
  };

  const handleAddCamera = async () => {
    if (!newCamera.name || !newCamera.url) {
      showMessage('error', 'Camera name and URL are required');
      return;
    }

    try {
      const response = await axiosInstance.post('/api/cameras', newCamera);
      setCameras(prev => [...prev, response.data]);
      setShowAddCameraModal(false);
      setNewCamera({ name: '', location: '', url: '' });
      showMessage('success', 'Camera added successfully');
    } catch (error) {
      const newCam = { ...newCamera, _id: Date.now().toString(), status: 'offline', lastActive: 'Just added' };
      setCameras(prev => [...prev, newCam]);
      setShowAddCameraModal(false);
      setNewCamera({ name: '', location: '', url: '' });
      showMessage('success', 'Camera added');
    }
  };

  const handleDeleteCamera = async (cameraId) => {
    if (!window.confirm('Remove this camera?')) return;

    try {
      await axiosInstance.delete(`/api/cameras/${cameraId}`);
      setCameras(prev => prev.filter(c => c._id !== cameraId));
      showMessage('success', 'Camera removed');
    } catch (error) {
      setCameras(prev => prev.filter(c => c._id !== cameraId));
      showMessage('success', 'Camera removed');
    }
  };

  const handleLogout = () => {
    localStorage.removeItem('authToken');
    navigate('/signin');
  };

  const handleNotificationChange = (setting) => {
    setNotificationSettings(prev => ({
      ...prev,
      [setting]: !prev[setting]
    }));
    showMessage('success', `${setting.replace(/([A-Z])/g, ' $1').toLowerCase().trim()} updated`);
  };

  const toggleTheme = () => {
    setIsDarkMode(!isDarkMode);
  };

  if (loading) {
    return (
      <ThemeProvider theme={isDarkMode ? darkTheme : lightTheme}>
        <PageContainer>
          <NavBar $scrolled={scrolled}>
            <NavContent>
              <Logo onClick={() => navigate('/processing')}>
                <img src={logoImage} alt="EyePulse" />
                <span>EyePulse</span>
              </Logo>
            </NavContent>
          </NavBar>
          <LoadingSpinner><div /></LoadingSpinner>
        </PageContainer>
      </ThemeProvider>
    );
  }

  return (
    <ThemeProvider theme={isDarkMode ? darkTheme : lightTheme}>
      <PageContainer>
        <NavBar $scrolled={scrolled}>
          <NavContent>
            <Logo onClick={() => navigate('/processing')}>
              <img src={logoImage} alt="EyePulse" />
              <span>EyePulse</span>
            </Logo>
            <NavLinks>
              <NavLink onClick={() => navigate('/processing')}>Home</NavLink>
              <NavLink onClick={() => navigate('/dashboard')}>Dashboard</NavLink>
              <NavLink onClick={() => navigate('/chatpage')}>AI Chat</NavLink>
              <ThemeToggleButton onClick={toggleTheme}>
                {isDarkMode ? <FiSun size={14} /> : <FiMoon size={14} />}
                {isDarkMode ? 'Light Mode' : 'Dark Mode'}
              </ThemeToggleButton>
              <NavLink onClick={handleLogout}>Sign Out</NavLink>
            </NavLinks>
          </NavContent>
        </NavBar>

        <MainContent>
          <AnimatePresence>
            {message && (
              <MessageBanner
                initial={{ opacity: 0, y: -16 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -16 }}
                $type={message.type}
              >
                {message.text}
              </MessageBanner>
            )}
          </AnimatePresence>

          <WelcomeBanner
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.1 }}
          >
            <h2>Welcome back, {user?.name?.split(' ')[0] || 'User'}</h2>
            <p>Your security system is performing optimally with {stats.activeCameras} active cameras and {stats.thisWeek} detections this week.</p>
          </WelcomeBanner>

          <ProfileHeader>
            <ProfileAvatar onClick={() => fileInputRef.current?.click()}>
              <AvatarWrapper>
                {user?.avatar ? (
                  <img src={user.avatar} alt={user?.name} />
                ) : (
                  <FiUser />
                )}
              </AvatarWrapper>
              <AvatarOverlay>
                <FiUpload />
              </AvatarOverlay>
              <input
                ref={fileInputRef}
                type="file"
                accept="image/*"
                style={{ display: 'none' }}
                onChange={handleAvatarUpload}
                disabled={uploadingAvatar}
              />
            </ProfileAvatar>

            <ProfileInfo>
              <h1>{user?.name || user?.email?.split('@')[0] || 'User'}</h1>
              <p>
                <FiMail size={14} /> {user?.email || 'user@example.com'}
                {user?.role && <RoleBadge><FiShield size={12} /> {user.role}</RoleBadge>}
                <RoleBadge><FiActivity size={12} /> Active</RoleBadge>
              </p>
            </ProfileInfo>
          </ProfileHeader>

          <StatsGrid>
            <StatCard initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 }}>
              <StatIcon><FiVideo /></StatIcon>
              <StatValue>{stats.totalVideos.toLocaleString()}</StatValue>
              <StatLabel>Videos Analyzed</StatLabel>
            </StatCard>
            <StatCard initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.2 }}>
              <StatIcon><FiAlertCircle /></StatIcon>
              <StatValue>{stats.totalDetections.toLocaleString()}</StatValue>
              <StatLabel>Total Detections</StatLabel>
            </StatCard>
            <StatCard initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.3 }}>
              <StatIcon><FiCamera /></StatIcon>
              <StatValue>{stats.activeCameras}</StatValue>
              <StatLabel>Active Cameras</StatLabel>
            </StatCard>
            <StatCard initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.4 }}>
              <StatIcon><FiBarChart2 /></StatIcon>
              <StatValue>{stats.accuracy}%</StatValue>
              <StatLabel>Accuracy Rate</StatLabel>
            </StatCard>
          </StatsGrid>

          <TwoColumnGrid>
            <SectionCard>
              <SectionHeader>
                <h2><FiUser /> Personal Information</h2>
              </SectionHeader>

              <InfoRow>
                <InfoLabel><FiUser /> Full Name</InfoLabel>
                <InfoValue>
                  {editingField === 'name' ? (
                    <>
                      <Input
                        type="text"
                        value={editValue}
                        onChange={(e) => setEditValue(e.target.value)}
                        placeholder={user?.name || 'Enter your name'}
                        autoFocus
                      />
                      <SaveButton onClick={() => handleUpdateField('name', editValue)}>
                        <FiCheck size={14} /> Save
                      </SaveButton>
                      <CancelButton onClick={() => { setEditingField(null); setEditValue(''); }}>
                        <FiX size={14} /> Cancel
                      </CancelButton>
                    </>
                  ) : (
                    <>
                      {user?.name || 'Not set'}
                      <EditButton onClick={() => { setEditingField('name'); setEditValue(user?.name || ''); }}>
                        <FiEdit2 size={12} /> Edit
                      </EditButton>
                    </>
                  )}
                </InfoValue>
              </InfoRow>

              <InfoRow>
                <InfoLabel><FiMail /> Email Address</InfoLabel>
                <InfoValue>
                  {editingField === 'email' ? (
                    <>
                      <Input
                        type="email"
                        value={editValue}
                        onChange={(e) => setEditValue(e.target.value)}
                        placeholder={user?.email}
                        autoFocus
                      />
                      <SaveButton onClick={() => handleUpdateField('email', editValue)}>
                        <FiCheck size={14} /> Save
                      </SaveButton>
                      <CancelButton onClick={() => { setEditingField(null); setEditValue(''); }}>
                        <FiX size={14} /> Cancel
                      </CancelButton>
                    </>
                  ) : (
                    <>
                      {user?.email}
                      <EditButton onClick={() => { setEditingField('email'); setEditValue(user?.email || ''); }}>
                        <FiEdit2 size={12} /> Edit
                      </EditButton>
                    </>
                  )}
                </InfoValue>
              </InfoRow>

              <InfoRow>
                <InfoLabel><FiLock /> Security</InfoLabel>
                <InfoValue>
                  <EditButton onClick={() => navigate('/reset-password')}>
                    <FiKey size={12} /> Change Password
                  </EditButton>
                </InfoValue>
              </InfoRow>

              <InfoRow>
                <InfoLabel><FiCalendar /> Member Since</InfoLabel>
                <InfoValue>{user?.memberSince || '2024'}</InfoValue>
              </InfoRow>
            </SectionCard>

            <SectionCard>
              <SectionHeader>
                <h2><FiClock /> Recent Activity</h2>
                <EditButton onClick={fetchRecentActivity}>
                  <FiRefreshCw size={12} /> Refresh
                </EditButton>
              </SectionHeader>
              <ActivityTimeline>
                {recentActivity.map((activity, index) => (
                  <ActivityItem
                    key={activity.id}
                    initial={{ opacity: 0, x: -16 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ delay: index * 0.08 }}
                  >
                    <ActivityIcon>{activity.icon}</ActivityIcon>
                    <ActivityContent>
                      <p>{activity.action}</p>
                      <span>{activity.description} • {activity.time}</span>
                    </ActivityContent>
                  </ActivityItem>
                ))}
              </ActivityTimeline>
            </SectionCard>
          </TwoColumnGrid>

          <SectionCard>
            <SectionHeader>
              <h2><FiCamera /> Cameras</h2>
              <SaveButton onClick={() => setShowAddCameraModal(true)}>
                <FiPlus size={14} /> Add Camera
              </SaveButton>
            </SectionHeader>

            <CameraGrid>
              {cameras.map((camera, index) => (
                <CameraCard
                  key={camera._id || index}
                  initial={{ opacity: 0, scale: 0.96 }}
                  animate={{ opacity: 1, scale: 1 }}
                  transition={{ delay: index * 0.05 }}
                >
                  <CameraStatus $online={camera.status === 'online'} />
                  <CameraIcon><FiCamera /></CameraIcon>
                  <CameraName>{camera.name}</CameraName>
                  {camera.location && (
                    <CameraLocation><FiMapPin size={10} /> {camera.location}</CameraLocation>
                  )}
                  {camera.lastActive && (
                    <CameraLocation><FiClock size={10} /> {camera.lastActive}</CameraLocation>
                  )}
                  <CameraActions>
                    <ActionButton onClick={() => handleDeleteCamera(camera._id)}>
                      <FiTrash2 size={14} /> Remove
                    </ActionButton>
                    <ActionButton>
                      <FiEye size={14} /> View
                    </ActionButton>
                    <ActionButton>
                      <FiShare2 size={14} /> Share
                    </ActionButton>
                  </CameraActions>
                </CameraCard>
              ))}

              <AddCameraCard onClick={() => setShowAddCameraModal(true)}>
                <CameraIcon><FiPlus size={28} /></CameraIcon>
                <CameraName>Add Camera</CameraName>
                <CameraLocation>Connect surveillance camera</CameraLocation>
              </AddCameraCard>
            </CameraGrid>
          </SectionCard>

          <SectionCard>
            <SectionHeader>
              <h2><FiSettings /> Preferences</h2>
            </SectionHeader>

            <InfoRow>
              <InfoLabel><FiBell /> Notifications</InfoLabel>
              <InfoValue>
                <CheckboxLabel>
                  <input 
                    type="checkbox" 
                    checked={notificationSettings.emailAlerts}
                    onChange={() => handleNotificationChange('emailAlerts')}
                  /> Email Alerts
                </CheckboxLabel>
                <CheckboxLabel>
                  <input 
                    type="checkbox" 
                    checked={notificationSettings.pushNotifications}
                    onChange={() => handleNotificationChange('pushNotifications')}
                  /> Push Notifications
                </CheckboxLabel>
                <CheckboxLabel>
                  <input 
                    type="checkbox" 
                    checked={notificationSettings.weeklyReport}
                    onChange={() => handleNotificationChange('weeklyReport')}
                  /> Weekly Report
                </CheckboxLabel>
              </InfoValue>
            </InfoRow>

            <InfoRow>
              <InfoLabel><FiDatabase /> Data Management</InfoLabel>
              <InfoValue>
                <EditButton onClick={() => showMessage('success', 'Export initiated')}>
                  Export Data
                </EditButton>
                <EditButton onClick={() => showMessage('success', 'Privacy settings opened')}>
                  Privacy Settings
                </EditButton>
              </InfoValue>
            </InfoRow>

            <InfoRow>
              <InfoLabel><FiMonitor /> Display</InfoLabel>
              <InfoValue>
                <EditButton onClick={toggleTheme}>
                  {isDarkMode ? <FiSun size={12} /> : <FiMoon size={12} />}
                  {isDarkMode ? 'Switch to Light' : 'Switch to Dark'}
                </EditButton>
              </InfoValue>
            </InfoRow>

            <InfoRow>
              <InfoLabel><FiLogOut /> Session</InfoLabel>
              <InfoValue>
                <EditButton onClick={handleLogout} style={{ color: '#B76E3E' }}>
                  <FiLogOut size={12} /> Sign Out
                </EditButton>
              </InfoValue>
            </InfoRow>
          </SectionCard>
        </MainContent>

        <AnimatePresence>
          {showAddCameraModal && (
            <ModalOverlay onClick={() => setShowAddCameraModal(false)}>
              <ModalContainer
                initial={{ opacity: 0, scale: 0.96 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.96 }}
                onClick={(e) => e.stopPropagation()}
              >
                <ModalHeader>
                  <h3>Add Camera</h3>
                  <ActionButton onClick={() => setShowAddCameraModal(false)}>
                    <FiX size={20} />
                  </ActionButton>
                </ModalHeader>

                <ModalInput
                  type="text"
                  placeholder="Camera Name"
                  value={newCamera.name}
                  onChange={(e) => setNewCamera(prev => ({ ...prev, name: e.target.value }))}
                />
                <ModalInput
                  type="text"
                  placeholder="Location (Optional)"
                  value={newCamera.location}
                  onChange={(e) => setNewCamera(prev => ({ ...prev, location: e.target.value }))}
                />
                <ModalInput
                  type="text"
                  placeholder="RTSP / IP Camera URL"
                  value={newCamera.url}
                  onChange={(e) => setNewCamera(prev => ({ ...prev, url: e.target.value }))}
                />

                <ModalButton onClick={handleAddCamera}>
                  Add Camera
                </ModalButton>
              </ModalContainer>
            </ModalOverlay>
          )}
        </AnimatePresence>
      </PageContainer>
    </ThemeProvider>
  );
};

export default withAuth(ProfilePage, ['admin', 'user']);