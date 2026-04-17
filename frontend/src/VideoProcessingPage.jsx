import React, { useState, useEffect, useRef, useMemo, useCallback } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { motion, AnimatePresence } from "framer-motion";
import ChatWindow from "./components/ChatWindow";
import withAuth from "./utils/withauth";
import styled, { keyframes } from "styled-components";
import logoImage from "./components/logo_eyepulse (1).png";
import surveillanceVideo from "./components/surveillance cam.mp4";
import { jwtDecode } from "jwt-decode";
import useAuthAxios from "./utils/axiostoken";
import ElegantChatPopup from "./components/ElegantChatPopup";
import {
  FiAlertTriangle,
  FiClock,
  FiVideo,
  FiFilter,
  FiInfo,
  FiCopy,
  FiTrash2,
  FiSearch,
  FiX,
  FiEye,
  FiEyeOff,
  FiImage
} from "react-icons/fi";

import p1 from "./components/p1.jpg";
import p2 from "./components/p2.jpg";
import p3 from "./components/p3.jpg";

function useVideoSSE(backendUrl = 'http://localhost:5000') {
  const [clips, setClips] = useState([]);
  const [logs, setLogs] = useState([]);
  const esRef = useRef(null);

  useEffect(() => {
    esRef.current = new EventSource(`${backendUrl}/stream_results`);
    
    esRef.current.onmessage = (event) => {
      try {
        const data = JSON.parse(event.data);
        console.log('SSE received:', data.type, data.clip_id, data.score);
        
        if (data.type === 'clip_scored' || data.type === 'clip_processed' || data.type === 'clip_result') {
          const imageUrl = data.image_url || data.preview_base64 || 
            (data.frame_paths && data.frame_paths[0] && normalizePublicAssetUrl(data.frame_paths[0]));
          
          const updatedClip = {
            ...data,
            clip_id: data.clip_id,
            id: data.clip_id,
            score: data.score,
            imageUrlResolved: imageUrl,
            caption: data.caption,
            description: data.description,
            classification: data.classification,
            bounding_boxes: data.bounding_boxes || [],
            frame_captions: data.frame_captions || [],
          };
          
          setClips(prev => {
            const exists = prev.find(c => c.clip_id === data.clip_id);
            return exists 
              ? prev.map(c => c.clip_id === data.clip_id ? updatedClip : c)
              : [...prev, updatedClip];
          });
        } else if (data.type?.includes('log') || data.message) {
          setLogs(prev => [...prev, `${new Date().toISOString()}: ${JSON.stringify(data)}`.slice(-1000)]);
        }
      } catch (e) {
        console.error('SSE parse:', e, event.data);
        setLogs(prev => [...prev, `Parse error: ${e.message}`]);
      }
    };

    esRef.current.onerror = (e) => {
      console.error('SSE error:', e);
      setLogs(prev => [...prev, 'SSE connection lost - check Flask on port 5000']);
    };

    return () => esRef.current?.close();
  }, []);

  return { clips, logs, appendLog: (msg) => setLogs(p => [...p, msg]) };
}

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL || "http://localhost:5000";

const ANALYSIS_RESULTS_KEY = "eyepulse_analysis_results_v1";
const VIDEO_UPLOAD_KEY = "eyepulse_current_video";

// ======================
// ANIMATIONS
// ======================
const fadeIn = keyframes`
  from { opacity: 0; transform: translateY(20px); }
  to { opacity: 1; transform: translateY(0); }
`;

const shimmer = keyframes`
  0% { background-position: -200% center; }
  100% { background-position: 200% center; }
`;

const pulse = keyframes`
  0% { box-shadow: 0 0 0 0 rgba(199, 168, 123, 0.3); }
  70% { box-shadow: 0 0 0 8px rgba(199, 168, 123, 0); }
  100% { box-shadow: 0 0 0 0 rgba(199, 168, 123, 0); }
`;

const spin = keyframes`
  to { transform: rotate(360deg); }
`;

// ======================
// STYLED COMPONENTS
// ======================
const PageContainer = styled.div`
  min-height: 100vh;
  background: linear-gradient(135deg, #FEFCF9 0%, #F9F5EF 100%);
  font-family: 'Inter', 'Plus Jakarta Sans', system-ui, sans-serif;
  position: relative;
  overflow-x: hidden;
`;

const NavBar = styled.nav`
  position: fixed;
  top: 0;
  left: 0;
  right: 0;
  z-index: 1000;
  padding: 0.8rem 3rem;
  background: ${props => props.$scrolled ? 'rgba(65, 60, 55, 0.85)' : 'rgba(65, 60, 55, 0.75)'};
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
 
  @media (max-width: 1024px) {
    gap: 1rem;
  }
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

const HeroSection = styled.section`
  min-height: 100vh;
  display: flex;
  align-items: center;
  justify-content: center;
  position: relative;
  overflow: hidden;
  padding: 80px 2rem 4rem;
`;

const HeroBackground = styled.div`
  position: absolute;
  inset: 0;
  z-index: 0;
 
  &::before {
    content: '';
    position: absolute;
    inset: 0;
    background: linear-gradient(135deg, rgba(46, 36, 31, 0.65) 0%, rgba(46, 36, 31, 0.45) 100%);
    z-index: 1;
  }
`;

const HeroCarousel = styled.div`
  position: absolute;
  inset: 0;
  display: flex;
`;

const CarouselSlide = styled.div`
  position: absolute;
  inset: 0;
  opacity: ${props => props.$active ? 1 : 0};
  transition: opacity 1.2s cubic-bezier(0.4, 0, 0.2, 1);
 
  img {
    width: 100%;
    height: 100%;
    object-fit: cover;
    filter: blur(2px) brightness(0.7);
    transform: scale(1.05);
    transition: transform 8s ease;
  }
 
  ${props => props.$active && `
    img {
      transform: scale(1);
    }
  `}
`;

const HeroContent = styled.div`
  position: relative;
  z-index: 2;
  text-align: center;
  max-width: 800px;
  animation: ${fadeIn} 0.8s ease;
