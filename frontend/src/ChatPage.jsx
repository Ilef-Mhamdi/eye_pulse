import React, { useEffect, useMemo, useRef, useState, useCallback } from "react";
import styled, { keyframes, createGlobalStyle, css } from "styled-components";
import { useNavigate } from "react-router-dom";
import withAuth from "./utils/withauth";

const logoImage = require("./components/logo_eyepulse (1).png");

// ─────────────────────────────────────────────────────────────
// GLOBAL
// ─────────────────────────────────────────────────────────────
const GlobalStyle = createGlobalStyle`
  @import url('https://fonts.googleapis.com/css2?family=Playfair+Display:ital,wght@0,400;0,500;0,600;0,700;1,400;1,500&family=Inter:wght@300;400;500;600;700&display=swap');

  *, *::before, *::after { box-sizing: border-box; margin: 0; padding: 0; }

  body {
    font-family: 'Inter', system-ui, sans-serif;
    background: linear-gradient(135deg, #F8F5F0 0%, #F0EAE0 100%);
    overflow: hidden;
    -webkit-font-smoothing: antialiased;
  }

  ::-webkit-scrollbar { width: 8px; height: 8px; }
  ::-webkit-scrollbar-track { background: rgba(199,168,123,0.05); border-radius: 4px; }
  ::-webkit-scrollbar-thumb { background: rgba(199,168,123,0.4); border-radius: 4px; }
  ::-webkit-scrollbar-thumb:hover { background: rgba(199,168,123,0.6); }
`;

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL || "http://localhost:5000";

// ─────────────────────────────────────────────────────────────
// ANIMATIONS
// ─────────────────────────────────────────────────────────────
const fadeUp = keyframes`
  from { opacity: 0; transform: translateY(20px); }
  to   { opacity: 1; transform: translateY(0); }
`;

const fadeIn = keyframes`
  from { opacity: 0; }
  to   { opacity: 1; }
`;

const msgIn = keyframes`
  from { opacity: 0; transform: translateY(10px); }
  to   { opacity: 1; transform: translateY(0); }
`;

const blink = keyframes`
  0%, 100% { opacity: 0.3; transform: scale(0.8); }
  50%       { opacity: 1;   transform: scale(1); }
`;

const shimmerLine = keyframes`
  0%   { background-position: -200% center; }
  100% { background-position:  200% center; }
`;

const slideInLeft = keyframes`
  from { opacity: 0; transform: translateX(-30px); }
  to   { opacity: 1; transform: translateX(0); }
`;

const slideInRight = keyframes`
  from { opacity: 0; transform: translateX(30px); }
  to   { opacity: 1; transform: translateX(0); }
`;

const float = keyframes`
  0%, 100% { transform: translateY(0px); }
  50% { transform: translateY(-8px); }
`;

const glowPulse = keyframes`
  0%, 100% { box-shadow: 0 0 20px rgba(199,168,123,0.1); }
  50% { box-shadow: 0 0 40px rgba(199,168,123,0.2); }
`;

// ─────────────────────────────────────────────────────────────
// PAGE SHELL
// ─────────────────────────────────────────────────────────────
const Page = styled.div`
  height: 100vh;
  width: 100vw;
  display: flex;
  background: linear-gradient(135deg, #F8F5F0 0%, #F0EAE0 100%);
  position: relative;
  overflow: hidden;
`;

const BackgroundDecoration = styled.div`
  position: absolute;
  inset: 0;
  pointer-events: none;
  z-index: 0;
  
  &::before {
    content: '';
    position: absolute;
    top: -50%;
    right: -20%;
    width: 80%;
    height: 150%;
    background: radial-gradient(circle, rgba(199,168,123,0.08) 0%, transparent 70%);
    border-radius: 50%;
  }
  
  &::after {
    content: '';
    position: absolute;
    bottom: -30%;
    left: -10%;
    width: 60%;
    height: 120%;
    background: radial-gradient(circle, rgba(199,168,123,0.05) 0%, transparent 70%);
    border-radius: 50%;
  }
`;

// ─────────────────────────────────────────────────────────────
// SIDEBAR HISTORY
// ─────────────────────────────────────────────────────────────
const Sidebar = styled.aside`
  width: 320px;
  background: rgba(255,255,255,0.85);
  backdrop-filter: blur(20px);
  border-right: 1px solid rgba(199,168,123,0.2);
  display: flex;
  flex-direction: column;
  position: relative;
  z-index: 10;
  animation: ${slideInLeft} 0.6s ease both;
  flex-shrink: 0;
  box-shadow: 4px 0 20px rgba(0,0,0,0.03);
`;

const SidebarHeader = styled.div`
  padding: 28px 24px;
  border-bottom: 1px solid rgba(199,168,123,0.15);
  background: linear-gradient(135deg, rgba(255,255,255,0.95), rgba(255,255,255,0.8));
  
  h3 {
    font-family: 'Playfair Display', serif;
    font-size: 1.2rem;
    font-weight: 600;
    color: #2E241F;
    letter-spacing: 0.02em;
    margin-bottom: 6px;
  }
  
  p {
    font-size: 0.75rem;
    color: #A09080;
    letter-spacing: 0.03em;
    font-weight: 400;
  }
`;

const NewChatBtn = styled.button`
  margin: 16px 20px;
  padding: 12px 20px;
  background: linear-gradient(135deg, #2E241F 0%, #4A3525 100%);
  border: none;
  border-radius: 14px;
  color: #F5EAD8;
  font-size: 0.85rem;
  font-weight: 600;
  cursor: pointer;
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 10px;
  transition: all 0.3s ease;
  box-shadow: 0 4px 15px rgba(46,36,31,0.2);
  
  &:hover {
    transform: translateY(-2px);
    box-shadow: 0 8px 25px rgba(46,36,31,0.3);
    background: linear-gradient(135deg, #3C2A1F 0%, #5E3D25 100%);
  }
  
  &:active {
    transform: translateY(0);
  }
  
  svg {
    width: 18px;
    height: 18px;
  }
`;

const HistoryList = styled.div`
  flex: 1;
  overflow-y: auto;
  padding: 0 16px 20px;
`;

const HistoryItem = styled.div`
  padding: 14px;
  margin-bottom: 10px;
  border-radius: 14px;
  cursor: pointer;
  transition: all 0.25s ease;
  background: ${props => props.active ? 'linear-gradient(135deg, rgba(199,168,123,0.15), rgba(199,168,123,0.08))' : 'transparent'};
  border: 1px solid ${props => props.active ? 'rgba(199,168,123,0.3)' : 'transparent'};
  position: relative;
  
  &:hover {
    background: linear-gradient(135deg, rgba(199,168,123,0.1), rgba(199,168,123,0.05));
    border-color: rgba(199,168,123,0.2);
    transform: translateX(4px);
  }
`;

const HistoryTitle = styled.div`
  font-size: 0.85rem;
  font-weight: 600;
  color: #2E241F;
  margin-bottom: 4px;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
  font-family: 'Playfair Display', serif;
`;

const HistoryPreview = styled.div`
  font-size: 0.7rem;
  color: #A09080;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
  margin-bottom: 6px;
  line-height: 1.3;
`;

const HistoryTime = styled.div`
  font-size: 0.6rem;
  color: #C7A87B;
  display: flex;
  align-items: center;
  gap: 6px;
  font-weight: 500;
  
  svg {
    width: 10px;
    height: 10px;
  }
`;

const DeleteHistoryBtn = styled.button`
  position: absolute;
  right: 12px;
  top: 50%;
  transform: translateY(-50%);
  background: rgba(255,255,255,0.9);
  border: 1px solid rgba(199,168,123,0.2);
  border-radius: 8px;
  width: 26px;
  height: 26px;
  cursor: pointer;
  opacity: 0;
  transition: all 0.2s ease;
  color: #C7A87B;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 12px;
  
  ${HistoryItem}:hover & {
    opacity: 1;
  }
  
  &:hover {
    background: #E07A5F;
    color: white;
    border-color: #E07A5F;
  }
`;

// ─────────────────────────────────────────────────────────────
// MAIN CONTENT
// ─────────────────────────────────────────────────────────────
const MainContent = styled.div`
  flex: 1;
  display: flex;
  flex-direction: column;
  overflow: hidden;
  position: relative;
  z-index: 2;
`;

// ─────────────────────────────────────────────────────────────
// TOP NAV
// ─────────────────────────────────────────────────────────────
const Nav = styled.nav`
  height: 70px;
  flex-shrink: 0;
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 0 40px;
  background: rgba(255,255,255,0.7);
  backdrop-filter: blur(20px);
  border-bottom: 1px solid rgba(199,168,123,0.15);
  position: relative;
  z-index: 10;
  animation: ${fadeUp} 0.6s ease both;
  box-shadow: 0 2px 20px rgba(0,0,0,0.02);
`;

const NavBrand = styled.div`
  display: flex;
  align-items: center;
  gap: 12px;

  img {
    height: 38px;
    width: auto;
    filter: drop-shadow(0 2px 6px rgba(0,0,0,0.1));
    transition: transform 0.3s ease;
    
    &:hover {
      transform: scale(1.05);
    }
  }
`;

const BrandText = styled.div``;

const BrandName = styled.div`
  font-family: 'Playfair Display', Georgia, serif;
  font-size: 1.2rem;
  font-weight: 600;
  color: #2E241F;
  letter-spacing: 0.02em;
  line-height: 1.2;
`;

const BrandSub = styled.div`
  font-size: 0.65rem;
  color: #C7A87B;
  letter-spacing: 0.25em;
  text-transform: uppercase;
  margin-top: 3px;
  font-weight: 600;
`;

const NavCenter = styled.div`
  position: absolute;
  left: 50%;
  transform: translateX(-50%);
  display: flex;
  flex-direction: column;
  align-items: center;
`;

const NavTitle = styled.div`
  font-family: 'Playfair Display', serif;
  font-size: 1rem;
  font-weight: 500;
  font-style: italic;
  color: #4A3828;
  letter-spacing: 0.03em;
`;

const NavDot = styled.div`
  width: 25px;
  height: 1.5px;
  background: linear-gradient(90deg, transparent, #C7A87B, transparent);
  margin-top: 4px;
  animation: ${shimmerLine} 3s ease-in-out infinite;
  background-size: 200% auto;
`;

const NavRight = styled.div`
  display: flex;
  align-items: center;
  gap: 20px;
`;

const ApiPill = styled.div`
  display: flex;
  align-items: center;
  gap: 8px;
  font-size: 0.75rem;
  font-weight: 600;
  color: ${p => p.ok ? '#5A8A5E' : '#A05A3A'};
  letter-spacing: 0.05em;
  padding: 6px 14px;
  background: rgba(255,255,255,0.5);
  border-radius: 99px;
  backdrop-filter: blur(10px);

  &::before {
    content: '';
    width: 7px;
    height: 7px;
    border-radius: 50%;
    background: ${p => p.ok ? '#7DC98A' : '#E07A5F'};
    box-shadow: ${p => p.ok ? '0 0 8px rgba(125,201,138,0.6)' : '0 0 8px rgba(224,122,95,0.6)'};
    animation: ${glowPulse} 2s infinite;
  }
`;

const ReturnBtn = styled.button`
  display: flex;
  align-items: center;
  gap: 8px;
  background: rgba(255,255,255,0.8);
  border: 1.5px solid rgba(199,168,123,0.3);
  border-radius: 99px;
  padding: 8px 20px;
  font-family: 'Inter', sans-serif;
  font-size: 0.8rem;
  font-weight: 600;
  color: #6B5240;
  cursor: pointer;
  letter-spacing: 0.08em;
  text-transform: uppercase;
  transition: all 0.3s ease;
  backdrop-filter: blur(10px);

  svg { 
    transition: transform 0.3s ease;
    width: 12px;
    height: 12px;
  }

  &:hover {
    background: rgba(255,255,255,0.95);
    border-color: #C7A87B;
    color: #3E2C1F;
    transform: translateX(-2px);
    svg { transform: translateX(-4px); }
  }
`;