`;

const HeroTitle = styled.h1`
  font-size: 3.5rem;
  font-weight: 600;
  color: #FFFFFF;
  margin-bottom: 1rem;
  letter-spacing: -0.02em;
  text-shadow: 0 2px 10px rgba(0, 0, 0, 0.25);
 
  span {
    background: linear-gradient(120deg, #F7EFE2, #E8DBC8, #F7EFE2);
    background-size: 200% auto;
    -webkit-background-clip: text;
    background-clip: text;
    color: transparent;
    animation: ${shimmer} 6s linear infinite;
  }
 
  @media (max-width: 768px) {
    font-size: 2.2rem;
  }
`;

const HeroSubtitle = styled.p`
  font-size: 1.1rem;
  color: rgba(255, 255, 255, 0.92);
  margin-bottom: 2rem;
  line-height: 1.6;
`;

const HeroButton = styled.button`
  padding: 1rem 2.5rem;
  background: linear-gradient(135deg, #F2E8DC, #E8DBC8);
  border: none;
  border-radius: 3rem;
  font-size: 1rem;
  font-weight: 600;
  color: #2E241F;
  cursor: pointer;
  transition: all 0.3s ease;
  box-shadow: 0 4px 15px rgba(0, 0, 0, 0.2);
 
  &:hover {
    transform: translateY(-2px);
    box-shadow: 0 8px 25px rgba(0, 0, 0, 0.25);
    background: linear-gradient(135deg, #F5EDE2, #F0E2D2);
  }
`;

const CarouselDots = styled.div`
  position: absolute;
  bottom: 2rem;
  left: 50%;
  transform: translateX(-50%);
  display: flex;
  gap: 0.8rem;
  z-index: 3;
`;

const Dot = styled.button`
  width: 10px;
  height: 10px;
  border-radius: 50%;
  background: ${props => props.$active ? '#F5EAD8' : 'rgba(245, 234, 216, 0.5)'};
  border: none;
  cursor: pointer;
  transition: all 0.3s ease;
 
  &:hover {
    transform: scale(1.2);
  }
`;

const FeaturesSection = styled.section`
  padding: 6rem 2rem;
  background: #FFFFFF;
  position: relative;
 
  &::before {
    content: '';
    position: absolute;
    top: 0;
    left: 10%;
    width: 80%;
    height: 1px;
    background: linear-gradient(90deg, transparent, #E8DBC8, #D9C6B0, #E8DBC8, transparent);
  }
`;

const SectionTitle = styled.h2`
  text-align: center;
  font-size: 2.5rem;
  font-weight: 500;
  color: #2E241F;
  margin-bottom: 1rem;
 
  @media (max-width: 768px) {
    font-size: 1.8rem;
  }
`;

const SectionSubtitle = styled.p`
  text-align: center;
  color: #9B8A74;
  margin-bottom: 3rem;
  font-size: 1rem;
`;

const CardsGrid = styled.div`
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(280px, 1fr));
  gap: 2rem;
  max-width: 1200px;
  margin: 0 auto;
`;

const FeatureCard = styled.div`
  background: #FFFFFF;
  border-radius: 1.5rem;
  padding: 2rem;
  text-align: center;
  transition: all 0.4s cubic-bezier(0.2, 0.9, 0.4, 1.1);
  border: 1px solid rgba(217, 198, 176, 0.25);
  cursor: pointer;
 
  &:hover {
    transform: translateY(-8px);
    box-shadow: 0 20px 40px rgba(0, 0, 0, 0.05);
    border-color: rgba(199, 168, 123, 0.5);
  }
`;

const CardIcon = styled.div`
  font-size: 2.5rem;
  margin-bottom: 1rem;
  display: inline-block;
  color: #C7A87B;
`;

const CardTitle = styled.h3`
  font-size: 1.3rem;
  font-weight: 600;
  color: #2E241F;
  margin-bottom: 0.75rem;
`;

const CardDescription = styled.p`
  color: #9B8A74;
  font-size: 0.9rem;
  line-height: 1.5;
`;

const CTASection = styled.section`
  padding: 5rem 2rem;
  background: linear-gradient(135deg, #FEFCF9 0%, #FAF5EE 100%);
  text-align: center;
  position: relative;
  overflow: hidden;
 
  &::before {
    content: '';
    position: absolute;
    top: 0;
    left: 0;
    right: 0;
    height: 1px;
    background: linear-gradient(90deg, transparent, #E8DBC8, #D9C6B0, #E8DBC8, transparent);
  }
`;

const CTAContent = styled.div`
  max-width: 700px;
  margin: 0 auto;
  position: relative;
  z-index: 1;
`;

const CTATitle = styled.h2`
  font-size: 2rem;
  font-weight: 500;
  color: #2E241F;
  margin-bottom: 1rem;
`;

const CTAText = styled.p`
  color: #6F5B47;
  margin-bottom: 2rem;
  font-size: 1rem;
  line-height: 1.6;
`;

const CTAButton = styled.button`
  padding: 1rem 2.5rem;
  background: linear-gradient(135deg, #E8DBC8, #D9C6B0);
  border: none;
  border-radius: 3rem;
  font-size: 1rem;
  font-weight: 600;
  color: #2E241F;
  cursor: pointer;
  transition: all 0.3s ease;
  margin: 0 0.5rem;
 
  &:hover {
    transform: translateY(-2px);
    box-shadow: 0 8px 20px rgba(199, 168, 123, 0.25);
  }
`;

const SecondaryButton = styled(CTAButton)`
  background: transparent;
  border: 2px solid #D9C6B0;
 
  &:hover {
    background: rgba(217, 198, 176, 0.1);
  }
`;

const TrustSection = styled.section`
  padding: 5rem 2rem;
  background: #FFFFFF;
  position: relative;
 
  &::before {
    content: '';
    position: absolute;
    top: 0;
    left: 10%;
    width: 80%;
    height: 1px;
    background: linear-gradient(90deg, transparent, #E8DBC8, #D9C6B0, #E8DBC8, transparent);
  }
`;

const TrustContainer = styled.div`
  max-width: 1200px;
  margin: 0 auto;
  display: flex;
  gap: 3rem;
  align-items: flex-start;
  flex-wrap: wrap;
 
  @media (max-width: 968px) {
    flex-direction: column;
    gap: 2rem;
    text-align: center;
    align-items: center;
  }
`;

const TrustVideoWrapper = styled(motion.div)`
  flex: 0.9;
  min-width: 0;
  display: flex;
  justify-content: center;
  align-items: center;
 
  video {
    width: 100%;
    height: auto;
    display: block;
    border-radius: 1.5rem;
    box-shadow: 0 20px 40px rgba(0, 0, 0, 0.15);
    object-fit: cover;
  }
 
  @media (max-width: 968px) {
    flex: auto;
    width: 100%;
   
    video {
      width: 100%;
      height: auto;
      object-fit: contain;
    }
  }
`;

const TrustContent = styled(motion.div)`
  flex: 1.1;
`;

const TrustBadge = styled.div`
  display: inline-block;
  padding: 0.35rem 1.1rem;
  background: linear-gradient(135deg, #E8DBC8, #D9C6B0);
  border-radius: 2rem;
  font-size: 0.7rem;
  font-weight: 600;
  color: #2E241F;
  margin-bottom: 1.5rem;
  letter-spacing: 0.5px;
`;

const TrustTitle = styled.h2`
  font-size: 2rem;
  font-weight: 500;
  color: #2E241F;
  margin-bottom: 1rem;
  line-height: 1.3;
 
  span {
    color: #C7A87B;
  }
 
  @media (max-width: 768px) {
    font-size: 1.6rem;
  }
`;

const TrustDescription = styled.p`
  color: #6F5B47;
  font-size: 1rem;
  line-height: 1.7;
  margin-bottom: 1.25rem;
`;

const TrustFeatures = styled.div`
  display: flex;
  flex-wrap: wrap;
  gap: 0.8rem;
  margin-top: 1.5rem;
 
  @media (max-width: 968px) {
    justify-content: center;
  }
`;

const TrustFeatureItem = styled.div`
  display: flex;
  align-items: center;
  gap: 0.5rem;
  padding: 0.5rem 1rem;
  background: #FEFCF9;
  border-radius: 2rem;
  border: 1px solid rgba(199, 168, 123, 0.25);
  font-size: 0.8rem;
  color: #5E4B38;
  transition: all 0.2s ease;
 
  &:hover {
    border-color: #C7A87B;
    transform: translateY(-1px);
  }
 
  svg {
    width: 14px;
    height: 14px;
    stroke: #C7A87B;
  }
`;

const VideoUploadSection = styled.section`
  padding: 5rem 2rem;
  background: linear-gradient(135deg, #FFFFFF 0%, #FEFCF9 100%);
  position: relative;
`;

const UploadContainer = styled.div`
  max-width: 1000px;
  margin: 0 auto;
  background: #FFFFFF;
  border-radius: 2rem;
  padding: 2rem;
  box-shadow: 0 8px 30px rgba(0, 0, 0, 0.04);
  border: 1px solid rgba(217, 198, 176, 0.3);
  transition: all 0.3s ease;
 
  &:hover {
    box-shadow: 0 12px 40px rgba(199, 168, 123, 0.08);
  }
`;

const UploadTitle = styled.h3`
  font-size: 1.5rem;
  font-weight: 500;
  color: #2E241F;
  text-align: center;
  margin-bottom: 0.5rem;
`;

const UploadSubtitle = styled.p`
  text-align: center;
  color: #9B8A74;
  font-size: 0.9rem;
  margin-bottom: 2rem;
`;

const DropZone = styled.div`
  border: 2px dashed ${props => props.$isDragActive ? '#C7A87B' : '#E8DBC8'};
  border-radius: 1.5rem;
  padding: 2.5rem;
  text-align: center;
  background: ${props => props.$isDragActive ? 'rgba(232, 219, 200, 0.1)' : '#FEFCF9'};
  transition: all 0.3s ease;
  cursor: pointer;
  margin-bottom: 1.5rem;
 
  &:hover {
    border-color: #C7A87B;
    background: rgba(232, 219, 200, 0.05);
  }
`;

const UploadIcon = styled.div`
  font-size: 3rem;
  margin-bottom: 1rem;
  color: #C7A87B;
`;

const UploadText = styled.p`
  font-size: 0.95rem;
  color: #5E4B38;
  margin-bottom: 0.5rem;
`;

const UploadHint = styled.p`
  font-size: 0.75rem;
  color: #B8A992;
`;

const FileInput = styled.input`
  display: none;
`;

const ProgressBar = styled.div`
  width: 100%;
  height: 4px;
  background: #F0EAE2;
  border-radius: 2px;
  margin-top: 1rem;
  overflow: hidden;
 
  div {
    width: ${props => props.$progress}%;
    height: 100%;
    background: linear-gradient(90deg, #D9C6B0, #C7A87B);
    transition: width 0.3s ease;
  }
`;

const VideoPreviewContainer = styled.div`
  margin-top: 1.5rem;
  border-radius: 1rem;
  overflow: hidden;
  position: relative;
  display: flex;
  justify-content: center;
  align-items: center;
  background: #f5f5f5;
`;

const VideoElement = styled.video`
  max-width: 100%;
  height: auto;
  display: block;
  border-radius: 1rem;
`;

const AnalysisButton = styled.button`
  width: 100%;
  margin-top: 1.5rem;
  padding: 1rem;
  background: linear-gradient(135deg, #E8DBC8, #D9C6B0);
  border: none;
  border-radius: 1rem;
  font-size: 0.9rem;
  font-weight: 600;
  color: #2E241F;
  cursor: pointer;
  transition: all 0.3s ease;
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 10px;
 
  &:hover {
    transform: translateY(-2px);
    box-shadow: 0 8px 20px rgba(199, 168, 123, 0.3);
  }
 
  svg {
    width: 18px;
    height: 18px;
    stroke: #2E241F;
  }
`;

const AnalysisModal = styled(motion.div)`
  position: fixed;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
  background: rgba(46, 36, 31, 0.8);
  backdrop-filter: blur(8px);
  z-index: 2000;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 2rem;
`;

const ModalContainer = styled(motion.div)`
  background: #FFFFFF;
  border-radius: 1.5rem;
  width: 90%;
  max-width: 1200px;
  height: 80vh;
  display: flex;
  flex-direction: column;
  overflow: hidden;
  box-shadow: 0 20px 40px rgba(0, 0, 0, 0.2);
  border: 1px solid rgba(217, 198, 176, 0.3);
`;

const ModalHeader = styled.div`
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 1.2rem 1.5rem;
  border-bottom: 1px solid rgba(217, 198, 176, 0.3);
`;

const ModalTitle = styled.h3`
  font-size: 1.1rem;
  font-weight: 600;
  color: #2E241F;
  margin: 0;
`;

const CloseModalButton = styled.button`
  background: none;
  border: none;
  font-size: 1.2rem;
  cursor: pointer;
  color: #B8A992;
  transition: color 0.3s ease;
  padding: 0.5rem;
 
  &:hover {
    color: #C7A87B;
  }
`;

const ModalContent = styled.div`
  flex: 1;
  overflow-y: auto;
  padding: 1.5rem;
  background: #FEFCF9;
`;

const ChatBubble = styled.button`
  position: fixed;
  bottom: 2rem;
  right: 2rem;
  width: 56px;
  height: 56px;
  border-radius: 50%;
  background: linear-gradient(135deg, #E8DBC8, #D9C6B0);
  border: none;
  cursor: pointer;
  box-shadow: 0 4px 20px rgba(0, 0, 0, 0.15);
  z-index: 1000;
  display: flex;
  align-items: center;
  justify-content: center;
  transition: all 0.3s ease;
  animation: ${pulse} 2s infinite;
 
  &:hover {
    transform: scale(1.05);
    box-shadow: 0 8px 30px rgba(199, 168, 123, 0.4);
  }
 
  svg {
    width: 26px;
    height: 26px;
    stroke: #2E241F;
    stroke-width: 1.5;
  }
`;

// ======================
// IMPROVED RESULTS SECTION STYLES
// ======================
const ResultsSection = styled.section`
  padding: 4rem 2rem;
  background: linear-gradient(135deg, #FFFFFF 0%, #FEFCF9 100%);
  position: relative;
 
  &::before {
    content: '';
    position: absolute;
    top: 0;
    left: 10%;
    width: 80%;
    height: 1px;
    background: linear-gradient(90deg, transparent, #E8DBC8, #D9C6B0, #E8DBC8, transparent);
  }
`;

const ResultsInner = styled.div`
  max-width: 1200px;
  margin: 0 auto;
`;

const ResultsHeader = styled.div`
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 2rem;
  flex-wrap: wrap;
  gap: 1rem;
 
  h2 {
    margin: 0;
    font-size: 1.8rem;
    font-weight: 500;
    color: #2E241F;
    display: flex;
    align-items: center;
    gap: 0.75rem;
  }
`;

const ClearResultsButton = styled.button`
  padding: 0.5rem 1.2rem;
  background: transparent;
  border: 1.5px solid #FECDD3;
  border-radius: 2rem;
  font-size: 0.8rem;
  color: #D92D20;
  cursor: pointer;
  transition: all 0.2s ease;
  display: flex;
  align-items: center;
  gap: 0.5rem;
 
  &:hover {
    background: #FEF2F2;
  }
`;

const EmptyResults = styled.div`
  text-align: center;
  padding: 4rem;
  background: linear-gradient(135deg, #FEFCF9 0%, #FFFFFF 100%);
  border-radius: 1.5rem;
  color: #A89B88;
 
  svg {
    font-size: 3rem;
    margin-bottom: 1rem;
    color: #E8DBC8;
  }
`;

const SummaryCard = styled.div`
  background: linear-gradient(135deg, #FFFFFF 0%, #FEFCF9 100%);
  border-radius: 1.5rem;
  padding: 1.5rem 2rem;
  margin-bottom: 2rem;
  border: 1px solid rgba(199, 168, 123, 0.2);
  box-shadow: 0 8px 30px rgba(0, 0, 0, 0.04);
  position: relative;
  overflow: hidden;
`;

const SummaryTitle = styled.div`
  font-size: 0.7rem;
  text-transform: uppercase;
  letter-spacing: 2px;
  color: #C7A87B;
  margin-bottom: 1rem;
  font-weight: 600;
`;

const SummaryStats = styled.div`
  display: flex;
  gap: 2rem;
  flex-wrap: wrap;
  margin-bottom: 1.5rem;
  
  @media (max-width: 768px) {
    gap: 1rem;
  }
`;

const StatItem = styled.div`
  flex: 1;
  min-width: 120px;
`;

const StatValue = styled.div`
  font-size: 2.2rem;
  font-weight: 600;
  color: #2E241F;
  line-height: 1.2;
`;

const StatLabel = styled.div`
  font-size: 0.7rem;
  color: #9B8A74;
  margin-top: 0.25rem;
  letter-spacing: 0.3px;
`;

const SummaryDescription = styled.p`
  font-size: 0.85rem;
  color: #5E4B38;
  line-height: 1.6;
  margin: 0;
  padding-top: 1rem;
  border-top: 1px solid rgba(199, 168, 123, 0.15);
`;

const ClipCardContainer = styled.div`
  background: #FFFFFF;
  border-radius: 1rem;
  padding: 1.25rem;
  margin-bottom: 1rem;
  border: 1px solid rgba(199, 168, 123, 0.15);
  transition: all 0.3s ease;
  cursor: pointer;
 
  &:hover {
    transform: translateY(-2px);
    box-shadow: 0 8px 24px rgba(0, 0, 0, 0.05);
    border-color: rgba(199, 168, 123, 0.3);
  }
`;

const ClipHeader = styled.div`
  display: flex;
  gap: 1rem;
  margin-bottom: 1rem;
  align-items: flex-start;
`;

const ThumbnailWrapper = styled.div`
  flex: 0 0 120px;
  background: #F0EAE2;
  border-radius: 0.75rem;
  overflow: hidden;
  height: 90px;
  position: relative;
`;

const ClipInfo = styled.div`
  flex: 1;
`;

const ClipTitle = styled.div`
  font-weight: 600;
  color: #2E241F;
  font-size: 0.9rem;
  margin-bottom: 0.5rem;
`;

const RiskBadge = styled.span`
  display: inline-block;
  padding: 0.25rem 0.75rem;
  border-radius: 2rem;
  font-size: 0.7rem;
  font-weight: 600;
  background: ${props => {
    if (props.$risk === 'high') return '#FEF2F2';
    if (props.$risk === 'medium') return '#FFF4E6';
    return '#ECFDF5';
  }};
  color: ${props => {
    if (props.$risk === 'high') return '#D92D20';
    if (props.$risk === 'medium') return '#E67E22';
    return '#067647';
  }};
`;

const MetadataRow = styled.div`
  display: flex;
  flex-wrap: wrap;
  gap: 0.75rem;
  margin-top: 0.5rem;
  font-size: 0.7rem;
  color: #8B765C;
`;

const MetadataItem = styled.div`
  display: flex;
  align-items: center;
  gap: 0.25rem;
`;

const ObjectTags = styled.div`
  display: flex;
  flex-wrap: wrap;
  gap: 0.5rem;
  margin: 0.75rem 0;
`;

const ObjectTag = styled.span`
  background: #F0EAE2;
  font-size: 0.7rem;
  padding: 0.25rem 0.75rem;
  border-radius: 2rem;
  color: #5E4B38;
  display: inline-flex;
  align-items: center;
  gap: 0.25rem;
`;

const CaptionText = styled.div`
  font-size: 0.8rem;
  color: #6F5B47;
  margin-top: 0.5rem;
  line-height: 1.4;
`;

const DescriptionText = styled.div`
  font-size: 0.8rem;
  color: #4A3B2E;
  margin-top: 0.75rem;
  line-height: 1.5;
`;

const Divider = styled.div`
  margin-top: 0.75rem;
  border-top: 1px dashed rgba(199, 168, 123, 0.2);
`;

// ======================
// CAROUSEL IMAGES
// ======================
const carouselImages = [
  { url: p1, text: "AI-Powered Surveillance" },
  { url: p2, text: "Real-time Anomaly Detection" },
  { url: p3, text: "Intelligent Motion Analysis" },
];

// ======================
// FEATURES DATA
// ======================
const features = [
  { icon: "◈", title: "Real-time Detection", description: "Instant anomaly detection with high precision and minimal latency" },
  { icon: "◉", title: "AI-Powered Analysis", description: "Advanced machine learning models for accurate motion analysis" },
  { icon: "◆", title: "Detailed Reports", description: "Comprehensive analytics and exportable insights" },
  { icon: "⬖", title: "Secure Platform", description: "Enterprise-grade security for your surveillance data" },
  { icon: "◔", title: "Fast Processing", description: "Optimized algorithms for rapid video analysis" },
  { icon: "◬", title: "Multi-Platform", description: "Access your analysis from any device, anywhere" },
];

// ======================
// HELPER FUNCTIONS
// ======================

// Safe localStorage operations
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

const normalizePublicAssetUrl = (pathOrUrl) => {
  if (!pathOrUrl || typeof pathOrUrl !== "string") return null;
  const value = pathOrUrl.trim();
  if (!value) return null;
  
  if (value.startsWith("data:image/")) {
    return value;
  }
  
  if (value.startsWith("http://") || value.startsWith("https://")) {
    return value;
  }
  
  let rel = value.replace(/\\/g, "/").replace(/^\.?\//, "");
  rel = rel.replace(/^backend_python\//, "");
  const outputIdx = rel.indexOf("output_clips/");
  const uploadIdx = rel.indexOf("uploads/");
  if (outputIdx >= 0) rel = rel.slice(outputIdx);
  else if (uploadIdx >= 0) rel = rel.slice(uploadIdx);
  else if (/segment_\d+_clip_\d+/.test(rel)) {
    rel = rel.startsWith("output_clips/") ? rel : `output_clips/${rel.replace(/^\/?/, "")}`;
  }
  return `${BACKEND_URL}/${rel}`;
};

/** img src must be a data URL, http(s) URL, or absolute path — not raw base64 */
const resolveClipThumbnailSrc = (clip) => {
  if (!clip || typeof clip !== "object") return null;
  const resolved = clip.imageUrlResolved;
  if (resolved && typeof resolved === "string") {
    const r = resolved.trim();
    if (r.startsWith("data:image/") || r.startsWith("http://") || r.startsWith("https://")) return r;
  }
  const raw = clip.preview_base64 || clip.previewBase64;
  if (raw && typeof raw === "string") {
    const s = raw.trim();
    if (s.startsWith("data:image/")) return s;
    if (s.length > 32) return `data:image/jpeg;base64,${s}`;
  }
  const direct = clip.image_url || clip.imageUrl;
  if (direct && typeof direct === "string") {
    const d = direct.trim();
    if (d.startsWith("data:image/")) return d;
    return normalizePublicAssetUrl(d);
  }
  const fp = (clip.frame_paths && clip.frame_paths[0]) || (clip.framePaths && clip.framePaths[0]);
  if (fp) return normalizePublicAssetUrl(fp);
  const fu = (clip.frameUrls && clip.frameUrls[0]) || (clip.frame_urls && clip.frame_urls[0]);
  if (fu && typeof fu === "string") {
    const f = fu.trim();
    if (f.startsWith("http://") || f.startsWith("https://") || f.startsWith("data:image/")) return f;
    return normalizePublicAssetUrl(f);
  }
  return null;
};

const VideoProcessingPage = () => {
  const location = useLocation();
  const navigate = useNavigate();
  const [scrolled, setScrolled] = useState(false);
  const [currentSlide, setCurrentSlide] = useState(0);
  const [showAnalysisModal, setShowAnalysisModal] = useState(false);
  const [selectedVideo, setSelectedVideo] = useState(null);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [isUploading, setIsUploading] = useState(false);
  const [videoUrl, setVideoUrl] = useState(null);
  const [isDragActive, setIsDragActive] = useState(false);
  const [pendingVideo, setPendingVideo] = useState(null);
  const [currentVideoId, setCurrentVideoId] = useState(null);
  const [renderError, setRenderError] = useState(null);

  // Use SSE hook for real-time updates
  const { clips: sseClips, logs: sseLogs } = useVideoSSE(BACKEND_URL);

  const [analysisResults, setAnalysisResults] = useState(() => {
    const urlParams = new URLSearchParams(window.location.search);
    const videoParam = urlParams.get('video');
    const timestampParam = urlParams.get('t');
   
    if (videoParam || timestampParam) {
      console.log('New video upload detected, clearing cached results');
      safeLocalStorage.removeItem(ANALYSIS_RESULTS_KEY);
      return null;
    }
   
    const stored = safeLocalStorage.getItem(ANALYSIS_RESULTS_KEY);
    if (stored) {
      try {
        const parsed = JSON.parse(stored);
        const storedVideoId = safeLocalStorage.getItem(VIDEO_UPLOAD_KEY);
        const currentVideoIdSession = sessionStorage.getItem('current_video_id');
       
        if (parsed.videoId === currentVideoIdSession && parsed.timestamp) {
          const cacheAge = Date.now() - new Date(parsed.timestamp).getTime();
          if (cacheAge < 300000) {
            console.log('Loading cached results from', parsed.timestamp);
            if (parsed.clips) {
              parsed.clips = parsed.clips.map(clip => ({
                ...clip,
                imageUrlResolved: resolveClipThumbnailSrc(clip) || clip.imageUrlResolved,
              }));
            }
            return parsed;
          }
        }
        console.log('Cached results expired or from different video, ignoring');
        safeLocalStorage.removeItem(ANALYSIS_RESULTS_KEY);
      } catch (e) {
        console.error('Failed to parse cached results:', e);
        safeLocalStorage.removeItem(ANALYSIS_RESULTS_KEY);
      }
    }
    return null;
  });

  const [showHistorySection, setShowHistorySection] = useState(false);
  const [historyEvents, setHistoryEvents] = useState([]);
  const [historyLoading, setHistoryLoading] = useState(true);
  const [historyError, setHistoryError] = useState(null);
  const [historySearchTerm, setHistorySearchTerm] = useState('');
  const [historyStatusFilter, setHistoryStatusFilter] = useState('all');
  const [historyObjectFilter, setHistoryObjectFilter] = useState('all');
  const [historyScoreThreshold, setHistoryScoreThreshold] = useState(0);
  const [expandedEventId, setExpandedEventId] = useState(null);
  const [copiedEventId, setCopiedEventId] = useState(null);
  const [isClearing, setIsClearing] = useState(false);
  const [userRole, setUserRole] = useState(null);
  const [reviewStatusMap, setReviewStatusMap] = useState(() => {
    try {
      const raw = safeLocalStorage.getItem('anomalens_clip_review_v1');
      return raw ? JSON.parse(raw) : {};
    } catch { return {}; }
  });

  const [showChatPopup, setShowChatPopup] = useState(false);
  const [selectedHistoryEvent, setSelectedHistoryEvent] = useState(null);

  const fileInputRef = useRef(null);
  const trustVideoRef = useRef(null);
  const chatWindowRef = useRef(null);
  const axiosInstance = useAuthAxios();

  const videoContextForChat = useMemo(() => ({
    id: selectedVideo?.name || Date.now().toString(),
    filename: selectedVideo?.name || (videoUrl ? "uploaded_video.mp4" : null),
    videoUrl: videoUrl,
    analysisResults: analysisResults,
    duration: null,
  }), [selectedVideo, videoUrl, analysisResults]);

  const saveResults = useCallback((results) => {
    if (results && (results.clips?.length > 0 || results.logs?.length > 0)) {
      const videoId = sessionStorage.getItem('current_video_id') || Date.now().toString();
      const resultsWithMeta = {
        ...results,
        videoId: videoId,
        timestamp: new Date().toISOString()
      };
      safeLocalStorage.setItem(ANALYSIS_RESULTS_KEY, JSON.stringify(resultsWithMeta));
      safeLocalStorage.setItem(VIDEO_UPLOAD_KEY, videoId);
      setAnalysisResults(resultsWithMeta);
    }
  }, []);

  const handleResultsUpdate = useCallback((results) => {
    console.log('Received results update in VideoProcessing:', results);
    
    if (results && results.clips) {
      const processedClips = results.clips.map(clip => {
        let imageUrlResolved = null;
        
        const rawPrev = clip.preview_base64 || clip.previewBase64;
        if (rawPrev) {
          imageUrlResolved = String(rawPrev).startsWith("data:image/")
            ? rawPrev
            : `data:image/jpeg;base64,${rawPrev}`;
        }
        else if (clip.image_url && String(clip.image_url).startsWith("data:image/")) {
          imageUrlResolved = clip.image_url;
        }
        else if (clip.image_url) {
          imageUrlResolved = normalizePublicAssetUrl(clip.image_url);
        } 
        else if (clip.imageUrl) {
          imageUrlResolved = normalizePublicAssetUrl(clip.imageUrl);
        } 
        else if (clip.frame_paths && clip.frame_paths.length > 0) {
          imageUrlResolved = normalizePublicAssetUrl(clip.frame_paths[0]);
        }
        else if (clip.frameUrls && clip.frameUrls.length > 0) {
          imageUrlResolved = normalizePublicAssetUrl(clip.frameUrls[0]);
        }
        
        const boundingBoxes = clip.bounding_boxes || clip.boundingBoxes || [];
        const trackIds = boundingBoxes
          .map(b => b.trackId || b.track_id)
          .filter(id => id !== -1 && id !== undefined && id !== null);
        const uniqueTrackIds = [...new Set(trackIds)];
        
        const objectDetectionSummary = clip.object_detection_summary || clip.objectDetectionSummary || {};
        
        const merged = {
          ...clip,
          id: clip.clip_id || clip.id,
          preview_base64: clip.preview_base64 || clip.previewBase64,
          imageUrlResolved,
          trackIds: uniqueTrackIds,
          objectDetectionSummary: objectDetectionSummary,
          timestamp: clip.timestamp || clip.clipTimestampSec || 0,
          start_frame: clip.start_frame || clip.startFrame,
          end_frame: clip.end_frame || clip.endFrame,
          score_source: clip.score_source || clip.scoreSource,
          classification: clip.classification || clip.eventName || clip.segmentPredictedClass || "Unclassified",
        };
        return {
          ...merged,
          imageUrlResolved: resolveClipThumbnailSrc(merged) || merged.imageUrlResolved,
        };
      });
      
      saveResults({
        ...results,
        clips: processedClips,
        classificationSummary: results.classificationSummary ?? null,
        pipelineComplete: results.pipelineComplete ?? null,
        timestamp: new Date().toISOString()
      });
    } else if (results === null) {
      setAnalysisResults(null);
      safeLocalStorage.removeItem(ANALYSIS_RESULTS_KEY);
    }
  }, [saveResults]);

  useEffect(() => {
    if (analysisResults && (analysisResults.clips?.length > 0 || analysisResults.logs?.length > 0)) {
      const resultsToStore = {
        ...analysisResults,
        clips: analysisResults.clips.map(clip => ({
          ...clip,
          imageUrlResolved: clip.imageUrlResolved,
          preview_base64: clip.preview_base64
        }))
      };
      safeLocalStorage.setItem(ANALYSIS_RESULTS_KEY, JSON.stringify(resultsToStore));
    }
  }, [analysisResults]);

  useEffect(() => {
    const handleNewAnalysis = () => {
      console.log('New analysis started, generating new video ID');
      const newVideoId = Date.now().toString();
      sessionStorage.setItem('current_video_id', newVideoId);
      localStorage.removeItem(ANALYSIS_RESULTS_KEY);
      setAnalysisResults(null);
      setCurrentVideoId(newVideoId);
    };
   
    window.addEventListener('new-analysis-start', handleNewAnalysis);
    return () => window.removeEventListener('new-analysis-start', handleNewAnalysis);
  }, []);

  const fetchHistoryData = async () => {
    setHistoryLoading(true);
    setHistoryError(null);
    try {
      const res = await axiosInstance.get('/api/historique');
      const sorted = res.data.sort((a, b) => new Date(b.timestamp) - new Date(a.timestamp));
      setHistoryEvents(sorted);
      try {
        const token = safeLocalStorage.getItem("authToken");
        const decoded = jwtDecode(token);
        setUserRole(decoded.role);
      } catch { setUserRole(null); }
    } catch (err) {
      setHistoryError('Failed to load detection history.');
    } finally {
      setHistoryLoading(false);
    }
  };

  useEffect(() => {
    const handleScroll = () => setScrolled(window.scrollY > 50);
    window.addEventListener('scroll', handleScroll);
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  useEffect(() => {
    const interval = setInterval(() => {
      setCurrentSlide(prev => (prev + 1) % carouselImages.length);
    }, 5000);
    return () => clearInterval(interval);
  }, []);

  useEffect(() => { fetchHistoryData(); }, []);

  useEffect(() => {
    if (pendingVideo && chatWindowRef.current && chatWindowRef.current.handleSend) {
      chatWindowRef.current.handleSend(pendingVideo, "video");
      setPendingVideo(null);
    }
  }, [pendingVideo, chatWindowRef.current]);

  const clearResults = () => {
    setAnalysisResults(null);
    safeLocalStorage.removeItem(ANALYSIS_RESULTS_KEY);
    safeLocalStorage.removeItem(VIDEO_UPLOAD_KEY);
    sessionStorage.removeItem('current_video_id');
  };

  const formatTime = (seconds) => {
    if (!seconds && seconds !== 0) return '00:00';
    const mins = Math.floor(seconds / 60);
    const secs = Math.floor(seconds % 60);
    return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
  };

  const scrollToSection = (sectionId) => {
    const section = document.getElementById(sectionId);
    if (section) section.scrollIntoView({ behavior: 'smooth' });
  };

  const handleFileSelect = (e) => {
    const file = e.target.files[0];
    if (file && file.type.startsWith('video/')) processVideoFile(file);
  };

  const processVideoFile = (file) => {
    const newVideoId = Date.now().toString();
    sessionStorage.setItem('current_video_id', newVideoId);
    setCurrentVideoId(newVideoId);
    setSelectedVideo(file);
    setIsUploading(true);
    setUploadProgress(0);
    const url = URL.createObjectURL(file);
    setVideoUrl(url);
   
    let progress = 0;
    const interval = setInterval(() => {
      progress += 10;
      setUploadProgress(progress);
      if (progress >= 100) {
        clearInterval(interval);
        setIsUploading(false);
        setShowAnalysisModal(true);
       
        const sendVideo = () => {
          if (chatWindowRef.current && chatWindowRef.current.handleSend) {
            chatWindowRef.current.handleSend({
              video_url: url,
              filename: file.name,
              videoId: newVideoId
            }, "video");
            return true;
          }
          return false;
        };
       
        if (!sendVideo()) {
          setPendingVideo({ video_url: url, filename: file.name, videoId: newVideoId });
        }
      }
    }, 200);
  };

  const handleDragOver = (e) => { e.preventDefault(); setIsDragActive(true); };
  const handleDragLeave = (e) => { e.preventDefault(); setIsDragActive(false); };
  const handleDrop = (e) => {
    e.preventDefault();
    setIsDragActive(false);
    const file = e.dataTransfer.files[0];
    if (file && file.type.startsWith('video/')) processVideoFile(file);
  };
  const openFileDialog = () => fileInputRef.current?.click();
 
  const openChatPopup = () => setShowChatPopup(true);
  const closeChatPopup = () => setShowChatPopup(false);
 
  const openAnalysisModal = () => setShowAnalysisModal(true);
  const closeAnalysisModal = () => setShowAnalysisModal(false);

  const formatFileSize = (bytes) => {
    if (bytes === 0) return '0 Bytes';
    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
  };

  const getSeverityColor = (score) => {
    if (score > 0.7) return '#D92D20';
    if (score > 0.5) return '#E67E22';
    return '#067647';
  };

  const getReviewStatus = (event) => {
    const key = String(event?.videoClipId || event?.clipId || event?._id || 'event');
    return reviewStatusMap[key] || 'en_revue';
  };

  const setEventReviewStatus = (event, status, e) => {
    if (e) e.stopPropagation();
    const key = String(event?.videoClipId || event?.clipId || event?._id || 'event');
    const newMap = { ...reviewStatusMap, [key]: status };
    setReviewStatusMap(newMap);
    safeLocalStorage.setItem('anomalens_clip_review_v1', JSON.stringify(newMap));
  };

  const getStatusLabel = (status) => {
    switch(status) {
      case 'true_positive': return 'True Positive';
      case 'false_positive': return 'False Positive';
      default: return 'Under Review';
    }
  };

  const formatClipTime = (sec) => {
    if (typeof sec !== 'number' || Number.isNaN(sec)) return 'n/a';
    const mins = Math.floor(sec / 60);
    const secs = sec - mins * 60;
    return `${String(mins).padStart(2, '0')}:${secs.toFixed(2).padStart(5, '0')}`;
  };

  const buildPromptForEvent = (event) => {
    const frameCaptions = Array.isArray(event.frameCaptions) ? event.frameCaptions.slice(0, 4) : [];
    return [
      `videoName: ${event.videoName || 'n/a'}`,
      `eventName: ${event.eventName || 'n/a'}`,
      `classification: ${event.classification || 'n/a'}`,
      `score: ${Number(event.score || 0).toFixed(4)}`,
      `caption: ${event.caption || 'n/a'}`,
      `description: ${event.description || 'n/a'}`,
      'frameCaptions:',
      ...(frameCaptions.length ? frameCaptions.map(fc => `- t=${Number(fc?.timestampSec || 0).toFixed(2)}s | ${fc?.caption || 'n/a'}`) : ['- n/a']),
      'Task: Analyse ce clip et dis si la scène est normale ou suspecte, avec justification courte.',
    ].join('\n');
  };

  const handleCopyPrompt = async (event, e) => {
    e.stopPropagation();
    try {
      await navigator.clipboard.writeText(buildPromptForEvent(event));
      setCopiedEventId(event._id);
      setTimeout(() => setCopiedEventId(null), 1500);
    } catch {}
  };

  const handleClearHistory = async () => {
    const ok = window.confirm('Delete all history events? This cannot be undone.');
    if (!ok) return;
    try {
      setIsClearing(true);
      await axiosInstance.delete('/api/historique');
      setExpandedEventId(null);
      await fetchHistoryData();
    } catch { setHistoryError('Failed to clear history.'); }
    finally { setIsClearing(false); }
  };

  const handleEventClick = (event) => {
    setSelectedHistoryEvent(event);
    openChatPopup();
  };

  // ======================
  // ENHANCED RENDERCLIPCARD - SHOWS FULL DESCRIPTION
  // ======================
  const renderClipCard = (clip, idx) => {
    let clipId = clip.id || clip.clip_id || `segment_0_clip_${idx}`;
    if (clipId && clipId.includes('_segment_')) {
      const match = clipId.match(/segment_(\d+)_clip_(\d+)/);
      if (match) {
        clipId = `segment_${match[1]}_clip_${match[2]}`;
      }
    }
    
    const imageSrc = resolveClipThumbnailSrc(clip);
    const trackIds = clip.trackIds || [];
    const objectClasses = clip.objectDetectionSummary?.classes || {};
    const score = typeof clip.score === 'number' ? clip.score : (clip.score || 0);
    
    const getRiskLevel = (score) => {
      if (score > 0.7) return 'high';
      if (score > 0.5) return 'medium';
      return 'low';
    };
    
    const riskLevel = getRiskLevel(score);
    const objectList = Object.entries(objectClasses);
    
    return (
      <ClipCardContainer
        key={clip.id || clip.clip_id || idx}
        onClick={() => {
          if (chatWindowRef.current && chatWindowRef.current.handleClipClick) {
            chatWindowRef.current.handleClipClick(clip);
          }
        }}
      >
        <ClipHeader>
          <ThumbnailWrapper>
            {imageSrc ? (
              <img
                src={imageSrc}
                alt={clip.classification || clip.eventName || 'Clip'}
                style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                onError={(e) => {
                  console.error('Failed to load image:', imageSrc);
                  e.target.style.display = 'none';
                  e.target.parentElement.innerHTML = '<div style="display: flex; align-items: center; justify-content: center; height: 100%; color: #A89B88;"><svg width="28" height="28" viewBox="0 0 24 24" fill="none"><path d="M4 4L20 20M20 4L4 20" stroke="currentColor" strokeWidth="2"/></svg></div>';
                }}
              />
            ) : (
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', height: '100%', color: '#A89B88' }}>
                <FiImage size={28} />
              </div>
            )}
          </ThumbnailWrapper>
          
          <ClipInfo>
            <ClipTitle>Clip {clipId}</ClipTitle>
            <MetadataRow>
              <MetadataItem>Time: {clip.timestamp?.toFixed(2) || clip.clipTimestampSec?.toFixed(2) || '0.00'}s</MetadataItem>
              <MetadataItem>Frames: {clip.start_frame || clip.startFrame || 0}-{clip.end_frame || clip.endFrame || 0}</MetadataItem>
            </MetadataRow>
          </ClipInfo>
        </ClipHeader>

        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '0.75rem' }}>
          <RiskBadge $risk={riskLevel}>
            {Math.round(score * 100)}% Confidence • {riskLevel === 'high' ? 'High Risk' : riskLevel === 'medium' ? 'Medium Risk' : 'Low Risk'}
          </RiskBadge>
          <MetadataItem style={{ fontSize: '0.65rem', color: '#A89B88' }}>
            Source: {clip.score_source || clip.scoreSource || 'AI Model'}
          </MetadataItem>
        </div>

        {trackIds.length > 0 && (
          <MetadataRow style={{ marginBottom: '0.5rem' }}>
            <MetadataItem>Tracked objects: {trackIds.slice(0, 3).map(id => `#${id}`).join(', ')}{trackIds.length > 3 && ` +${trackIds.length - 3}`}</MetadataItem>
          </MetadataRow>
        )}

        {objectList.length > 0 && (
          <ObjectTags>
            {objectList.slice(0, 6).map(([className, count]) => (
              <ObjectTag key={className}>
                {className}: {count}
              </ObjectTag>
            ))}
            {objectList.length > 6 && (
              <ObjectTag>+{objectList.length - 6} more</ObjectTag>
            )}
          </ObjectTags>
        )}

        {/* CLASSIFICATION - Prominent and clear */}
        <CaptionText style={{ marginTop: '0.75rem' }}>
          <strong style={{ color: score > 0.6 ? '#C7A87B' : '#2E241F', fontSize: '0.85rem' }}>
            {clip.classification || clip.eventName || clip.segmentPredictedClass || 'Unclassified'}
          </strong>
          {clip.caption && (
            <span style={{ display: 'block', marginTop: '4px', fontSize: '0.8rem' }}>
              {clip.caption}
            </span>
          )}
        </CaptionText>

        {/* FULL DESCRIPTION - NO TRUNCATION */}
        {clip.description && (
          <DescriptionText style={{ 
            marginTop: '0.75rem', 
            padding: '0.75rem', 
            background: 'rgba(199, 168, 123, 0.05)', 
            borderRadius: '0.75rem',
            borderLeft: `3px solid ${score > 0.7 ? '#D92D20' : score > 0.5 ? '#E67E22' : '#C7A87B'}`,
            fontSize: '0.8rem',
            lineHeight: '1.5',
            color: '#4A3B2E'
          }}>
            <strong style={{ display: 'block', marginBottom: '6px', fontSize: '0.7rem', textTransform: 'uppercase', letterSpacing: '0.5px', color: '#C7A87B' }}>
              📋 Detailed Analysis
            </strong>
            {clip.description}
          </DescriptionText>
        )}

        <Divider />
      </ClipCardContainer>
    );
  };

  const clips = analysisResults?.clips || [];
  const isResultClip = (c) =>
    c?.sourceEvent === "clip_result" ||
    c?.sourceEvent === "clip_processed" ||
    c?.description != null ||
    (c?.frame_paths && c.frame_paths.length > 0) ||
    c?.preview_base64 ||
    c?.imageUrlResolved;
  const displayClips = clips.filter(isResultClip);

  const historyObjectOptions = Array.from(new Set(
    historyEvents.flatMap(e => Object.keys(e?.objectDetectionSummary?.classes || e?.object_detection_summary?.classes || {}))
  )).sort();

  const filteredHistoryEvents = historyEvents.filter(event => {
    const score = Number(event?.score || 0);
    if (score < historyScoreThreshold) return false;
    const currentStatus = getReviewStatus(event);
    if (historyStatusFilter !== 'all' && currentStatus !== historyStatusFilter) return false;
    if (historyObjectFilter !== 'all') {
      const classes = event?.objectDetectionSummary?.classes || event?.object_detection_summary?.classes || {};
      if (!Object.prototype.hasOwnProperty.call(classes, historyObjectFilter)) return false;
    }
    if (historySearchTerm) {
      const q = historySearchTerm.toLowerCase();
      if (!event.eventName?.toLowerCase().includes(q) && !event.videoName?.toLowerCase().includes(q)) return false;
    }
    return true;
  });

  const groupedHistoryEvents = filteredHistoryEvents.reduce((acc, event) => {
    const key = event.videoName || 'Unknown video';
    if (!acc[key]) acc[key] = [];
    acc[key].push(event);
    return acc;
  }, {});

  const highRiskCount = historyEvents.filter(e => Number(e.score) > 0.7).length;
  const avgScore = historyEvents.length
    ? Math.round((historyEvents.reduce((s, e) => s + Number(e.score || 0), 0) / historyEvents.length) * 100)
    : 0;

  // Error fallback UI
  if (renderError) {
    return (
      <div style={{
        width: '100%',
        minHeight: '100vh',
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        background: 'linear-gradient(135deg, #FEFCF9 0%, #F9F5EF 100%)',
        padding: '2rem',
      }}>
        <div style={{
          background: '#FFFFFF',
          borderRadius: '2rem',
          padding: '2rem',
          maxWidth: '500px',
          textAlign: 'center',
          border: '1px solid rgba(217, 198, 176, 0.3)',
        }}>
          <div style={{ fontSize: '2rem', marginBottom: '1rem' }}>⚠️</div>
          <h2 style={{ color: '#2E241F', marginBottom: '1rem' }}>Page Error</h2>
          <p style={{ color: '#9B8A74', marginBottom: '1.5rem' }}>
            The page encountered an error. Please try refreshing.
          </p>
          <button onClick={() => {
            setRenderError(null);
            window.location.reload();
          }} style={{
            padding: '0.75rem 2rem',
            background: 'linear-gradient(135deg, #E8DBC8, #D9C6B0)',
            border: 'none',
            borderRadius: '2rem',
            cursor: 'pointer',
            fontWeight: 600,
            color: '#2E241F',
          }}>
            Refresh Page
          </button>
        </div>
      </div>
    );
  }

  try {
    return (
    <PageContainer>
      <NavBar $scrolled={scrolled}>
        <NavContent>
          <Logo>
            <img src={logoImage} alt="EyePulse" />
            <span>EyePulse</span>
          </Logo>
          <NavLinks>
            <NavLink onClick={() => scrollToSection('hero')}>Home</NavLink>
            <NavLink onClick={() => scrollToSection('features')}>Features</NavLink>
            <NavLink onClick={() => scrollToSection('cta')}>Analysis</NavLink>
            <NavLink onClick={() => navigate('/dashboard')}>Dashboard</NavLink>
            <NavLink onClick={() => navigate('/profile')}>Profile</NavLink>
            <NavLink onClick={() => navigate('/chatpage')}>AI Chat</NavLink>
          </NavLinks>
        </NavContent>
      </NavBar>

      <HeroSection id="hero">
        <HeroBackground>
          <HeroCarousel>
            {carouselImages.map((image, index) => (
              <CarouselSlide key={index} $active={currentSlide === index}>
                <img src={image.url} alt={image.text} />
              </CarouselSlide>
            ))}
          </HeroCarousel>
          <CarouselDots>
            {carouselImages.map((_, idx) => (
              <Dot key={idx} $active={currentSlide === idx} onClick={() => setCurrentSlide(idx)} />
            ))}
          </CarouselDots>
        </HeroBackground>
        <HeroContent>
          <HeroTitle>
            Welcome to <span>EyePulse</span>
          </HeroTitle>
          <HeroSubtitle>
            Advanced AI-powered surveillance intelligence. Detect anomalies in real-time with precision and confidence.
          </HeroSubtitle>
          <HeroButton onClick={() => scrollToSection('cta')}>Get Started</HeroButton>
        </HeroContent>
      </HeroSection>

      <FeaturesSection id="features">
        <SectionTitle>Powerful Features</SectionTitle>
        <SectionSubtitle>Discover what makes EyePulse the ultimate surveillance intelligence platform</SectionSubtitle>
        <CardsGrid>
          {features.map((feature, index) => (
            <FeatureCard key={index}>
              <CardIcon>{feature.icon}</CardIcon>
              <CardTitle>{feature.title}</CardTitle>
              <CardDescription>{feature.description}</CardDescription>
            </FeatureCard>
          ))}
        </CardsGrid>
      </FeaturesSection>

      <CTASection id="cta">
        <CTAContent>
          <CTATitle>Ready to transform your surveillance?</CTATitle>
          <CTAText>
            Upload your video and let our AI analyze it for anomalies, movements, and suspicious activities.
          </CTAText>
          <CTAButton onClick={() => scrollToSection('upload')}>Upload Video</CTAButton>
          <SecondaryButton onClick={() => scrollToSection('features')}>Learn More</SecondaryButton>
        </CTAContent>
      </CTASection>

      <TrustSection>
        <TrustContainer>
          <TrustVideoWrapper
            initial={{ opacity: 0, x: -30 }}
            whileInView={{ opacity: 1, x: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.6 }}
          >
            <video
              ref={trustVideoRef}
              src={surveillanceVideo}
              autoPlay loop muted playsInline
              style={{ width: 'auto', maxWidth: '100%', height: 'auto', maxHeight: '500px', display: 'block', margin: '0 auto' }}
            />
          </TrustVideoWrapper>
          <TrustContent
            initial={{ opacity: 0, x: 30 }}
            whileInView={{ opacity: 1, x: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.6, delay: 0.2 }}
          >
            <TrustBadge>Trusted Security Solution</TrustBadge>
            <TrustTitle>Your cameras, <span>intelligently monitored</span></TrustTitle>
            <TrustDescription>
              EyePulse transforms your existing surveillance cameras into intelligent security systems.
              Our AI continuously analyzes your footage to detect unusual movements, unauthorized access,
              and potential threats in real-time — just like a security expert watching 24/7.
            </TrustDescription>
            <TrustDescription>
              From motion detection to object recognition, we ensure nothing goes unnoticed.
              Get instant alerts, detailed analytics, and peace of mind knowing your property is
              under constant AI surveillance.
            </TrustDescription>
            <TrustFeatures>
              {["Real-time motion detection","Object & person tracking","Instant anomaly alerts","24/7 AI monitoring"].map((f, i) => (
                <TrustFeatureItem key={i}>
                  <svg viewBox="0 0 24 24" fill="none">
                    <path d="M20 6L9 17L4 12" stroke="currentColor" strokeWidth="2" strokeLinecap="round"/>
                  </svg>
                  {f}
                </TrustFeatureItem>
              ))}
            </TrustFeatures>
          </TrustContent>
        </TrustContainer>
      </TrustSection>

      <VideoUploadSection id="upload">
        <UploadContainer>
          <UploadTitle>Video Analysis Studio</UploadTitle>
          <UploadSubtitle>Select a video file and let EyePulse AI detect anomalies instantly</UploadSubtitle>

          <DropZone
            $isDragActive={isDragActive}
            onDragOver={handleDragOver}
            onDragLeave={handleDragLeave}
            onDrop={handleDrop}
            onClick={openFileDialog}
          >
            <UploadIcon>
              <svg width="48" height="48" viewBox="0 0 24 24" fill="none">
                <path d="M12 3V12M12 12L9 9M12 12L15 9" stroke="#C7A87B" strokeWidth="1.5" strokeLinecap="round"/>
                <path d="M5 15L5 17C5 18.6569 6.34315 20 8 20H16C17.6569 20 19 18.6569 19 17V15" stroke="#C7A87B" strokeWidth="1.5"/>
                <path d="M7 12L7 10C7 8.34315 8.34315 7 10 7H14C15.6569 7 17 8.34315 17 10V12" stroke="#C7A87B" strokeWidth="1.5"/>
              </svg>
            </UploadIcon>
            <UploadText>{isDragActive ? 'Drop your video here' : 'Click or drag video file here'}</UploadText>
            <UploadHint>Supports MP4, AVI, MOV, MKV (Max 500MB)</UploadHint>
            <FileInput ref={fileInputRef} type="file" accept="video/*" onChange={handleFileSelect} />
          </DropZone>

          {selectedVideo && (
            <>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: '1rem', fontSize: '0.8rem', color: '#8B765C' }}>
                <span>{selectedVideo.name}</span>
                <span>{formatFileSize(selectedVideo.size)}</span>
              </div>
              {isUploading && <ProgressBar $progress={uploadProgress}><div /></ProgressBar>}
            </>
          )}

          {videoUrl && !isUploading && (
            <VideoPreviewContainer>
              <VideoElement src={videoUrl} controls />
            </VideoPreviewContainer>
          )}

          <AnalysisButton onClick={openAnalysisModal}>
            <svg viewBox="0 0 24 24" fill="none">
              <path d="M21 12C21 13.1819 20.7672 14.3522 20.3149 15.4442C19.8626 16.5361 19.1997 17.5282 18.364 18.364C17.5282 19.1997 16.5361 19.8626 15.4442 20.3149C14.3522 20.7672 13.1819 21 12 21C10.8181 21 9.64778 20.7672 8.55585 20.3149C7.46392 19.8626 6.47177 19.1997 5.63604 18.364C4.80031 17.5282 4.13738 16.5361 3.68508 15.4442C3.23279 14.3522 3 13.1819 3 12" stroke="#2E241F" strokeWidth="1.5" strokeLinecap="round"/>
              <path d="M12 3V12M12 12L9 9M12 12L15 9" stroke="#2E241F" strokeWidth="1.5" strokeLinecap="round"/>
              <path d="M3 12H5M19 12H21" stroke="#2E241F" strokeWidth="1.5"/>
            </svg>
            Launch Analysis Dashboard
          </AnalysisButton>
        </UploadContainer>
      </VideoUploadSection>

      <ResultsSection>
        <ResultsInner>
          <ResultsHeader>
            <h2>
              <FiAlertTriangle color="#C7A87B" />
              Analysis Results
            </h2>
            {analysisResults && (displayClips.length > 0) && (
              <ClearResultsButton onClick={clearResults}>
                <FiTrash2 size={14} />
                Clear Results
              </ClearResultsButton>
            )}
          </ResultsHeader>

          {analysisResults && displayClips.length > 0 ? (
            <>
              <SummaryCard>
                <div style={{
                  position: 'absolute',
                  top: 0,
                  right: 0,
                  width: '150px',
                  height: '150px',
                  background: 'radial-gradient(circle, rgba(199, 168, 123, 0.08) 0%, transparent 70%)',
                  borderRadius: '50%',
                  transform: 'translate(30%, -30%)'
                }} />
                
                <SummaryTitle>Executive Summary</SummaryTitle>
                
                <SummaryStats>
                  <StatItem>
                    <StatValue>{displayClips.length}</StatValue>
                    <StatLabel>Total Anomalies</StatLabel>
                  </StatItem>
                  <StatItem>
                    <StatValue style={{ color: '#D92D20' }}>{displayClips.filter(c => c.score > 0.7).length}</StatValue>
                    <StatLabel>High Risk</StatLabel>
                  </StatItem>
                  <StatItem>
                    <StatValue style={{ color: '#E67E22' }}>{displayClips.filter(c => c.score > 0.5 && c.score <= 0.7).length}</StatValue>
                    <StatLabel>Medium Risk</StatLabel>
                  </StatItem>
                  <StatItem>
                    <StatValue style={{ color: '#C7A87B' }}>
                      {displayClips.length > 0 ? Math.round(displayClips.reduce((sum, c) => sum + c.score, 0) / displayClips.length * 100) : 0}%
                    </StatValue>
                    <StatLabel>Avg Confidence</StatLabel>
                  </StatItem>
                </SummaryStats>
                
                <SummaryDescription>
                  {analysisResults?.pipelineComplete ? (
                    `✓ Analysis complete. Processed ${analysisResults.pipelineComplete.processed_clips || displayClips.length} clips across ${analysisResults.pipelineComplete.processed_segments || 1} segments. ${displayClips.filter(c => c.score > 0.7).length} high-risk events identified for immediate attention.`
                  ) : analysisResults?.classificationSummary ? (
                    `✓ Detected ${displayClips.length} events across ${analysisResults.classificationSummary.processed_segments || 1} segments. ${displayClips.filter(c => c.score > 0.7).length} events classified as high priority.`
                  ) : (
                    `✓ Successfully analyzed video footage. ${displayClips.length} events detected requiring attention. Review details below.`
                  )}
                </SummaryDescription>
              </SummaryCard>

              <div>
                <div style={{ 
                  fontWeight: '600', 
                  marginBottom: '1.5rem', 
                  color: '#2E241F', 
                  fontSize: '1.2rem',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '10px',
                  borderBottom: '2px solid rgba(199, 168, 123, 0.3)',
                  paddingBottom: '10px'
                }}>
                  <span style={{ 
                    display: 'inline-block', 
                    width: '4px', 
                    height: '20px', 
                    background: '#C7A87B', 
                    borderRadius: '2px' 
                  }} />
                  Detected Events
                  <span style={{ 
                    fontSize: '0.7rem', 
                    fontWeight: '400', 
                    background: '#F0EAE2', 
                    padding: '2px 10px', 
                    borderRadius: '20px',
                    color: '#5E4B38'
                  }}>
                    {displayClips.length} total
                  </span>
                </div>
                
                {displayClips.map((clip, idx) => renderClipCard(clip, idx))}
              </div>
            </>
          ) : (
            <EmptyResults>
              <FiVideo size={48} />
              <p>No analysis results yet</p>
              <p style={{ fontSize: '0.75rem', marginTop: '0.5rem', color: '#B8A992' }}>
                Upload a video and launch analysis to see detection results
              </p>
            </EmptyResults>
          )}
        </ResultsInner>
      </ResultsSection>

      <div style={{ padding: '2rem', textAlign: 'center' }}>
        <button
          onClick={() => setShowHistorySection(!showHistorySection)}
          style={{
            padding: '1rem 2.5rem',
            background: 'linear-gradient(135deg, #E8DBC8, #D9C6B0)',
            border: 'none',
            borderRadius: '3rem',
            fontSize: '1rem',
            fontWeight: 600,
            color: '#2E241F',
            cursor: 'pointer',
            display: 'inline-flex',
            alignItems: 'center',
            gap: '10px',
          }}
        >
          <FiFilter size={18} />
          {showHistorySection ? 'Hide Detection History' : 'Show Detection History'}
        </button>
      </div>

      <AnimatePresence>
        {showHistorySection && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            style={{ overflow: 'hidden', padding: '0 2rem 2rem 2rem' }}
          >
            <div style={{ maxWidth: '1200px', margin: '0 auto' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '2rem', flexWrap: 'wrap', gap: '1rem' }}>
                <h2 style={{ margin: 0, fontSize: '1.8rem', fontWeight: 500, color: '#2E241F' }}>Detection History</h2>
                <div style={{ display: 'flex', gap: '1rem' }}>
                  <div style={{ position: 'relative' }}>
                    <input
                      type="text"
                      placeholder="Search events..."
                      value={historySearchTerm}
                      onChange={(e) => setHistorySearchTerm(e.target.value)}
                      style={{
                        padding: '0.65rem 2.5rem 0.65rem 1rem',
                        borderRadius: '2rem',
                        border: '1.5px solid #F0EAE2',
                        fontSize: '0.85rem',
                        width: '220px',
                      }}
                    />
                    <button onClick={() => setHistorySearchTerm('')} style={{ position: 'absolute', right: '10px', top: '50%', transform: 'translateY(-50%)', background: 'none', border: 'none', cursor: 'pointer' }}>
                      {historySearchTerm ? <FiX size={14} /> : <FiSearch size={14} />}
                    </button>
                  </div>
                  {userRole === 'admin' && (
                    <button onClick={handleClearHistory} disabled={isClearing} style={{
                      padding: '0.6rem 1.2rem',
                      background: 'transparent',
                      border: '1.5px solid #FECDD3',
                      borderRadius: '2rem',
                      fontSize: '0.8rem',
                      color: '#D92D20',
                      cursor: isClearing ? 'not-allowed' : 'pointer',
                    }}>
                      <FiTrash2 size={14} style={{ marginRight: '6px' }} />
                      {isClearing ? 'Clearing...' : 'Clear All'}
                    </button>
                  )}
                </div>
              </div>

              {!historyLoading && !historyError && (
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: '1rem', marginBottom: '1.5rem' }}>
                  <div style={{ background: 'linear-gradient(135deg, #FEFCF9 0%, #FFFFFF 100%)', borderRadius: '1rem', padding: '1rem', textAlign: 'center', border: '1px solid rgba(199, 168, 123, 0.15)' }}>
                    <div style={{ fontSize: '2rem', fontWeight: 700, color: '#C7A87B' }}>{historyEvents.length}</div>
                    <div style={{ fontSize: '0.7rem', textTransform: 'uppercase', color: '#A89B88' }}>Total Events</div>
                  </div>
                  <div style={{ background: 'linear-gradient(135deg, #FEFCF9 0%, #FFFFFF 100%)', borderRadius: '1rem', padding: '1rem', textAlign: 'center', border: '1px solid rgba(199, 168, 123, 0.15)' }}>
                    <div style={{ fontSize: '2rem', fontWeight: 700, color: '#D92D20' }}>{highRiskCount}</div>
                    <div style={{ fontSize: '0.7rem', textTransform: 'uppercase', color: '#A89B88' }}>High Risk</div>
                  </div>
                  <div style={{ background: 'linear-gradient(135deg, #FEFCF9 0%, #FFFFFF 100%)', borderRadius: '1rem', padding: '1rem', textAlign: 'center', border: '1px solid rgba(199, 168, 123, 0.15)' }}>
                    <div style={{ fontSize: '2rem', fontWeight: 700, color: '#C7A87B' }}>{avgScore}%</div>
                    <div style={{ fontSize: '0.7rem', textTransform: 'uppercase', color: '#A89B88' }}>Avg Confidence</div>
                  </div>
                  <div style={{ background: 'linear-gradient(135deg, #FEFCF9 0%, #FFFFFF 100%)', borderRadius: '1rem', padding: '1rem', textAlign: 'center', border: '1px solid rgba(199, 168, 123, 0.15)' }}>
                    <div style={{ fontSize: '2rem', fontWeight: 700, color: '#C7A87B' }}>{filteredHistoryEvents.length}</div>
                    <div style={{ fontSize: '0.7rem', textTransform: 'uppercase', color: '#A89B88' }}>Showing</div>
                  </div>
                </div>
              )}

              <div style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))',
                gap: '1.5rem',
                background: '#FFFFFF',
                borderRadius: '1.25rem',
                padding: '1.5rem',
                border: '1px solid rgba(217, 198, 176, 0.25)',
                marginBottom: '2rem',
              }}>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
                  <label style={{ fontSize: '0.7rem', fontWeight: 600, color: '#A89B88', textTransform: 'uppercase' }}>Status</label>
                  <select value={historyStatusFilter} onChange={(e) => setHistoryStatusFilter(e.target.value)} style={{
                    padding: '0.7rem 1rem',
                    borderRadius: '0.75rem',
                    border: '1.5px solid #F0EAE2',
                    background: '#FFFFFF',
                    fontSize: '0.85rem',
                  }}>
                    <option value="all">All Incidents</option>
                    <option value="en_revue">Under Review</option>
                    <option value="true_positive">True Positive</option>
                    <option value="false_positive">False Positive</option>
                  </select>
                </div>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
                  <label style={{ fontSize: '0.7rem', fontWeight: 600, color: '#A89B88', textTransform: 'uppercase' }}>Detected Object</label>
                  <select value={historyObjectFilter} onChange={(e) => setHistoryObjectFilter(e.target.value)} style={{
                    padding: '0.7rem 1rem',
                    borderRadius: '0.75rem',
                    border: '1.5px solid #F0EAE2',
                    background: '#FFFFFF',
                    fontSize: '0.85rem',
                  }}>
                    <option value="all">All Objects</option>
                    {historyObjectOptions.map(label => <option key={label} value={label}>{label}</option>)}
                  </select>
                </div>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.7rem', fontWeight: 600, color: '#A89B88' }}>
                    <span>Min Confidence Score</span>
                    <span style={{ color: '#C7A87B' }}>{Math.round(historyScoreThreshold * 100)}%</span>
                  </div>
                  <input
                    type="range"
                    min="0"
                    max="1"
                    step="0.01"
                    value={historyScoreThreshold}
                    onChange={(e) => setHistoryScoreThreshold(parseFloat(e.target.value))}
                    style={{ width: '100%', height: '4px', borderRadius: '2px' }}
                  />
                </div>
              </div>

              {historyLoading ? (
                <div style={{ textAlign: 'center', padding: '3rem' }}>
                  <div style={{ width: '28px', height: '28px', border: '2px solid #F0EAE2', borderTopColor: '#C7A87B', borderRadius: '50%', animation: `${spin} 0.8s linear infinite`, margin: '0 auto 12px' }} />
                  <div style={{ fontSize: '0.8rem', color: '#A89B88' }}>Loading detection history...</div>
                </div>
              ) : historyError ? (
                <div style={{ textAlign: 'center', padding: '3rem', background: '#FEFCF9', borderRadius: '1rem' }}>
                  <FiAlertTriangle size={32} color="#C7A87B" />
                  <p style={{ marginTop: '0.5rem', color: '#8B6946' }}>{historyError}</p>
                  <button onClick={fetchHistoryData} style={{
                    marginTop: '1rem',
                    padding: '0.6rem 1.5rem',
                    background: 'linear-gradient(135deg, #E8DBC8, #D9C6B0)',
                    border: 'none',
                    borderRadius: '2rem',
                    cursor: 'pointer',
                  }}>Try Again</button>
                </div>
              ) : filteredHistoryEvents.length === 0 ? (
                <div style={{ textAlign: 'center', padding: '3rem', background: '#FEFCF9', borderRadius: '1rem' }}>
                  <div style={{ fontSize: '2rem', color: '#E8DBC8' }}>◌</div>
                  <p style={{ marginTop: '0.5rem', color: '#5E4B38', fontWeight: 500 }}>{historySearchTerm ? 'No matching events found' : 'No incidents detected'}</p>
                </div>
              ) : (
                Object.entries(groupedHistoryEvents).map(([videoName, videoEvents]) => (
                  <div key={videoName} style={{ marginBottom: '2rem' }}>
                    <div style={{
                      fontSize: '0.75rem',
                      fontWeight: 600,
                      color: '#C7A87B',
                      background: 'rgba(199, 168, 123, 0.08)',
                      borderRadius: '0.5rem',
                      padding: '6px 12px',
                      marginBottom: '1rem',
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: '8px',
                    }}>
                      <FiVideo size={13} />
                      {videoName} ({videoEvents.length})
                    </div>
                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(280px, 1fr))', gap: '1rem' }}>
                      {videoEvents.map(event => {
                        const reviewStatus = getReviewStatus(event);
                        const severityColor = getSeverityColor(event.score);
                        const objectClasses = event?.objectDetectionSummary?.classes || event?.object_detection_summary?.classes || {};
                        const objectSummary = Object.entries(objectClasses);
                        const isExpanded = expandedEventId === event._id;

                        return (
                          <div key={event._id}>
                            <div
                              onClick={() => {
                                if (isExpanded) {
                                  setExpandedEventId(null);
                                } else {
                                  setExpandedEventId(event._id);
                                }
                              }}
                              style={{
                                background: '#FFFFFF',
                                borderRadius: '0.875rem',
                                padding: '1rem',
                                cursor: 'pointer',
                                borderLeft: `3px solid ${severityColor}`,
                                borderTop: '1px solid rgba(217, 198, 176, 0.2)',
                                borderRight: '1px solid rgba(217, 198, 176, 0.2)',
                                borderBottom: '1px solid rgba(217, 198, 176, 0.2)',
                                transition: 'all 0.3s ease',
                              }}
                            >
                              <div style={{ display: 'flex', alignItems: 'flex-start', gap: '8px', marginBottom: '8px' }}>
                                <FiAlertTriangle size={13} color={severityColor} style={{ flexShrink: 0, marginTop: 2 }} />
                                <div style={{ fontWeight: 600, flex: 1, color: '#2E241F', fontSize: '0.85rem' }}>{event.eventName}</div>
                                <span style={{
                                  fontSize: '0.62rem',
                                  padding: '3px 8px',
                                  borderRadius: '20px',
                                  background: reviewStatus === 'true_positive' ? '#ECFDF5' : reviewStatus === 'false_positive' ? '#FEF2F2' : '#FEF9E6',
                                  color: reviewStatus === 'true_positive' ? '#067647' : reviewStatus === 'false_positive' ? '#D92D20' : '#B45309',
                                  fontWeight: 600,
                                }}>{getStatusLabel(reviewStatus)}</span>
                              </div>
                              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: '0.7rem', color: '#9B8A74', marginBottom: '6px' }}>
                                <span><span style={{ display: 'inline-block', width: '6px', height: '6px', borderRadius: '50%', background: severityColor, marginRight: '4px' }} />Score: {(event.score * 100).toFixed(0)}%</span>
                                <span style={{ display: 'flex', alignItems: 'center', gap: '4px' }}><FiClock size={11} />{formatClipTime(event.clipTimestampSec)}</span>
                              </div>
                              {objectSummary.length > 0 && (
                                <div style={{ fontSize: '0.65rem', color: '#C7A87B', marginTop: '4px', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                                  {objectSummary.map(([k, v]) => `${k}:${v}`).join(' · ')}
                                </div>
                              )}
                            </div>
                            {isExpanded && (
                              <div style={{
                                overflow: 'hidden',
                                marginTop: '10px',
                                padding: '12px',
                                background: '#FEFCF9',
                                borderLeft: `3px solid ${severityColor}`,
                                fontSize: '0.78rem',
                                color: '#5E4B38',
                              }}>
                                <div><strong>Description:</strong> {event.description || 'No description'}</div>
                                {event.caption && <div style={{ marginTop: '8px' }}><strong>Caption:</strong> {event.caption}</div>}
                                <div style={{ marginTop: '10px', display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
                                  <select
                                    value={reviewStatus}
                                    onChange={(e) => setEventReviewStatus(event, e.target.value, e)}
                                    onClick={(e) => e.stopPropagation()}
                                    style={{
                                      border: '1px solid rgba(199, 168, 123, 0.35)',
                                      borderRadius: '0.5rem',
                                      padding: '5px 10px',
                                      fontSize: '0.75rem',
                                    }}
                                  >
                                    <option value="en_revue">Under Review</option>
                                    <option value="true_positive">True Positive</option>
                                    <option value="false_positive">False Positive</option>
                                  </select>
                                  <button
                                    onClick={(e) => {
                                      e.stopPropagation();
                                      handleCopyPrompt(event, e);
                                    }}
                                    style={{
                                      display: 'inline-flex',
                                      alignItems: 'center',
                                      gap: '6px',
                                      border: '1px solid rgba(199, 168, 123, 0.3)',
                                      background: '#FFFFFF',
                                      borderRadius: '0.5rem',
                                      padding: '5px 10px',
                                      cursor: 'pointer',
                                      fontSize: '0.72rem',
                                    }}
                                  >
                                    <FiCopy size={11} />
                                    {copiedEventId === event._id ? 'Copied!' : 'Copy Prompt'}
                                  </button>
                                  <button
                                    onClick={(e) => {
                                      e.stopPropagation();
                                      handleEventClick(event);
                                    }}
                                    style={{
                                      display: 'inline-flex',
                                      alignItems: 'center',
                                      gap: '6px',
                                      border: '1px solid rgba(199, 168, 123, 0.3)',
                                      background: 'linear-gradient(135deg, #E8DBC8, #D9C6B0)',
                                      borderRadius: '0.5rem',
                                      padding: '5px 10px',
                                      cursor: 'pointer',
                                      fontSize: '0.72rem',
                                      color: '#2E241F',
                                      fontWeight: 600,
                                    }}
                                  >
                                    <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                                      <path d="M21 15C21 15.5304 20.7893 16.0391 20.4142 16.4142C20.0391 16.7893 19.5304 17 19 17H7L3 21V5C3 4.46957 3.21071 3.96086 3.58579 3.58579C3.96086 3.21071 4.46957 3 5 3H19C19.5304 3 20.0391 3.21071 20.4142 3.58579C20.7893 3.96086 21 4.46957 21 5V15Z" />
                                    </svg>
                                    Chat about this
                                  </button>
                                </div>
                              </div>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  </div>
                ))
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      <AnimatePresence>
        {showAnalysisModal && (
          <AnalysisModal
            initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
            onClick={closeAnalysisModal}
          >
            <ModalContainer
              initial={{ scale: 0.95, y: 20 }} animate={{ scale: 1, y: 0 }} exit={{ scale: 0.95, y: 20 }}
              onClick={e => e.stopPropagation()}
            >
              <ModalHeader>
                <ModalTitle>Analysis Dashboard</ModalTitle>
                <CloseModalButton onClick={closeAnalysisModal}>✕</CloseModalButton>
              </ModalHeader>
              <ModalContent>
                <ChatWindow
                  ref={chatWindowRef}
                  showLlmPanel={false}
                  interfaceMode={location.pathname === "/dashboard" ? "dashboard" : "analysis"}
                  externalSelectedEvent={null}
                  showDetailedAnalysis={false}
                  uploadedVideoUrl={videoUrl}
                  onResultsUpdate={handleResultsUpdate}
                  hideInput={true}
                />
              </ModalContent>
            </ModalContainer>
          </AnalysisModal>
        )}
      </AnimatePresence>

      {!showChatPopup && (
        <ChatBubble onClick={openChatPopup}>
          <svg viewBox="0 0 24 24" fill="none">
            <path d="M21 15C21 15.5304 20.7893 16.0391 20.4142 16.4142C20.0391 16.7893 19.5304 17 19 17H7L3 21V5C3 4.46957 3.21071 3.96086 3.58579 3.58579C3.96086 3.21071 4.46957 3 5 3H19C19.5304 3 20.0391 3.21071 20.4142 3.58579C20.7893 3.96086 21 4.46957 21 5V15Z" stroke="#2E241F" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
            <path d="M8 8H16M8 12H12" stroke="#2E241F" strokeWidth="1.5" strokeLinecap="round"/>
          </svg>
        </ChatBubble>
      )}

      <AnimatePresence>
        {showChatPopup && (
          <motion.div
            initial={{ opacity: 0, scale: 0.95, y: 20 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95, y: 20 }}
            transition={{ duration: 0.2, ease: "easeOut" }}
            style={{
              position: 'fixed',
              bottom: '5rem',
              right: '2rem',
              width: '400px',
              height: '600px',
              zIndex: 1001,
              borderRadius: '24px',
              overflow: 'hidden',
              boxShadow: '0 25px 50px -12px rgba(0, 0, 0, 0.25)',
            }}
          >
            <ElegantChatPopup
              videoContext={videoContextForChat}
              contextEvent={selectedHistoryEvent}
              onClose={closeChatPopup}
            />
          </motion.div>
        )}
      </AnimatePresence>
    </PageContainer>
    );
  } catch (error) {
    console.error('VideoProcessingPage render error:', error);
    setRenderError(error.message);
    return null;
  }
};

export default withAuth(VideoProcessingPage, ["admin", "user"]);