// ─────────────────────────────────────────────────────────────
// BODY
// ─────────────────────────────────────────────────────────────
const Body = styled.div`
  flex: 1;
  display: flex;
  justify-content: center;
  overflow: hidden;
  padding: 0 48px;
  position: relative;
  z-index: 2;
`;

const ChatColumn = styled.div`
  width: 100%;
  max-width: 1000px;
  display: flex;
  flex-direction: column;
  overflow: hidden;
  height: 100%;
`;

// ─────────────────────────────────────────────────────────────
// SCROLLABLE CONTENT
// ─────────────────────────────────────────────────────────────
const ScrollableContent = styled.div`
  flex: 1;
  overflow-y: auto;
  display: flex;
  flex-direction: column;
  gap: 16px;
  padding: 16px 0;
`;

// ─────────────────────────────────────────────────────────────
// WELCOME STATE
// ─────────────────────────────────────────────────────────────
const WelcomeWrap = styled.div`
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  padding: 30px 20px 40px 20px;
  gap: 24px;
  animation: ${fadeIn} 0.8s ease both;
  min-height: auto;
`;

const WelcomeIconRing = styled.div`
  position: relative;
  width: 80px;
  height: 80px;
  animation: ${float} 3s ease-in-out infinite;
  margin-top: 0;
`;

const WelcomeIconOuter = styled.div`
  position: absolute;
  inset: 0;
  border-radius: 50%;
  border: 2px solid rgba(199,168,123,0.3);
  animation: ${float} 3s ease-in-out infinite reverse;

  &::before {
    content: '';
    position: absolute;
    top: -3px;
    left: 50%;
    transform: translateX(-50%);
    width: 5px;
    height: 5px;
    border-radius: 50%;
    background: #C7A87B;
    box-shadow: 0 0 10px rgba(199,168,123,0.8);
  }
`;

const WelcomeIconInner = styled.div`
  position: absolute;
  inset: 10px;
  border-radius: 50%;
  background: linear-gradient(135deg, #FFFFFF, #F0EAE0);
  border: 2px solid rgba(199,168,123,0.25);
  display: flex;
  align-items: center;
  justify-content: center;
  box-shadow: 0 8px 30px rgba(199,168,123,0.2), inset 0 2px 0 rgba(255,255,255,0.9);

  img {
    width: 35px;
    height: 35px;
    object-fit: contain;
    filter: drop-shadow(0 2px 6px rgba(0,0,0,0.1));
  }
`;

const WelcomeHeading = styled.div`
  font-family: 'Playfair Display', Georgia, serif;
  font-size: 1.8rem;
  font-weight: 500;
  color: #2E241F;
  text-align: center;
  line-height: 1.3;
  letter-spacing: -0.01em;
  margin-top: 0;

  em {
    font-style: italic;
    color: #C7A87B;
    font-weight: 600;
  }
`;

const WelcomeSub = styled.div`
  font-size: 0.85rem;
  color: #A09080;
  text-align: center;
  letter-spacing: 0.02em;
  line-height: 1.5;
  max-width: 460px;
  font-weight: 400;
  margin-top: -5px;
`;

const CapGrid = styled.div`
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: 14px;
  width: 100%;
  margin-top: 16px;
`;

const CapCard = styled.div`
  background: rgba(255,255,255,0.9);
  border: 1px solid rgba(199,168,123,0.2);
  border-radius: 16px;
  padding: 16px 14px;
  cursor: pointer;
  transition: all 0.35s ease;
  backdrop-filter: blur(10px);
  box-shadow: 0 4px 15px rgba(0,0,0,0.03);

  &:hover {
    border-color: rgba(199,168,123,0.5);
    box-shadow: 0 8px 20px rgba(0,0,0,0.1);
    transform: translateY(-4px);
    background: #FFFFFF;
  }
`;

const CapIcon = styled.div`
  width: 40px;
  height: 40px;
  border-radius: 12px;
  background: linear-gradient(135deg, rgba(199,168,123,0.15), rgba(199,168,123,0.05));
  border: 1px solid rgba(199,168,123,0.2);
  display: flex;
  align-items: center;
  justify-content: center;
  margin-bottom: 12px;

  svg {
    width: 20px;
    height: 20px;
    color: #C7A87B;
  }
`;

const CapTitle = styled.div`
  font-size: 0.85rem;
  font-weight: 600;
  color: #3E2C1F;
  margin-bottom: 6px;
  letter-spacing: 0.01em;
  font-family: 'Playfair Display', serif;
`;

const CapDesc = styled.div`
  font-size: 0.7rem;
  color: #9A8570;
  line-height: 1.4;
`;

// ─────────────────────────────────────────────────────────────
// CONTEXT BANNER
// ─────────────────────────────────────────────────────────────
const CtxBanner = styled.div`
  display: flex;
  align-items: center;
  gap: 16px;
  padding: 14px 20px;
  background: rgba(255,255,255,0.9);
  border: 1px solid rgba(199,168,123,0.25);
  border-radius: 16px;
  backdrop-filter: blur(12px);
  animation: ${slideInRight} 0.4s ease;
  box-shadow: 0 4px 20px rgba(0,0,0,0.05);
  flex-shrink: 0;
`;

const CtxThumb = styled.div`
  width: 48px;
  height: 48px;
  border-radius: 12px;
  overflow: hidden;
  border: 1px solid rgba(199,168,123,0.25);
  background: #EDE5D8;
  display: grid;
  place-items: center;
  flex-shrink: 0;
  box-shadow: 0 2px 8px rgba(0,0,0,0.05);

  img { width: 100%; height: 100%; object-fit: cover; }
`;

const CtxDetails = styled.div`
  flex: 1;
  min-width: 0;

  .label {
    font-size: 0.65rem;
    text-transform: uppercase;
    letter-spacing: 0.2em;
    color: #C7A87B;
    font-weight: 700;
    margin-bottom: 4px;
  }

  .name {
    font-size: 0.9rem;
    font-weight: 600;
    color: #2E241F;
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
    font-family: 'Playfair Display', serif;
  }
`;

const CtxChips = styled.div`
  display: flex;
  gap: 6px;
  flex-wrap: wrap;
  margin-top: 6px;
`;

const CtxChip = styled.span`
  font-size: 0.65rem;
  font-weight: 600;
  padding: 3px 10px;
  border-radius: 99px;
  border: 1px solid ${p => p.border || 'rgba(199,168,123,0.22)'};
  background: ${p => p.bg || 'rgba(199,168,123,0.08)'};
  color: ${p => p.color || '#8B6E45'};
`;

// ─────────────────────────────────────────────────────────────
// MESSAGES
// ─────────────────────────────────────────────────────────────
const Messages = styled.div`
  display: flex;
  flex-direction: column;
  gap: 20px;
`;

const MsgRow = styled.div`
  display: flex;
  justify-content: ${p => p.user ? 'flex-end' : 'flex-start'};
  animation: ${msgIn} 0.4s ease both;
`;

const MsgGroup = styled.div`
  display: flex;
  align-items: flex-start;
  gap: 12px;
  max-width: 75%;
  ${p => p.user && 'flex-direction: row-reverse;'}
`;

const Avatar = styled.div`
  width: 36px;
  height: 36px;
  border-radius: 50%;
  flex-shrink: 0;
  display: grid;
  place-items: center;
  font-size: 0.8rem;
  font-weight: 700;
  letter-spacing: 0.02em;
  margin-top: 2px;

  ${p => p.user ? css`
    background: linear-gradient(135deg, #3C2A1F, #5E3D25);
    color: #F5EAD8;
    box-shadow: 0 4px 15px rgba(60,42,31,0.25);
  ` : css`
    background: linear-gradient(135deg, #EDE5D8, #E0D4C0);
    color: #6B5030;
    border: 1px solid rgba(199,168,123,0.3);
    box-shadow: 0 3px 12px rgba(0,0,0,0.08);
  `}
`;

const AiAvatar = styled.div`
  width: 36px;
  height: 36px;
  border-radius: 50%;
  flex-shrink: 0;
  display: grid;
  place-items: center;
  background: linear-gradient(135deg, #FFFFFF, #F5F0E8);
  border: 1px solid rgba(199,168,123,0.3);
  box-shadow: 0 3px 12px rgba(0,0,0,0.08);
  margin-top: 2px;
  overflow: hidden;
  padding: 6px;

  img { width: 100%; height: 100%; object-fit: contain; }
`;

const BubbleWrap = styled.div`
  display: flex;
  flex-direction: column;
  gap: 4px;
  ${p => p.user && 'align-items: flex-end;'}
`;

const Bubble = styled.div`
  padding: 12px 20px;
  font-size: 0.9rem;
  line-height: 1.5;
  font-weight: 400;
  letter-spacing: 0.01em;
  white-space: pre-wrap;
  word-break: break-word;

  ${p => p.user ? css`
    background: linear-gradient(135deg, #2E241F 0%, #4A3525 100%);
    color: #F5EAD8;
    border-radius: 20px 20px 6px 20px;
    box-shadow: 0 6px 20px rgba(46,36,31,0.2);
  ` : css`
    background: #FFFFFF;
    color: #2E241F;
    border: 1px solid rgba(199,168,123,0.2);
    border-radius: 20px 20px 20px 6px;
    box-shadow: 0 4px 15px rgba(0,0,0,0.06);
  `}
`;

const BubbleMeta = styled.div`
  font-size: 0.65rem;
  color: #C0AE98;
  letter-spacing: 0.05em;
  padding: 0 6px;
  font-weight: 500;
`;

const FramesGrid = styled.div`
  margin-top: 10px;
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(120px, 1fr));
  gap: 8px;
`;

const FrameCard = styled.a`
  text-decoration: none;
  border-radius: 10px;
  overflow: hidden;
  border: 1px solid rgba(199,168,123,0.2);
  background: #FDFAF5;
  transition: all 0.3s ease;
  display: block;

  &:hover {
    border-color: #C7A87B;
    box-shadow: 0 6px 20px rgba(0,0,0,0.12);
    transform: translateY(-2px);
  }

  img { width: 100%; height: 70px; object-fit: cover; display: block; }
  .info { padding: 8px 10px; font-size: 0.65rem; color: #8B7055; line-height: 1.4; }
  .info strong { display: block; color: #4A3525; font-size: 0.7rem; margin-bottom: 3px; }
`;

// Typing
const TypingRow = styled.div`
  display: flex;
  align-items: center;
  gap: 12px;
  animation: ${msgIn} 0.4s ease;
`;

const TypingBubble = styled.div`
  background: #FFFFFF;
  border: 1px solid rgba(199,168,123,0.2);
  border-radius: 20px 20px 20px 6px;
  padding: 12px 20px;
  display: flex;
  gap: 6px;
  align-items: center;
  box-shadow: 0 4px 15px rgba(0,0,0,0.06);
`;

const TDot = styled.span`
  width: 7px;
  height: 7px;
  border-radius: 50%;
  background: #C7A87B;
  display: inline-block;
  animation: ${blink} 1.2s ease-in-out infinite;
  animation-delay: ${p => p.d || '0s'};
`;

// ─────────────────────────────────────────────────────────────
// DIVIDER
// ─────────────────────────────────────────────────────────────
const Divider = styled.div`
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 8px 0 6px;
  flex-shrink: 0;
`;

const DividerLine = styled.div`
  flex: 1;
  height: 1px;
  background: linear-gradient(90deg, transparent, rgba(199,168,123,0.35), transparent);
`;

const DividerLabel = styled.div`
  font-size: 0.6rem;
  color: #C0AE98;
  letter-spacing: 0.2em;
  text-transform: uppercase;
  font-weight: 600;
`;

// ─────────────────────────────────────────────────────────────
// SUGGESTIONS
// ─────────────────────────────────────────────────────────────
const Suggestions = styled.div`
  display: flex;
  flex-wrap: wrap;
  gap: 10px;
  padding: 0 0 12px;
  flex-shrink: 0;
`;

const SuggestBtn = styled.button`
  background: rgba(255,255,255,0.85);
  border: 1px solid rgba(199,168,123,0.25);
  border-radius: 99px;
  padding: 8px 18px;
  font-family: 'Inter', sans-serif;
  font-size: 0.82rem;
  font-weight: 500;
  color: #7A6045;
  cursor: pointer;
  transition: all 0.3s ease;
  letter-spacing: 0.02em;
  backdrop-filter: blur(10px);

  &:hover {
    background: #FFFFFF;
    border-color: #C7A87B;
    color: #3E2C1F;
    box-shadow: 0 4px 12px rgba(0,0,0,0.1);
    transform: translateY(-1px);
  }
`;

// ─────────────────────────────────────────────────────────────
// INPUT BAR
// ─────────────────────────────────────────────────────────────
const InputArea = styled.div`
  padding: 8px 0 16px;
  flex-shrink: 0;
  background: linear-gradient(to top, rgba(248,245,240,1) 0%, rgba(248,245,240,0.95) 100%);
`;

const InputCard = styled.form`
  display: flex;
  align-items: center;
  gap: 8px;
  background: #FFFFFF;
  border: 2px solid rgba(199,168,123,0.3);
  border-radius: 50px;
  padding: 4px 4px 4px 20px;
  box-shadow: 0 6px 20px rgba(0,0,0,0.08);
  transition: all 0.35s ease;

  &:focus-within {
    border-color: rgba(199,168,123,0.7);
    box-shadow: 0 8px 25px rgba(0,0,0,0.12), 0 0 0 3px rgba(199,168,123,0.1);
  }
`;

const TextInput = styled.input`
  flex: 1;
  border: none;
  background: transparent;
  font-family: 'Inter', sans-serif;
  font-size: 0.85rem;
  font-weight: 500;
  color: #2E241F;
  outline: none;
  letter-spacing: 0.01em;
  padding: 10px 0;

  &::placeholder {
    color: #C8B8A2;
    font-weight: 400;
    font-size: 0.85rem;
  }
`;

const SendButton = styled.button`
  width: 42px;
  height: 42px;
  border-radius: 50%;
  border: none;
  flex-shrink: 0;
  cursor: ${p => p.disabled ? 'not-allowed' : 'pointer'};
  display: grid;
  place-items: center;
  transition: all 0.3s ease;

  ${p => p.disabled ? css`
    background: #EDE7DC;
    svg { color: #C4B09A; }
  ` : css`
    background: linear-gradient(135deg, #2E241F 0%, #54382A 100%);
    box-shadow: 0 4px 12px rgba(46,36,31,0.3);
    svg { color: #F5EAD8; }

    &:hover {
      transform: translateY(-2px) scale(1.05);
      box-shadow: 0 6px 18px rgba(46,36,31,0.4);
    }
    &:active { transform: translateY(0) scale(1); }
  `}

  svg {
    width: 16px;
    height: 16px;
  }
`;

const ErrBar = styled.div`
  margin-top: 8px;
  padding: 8px 16px;
  background: rgba(180,60,30,0.08);
  border: 1px solid rgba(180,60,30,0.2);
  border-radius: 10px;
  font-size: 0.75rem;
  color: #A04030;
  font-weight: 500;
`;

const FooterLine = styled.div`
  text-align: center;
  font-size: 0.6rem;
  color: #C8B8A2;
  letter-spacing: 0.2em;
  text-transform: uppercase;
  margin-top: 10px;
  font-weight: 600;
`;

// ─────────────────────────────────────────────────────────────
// ICONS
// ─────────────────────────────────────────────────────────────
const ArrowIcon = () => (
  <svg width="12" height="12" viewBox="0 0 24 24" fill="none"
    stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
    <path d="M19 12H5M12 5l-7 7 7 7"/>
  </svg>
);

const SendIcon = () => (
  <svg viewBox="0 0 24 24" fill="none"
    stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <line x1="22" y1="2" x2="11" y2="13"/>
    <polygon points="22 2 15 22 11 13 2 9 22 2"/>
  </svg>
);

const IconEye = () => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8"
    strokeLinecap="round" strokeLinejoin="round">
    <path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7-10-7-10-7z"/>
    <circle cx="12" cy="12" r="3"/>
  </svg>
);

const IconGrid = () => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8"
    strokeLinecap="round" strokeLinejoin="round">
    <rect x="3" y="3" width="7" height="7"/><rect x="14" y="3" width="7" height="7"/>
    <rect x="3" y="14" width="7" height="7"/><rect x="14" y="14" width="7" height="7"/>
  </svg>
);

const IconClock = () => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8"
    strokeLinecap="round" strokeLinejoin="round">
    <circle cx="12" cy="12" r="9"/>
    <polyline points="12 6 12 12 16 14"/>
  </svg>
);

const PlusIcon = () => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"
    strokeLinecap="round" strokeLinejoin="round">
    <line x1="12" y1="5" x2="12" y2="19"/>
    <line x1="5" y1="12" x2="19" y2="12"/>
  </svg>
);

const HistoryIcon = () => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8"
    strokeLinecap="round" strokeLinejoin="round">
    <circle cx="12" cy="12" r="10"/>
    <polyline points="12 6 12 12 16 14"/>
  </svg>
);

// ─────────────────────────────────────────────────────────────
// HELPERS
// ─────────────────────────────────────────────────────────────
const num = (v, f = 0) => { const n = Number(v); return Number.isFinite(n) ? n : f; };
const fmtClock = s => {
  const t = Math.max(0, num(s));
  const m = Math.floor(t / 60);
  return `${String(m).padStart(2, "0")}:${(t - m * 60).toFixed(2).padStart(5, "0")}`;
};

const fmtTime = () => {
  const now = new Date();
  return now.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
};

// ✅ FIX : convertir un ISO timestamp en heure lisible HH:MM
const fmtTimestamp = (isoOrStr) => {
  if (!isoOrStr) return "";
  try {
    const d = new Date(isoOrStr);
    if (isNaN(d.getTime())) return isoOrStr;
    return d.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
  } catch {
    return isoOrStr;
  }
};

const buildCtx = ev => {
  if (!ev || typeof ev !== "object") return {};
  const clipId = ev.clipId || null, score = num(ev.score), ts = num(ev.clipTimestampSec);
  const fc = Array.isArray(ev.frameCaptions)
    ? ev.frameCaptions.map(f => ({ clipId, timestamp: num(f?.timestampSec, ts), score, text: f?.caption || "" })) : [];
  const dp = [];
  if (ev.caption) dp.push(`Caption: ${ev.caption}`);
  if (ev.description) dp.push(`Description: ${ev.description}`);
  const top = {
    id: ev.videoClipId || ev.clipId || "clip", videoName: ev.videoName || null, score,
    classification: ev.classification || ev.eventName || "Unknown", timestamp: ts,
    start_frame: ev.startFrame ?? 0, end_frame: ev.endFrame ?? 0,
    caption: ev.caption || null, description: ev.description || null,
    object_detection_summary: ev.objectDetectionSummary || {}, temporal_context: ev.temporalContext || null,
  };
  return {
    lastVideo: { type: "historique", id: ev.videoClipId || clipId || "historique", filename: ev.videoName || null, videoUrl: null },
    selectedClip: { ...top }, topAnomalies: [top],
    frameDescriptions: [
      ...(dp.length ? [{ clipId: ev.videoClipId || clipId || "clip", timestamp: ts, score, text: dp.join(" | ") }] : []),
      ...fc.filter(i => i.text),
    ],
    allDetectedClips: [top],
    videoMetadata: { fps: num(ev.fps), total_frames: num(ev.videoTotalFrames), duration: num(ev.videoDurationSec), width: 0, height: 0 },
  };
};

const SUGGESTED = [
  "Pourquoi c'est anormal ?",
  "Quels objets sont détectés ?",
  "Décris l'évolution temporelle",
  "Indices visuels de cette scène ?",
];

const SUGGESTED_GENERAL = [
  "Analyser une anomalie récente",
  "Résumé des détections du jour",
  "Quelles zones sont surveillées ?",
  "Comment améliorer la détection ?",
];

const CAP_CARDS = [
  { icon: <IconEye />, title: "Anomaly Analysis", desc: "Explain detected events and assess severity" },
  { icon: <IconGrid />, title: "Object Detection", desc: "Identify objects across video frames" },
  { icon: <IconClock />, title: "Temporal Context", desc: "Trace scene evolution over time" },
];

const WELCOME_MSG = {
  role: "assistant",
  content: "Bonjour. Je suis l'assistant analytique EyePulse. Posez-moi une question sur vos analyses vidéo ou sur un événement détecté.",
  time: "",
  evidenceFrames: [],
};

// ─────────────────────────────────────────────────────────────
// COMPONENT
// ─────────────────────────────────────────────────────────────
const ChatPage = () => {
  const navigate = useNavigate();
  const scrollableRef = useRef(null);

  const [sessions, setSessions] = useState([]);
  const [currentSessionId, setCurrentSessionId] = useState(null);
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [runtime, setRuntime] = useState(null);
  const [contextEvent] = useState(null);
  const [loadingSessions, setLoadingSessions] = useState(true);

  // ─── Charger les sessions au démarrage ───────────────────────
  useEffect(() => {
    loadSessionsFromBackend();
  }, []);

  const loadSessionsFromBackend = async () => {
    try {
      const response = await fetch(`${BACKEND_URL}/chat_sessions`);
      const data = await response.json();
      if (data.sessions && data.sessions.length > 0) {
        setSessions(data.sessions);
        const mostRecent = data.sessions[0];
        setCurrentSessionId(mostRecent.id);
        await loadSessionHistory(mostRecent.id);
      } else {
        createNewChat();
      }
    } catch (err) {
      console.error("Failed to load sessions:", err);
      createNewChat();
    } finally {
      setLoadingSessions(false);
    }
  };

  // ─────────────────────────────────────────────────────────────
  // ✅ FIX PRINCIPAL : loadSessionHistory
  //    Problème : le backend retourne evidence_frames (snake_case)
  //               mais le JSX attend evidenceFrames (camelCase)
  //    Solution : mapper le champ au chargement de l'historique
  // ─────────────────────────────────────────────────────────────
  const loadSessionHistory = async (sessionId) => {
    try {
      const response = await fetch(`${BACKEND_URL}/chat_history/${sessionId}`);
      const data = await response.json();

      if (data.history && data.history.length > 0) {
        const mappedHistory = data.history.map((msg) => ({
          ...msg,
          // ✅ snake_case → camelCase pour que FramesGrid s'affiche
          evidenceFrames: Array.isArray(msg.evidence_frames)
            ? msg.evidence_frames
            : Array.isArray(msg.evidenceFrames)
            ? msg.evidenceFrames
            : [],
          // ✅ Formater le timestamp ISO en heure lisible
          time: fmtTimestamp(msg.time || msg.timestamp),
        }));
        setMessages(mappedHistory);
      } else {
        setMessages([{ ...WELCOME_MSG, time: fmtTime() }]);
      }
    } catch (err) {
      console.error("Failed to load history:", err);
      setMessages([{ ...WELCOME_MSG, time: fmtTime() }]);
    }
  };

  const createNewChat = async () => {
    const newSessionId = Date.now().toString();
    setCurrentSessionId(newSessionId);
    setMessages([{ ...WELCOME_MSG, time: fmtTime() }]);
    setSessions(prev => [{
      id: newSessionId,
      title: `New Chat ${new Date().toLocaleDateString()}`,
      lastMessage: "",
      updatedAt: new Date().toISOString(),
    }, ...prev]);
  };

  const deleteSession = async (sessionId, e) => {
    e.stopPropagation();
    const updatedSessions = sessions.filter(s => s.id !== sessionId);
    setSessions(updatedSessions);
    if (sessionId === currentSessionId) {
      if (updatedSessions.length > 0) {
        setCurrentSessionId(updatedSessions[0].id);
        await loadSessionHistory(updatedSessions[0].id);
      } else {
        createNewChat();
      }
    }
  };

  const switchSession = async (sessionId) => {
    setCurrentSessionId(sessionId);
    await loadSessionHistory(sessionId);
  };

  const isWelcome =
    messages.length === 0 ||
    (messages.length === 1 &&
      messages[0].role === "assistant" &&
      messages[0].content.includes("Bonjour"));

  const ctx = useMemo(() => ({
    ...buildCtx(contextEvent),
    backendRuntime: runtime ? {
      openrouterApiKeyConfigured: !!runtime.openrouterApiKeyConfigured,
      captionProvider: runtime.captionProvider || null,
      captionModel: runtime.captionModel || null,
      routes: runtime.routes || {},
    } : undefined,
  }), [contextEvent, runtime]);

  useEffect(() => {
    let dead = false;
    (async () => {
      try {
        const r = await fetch(`${BACKEND_URL}/api/runtime_status`);
        if (!r.ok) return;
        const d = await r.json();
        if (!dead && d && typeof d === "object") setRuntime(d);
      } catch {}
    })();
    return () => { dead = true; };
  }, []);

  useEffect(() => {
    if (scrollableRef.current) {
      scrollableRef.current.scrollTop = scrollableRef.current.scrollHeight;
    }
  }, [messages, loading]);

  // ─── Envoi d'un message ──────────────────────────────────────
  const send = useCallback(async e => {
    e.preventDefault();
    const prompt = input.trim();
    if (!prompt || loading) return;

    const history = messages.map(m => ({ role: m.role, content: m.content }));
    setError("");
    setInput("");

    const userMessage = { role: "user", content: prompt, time: fmtTime(), evidenceFrames: [] };
    const newMessages = [...messages, userMessage];
    setMessages(newMessages);
    setLoading(true);

    try {
      const res = await fetch(`${BACKEND_URL}/chat_llm`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          message: prompt,
          history,
          context: ctx,
          videoName: contextEvent?.videoName || undefined,
          session_id: currentSessionId,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data?.error || "Erreur LLM");

      const assistantMessage = {
        role: "assistant",
        content: data.response || "Réponse vide.",
        // ✅ Toujours stocker en camelCase dans le state local
        evidenceFrames: Array.isArray(data.evidence_frames)
          ? data.evidence_frames
          : [],
        fallback: !!data.fallback,
        usedMultimodal: !!data.used_multimodal,
        model: data.model || null,
        time: fmtTime(),
      };

      const finalMessages = [...newMessages, assistantMessage];
      setMessages(finalMessages);

      // Mettre à jour le titre de la session au 1er message utilisateur
      if (messages.length === 1 && messages[0].role === "assistant") {
        const newTitle = prompt.length > 35 ? prompt.substring(0, 35) + "..." : prompt;
        setSessions(prev => prev.map(session =>
          session.id === currentSessionId
            ? { ...session, title: newTitle, lastMessage: prompt, updatedAt: new Date().toISOString() }
            : session
        ));
      }
    } catch (err) {
      const msg = err?.message || "Impossible de contacter le backend.";
      setError(msg);
      setMessages([...newMessages, { role: "assistant", content: `Erreur : ${msg}`, time: fmtTime(), evidenceFrames: [] }]);
    } finally {
      setLoading(false);
    }
  }, [input, loading, messages, ctx, contextEvent, currentSessionId]);

  const apiOk = runtime?.openrouterApiKeyConfigured;
  const suggestions = contextEvent ? SUGGESTED : SUGGESTED_GENERAL;

  if (loadingSessions) {
    return (
      <>
        <GlobalStyle />
        <Page>
          <MainContent style={{ display: "flex", justifyContent: "center", alignItems: "center" }}>
            <div>Loading chat sessions...</div>
          </MainContent>
        </Page>
      </>
    );
  }

  // ─────────────────────────────────────────────────────────────
  // RENDER
  // ─────────────────────────────────────────────────────────────
  return (
    <>
      <GlobalStyle />
      <Page>
        <BackgroundDecoration />

        {/* ── SIDEBAR ── */}
        <Sidebar>
          <SidebarHeader>
            <h3>Chat History</h3>
            <p>Your conversation history</p>
          </SidebarHeader>

          <NewChatBtn onClick={createNewChat}>
            <PlusIcon />
            New Chat
          </NewChatBtn>

          <HistoryList>
            {sessions.map(session => (
              <HistoryItem
                key={session.id}
                active={session.id === currentSessionId}
                onClick={() => switchSession(session.id)}
              >
                <HistoryTitle>{session.title}</HistoryTitle>
                <HistoryPreview>{session.lastMessage || "No messages"}</HistoryPreview>
                <HistoryTime>
                  <HistoryIcon />
                  {new Date(session.updatedAt).toLocaleDateString()}
                </HistoryTime>
                <DeleteHistoryBtn onClick={(e) => deleteSession(session.id, e)}>✕</DeleteHistoryBtn>
              </HistoryItem>
            ))}
          </HistoryList>
        </Sidebar>

        {/* ── MAIN ── */}
        <MainContent>
          <Nav>
            <NavBrand>
              <img src={logoImage} alt="EyePulse" />
              <BrandText>
                <BrandName>EyePulse</BrandName>
                <BrandSub>Vision Intelligence</BrandSub>
              </BrandText>
            </NavBrand>

            <NavCenter>
              <NavTitle>AI Analysis Chat</NavTitle>
              <NavDot />
            </NavCenter>

            <NavRight>
              <ApiPill ok={apiOk}>
                {runtime ? (apiOk ? "API Connected" : "API Offline") : "Connecting…"}
              </ApiPill>
              <ReturnBtn onClick={() => navigate("/analysis")}>
                <ArrowIcon />
                Return
              </ReturnBtn>
            </NavRight>
          </Nav>

          <Body>
            <ChatColumn>
              <ScrollableContent ref={scrollableRef}>

                {/* Context banner */}
                {contextEvent && (
                  <CtxBanner>
                    <CtxThumb>
                      {contextEvent.frameUrls?.[0] || contextEvent.previewBase64
                        ? <img src={contextEvent.frameUrls?.[0] || `data:image/jpeg;base64,${contextEvent.previewBase64}`} alt="" />
                        : <span style={{ fontSize: "1.2rem", color: "#C7A87B" }}>◌</span>}
                    </CtxThumb>
                    <CtxDetails>
                      <div className="label">Active Context</div>
                      <div className="name">{contextEvent.videoName || "Unknown video"}</div>
                      <CtxChips>
                        <CtxChip>{contextEvent.classification || contextEvent.eventName || "—"}</CtxChip>
                        <CtxChip bg="rgba(80,160,100,0.12)" color="#3A7850" border="rgba(80,160,100,0.25)">
                          {(num(contextEvent.score) * 100).toFixed(0)}%
                        </CtxChip>
                        <CtxChip bg="rgba(100,100,100,0.08)" color="#7A6045" border="rgba(100,100,100,0.15)">
                          t={fmtClock(contextEvent.clipTimestampSec || 0)}
                        </CtxChip>
                      </CtxChips>
                    </CtxDetails>
                  </CtxBanner>
                )}

                {/* Welcome ou messages */}
                {isWelcome ? (
                  <WelcomeWrap>
                    <WelcomeIconRing>
                      <WelcomeIconOuter />
                      <WelcomeIconInner>
                        <img src={logoImage} alt="EyePulse" />
                      </WelcomeIconInner>
                    </WelcomeIconRing>
                    <WelcomeHeading>
                      Bonjour. Je suis <em>EyePulse AI</em>,<br />
                      votre assistant d'analyse vidéo.
                    </WelcomeHeading>
                    <WelcomeSub>
                      Posez-moi une question sur vos analyses vidéo, anomalies détectées, ou objets identifiés dans vos flux de surveillance.
                    </WelcomeSub>
                    <CapGrid>
                      {CAP_CARDS.map(c => (
                        <CapCard key={c.title}>
                          <CapIcon>{c.icon}</CapIcon>
                          <CapTitle>{c.title}</CapTitle>
                          <CapDesc>{c.desc}</CapDesc>
                        </CapCard>
                      ))}
                    </CapGrid>
                  </WelcomeWrap>
                ) : (
                  <Messages>
                    {messages.map((msg, i) => (
                      <MsgRow key={i} user={msg.role === "user"}>
                        <MsgGroup user={msg.role === "user"}>
                          {msg.role === "user"
                            ? <Avatar user>U</Avatar>
                            : <AiAvatar><img src={logoImage} alt="AI" /></AiAvatar>
                          }
                          <BubbleWrap user={msg.role === "user"}>
                            <Bubble user={msg.role === "user"}>{msg.content}</Bubble>

                            {/* ✅ Frames : affiché aussi depuis l'historique grâce au mapping */}
                            {Array.isArray(msg.evidenceFrames) && msg.evidenceFrames.length > 0 && (
                              <FramesGrid>
                                {msg.evidenceFrames.map((f, fi) => (
                                  <FrameCard key={fi} href={f.frameUrl} target="_blank" rel="noreferrer">
                                    <img
                                      src={f.frameUrl}
                                      alt=""
                                      onError={e => { e.target.style.display = "none"; }}
                                    />
                                    <div className="info">
                                      <strong>{f.classification || "Unknown"}</strong>
                                      t={num(f.timestampSec).toFixed(2)}s · {(num(f.score) * 100).toFixed(0)}%
                                    </div>
                                  </FrameCard>
                                ))}
                              </FramesGrid>
                            )}

                            <BubbleMeta>
                              {msg.time}
                              {msg.model && ` · ${msg.model}`}
                              {msg.fallback ? " · fallback" : ""}
                              {msg.usedMultimodal ? " · multimodal" : ""}
                            </BubbleMeta>
                          </BubbleWrap>
                        </MsgGroup>
                      </MsgRow>
                    ))}

                    {loading && (
                      <TypingRow>
                        <AiAvatar><img src={logoImage} alt="AI" /></AiAvatar>
                        <TypingBubble>
                          <TDot d="0s" /><TDot d="0.18s" /><TDot d="0.36s" />
                        </TypingBubble>
                      </TypingRow>
                    )}
                  </Messages>
                )}
              </ScrollableContent>

              <Divider>
                <DividerLine />
                <DividerLabel>Try asking</DividerLabel>
                <DividerLine />
              </Divider>

              <Suggestions>
                {suggestions.map(q => (
                  <SuggestBtn key={q} type="button" onClick={() => setInput(q)}>{q}</SuggestBtn>
                ))}
              </Suggestions>

              <InputArea>
                <InputCard onSubmit={send}>
                  <TextInput
                    value={input}
                    onChange={e => setInput(e.target.value)}
                    placeholder="Ask about your surveillance data…"
                    autoFocus
                  />
                  <SendButton type="submit" disabled={loading || !input.trim()}>
                    <SendIcon />
                  </SendButton>
                </InputCard>
                {error && <ErrBar>⚠ {error}</ErrBar>}
                <FooterLine>Secure · Intelligent · Real-time</FooterLine>
              </InputArea>
            </ChatColumn>
          </Body>
        </MainContent>
      </Page>
    </>
  );
};

export default withAuth(ChatPage, ["admin", "user"]);
