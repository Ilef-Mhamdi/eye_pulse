import React, { useState, useEffect, useRef, useMemo, useCallback } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { motion, AnimatePresence } from "framer-motion";
import ChatWindow from "./components/ChatWindow";
import withAuth from "./utils/withauth";
import styled, { keyframes, createGlobalStyle } from "styled-components";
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
  FiImage,
  FiChevronDown,
  FiChevronUp,
  FiMessageSquare,
  FiUpload,
  FiPlay,
  FiZap,
  FiShield,
  FiTrendingUp,
} from "react-icons/fi";

import p1 from "./components/p1.jpg";
import p2 from "./components/p2.jpg";
import p3 from "./components/p3.jpg";

// ─────────────────────────────────────────
// SSE HOOK (unchanged)
// ─────────────────────────────────────────
function useVideoSSE(backendUrl = "http://localhost:5000") {
  const [clips, setClips] = useState([]);
  const [logs, setLogs] = useState([]);
  const esRef = useRef(null);

  useEffect(() => {
    esRef.current = new EventSource(`${backendUrl}/stream_results`);

    esRef.current.onmessage = (event) => {
      try {
        const data = JSON.parse(event.data);
        if (
          data.type === "clip_scored" ||
          data.type === "clip_processed" ||
          data.type === "clip_result"
        ) {
          const imageUrl =
            data.image_url ||
            data.preview_base64 ||
            (data.frame_paths &&
              data.frame_paths[0] &&
              normalizePublicAssetUrl(data.frame_paths[0]));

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

          setClips((prev) => {
            const exists = prev.find((c) => c.clip_id === data.clip_id);
            return exists
              ? prev.map((c) => (c.clip_id === data.clip_id ? updatedClip : c))
              : [...prev, updatedClip];
          });
        } else if (data.type?.includes("log") || data.message) {
          setLogs((prev) =>
            [...prev, `${new Date().toISOString()}: ${JSON.stringify(data)}`].slice(-100)
          );
        }
      } catch (e) {
        setLogs((prev) => [...prev, `Parse error: ${e.message}`]);
      }
    };

    esRef.current.onerror = () => {
      setLogs((prev) => [...prev, "SSE connection lost"]);
    };

    return () => esRef.current?.close();
  }, []);

  return { clips, logs, appendLog: (msg) => setLogs((p) => [...p, msg]) };
}

// ─────────────────────────────────────────
// CONSTANTS
// ─────────────────────────────────────────
const BACKEND_URL = process.env.REACT_APP_BACKEND_URL || "http://localhost:5000";
const ANALYSIS_RESULTS_KEY = "eyepulse_analysis_results_v1";
const VIDEO_UPLOAD_KEY = "eyepulse_current_video";

// ─────────────────────────────────────────
// GLOBAL STYLES (unchanged)
// ─────────────────────────────────────────
const GlobalStyle = createGlobalStyle`
  @import url('https://fonts.googleapis.com/css2?family=Playfair+Display:ital,wght@0,400;0,500;0,600;0,700;1,400;1,500&family=DM+Sans:opsz,wght@9..40,300;9..40,400;9..40,500;9..40,600&display=swap');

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
  }

  * { margin: 0; padding: 0; box-sizing: border-box; }

  body {
    font-family: 'DM Sans', system-ui, sans-serif;
    background: var(--cream);
    overflow-x: hidden;
    color: var(--ink);
  }

  ::selection { background: rgba(199,168,123,0.25); color: var(--ink); }

  ::-webkit-scrollbar { width: 3px; }
  ::-webkit-scrollbar-track { background: var(--cream-3); }
  ::-webkit-scrollbar-thumb { background: var(--gold); }
`;

// ─────────────────────────────────────────
// KEYFRAMES (unchanged)
// ─────────────────────────────────────────
const shimmerGold = keyframes`
  0%   { background-position: -200% center; }
  100% { background-position:  200% center; }
`;

const fadeUp = keyframes`
  from { opacity: 0; transform: translateY(28px); }
  to   { opacity: 1; transform: translateY(0);    }
`;

const pulse = keyframes`
  0%, 100% { box-shadow: 0 0 0 0   rgba(199,168,123,0); }
  50%       { box-shadow: 0 0 0 8px rgba(199,168,123,0.18); }
`;

const spin = keyframes`
  to { transform: rotate(360deg); }
`;

const scanline = keyframes`
  0%   { transform: translateY(-100%); opacity: 0.6; }
  100% { transform: translateY(400%);  opacity: 0;   }
`;

// ─────────────────────────────────────────
// STYLED COMPONENTS (all existing ones, plus new ones for live analysis)
// ─────────────────────────────────────────
const PageContainer = styled.div`
  min-height: 100vh;
  background: var(--cream);
  position: relative;
  overflow-x: hidden;
`;

const NavBar = styled.nav`
  position: fixed;
  top: 0; left: 0; right: 0;
  z-index: 1000;
  padding: 1.1rem 5rem;
  background: ${(p) =>
    p.$scrolled ? "rgba(46,36,31,0.97)" : "rgba(46,36,31,0.88)"};
  backdrop-filter: blur(${(p) => (p.$scrolled ? "20px" : "12px")});
  border-bottom: 1px solid rgba(199,168,123,0.18);
  transition: all 0.4s cubic-bezier(0.4,0,0.2,1);

  @media (max-width: 768px) { padding: 1rem 1.5rem; }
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

  img { height: 34px; width: auto; }

  span {
    font-family: 'Playfair Display', serif;
    font-size: 1rem;
    font-weight: 400;
    letter-spacing: 5px;
    color: var(--cream);
  }
`;

const NavLinks = styled.div`
  display: flex;
  gap: 3rem;
  align-items: center;

  @media (max-width: 768px) { display: none; }
`;

const NavLink = styled.a`
  color: rgba(239,232,223,0.75);
  text-decoration: none;
  font-size: 0.7rem;
  font-weight: 400;
  letter-spacing: 2px;
  cursor: pointer;
  transition: color 0.3s;

  &:hover { color: var(--gold-light); }
`;

const HeroSection = styled.section`
  min-height: 100vh;
  position: relative;
  display: flex;
  align-items: center;
  justify-content: center;
  overflow: hidden;
  padding: 0 2rem;
`;

const HeroCarousel = styled.div`
  position: absolute;
  inset: 0;
`;

const CarouselSlide = styled.div`
  position: absolute;
  inset: 0;
  opacity: ${(p) => (p.$active ? 1 : 0)};
  transition: opacity 1.4s cubic-bezier(0.4,0,0.2,1);

  img {
    width: 100%;
    height: 100%;
    object-fit: cover;
    transform: scale(${(p) => (p.$active ? "1.02" : "1.07")});
    transition: transform 8s ease;
    filter: brightness(0.45) saturate(0.7);
  }
`;

const HeroOverlay = styled.div`
  position: absolute;
  inset: 0;
  background:
    linear-gradient(to bottom, rgba(46,36,31,0.3) 0%, rgba(46,36,31,0.65) 100%),
    linear-gradient(105deg, rgba(199,168,123,0.08) 0%, transparent 60%);
  z-index: 1;
`;

const HeroDiagonal = styled.div`
  position: absolute;
  inset: 0;
  z-index: 1;
  overflow: hidden;
  pointer-events: none;

  &::before {
    content: '';
    position: absolute;
    top: 0; left: -5%;
    width: 1px;
    height: 140%;
    background: linear-gradient(to bottom, transparent, rgba(199,168,123,0.25), transparent);
    transform: rotate(18deg);
    transform-origin: top left;
  }
`;

const HeroContent = styled.div`
  position: relative;
  z-index: 2;
  text-align: center;
  max-width: 860px;
  animation: ${fadeUp} 0.9s ease both;
`;

const HeroEyebrow = styled.div`
  display: inline-block;
  font-size: 0.62rem;
  letter-spacing: 4px;
  color: var(--gold-light);
  border: 1px solid rgba(199,168,123,0.3);
  padding: 0.35rem 1.2rem;
  margin-bottom: 1.8rem;
  background: rgba(199,168,123,0.06);
`;

const HeroTitle = styled.h1`
  font-family: 'Playfair Display', serif;
  font-size: 5rem;
  font-weight: 500;
  color: #fff;
  line-height: 1.08;
  letter-spacing: -1px;
  margin-bottom: 1.5rem;

  .gold {
    background: linear-gradient(120deg, #E8DBC8, #C7A87B, #E8DBC8);
    background-size: 200% auto;
    -webkit-background-clip: text;
    background-clip: text;
    color: transparent;
    animation: ${shimmerGold} 5s linear infinite;
    font-style: italic;
  }

  @media (max-width: 768px) { font-size: 2.8rem; }
`;

const HeroSubtitle = styled.p`
  font-size: 1rem;
  color: rgba(255,255,255,0.78);
  line-height: 1.75;
  max-width: 580px;
  margin: 0 auto 2.5rem;
  font-weight: 300;
`;

const HeroButton = styled.button`
  padding: 0.95rem 2.8rem;
  background: transparent;
  border: 1px solid rgba(232,219,200,0.6);
  font-size: 0.72rem;
  font-weight: 500;
  color: #fff;
  cursor: pointer;
  letter-spacing: 3px;
  transition: all 0.35s ease;
  text-transform: uppercase;

  &:hover {
    background: var(--gold);
    border-color: var(--gold);
    color: var(--ink);
    letter-spacing: 4px;
  }
`;

const CarouselDots = styled.div`
  position: absolute;
  bottom: 2.5rem;
  left: 50%;
  transform: translateX(-50%);
  display: flex;
  gap: 10px;
  z-index: 3;
`;

const Dot = styled.button`
  width: ${(p) => (p.$active ? "24px" : "6px")};
  height: 6px;
  border-radius: 3px;
  background: ${(p) => (p.$active ? "var(--gold)" : "rgba(232,219,200,0.35)")};
  border: none;
  cursor: pointer;
  transition: all 0.4s ease;
`;

const Divider = styled.div`
  width: 100%;
  height: 1px;
  background: linear-gradient(90deg, transparent, var(--gold-light), rgba(199,168,123,0.4), var(--gold-light), transparent);
`;

const Section = styled.section`
  padding: ${(p) => (p.$tight ? "3rem 5rem" : "5rem 5rem")};
  background: ${(p) => (p.$dark ? "var(--ink)" : p.$alt ? "#FCFAF8" : "var(--white)")};
  position: relative;

  @media (max-width: 768px) { padding: 3rem 1.5rem; }
`;

const SectionEyebrow = styled.div`
  font-size: 0.62rem;
  letter-spacing: 3px;
  color: var(--gold);
  text-transform: uppercase;
  margin-bottom: 0.9rem;
  font-weight: 500;
`;

const SectionTitle = styled.h2`
  font-family: 'Playfair Display', serif;
  font-size: ${(p) => (p.$lg ? "3rem" : "2.1rem")};
  font-weight: 500;
  color: ${(p) => (p.$light ? "var(--white)" : "var(--ink)")};
  line-height: 1.18;
  margin-bottom: ${(p) => (p.$tight ? "0.6rem" : "1rem")};

  span { color: var(--gold); }

  @media (max-width: 768px) { font-size: 1.8rem; }
`;

const SectionSubtitle = styled.p`
  color: ${(p) => (p.$light ? "rgba(255,255,255,0.65)" : "var(--ink-3)")};
  font-size: 0.9rem;
  line-height: 1.7;
  max-width: ${(p) => (p.$wide ? "700px" : "500px")};
  font-weight: 300;
`;

const MaxWidth = styled.div`
  max-width: 1300px;
  margin: 0 auto;
`;

const FeaturesGrid = styled.div`
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: 0;
  border: 1px solid rgba(199,168,123,0.15);
  margin-top: 3rem;

  @media (max-width: 968px) { grid-template-columns: 1fr 1fr; }
  @media (max-width: 568px) { grid-template-columns: 1fr; }
`;

const FeatureCard = styled.div`
  padding: 2.4rem 2rem;
  border-right: 1px solid rgba(199,168,123,0.15);
  border-bottom: 1px solid rgba(199,168,123,0.15);
  background: var(--white);
  transition: all 0.35s ease;
  cursor: default;

  &:nth-child(3n) { border-right: none; }

  &:hover {
    background: var(--cream);
    
    .card-icon { color: var(--gold); transform: translateY(-3px); }
  }

  .card-icon {
    font-size: 1.4rem;
    color: var(--ink-3);
    margin-bottom: 1.2rem;
    display: block;
    transition: all 0.35s ease;
  }
`;

const CardTitle = styled.h3`
  font-size: 0.9rem;
  font-weight: 600;
  color: var(--ink);
  margin-bottom: 0.5rem;
  letter-spacing: 0.2px;
`;

const CardDesc = styled.p`
  font-size: 0.78rem;
  color: var(--ink-3);
  line-height: 1.65;
  font-weight: 300;
`;

const CTASection = styled.section`
  padding: 6rem 5rem;
  background: var(--ink);
  text-align: center;
  position: relative;
  overflow: hidden;

  &::before {
    content: '';
    position: absolute;
    top: 50%; left: 50%;
    transform: translate(-50%, -50%);
    width: 600px; height: 600px;
    background: radial-gradient(circle, rgba(199,168,123,0.07) 0%, transparent 70%);
    pointer-events: none;
  }

  @media (max-width: 768px) { padding: 4rem 1.5rem; }
`;

const CTAButtonGroup = styled.div`
  display: flex;
  gap: 1rem;
  justify-content: center;
  flex-wrap: wrap;
  margin-top: 2.2rem;
`;

const CTAPrimary = styled.button`
  padding: 1rem 2.5rem;
  background: var(--gold);
  border: none;
  font-size: 0.72rem;
  font-weight: 600;
  color: var(--ink);
  cursor: pointer;
  letter-spacing: 2.5px;
  text-transform: uppercase;
  transition: all 0.3s ease;

  &:hover { background: var(--gold-light); letter-spacing: 3.5px; }
`;

const CTASecondary = styled.button`
  padding: 1rem 2.5rem;
  background: transparent;
  border: 1px solid rgba(199,168,123,0.35);
  font-size: 0.72rem;
  font-weight: 500;
  color: rgba(255,255,255,0.75);
  cursor: pointer;
  letter-spacing: 2.5px;
  text-transform: uppercase;
  transition: all 0.3s ease;

  &:hover { border-color: var(--gold); color: var(--gold); }
`;

const TrustGrid = styled.div`
  display: grid;
  grid-template-columns: 1.1fr 0.9fr;
  gap: 5rem;
  align-items: center;

  @media (max-width: 968px) { grid-template-columns: 1fr; gap: 2.5rem; }
`;

const TrustVideoFrame = styled.div`
  position: relative;
  border-radius: 2px;
  overflow: hidden;
  box-shadow: 0 40px 80px -20px rgba(46,36,31,0.25);

  video {
    width: 100%;
    height: 100%;
    object-fit: cover;
    display: block;
    border-radius: 2px;
  }

  &::after {
    content: '';
    position: absolute;
    top: 0; left: 0;
    width: 100%; height: 25%;
    background: linear-gradient(to bottom, rgba(199,168,123,0.06), transparent);
    animation: ${scanline} 5s ease-in-out infinite;
    pointer-events: none;
  }
`;

const LiveBadge = styled.div`
  position: absolute;
  top: 1rem; left: 1rem;
  display: flex;
  align-items: center;
  gap: 6px;
  padding: 4px 10px;
  background: rgba(46,36,31,0.7);
  border: 1px solid rgba(199,168,123,0.3);
  font-size: 0.6rem;
  letter-spacing: 2px;
  color: var(--gold-light);
  z-index: 2;

  &::before {
    content: '';
    width: 5px; height: 5px;
    border-radius: 50%;
    background: #E74C3C;
    animation: ${pulse} 1.5s ease infinite;
  }
`;

const TrustFeatureList = styled.ul`
  list-style: none;
  margin-top: 1.8rem;
  display: flex;
  flex-direction: column;
  gap: 0.75rem;
`;

const TrustFeatureItem = styled.li`
  display: flex;
  align-items: center;
  gap: 0.75rem;
  font-size: 0.82rem;
  color: var(--ink-2);
  padding: 0.6rem 0;
  border-bottom: 1px solid rgba(199,168,123,0.1);

  svg { color: var(--gold); flex-shrink: 0; }
`;

const TrustBadge = styled.span`
  display: inline-block;
  font-size: 0.58rem;
  letter-spacing: 2.5px;
  text-transform: uppercase;
  color: var(--gold);
  border: 1px solid rgba(199,168,123,0.3);
  padding: 0.3rem 0.9rem;
  background: rgba(199,168,123,0.06);
  margin-bottom: 1.4rem;
`;

const UploadPanel = styled.div`
  background: var(--white);
  border: 1px solid rgba(199,168,123,0.2);
  border-radius: 2px;
  padding: 3rem;
  max-width: 900px;
  margin: 0 auto;
  box-shadow: 0 20px 60px -20px rgba(46,36,31,0.08);

  @media (max-width: 768px) { padding: 2rem 1.5rem; }
`;

const DropZone = styled.div`
  border: 1.5px dashed ${(p) => (p.$active ? "var(--gold)" : "rgba(199,168,123,0.35)")};
  background: ${(p) => (p.$active ? "rgba(199,168,123,0.04)" : "var(--cream)")};
  padding: 3rem 2rem;
  text-align: center;
  cursor: pointer;
  transition: all 0.3s ease;
  position: relative;
  overflow: hidden;

  &:hover {
    border-color: var(--gold);
    background: rgba(199,168,123,0.03);
  }
`;

const UploadIconWrapper = styled.div`
  width: 60px; height: 60px;
  border: 1px solid rgba(199,168,123,0.3);
  border-radius: 50%;
  display: flex;
  align-items: center;
  justify-content: center;
  margin: 0 auto 1.2rem;
  color: var(--gold);
  font-size: 1.3rem;
  background: rgba(199,168,123,0.06);
  transition: all 0.3s ease;

  ${DropZone}:hover & {
    background: rgba(199,168,123,0.12);
    transform: translateY(-3px);
  }
`;

const UploadLabel = styled.p`
  font-size: 0.88rem;
  color: var(--ink-2);
  font-weight: 500;
  margin-bottom: 0.4rem;
`;

const UploadHint = styled.p`
  font-size: 0.7rem;
  color: var(--ink-4);
  letter-spacing: 0.3px;
`;

const FileInput = styled.input`display: none;`;

const ProgressTrack = styled.div`
  width: 100%;
  height: 2px;
  background: var(--cream-3);
  margin-top: 1.2rem;
  overflow: hidden;

  div {
    height: 100%;
    width: ${(p) => p.$progress}%;
    background: linear-gradient(90deg, var(--gold-light), var(--gold));
    transition: width 0.3s ease;
  }
`;

const VideoPreview = styled.div`
  margin-top: 1.8rem;
  border-radius: 2px;
  overflow: hidden;
  background: var(--ink);

  video {
    width: 100%;
    height: auto;
    display: block;
    max-height: 400px;
    object-fit: contain;
  }
`;

const LaunchButton = styled.button`
  width: 100%;
  margin-top: 1.8rem;
  padding: 1.1rem;
  background: var(--ink);
  border: none;
  font-size: 0.72rem;
  font-weight: 600;
  color: var(--white);
  cursor: pointer;
  letter-spacing: 3px;
  text-transform: uppercase;
  transition: all 0.35s ease;
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 12px;

  svg { font-size: 1rem; }

  &:hover {
    background: var(--gold);
    color: var(--ink);
    letter-spacing: 4px;
  }
`;

const AnalysisModal = styled(motion.div)`
  position: fixed;
  inset: 0;
  background: rgba(46,36,31,0.85);
  backdrop-filter: blur(10px);
  z-index: 2000;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 2rem;
`;

const ModalBox = styled(motion.div)`
  background: var(--white);
  width: 92%;
  max-width: 1200px;
  height: 82vh;
  display: flex;
  flex-direction: column;
  overflow: hidden;
  box-shadow: 0 40px 80px -20px rgba(0,0,0,0.35);
  border: 1px solid rgba(199,168,123,0.2);
`;

const ModalHead = styled.div`
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 1.1rem 1.8rem;
  border-bottom: 1px solid rgba(199,168,123,0.18);
  background: var(--cream);
`;

const ModalTitle = styled.h3`
  font-family: 'Playfair Display', serif;
  font-size: 1rem;
  font-weight: 500;
  color: var(--ink);
  margin: 0;
  letter-spacing: 0.3px;
`;

const ModalClose = styled.button`
  background: none;
  border: none;
  font-size: 1rem;
  cursor: pointer;
  color: var(--ink-4);
  transition: color 0.2s;
  width: 32px; height: 32px;
  display: flex; align-items: center; justify-content: center;
  border-radius: 50%;

  &:hover { color: var(--ink); background: var(--cream-3); }
`;

const ModalBody = styled.div`
  flex: 1;
  overflow-y: auto;
  padding: 2rem;
  background: var(--cream);
`;

const ChatBubble = styled.button`
  position: fixed;
  bottom: 2.5rem;
  right: 2.5rem;
  width: 54px; height: 54px;
  border-radius: 50%;
  background: var(--ink);
  border: 1px solid rgba(199,168,123,0.35);
  cursor: pointer;
  box-shadow: 0 8px 30px rgba(46,36,31,0.25);
  z-index: 1000;
  display: flex;
  align-items: center;
  justify-content: center;
  transition: all 0.3s ease;
  animation: ${pulse} 3s ease infinite;

  svg { color: var(--gold-light); font-size: 1.1rem; }

  &:hover {
    background: var(--gold);
    transform: translateY(-3px);
    svg { color: var(--ink); }
  }
`;

const ResultsSection = styled.section`
  padding: 5rem 5rem;
  background: var(--cream);
  position: relative;

  @media (max-width: 768px) { padding: 3rem 1.5rem; }
`;

const ResultsHeader = styled.div`
  display: flex;
  justify-content: space-between;
  align-items: flex-end;
  margin-bottom: 2.5rem;
  padding-bottom: 1.5rem;
  border-bottom: 1px solid rgba(199,168,123,0.2);
  flex-wrap: wrap;
  gap: 1rem;
`;

const ClearBtn = styled.button`
  padding: 0.45rem 1.1rem;
  background: transparent;
  border: 1px solid rgba(192,57,43,0.3);
  border-radius: 2px;
  font-size: 0.7rem;
  letter-spacing: 1px;
  color: var(--risk-high);
  cursor: pointer;
  display: flex;
  align-items: center;
  gap: 6px;
  transition: all 0.2s ease;

  &:hover { background: rgba(192,57,43,0.05); }
`;

const EmptyState = styled.div`
  text-align: center;
  padding: 5rem 2rem;
  border: 1px dashed rgba(199,168,123,0.25);
  background: var(--white);
  color: var(--ink-4);

  svg { font-size: 2.5rem; margin-bottom: 1.2rem; color: var(--gold-light); }
  
  p { font-size: 0.85rem; line-height: 1.7; }
`;

const SummaryCard = styled.div`
  background: var(--ink);
  padding: 2.5rem 3rem;
  margin-bottom: 2.5rem;
  position: relative;
  overflow: hidden;

  &::before {
    content: '';
    position: absolute;
    top: -60px; right: -60px;
    width: 200px; height: 200px;
    border-radius: 50%;
    background: radial-gradient(circle, rgba(199,168,123,0.12) 0%, transparent 70%);
    pointer-events: none;
  }
`;

const SummaryLabel = styled.div`
  font-size: 0.58rem;
  letter-spacing: 3px;
  text-transform: uppercase;
  color: var(--gold);
  margin-bottom: 1.5rem;
  font-weight: 600;
`;

const SummaryStats = styled.div`
  display: flex;
  gap: 3rem;
  flex-wrap: wrap;
  margin-bottom: 1.8rem;

  @media (max-width: 568px) { gap: 1.5rem; }
`;

const StatBlock = styled.div``;

const StatVal = styled.div`
  font-family: 'Playfair Display', serif;
  font-size: 2.8rem;
  font-weight: 500;
  color: ${(p) => p.$accent || "var(--white)"};
  line-height: 1.1;
`;

const StatLbl = styled.div`
  font-size: 0.62rem;
  color: rgba(255,255,255,0.45);
  letter-spacing: 1.5px;
  text-transform: uppercase;
  margin-top: 4px;
`;

const SummaryNote = styled.p`
  font-size: 0.78rem;
  color: rgba(255,255,255,0.55);
  line-height: 1.7;
  padding-top: 1.2rem;
  border-top: 1px solid rgba(255,255,255,0.08);
  font-weight: 300;
`;

const ClipCard = styled.div`
  background: var(--white);
  border: 1px solid rgba(199,168,123,0.15);
  padding: 1.5rem;
  margin-bottom: 1rem;
  cursor: pointer;
  transition: all 0.3s ease;
  border-left: 3px solid ${(p) =>
    p.$risk === "high" ? "var(--risk-high)" :
    p.$risk === "medium" ? "var(--risk-med)" : "var(--gold)"};

  &:hover {
    transform: translateX(4px);
    box-shadow: 0 8px 30px -10px rgba(46,36,31,0.1);
    border-color: rgba(199,168,123,0.35);
    border-left-color: ${(p) =>
      p.$risk === "high" ? "var(--risk-high)" :
      p.$risk === "medium" ? "var(--risk-med)" : "var(--gold)"};
  }
`;

const ClipRow = styled.div`
  display: flex;
  gap: 1.2rem;
  align-items: flex-start;
  margin-bottom: 1rem;
`;

const Thumb = styled.div`
  flex: 0 0 110px;
  height: 80px;
  background: var(--cream-3);
  overflow: hidden;
  border-radius: 2px;
  position: relative;

  img { width: 100%; height: 100%; object-fit: cover; display: block; }
`;

const ClipMeta = styled.div`flex: 1;`;

const ClipTitle = styled.div`
  font-size: 0.82rem;
  font-weight: 600;
  color: var(--ink);
  margin-bottom: 6px;
`;

const RiskChip = styled.span`
  display: inline-block;
  padding: 0.2rem 0.7rem;
  font-size: 0.62rem;
  font-weight: 600;
  letter-spacing: 0.5px;
  border-radius: 2px;
  background: ${(p) =>
    p.$risk === "high"   ? "rgba(192,57,43,0.1)"  :
    p.$risk === "medium" ? "rgba(214,137,16,0.1)" : "rgba(30,132,73,0.1)"};
  color: ${(p) =>
    p.$risk === "high"   ? "var(--risk-high)"  :
    p.$risk === "medium" ? "var(--risk-med)" : "var(--risk-low)"};
`;

const MetaRow = styled.div`
  display: flex;
  gap: 1rem;
  margin-top: 6px;
  flex-wrap: wrap;
  font-size: 0.66rem;
  color: var(--ink-3);

  span {
    display: flex;
    align-items: center;
    gap: 3px;
  }
`;

const TagRow = styled.div`
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
  margin: 0.75rem 0 0.5rem;
`;

const Tag = styled.span`
  background: var(--cream-3);
  color: var(--ink-2);
  font-size: 0.65rem;
  padding: 0.2rem 0.65rem;
  border-radius: 2px;
  letter-spacing: 0.3px;
`;

const ClipCaption = styled.div`
  font-size: 0.78rem;
  color: var(--ink-2);
  line-height: 1.5;
  font-weight: 500;
  margin-top: 0.5rem;
`;

const ClipDescription = styled.div`
  font-size: 0.76rem;
  color: var(--ink-2);
  line-height: 1.65;
  margin-top: 0.75rem;
  padding: 0.9rem 1rem;
  background: ${(p) =>
    p.$score > 0.7 ? "rgba(192,57,43,0.04)" :
    p.$score > 0.5 ? "rgba(214,137,16,0.04)" : "rgba(199,168,123,0.06)"};
  border-top: 2px solid ${(p) =>
    p.$score > 0.7 ? "var(--risk-high)" :
    p.$score > 0.5 ? "var(--risk-med)" : "var(--gold)"};
  font-weight: 300;

  strong {
    display: block;
    font-size: 0.58rem;
    letter-spacing: 2px;
    text-transform: uppercase;
    color: var(--gold);
    margin-bottom: 6px;
    font-weight: 600;
  }
`;

const ClipDivider = styled.div`
  height: 1px;
  background: rgba(199,168,123,0.12);
  margin-top: 0.75rem;
`;

const DetectedLabel = styled.div`
  display: flex;
  align-items: center;
  gap: 10px;
  font-size: 0.82rem;
  font-weight: 600;
  color: var(--ink);
  padding-bottom: 1rem;
  border-bottom: 1px solid rgba(199,168,123,0.2);
  margin-bottom: 1.5rem;

  span.bar {
    display: inline-block;
    width: 3px; height: 18px;
    background: var(--gold);
  }

  span.count {
    font-size: 0.65rem;
    font-weight: 400;
    color: var(--ink-4);
    background: var(--cream-3);
    padding: 2px 10px;
    border-radius: 2px;
    letter-spacing: 0.5px;
  }
`;

const HistoryToggle = styled.div`
  display: flex;
  justify-content: center;
  padding: 2rem;
  background: var(--white);
`;

const ToggleBtn = styled.button`
  padding: 0.9rem 2.8rem;
  background: transparent;
  border: 1px solid rgba(46,36,31,0.18);
  font-size: 0.7rem;
  font-weight: 500;
  color: var(--ink);
  cursor: pointer;
  letter-spacing: 2.5px;
  text-transform: uppercase;
  transition: all 0.3s ease;
  display: inline-flex;
  align-items: center;
  gap: 10px;

  &:hover {
    background: var(--ink);
    color: var(--white);
    border-color: var(--ink);
  }
`;

const HistorySection = styled.div`
  padding: 0 5rem 5rem;
  background: var(--white);
  max-width: 100%;

  @media (max-width: 768px) { padding: 0 1.5rem 3rem; }
`;

const HistoryInner = styled.div`max-width: 1300px; margin: 0 auto;`;

const HistoryToolbar = styled.div`
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 2rem;
  flex-wrap: wrap;
  gap: 1rem;
`;

const SearchInput = styled.div`
  position: relative;

  input {
    padding: 0.65rem 2.2rem 0.65rem 1rem;
    border: 1px solid rgba(199,168,123,0.25);
    background: var(--cream);
    font-size: 0.8rem;
    width: 230px;
    color: var(--ink);
    outline: none;
    transition: border-color 0.2s;
    font-family: 'DM Sans', sans-serif;

    &:focus { border-color: var(--gold); }
    &::placeholder { color: var(--ink-4); }
  }

  button {
    position: absolute;
    right: 8px; top: 50%;
    transform: translateY(-50%);
    background: none; border: none;
    cursor: pointer; color: var(--ink-4);
    font-size: 0.85rem;
    display: flex; align-items: center;

    &:hover { color: var(--gold); }
  }
`;

const StatsGrid = styled.div`
  display: grid;
  grid-template-columns: repeat(4, 1fr);
  gap: 1px;
  background: rgba(199,168,123,0.15);
  border: 1px solid rgba(199,168,123,0.15);
  margin-bottom: 2rem;

  @media (max-width: 768px) { grid-template-columns: 1fr 1fr; }
`;

const StatCell = styled.div`
  background: var(--white);
  padding: 1.5rem;
  text-align: center;

  .val {
    font-family: 'Playfair Display', serif;
    font-size: 2rem;
    font-weight: 500;
    color: ${(p) => p.$accent || "var(--gold)"};
    line-height: 1.2;
  }
  .lbl {
    font-size: 0.6rem;
    letter-spacing: 1.5px;
    text-transform: uppercase;
    color: var(--ink-4);
    margin-top: 4px;
  }
`;

const FilterPanel = styled.div`
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(200px, 1fr));
  gap: 1.5rem;
  padding: 1.5rem 2rem;
  background: var(--cream);
  border: 1px solid rgba(199,168,123,0.15);
  margin-bottom: 2rem;
`;

const FilterGroup = styled.div`
  display: flex;
  flex-direction: column;
  gap: 0.5rem;

  label {
    font-size: 0.6rem;
    letter-spacing: 2px;
    text-transform: uppercase;
    color: var(--ink-4);
    font-weight: 600;
  }

  select {
    padding: 0.65rem 0.9rem;
    border: 1px solid rgba(199,168,123,0.2);
    background: var(--white);
    font-size: 0.8rem;
    color: var(--ink);
    font-family: 'DM Sans', sans-serif;
    outline: none;
    cursor: pointer;
    transition: border-color 0.2s;

    &:focus { border-color: var(--gold); }
  }

  .range-header {
    display: flex;
    justify-content: space-between;
    align-items: center;
  }

  input[type="range"] {
    width: 100%;
    accent-color: var(--gold);
  }
`;

const VideoGroup = styled.div`margin-bottom: 2.5rem;`;

const VideoGroupLabel = styled.div`
  display: inline-flex;
  align-items: center;
  gap: 8px;
  font-size: 0.65rem;
  letter-spacing: 2px;
  text-transform: uppercase;
  color: var(--gold);
  padding: 4px 12px;
  background: rgba(199,168,123,0.07);
  border: 1px solid rgba(199,168,123,0.2);
  margin-bottom: 1rem;
`;

const HistoryGrid = styled.div`
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(280px, 1fr));
  gap: 1rem;
`;

const EventCard = styled.div`
  background: var(--white);
  border: 1px solid rgba(199,168,123,0.15);
  border-left: 3px solid ${(p) => p.$color};
  cursor: pointer;
  transition: all 0.25s ease;

  &:hover { 
    transform: translateY(-2px);
    box-shadow: 0 8px 24px -8px rgba(46,36,31,0.1);
  }
`;

const EventCardHead = styled.div`
  padding: 1rem;
`;

const EventName = styled.div`
  font-size: 0.82rem;
  font-weight: 600;
  color: var(--ink);
  margin-bottom: 6px;
  display: flex;
  align-items: flex-start;
  gap: 6px;

  svg { flex-shrink: 0; margin-top: 2px; }
`;

const EventMeta = styled.div`
  display: flex;
  justify-content: space-between;
  font-size: 0.66rem;
  color: var(--ink-3);
  margin-top: 6px;
`;

const StatusChip = styled.span`
  font-size: 0.6rem;
  padding: 2px 8px;
  font-weight: 600;
  border-radius: 2px;
  background: ${(p) =>
    p.$s === "true_positive"  ? "rgba(30,132,73,0.1)"  :
    p.$s === "false_positive" ? "rgba(192,57,43,0.1)" : "rgba(214,137,16,0.08)"};
  color: ${(p) =>
    p.$s === "true_positive"  ? "var(--risk-low)"  :
    p.$s === "false_positive" ? "var(--risk-high)" : "var(--risk-med)"};
`;

const ObjectLine = styled.div`
  font-size: 0.62rem;
  color: var(--gold);
  padding: 4px 1rem 6px;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  border-top: 1px solid rgba(199,168,123,0.1);
`;

const EventExpanded = styled(motion.div)`
  overflow: hidden;
  padding: 0 1rem 1rem;
  font-size: 0.76rem;
  color: var(--ink-2);
  border-top: 1px solid rgba(199,168,123,0.12);
  padding-top: 0.8rem;
  line-height: 1.65;
  font-weight: 300;
`;

const EventActions = styled.div`
  display: flex;
  gap: 8px;
  flex-wrap: wrap;
  margin-top: 0.8rem;
`;

const ActionBtn = styled.button`
  display: inline-flex;
  align-items: center;
  gap: 5px;
  padding: 5px 11px;
  border: 1px solid rgba(199,168,123,0.25);
  background: ${(p) => (p.$primary ? "var(--gold)" : "var(--white)")};
  color: ${(p) => (p.$primary ? "var(--ink)" : "var(--ink-2)")};
  font-size: 0.68rem;
  font-weight: ${(p) => (p.$primary ? "600" : "400")};
  cursor: pointer;
  border-radius: 2px;
  letter-spacing: 0.3px;
  transition: all 0.2s ease;
  font-family: 'DM Sans', sans-serif;

  &:hover {
    background: ${(p) => (p.$primary ? "var(--gold-light)" : "var(--cream)")};
    border-color: var(--gold);
  }
`;

const ReviewSelect = styled.select`
  padding: 5px 10px;
  border: 1px solid rgba(199,168,123,0.25);
  background: var(--cream);
  font-size: 0.72rem;
  color: var(--ink);
  border-radius: 2px;
  font-family: 'DM Sans', sans-serif;
  cursor: pointer;
  outline: none;

  &:focus { border-color: var(--gold); }
`;

const LoadingSpinner = styled.div`
  width: 24px; height: 24px;
  border: 1.5px solid rgba(199,168,123,0.2);
  border-top-color: var(--gold);
  border-radius: 50%;
  animation: ${spin} 0.8s linear infinite;
  margin: 0 auto 12px;
`;

// ─────────────────────────────────────────
// CAROUSEL DATA
// ─────────────────────────────────────────
const carouselImages = [
  { url: p1, text: "AI-Powered Surveillance" },
  { url: p2, text: "Real-time Anomaly Detection" },
  { url: p3, text: "Intelligent Motion Analysis" },
];

const features = [
  { icon: <FiZap />, title: "Real-time Detection", description: "Instant anomaly flagging with sub-100ms latency and 99.9% precision." },
  { icon: <FiEye />, title: "AI-Powered Analysis", description: "Neural models trained on millions of scenarios for accurate motion analysis." },
  { icon: <FiTrendingUp />, title: "Detailed Reports", description: "Comprehensive analytics, classification summaries, and exportable insights." },
  { icon: <FiShield />, title: "Secure Platform", description: "Enterprise-grade encryption and data privacy for your surveillance assets." },
  { icon: <FiZap />, title: "Fast Processing", description: "Optimized pipeline for rapid multi-segment video analysis." },
  { icon: <FiVideo />, title: "Multi-Platform", description: "Access your intelligence dashboard from any device, anywhere, anytime." },
];

// ─────────────────────────────────────────
// HELPERS
// ─────────────────────────────────────────
const normalizePublicAssetUrl = (pathOrUrl) => {
  if (!pathOrUrl || typeof pathOrUrl !== "string") return null;
  const value = pathOrUrl.trim();
  if (!value) return null;
  if (value.startsWith("data:image/")) return value;
  if (value.startsWith("http://") || value.startsWith("https://")) return value;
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

// ─────────────────────────────────────────
// MAIN COMPONENT
// ─────────────────────────────────────────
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

  const [analysisResults, setAnalysisResults] = useState(() => {
    const urlParams = new URLSearchParams(window.location.search);
    const videoParam = urlParams.get("video");
    const timestampParam = urlParams.get("t");
    if (videoParam || timestampParam) {
      localStorage.removeItem(ANALYSIS_RESULTS_KEY);
      return null;
    }
    const stored = localStorage.getItem(ANALYSIS_RESULTS_KEY);
    if (stored) {
      try {
        const parsed = JSON.parse(stored);
        const currentVideoIdSession = sessionStorage.getItem("current_video_id");
        if (parsed.videoId === currentVideoIdSession && parsed.timestamp) {
          const cacheAge = Date.now() - new Date(parsed.timestamp).getTime();
          if (cacheAge < 300000) {
            if (parsed.clips) {
              parsed.clips = parsed.clips.map((clip) => ({
                ...clip,
                imageUrlResolved: resolveClipThumbnailSrc(clip) || clip.imageUrlResolved,
              }));
            }
            return parsed;
          }
        }
        localStorage.removeItem(ANALYSIS_RESULTS_KEY);
      } catch (e) {
        localStorage.removeItem(ANALYSIS_RESULTS_KEY);
      }
    }
    return null;
  });

  const [showHistorySection, setShowHistorySection] = useState(false);
  const [historyEvents, setHistoryEvents] = useState([]);
  const [historyLoading, setHistoryLoading] = useState(true);
  const [historyError, setHistoryError] = useState(null);
  const [historySearchTerm, setHistorySearchTerm] = useState("");
  const [historyStatusFilter, setHistoryStatusFilter] = useState("all");
  const [historyObjectFilter, setHistoryObjectFilter] = useState("all");
  const [historyScoreThreshold, setHistoryScoreThreshold] = useState(0);
  const [expandedEventId, setExpandedEventId] = useState(null);
  const [copiedEventId, setCopiedEventId] = useState(null);
  const [isClearing, setIsClearing] = useState(false);
  const [userRole, setUserRole] = useState(null);
  const [reviewStatusMap, setReviewStatusMap] = useState(() => {
    try {
      const raw = localStorage.getItem("anomalens_clip_review_v1");
      return raw ? JSON.parse(raw) : {};
    } catch {
      return {};
    }
  });

  const [showChatPopup, setShowChatPopup] = useState(false);
  const [selectedHistoryEvent, setSelectedHistoryEvent] = useState(null);

  // ========== LIVE CAMERA ANALYSIS STATE ==========
  const [cameras, setCameras] = useState([]);
  const [selectedCameraId, setSelectedCameraId] = useState("");
  const [isLiveMode, setIsLiveMode] = useState(false);
  const [liveStream, setLiveStream] = useState(null);
  const liveVideoRef = useRef(null);
  const [isRecordingClip, setIsRecordingClip] = useState(false);
  const [liveClipUrl, setLiveClipUrl] = useState(null);
  const [liveClipFile, setLiveClipFile] = useState(null);
  const streamRef = useRef(null);
  const recordingTimeoutRef = useRef(null);
  const stopRecordingTimeoutRef = useRef(null);

  const fileInputRef = useRef(null);
  const trustVideoRef = useRef(null);
  const chatWindowRef = useRef(null);
  const axiosInstance = useAuthAxios();

  // ========== FETCH CAMERAS ==========
  useEffect(() => {
    const fetchCameras = async () => {
      try {
        const res = await axiosInstance.get("/api/cameras");
        setCameras(res.data || []);
      } catch (err) {
        console.warn("Failed to fetch cameras:", err);
      }
    };
    fetchCameras();
  }, []);

  // ========== CLEANUP ON UNMOUNT ==========
  useEffect(() => {
    return () => {
      if (recordingTimeoutRef.current) clearTimeout(recordingTimeoutRef.current);
      if (stopRecordingTimeoutRef.current) clearTimeout(stopRecordingTimeoutRef.current);
      if (streamRef.current) {
        streamRef.current.getTracks().forEach(track => track.stop());
      }
      if (liveVideoRef.current && liveVideoRef.current.srcObject) {
        liveVideoRef.current.srcObject = null;
      }
      if (liveClipUrl) URL.revokeObjectURL(liveClipUrl);
    };
  }, [liveClipUrl]);

  // ========== FIX: Attach stream to video element when liveStream changes ==========
  useEffect(() => {
    if (liveStream && liveVideoRef.current) {
      liveVideoRef.current.srcObject = liveStream;
    }
  }, [liveStream]);

  // ========== DECODE JWT FOR ROLE ==========
  useEffect(() => {
    const token = localStorage.getItem("authToken");
    if (token) {
      try {
        const decoded = jwtDecode(token);
        setUserRole(decoded.role);
      } catch (error) {
        console.error("Failed to decode token:", error);
      }
    }
  }, []);

  const videoContextForChat = useMemo(
    () => ({
      id: selectedVideo?.name || Date.now().toString(),
      filename: selectedVideo?.name || (videoUrl ? "uploaded_video.mp4" : null),
      videoUrl: videoUrl,
      analysisResults: analysisResults,
      duration: null,
    }),
    [selectedVideo, videoUrl, analysisResults]
  );

  const saveResults = useCallback((results) => {
    if (results && (results.clips?.length > 0 || results.logs?.length > 0)) {
      const videoId = sessionStorage.getItem("current_video_id") || Date.now().toString();
      const resultsWithMeta = { ...results, videoId, timestamp: new Date().toISOString() };
      localStorage.setItem(ANALYSIS_RESULTS_KEY, JSON.stringify(resultsWithMeta));
      localStorage.setItem(VIDEO_UPLOAD_KEY, videoId);
      setAnalysisResults(resultsWithMeta);
    }
  }, []);

  const handleResultsUpdate = useCallback(
    (results) => {
      if (results && results.clips) {
        const processedClips = results.clips.map((clip) => {
          let imageUrlResolved = null;
          const rawPrev = clip.preview_base64 || clip.previewBase64;
          if (rawPrev) {
            imageUrlResolved = String(rawPrev).startsWith("data:image/")
              ? rawPrev
              : `data:image/jpeg;base64,${rawPrev}`;
          } else if (clip.image_url && String(clip.image_url).startsWith("data:image/")) {
            imageUrlResolved = clip.image_url;
          } else if (clip.image_url) {
            imageUrlResolved = normalizePublicAssetUrl(clip.image_url);
          } else if (clip.imageUrl) {
            imageUrlResolved = normalizePublicAssetUrl(clip.imageUrl);
          } else if (clip.frame_paths && clip.frame_paths.length > 0) {
            imageUrlResolved = normalizePublicAssetUrl(clip.frame_paths[0]);
          } else if (clip.frameUrls && clip.frameUrls.length > 0) {
            imageUrlResolved = normalizePublicAssetUrl(clip.frameUrls[0]);
          }
          const boundingBoxes = clip.bounding_boxes || clip.boundingBoxes || [];
          const trackIds = boundingBoxes
            .map((b) => b.trackId || b.track_id)
            .filter((id) => id !== -1 && id !== undefined && id !== null);
          const uniqueTrackIds = [...new Set(trackIds)];
          const objectDetectionSummary = clip.object_detection_summary || clip.objectDetectionSummary || {};
          const merged = {
            ...clip,
            id: clip.clip_id || clip.id,
            preview_base64: clip.preview_base64 || clip.previewBase64,
            imageUrlResolved,
            trackIds: uniqueTrackIds,
            objectDetectionSummary,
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
          timestamp: new Date().toISOString(),
        });
      } else if (results === null) {
        setAnalysisResults(null);
        localStorage.removeItem(ANALYSIS_RESULTS_KEY);
      }
    },
    [saveResults]
  );

  useEffect(() => {
    if (analysisResults && (analysisResults.clips?.length > 0 || analysisResults.logs?.length > 0)) {
      const resultsToStore = {
        ...analysisResults,
        clips: analysisResults.clips.map((clip) => ({
          ...clip,
          imageUrlResolved: clip.imageUrlResolved,
          preview_base64: clip.preview_base64,
        })),
      };
      localStorage.setItem(ANALYSIS_RESULTS_KEY, JSON.stringify(resultsToStore));
    }
  }, [analysisResults]);

  useEffect(() => {
    const handleNewAnalysis = () => {
      const newVideoId = Date.now().toString();
      sessionStorage.setItem("current_video_id", newVideoId);
      localStorage.removeItem(ANALYSIS_RESULTS_KEY);
      setAnalysisResults(null);
      setCurrentVideoId(newVideoId);
    };
    window.addEventListener("new-analysis-start", handleNewAnalysis);
    return () => window.removeEventListener("new-analysis-start", handleNewAnalysis);
  }, []);

  const fetchHistoryData = async () => {
    setHistoryLoading(true);
    setHistoryError(null);
    try {
      const res = await axiosInstance.get("/api/historique?filter=detection");

      const sorted = res.data.sort((a, b) => new Date(b.timestamp) - new Date(a.timestamp));
      setHistoryEvents(sorted);
      try {
        const token = localStorage.getItem("authToken");
        const decoded = jwtDecode(token);
        setUserRole(decoded.role);
      } catch {
        setUserRole(null);
      }
    } catch (err) {
      setHistoryError("Failed to load detection history.");
    } finally {
      setHistoryLoading(false);
    }
  };

  useEffect(() => {
    const handleScroll = () => setScrolled(window.scrollY > 50);
    window.addEventListener("scroll", handleScroll);
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  useEffect(() => {
    const interval = setInterval(() => {
      setCurrentSlide((prev) => (prev + 1) % carouselImages.length);
    }, 5000);
    return () => clearInterval(interval);
  }, []);

  useEffect(() => {
    fetchHistoryData();
  }, []);

  useEffect(() => {
    if (pendingVideo && chatWindowRef.current && chatWindowRef.current.handleSend) {
      chatWindowRef.current.handleSend(pendingVideo, "video");
      setPendingVideo(null);
    }
  }, [pendingVideo, chatWindowRef.current]);

  const clearResults = () => {
    setAnalysisResults(null);
    localStorage.removeItem(ANALYSIS_RESULTS_KEY);
    localStorage.removeItem(VIDEO_UPLOAD_KEY);
    sessionStorage.removeItem("current_video_id");
  };

  const scrollToSection = (id) => {
    const el = document.getElementById(id);
    if (el) el.scrollIntoView({ behavior: "smooth" });
  };

  const handleFileSelect = (e) => {
    const file = e.target.files[0];
    if (file && file.type.startsWith("video/")) processVideoFile(file);
  };

  const processVideoFile = (file) => {
    const newVideoId = Date.now().toString();
    sessionStorage.setItem("current_video_id", newVideoId);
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
            chatWindowRef.current.handleSend({ video_url: url, filename: file.name, videoId: newVideoId }, "video");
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
    if (file && file.type.startsWith("video/")) processVideoFile(file);
  };

  const openFileDialog = () => fileInputRef.current?.click();
  const openChatPopup = () => setShowChatPopup(true);
  const closeChatPopup = () => setShowChatPopup(false);
  const openAnalysisModal = () => setShowAnalysisModal(true);
  const closeAnalysisModal = () => setShowAnalysisModal(false);

  const formatFileSize = (bytes) => {
    if (bytes === 0) return "0 Bytes";
    const k = 1024;
    const sizes = ["Bytes", "KB", "MB", "GB"];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + " " + sizes[i];
  };

  const getSeverityColor = (score) => {
    if (score > 0.7) return "var(--risk-high)";
    if (score > 0.5) return "var(--risk-med)";
    return "var(--gold)";
  };

  const getReviewStatus = (event) => {
    const key = String(event?.videoClipId || event?.clipId || event?._id || "event");
    return reviewStatusMap[key] || "en_revue";
  };

  const setEventReviewStatus = (event, status, e) => {
    if (e) e.stopPropagation();
    const key = String(event?.videoClipId || event?.clipId || event?._id || "event");
    const newMap = { ...reviewStatusMap, [key]: status };
    setReviewStatusMap(newMap);
    localStorage.setItem("anomalens_clip_review_v1", JSON.stringify(newMap));
  };

  const getStatusLabel = (status) => {
    switch (status) {
      case "true_positive": return "True Positive";
      case "false_positive": return "False Positive";
      default: return "Under Review";
    }
  };

  const formatClipTime = (sec) => {
    if (typeof sec !== "number" || Number.isNaN(sec)) return "n/a";
    const mins = Math.floor(sec / 60);
    const secs = sec - mins * 60;
    return `${String(mins).padStart(2, "0")}:${secs.toFixed(2).padStart(5, "0")}`;
  };

  const buildPromptForEvent = (event) => {
    const frameCaptions = Array.isArray(event.frameCaptions) ? event.frameCaptions.slice(0, 4) : [];
    return [
      `videoName: ${event.videoName || "n/a"}`,
      `eventName: ${event.eventName || "n/a"}`,
      `classification: ${event.classification || "n/a"}`,
      `score: ${Number(event.score || 0).toFixed(4)}`,
      `caption: ${event.caption || "n/a"}`,
      `description: ${event.description || "n/a"}`,
      "frameCaptions:",
      ...(frameCaptions.length
        ? frameCaptions.map((fc) => `- t=${Number(fc?.timestampSec || 0).toFixed(2)}s | ${fc?.caption || "n/a"}`)
        : ["- n/a"]),
      "Task: Analyse ce clip et dis si la scène est normale ou suspecte, avec justification courte.",
    ].join("\n");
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
    const ok = window.confirm("Delete all history events? This cannot be undone.");
    if (!ok) return;
    try {
      setIsClearing(true);
      await axiosInstance.delete("/api/historique");
      setExpandedEventId(null);
      await fetchHistoryData();
    } catch {
      setHistoryError("Failed to clear history.");
    } finally {
      setIsClearing(false);
    }
  };

  const handleEventClick = (event) => {
    setSelectedHistoryEvent(event);
    openChatPopup();
  };

  // ========== LIVE ANALYSIS: SINGLE 10-SEC RECORDING (FIXED PREVIEW) ==========
  const stopLiveAnalysis = () => {
    if (recordingTimeoutRef.current) clearTimeout(recordingTimeoutRef.current);
    if (stopRecordingTimeoutRef.current) clearTimeout(stopRecordingTimeoutRef.current);
    if (streamRef.current) {
      streamRef.current.getTracks().forEach(track => track.stop());
      streamRef.current = null;
    }
    if (liveVideoRef.current && liveVideoRef.current.srcObject) {
      liveVideoRef.current.srcObject = null;
    }
    setLiveStream(null);
    setIsLiveMode(false);
    setIsRecordingClip(false);
  };

  const startLiveAnalysis = async () => {
    if (!selectedCameraId) {
      alert("Please select a camera first");
      return;
    }
    const camera = cameras.find(c => c._id === selectedCameraId);
    if (!camera) return;

    // Stop any existing live session
    stopLiveAnalysis();

    if (camera.type === "webcam" || camera.url === "webcam://live") {
      try {
        const stream = await navigator.mediaDevices.getUserMedia({ video: true });
        streamRef.current = stream;
        setLiveStream(stream); // this will trigger the useEffect to attach to video element
        setIsLiveMode(true);
        setIsRecordingClip(true);

        // Start recording after 1 second to ensure stream is stable
        recordingTimeoutRef.current = setTimeout(() => {
          if (!streamRef.current) return;
          const mediaRecorder = new MediaRecorder(streamRef.current);
          const chunks = [];

          mediaRecorder.ondataavailable = (e) => {
            if (e.data.size > 0) chunks.push(e.data);
          };

          mediaRecorder.onstop = () => {
            const blob = new Blob(chunks, { type: "video/mp4" });
            const url = URL.createObjectURL(blob);
            const file = new File([blob], `live_clip_10sec_${Date.now()}.mp4`, { type: "video/mp4" });
            setLiveClipUrl(url);
            setLiveClipFile(file);

            // Stop the stream and clean up
            if (streamRef.current) {
              streamRef.current.getTracks().forEach(track => track.stop());
              streamRef.current = null;
            }
            if (liveVideoRef.current) liveVideoRef.current.srcObject = null;
            setLiveStream(null);
            setIsLiveMode(false);
            setIsRecordingClip(false);

            // Open analysis modal and feed the video
            setShowAnalysisModal(true);
            setTimeout(() => {
              if (chatWindowRef.current && chatWindowRef.current.handleSend) {
                chatWindowRef.current.handleSend(
                  { video_url: url, filename: file.name, videoId: `live_10s_${Date.now()}` },
                  "video"
                );
              } else {
                console.warn("ChatWindow not ready, storing pending");
                setPendingVideo({ video_url: url, filename: file.name, videoId: `live_10s_${Date.now()}` });
              }
            }, 200);
          };

          mediaRecorder.start();
          stopRecordingTimeoutRef.current = setTimeout(() => {
            if (mediaRecorder.state === "recording") mediaRecorder.stop();
          }, 10000);
        }, 1000);
      } catch (err) {
        console.error("Webcam access error:", err);
        alert("Could not access webcam: " + err.message);
        setIsLiveMode(false);
        setIsRecordingClip(false);
      }
    } else {
      // IP Camera - only live view, no automatic analysis
      alert("Live video analysis with automatic 10s recording is only supported for local webcams.\nYou can still view the IP camera feed below.");
      if (camera.url && (camera.url.startsWith("http") || camera.url.startsWith("rtsp"))) {
        if (liveVideoRef.current) {
          liveVideoRef.current.src = camera.url;
        }
      }
      setIsLiveMode(true);
      // No recording for IP cameras
    }
  };

  // Logout handler
  const handleLogout = () => {
    localStorage.removeItem('authToken');
    navigate('/login');
  };

  // ─── CLIP CARD RENDER (unchanged) ───
  const renderClipCard = (clip, idx) => {
    let clipId = clip.id || clip.clip_id || `segment_0_clip_${idx}`;
    if (clipId && clipId.includes("_segment_")) {
      const match = clipId.match(/segment_(\d+)_clip_(\d+)/);
      if (match) clipId = `segment_${match[1]}_clip_${match[2]}`;
    }

    const imageSrc = resolveClipThumbnailSrc(clip);
    const trackIds = clip.trackIds || [];
    const objectClasses = clip.objectDetectionSummary?.classes || {};
    const score = typeof clip.score === "number" ? clip.score : clip.score || 0;

    const riskLevel = score > 0.7 ? "high" : score > 0.5 ? "medium" : "low";
    const objectList = Object.entries(objectClasses);

    return (
      <ClipCard
        key={clip.id || clip.clip_id || idx}
        $risk={riskLevel}
        onClick={() => {
          if (chatWindowRef.current && chatWindowRef.current.handleClipClick) {
            chatWindowRef.current.handleClipClick(clip);
          }
        }}
      >
        <ClipRow>
          <Thumb>
            {imageSrc ? (
              <img
                src={imageSrc}
                alt={clip.classification || "Clip"}
                onError={(e) => {
                  e.target.style.display = "none";
                  e.target.parentElement.innerHTML =
                    '<div style="display:flex;align-items:center;justify-content:center;height:100%;color:#B8A992;font-size:1.2rem;">⊘</div>';
                }}
              />
            ) : (
              <div style={{ display: "flex", alignItems: "center", justifyContent: "center", height: "100%", color: "var(--ink-4)" }}>
                <FiImage size={22} />
              </div>
            )}
          </Thumb>

          <ClipMeta>
            <ClipTitle>Clip {clipId}</ClipTitle>
            <RiskChip $risk={riskLevel}>
              {Math.round(score * 100)}% — {riskLevel === "high" ? "High Risk" : riskLevel === "medium" ? "Medium Risk" : "Low Risk"}
            </RiskChip>
            <MetaRow>
              <span><FiClock size={10} /> {clip.timestamp?.toFixed(2) || clip.clipTimestampSec?.toFixed(2) || "0.00"}s</span>
              <span>Frames {clip.start_frame || clip.startFrame || 0}–{clip.end_frame || clip.endFrame || 0}</span>
              <span style={{ color: "var(--ink-4)", fontSize: "0.62rem" }}>{clip.score_source || clip.scoreSource || "AI Model"}</span>
            </MetaRow>
          </ClipMeta>
        </ClipRow>

        {trackIds.length > 0 && (
          <MetaRow style={{ marginBottom: "0.5rem" }}>
            <span>Tracked: {trackIds.slice(0, 3).map((id) => `#${id}`).join(", ")}{trackIds.length > 3 && ` +${trackIds.length - 3}`}</span>
          </MetaRow>
        )}

        {objectList.length > 0 && (
          <TagRow>
            {objectList.slice(0, 6).map(([cls, cnt]) => (
              <Tag key={cls}>{cls}: {cnt}</Tag>
            ))}
            {objectList.length > 6 && <Tag>+{objectList.length - 6}</Tag>}
          </TagRow>
        )}

        <ClipCaption>
          <strong style={{ color: score > 0.6 ? "var(--gold)" : "var(--ink)", fontWeight: 600 }}>
            {clip.classification || clip.eventName || clip.segmentPredictedClass || "Unclassified"}
          </strong>
          {clip.caption && (
            <span style={{ display: "block", marginTop: 3, fontWeight: 300 }}>{clip.caption}</span>
          )}
        </ClipCaption>

        {clip.description && (
          <ClipDescription $score={score}>
            <strong>Detailed Analysis</strong>
            {clip.description}
          </ClipDescription>
        )}

        <ClipDivider />
      </ClipCard>
    );
  };

  // ─── DERIVED STATE ────────────────────────
  const clips = analysisResults?.clips || [];
  const isResultClip = (c) =>
    c?.sourceEvent === "clip_result" ||
    c?.sourceEvent === "clip_processed" ||
    c?.description != null ||
    (c?.frame_paths && c.frame_paths.length > 0) ||
    c?.preview_base64 ||
    c?.imageUrlResolved;
  const displayClips = clips.filter(isResultClip);

  const historyObjectOptions = Array.from(
    new Set(
      historyEvents.flatMap((e) =>
        Object.keys(e?.objectDetectionSummary?.classes || e?.object_detection_summary?.classes || {})
      )
    )
  ).sort();

  const filteredHistoryEvents = historyEvents.filter((event) => {
    const score = Number(event?.score || 0);
    if (score < historyScoreThreshold) return false;
    const currentStatus = getReviewStatus(event);
    if (historyStatusFilter !== "all" && currentStatus !== historyStatusFilter) return false;
    if (historyObjectFilter !== "all") {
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
    const key = event.videoName || "Unknown video";
    if (!acc[key]) acc[key] = [];
    acc[key].push(event);
    return acc;
  }, {});

  const highRiskCount = historyEvents.filter((e) => Number(e.score) > 0.7).length;
  const avgScore = historyEvents.length
    ? Math.round((historyEvents.reduce((s, e) => s + Number(e.score || 0), 0) / historyEvents.length) * 100)
    : 0;

  // ─────────────────────────────────────────
  // RENDER
  // ─────────────────────────────────────────
  return (
    <>
      <GlobalStyle />
      <PageContainer>

        {/* ── NAVIGATION ── */}
        <NavBar $scrolled={scrolled}>
          <NavContent>
            <Logo onClick={() => scrollToSection("hero")}>
              <img src={logoImage} alt="EyePulse" />
              <span>EYEPULSE</span>
            </Logo>
            <NavLinks>
              <NavLink onClick={() => scrollToSection("hero")}>HOME</NavLink>
              <NavLink onClick={() => navigate("/admin")}>DASHBOARD</NavLink>
              <NavLink onClick={() => navigate("/profile")}>PROFILE</NavLink>
              <NavLink onClick={() => navigate("/chatpage")}>AI CHAT</NavLink>
              <NavLink as="button" onClick={handleLogout} style={{ background: 'none', border: 'none', cursor: 'pointer' }}>LOGOUT</NavLink>
            </NavLinks>
          </NavContent>
        </NavBar>

        {/* ── HERO ── */}
        <HeroSection id="hero">
          <HeroCarousel>
            {carouselImages.map((image, idx) => (
              <CarouselSlide key={idx} $active={currentSlide === idx}>
                <img src={image.url} alt={image.text} />
              </CarouselSlide>
            ))}
          </HeroCarousel>
          <HeroOverlay />
          <HeroDiagonal />

          <HeroContent>
            <HeroEyebrow>AI-POWERED SURVEILLANCE INTELLIGENCE</HeroEyebrow>
            <HeroTitle>
              Welcome to <br />
              <span className="gold">EyePulse</span>
            </HeroTitle>
            <HeroSubtitle>
              Advanced neural detection that sees what others miss. Real-time anomaly analysis with precision engineered for enterprise security.
            </HeroSubtitle>
            <HeroButton onClick={() => scrollToSection("upload")}>BEGIN ANALYSIS →</HeroButton>
          </HeroContent>

          <CarouselDots>
            {carouselImages.map((_, idx) => (
              <Dot key={idx} $active={currentSlide === idx} onClick={() => setCurrentSlide(idx)} />
            ))}
          </CarouselDots>
        </HeroSection>

        {/* ── FEATURES ── */}
        <Divider />
        <Section id="features" $alt>
          <MaxWidth>
            <SectionEyebrow>CAPABILITIES</SectionEyebrow>
            <SectionTitle $lg>Powerful features</SectionTitle>
            <SectionSubtitle $wide>
              Discover what makes EyePulse the ultimate surveillance intelligence platform — built for professionals who demand precision.
            </SectionSubtitle>
            <FeaturesGrid>
              {features.map((f, i) => (
                <FeatureCard key={i}>
                  <span className="card-icon">{f.icon}</span>
                  <CardTitle>{f.title}</CardTitle>
                  <CardDesc>{f.description}</CardDesc>
                </FeatureCard>
              ))}
            </FeaturesGrid>
          </MaxWidth>
        </Section>
        <Divider />

        {/* ── CTA ── */}
        <CTASection id="cta">
          <MaxWidth>
            <SectionEyebrow style={{ color: "rgba(199,168,123,0.6)" }}>GET STARTED</SectionEyebrow>
            <SectionTitle $lg $light>
              Transform your surveillance.<br />
              <span>Start today.</span>
            </SectionTitle>
            <SectionSubtitle $light $wide>
              Upload your video and let our AI analyse it for anomalies, movement patterns, and suspicious activities — instantly.
            </SectionSubtitle>
            <CTAButtonGroup>
              <CTAPrimary onClick={() => scrollToSection("upload")}>UPLOAD VIDEO</CTAPrimary>
              <CTASecondary onClick={() => scrollToSection("features")}>LEARN MORE</CTASecondary>
            </CTAButtonGroup>
          </MaxWidth>
        </CTASection>

        {/* ── TRUST / VIDEO ── */}
        <Divider />
        <Section>
          <MaxWidth>
            <TrustGrid>
              <TrustVideoFrame>
                <LiveBadge>LIVE FEED</LiveBadge>
                <video
                  ref={trustVideoRef}
                  src={surveillanceVideo}
                  autoPlay loop muted playsInline
                  style={{ maxHeight: "520px" }}
                />
              </TrustVideoFrame>

              <div>
                <TrustBadge>TRUSTED SECURITY SOLUTION</TrustBadge>
                <SectionTitle>
                  Your cameras,<br />
                  <span>intelligently monitored</span>
                </SectionTitle>
                <SectionSubtitle style={{ marginTop: "1rem" }}>
                  EyePulse transforms existing surveillance cameras into intelligent security systems. Our AI continuously analyses footage to detect unusual movements, unauthorised access, and potential threats — like a security expert watching 24/7.
                </SectionSubtitle>
                <TrustFeatureList>
                  {[
                    { icon: <FiEye size={14} />, text: "Real-time motion detection" },
                    { icon: <FiShield size={14} />, text: "Object & person tracking" },
                    { icon: <FiZap size={14} />, text: "Instant anomaly alerts" },
                    { icon: <FiVideo size={14} />, text: "24/7 AI monitoring" },
                  ].map((item, i) => (
                    <TrustFeatureItem key={i}>
                      {item.icon}
                      {item.text}
                    </TrustFeatureItem>
                  ))}
                </TrustFeatureList>
              </div>
            </TrustGrid>
          </MaxWidth>
        </Section>
        <Divider />

        {/* ── VIDEO UPLOAD + LIVE CAMERA SECTION ── */}
        <Section id="upload" $alt>
          <MaxWidth>
            <div style={{ textAlign: "center", marginBottom: "2.5rem" }}>
              <SectionEyebrow>VIDEO ANALYSIS STUDIO</SectionEyebrow>
              <SectionTitle $lg>Upload your footage</SectionTitle>
              <SectionSubtitle $wide style={{ margin: "0.8rem auto 0" }}>
                Select a video file and let EyePulse AI detect anomalies, track objects, and generate detailed intelligence reports.
              </SectionSubtitle>
            </div>

            <UploadPanel>
              <DropZone
                $active={isDragActive}
                onDragOver={handleDragOver}
                onDragLeave={handleDragLeave}
                onDrop={handleDrop}
                onClick={openFileDialog}
              >
                <UploadIconWrapper>
                  <FiUpload />
                </UploadIconWrapper>
                <UploadLabel>
                  {isDragActive ? "Drop your video file here" : "Click or drag video file to upload"}
                </UploadLabel>
                <UploadHint>Supports MP4, AVI, MOV, MKV — Max 500MB</UploadHint>
                <FileInput ref={fileInputRef} type="file" accept="video/*" onChange={handleFileSelect} />
              </DropZone>

              {selectedVideo && (
                <div style={{ display: "flex", justifyContent: "space-between", marginTop: "1rem", fontSize: "0.74rem", color: "var(--ink-3)" }}>
                  <span>{selectedVideo.name}</span>
                  <span>{formatFileSize(selectedVideo.size)}</span>
                </div>
              )}

              {isUploading && <ProgressTrack $progress={uploadProgress}><div /></ProgressTrack>}

              {videoUrl && !isUploading && (
                <VideoPreview>
                  <video src={videoUrl} controls />
                </VideoPreview>
              )}

              <LaunchButton onClick={openAnalysisModal}>
                <FiPlay />
                LAUNCH ANALYSIS DASHBOARD
              </LaunchButton>
            </UploadPanel>

            {/* ========== LIVE CAMERA ANALYSIS SECTION ========== */}
            <Divider style={{ margin: "3rem 0 2rem" }} />
            <div>
              <SectionEyebrow>LIVE CAMERA FEED</SectionEyebrow>
              <SectionTitle $lg>Connect & analyse in real time</SectionTitle>
            </div>

            <div style={{ display: "flex", gap: "1rem", flexWrap: "wrap", alignItems: "flex-end", marginBottom: "1.5rem" }}>
              <FilterGroup style={{ flex: 2 }}>
                <label>Select a surveillance node</label>
                <select
                  value={selectedCameraId}
                  onChange={(e) => setSelectedCameraId(e.target.value)}
                  disabled={isLiveMode}
                >
                  <option value="">-- Choose camera --</option>
                  {cameras.map(cam => (
                    <option key={cam._id} value={cam._id}>{cam.name} ({cam.type === "webcam" ? "Webcam" : "IP Camera"})</option>
                  ))}
                </select>
              </FilterGroup>
              <div>
                {!isLiveMode ? (
                  <CTAPrimary onClick={startLiveAnalysis} disabled={!selectedCameraId}>
                    START LIVE ANALYSIS
                  </CTAPrimary>
                ) : (
                  <CTASecondary onClick={stopLiveAnalysis}>
                    STOP LIVE FEED
                  </CTASecondary>
                )}
              </div>
            </div>

            {/* Live video preview */}
            {isLiveMode && (
              <div style={{ marginTop: "1rem", background: "#000", borderRadius: "4px", overflow: "hidden" }}>
                <video
                  ref={liveVideoRef}
                  autoPlay
                  playsInline
                  muted
                  style={{ width: "100%", maxHeight: "300px", objectFit: "contain" }}
                />
              </div>
            )}

            {/* Recording indicator */}
            {isRecordingClip && (
              <div style={{ marginTop: "0.5rem", fontSize: "0.7rem", color: "var(--gold)" }}>
                <FiZap style={{ display: "inline", marginRight: "4px" }} /> Recording 10s clip... (preview ends after recording)
              </div>
            )}
          </MaxWidth>
        </Section>
        <Divider />

        {/* ── RESULTS ── */}
        <ResultsSection>
          <MaxWidth>
            <ResultsHeader>
              <div>
                <SectionEyebrow>DETECTION OUTPUT</SectionEyebrow>
                <SectionTitle>Analysis Results</SectionTitle>
              </div>
              {analysisResults && displayClips.length > 0 && (
                <ClearBtn onClick={clearResults}>
                  <FiTrash2 size={12} /> Clear Results
                </ClearBtn>
              )}
            </ResultsHeader>

            {analysisResults && displayClips.length > 0 ? (
              <>
                <SummaryCard>
                  <SummaryLabel>Executive Summary</SummaryLabel>
                  <SummaryStats>
                    <StatBlock>
                      <StatVal>{displayClips.length}</StatVal>
                      <StatLbl>Total Anomalies</StatLbl>
                    </StatBlock>
                    <StatBlock>
                      <StatVal $accent="var(--risk-high)">{displayClips.filter((c) => c.score > 0.7).length}</StatVal>
                      <StatLbl>High Risk</StatLbl>
                    </StatBlock>
                    <StatBlock>
                      <StatVal $accent="var(--risk-med)">{displayClips.filter((c) => c.score > 0.5 && c.score <= 0.7).length}</StatVal>
                      <StatLbl>Medium Risk</StatLbl>
                    </StatBlock>
                    <StatBlock>
                      <StatVal $accent="var(--gold)">
                        {displayClips.length > 0
                          ? Math.round((displayClips.reduce((s, c) => s + c.score, 0) / displayClips.length) * 100)
                          : 0}%
                      </StatVal>
                      <StatLbl>Avg Confidence</StatLbl>
                    </StatBlock>
                  </SummaryStats>
                  <SummaryNote>
                    {analysisResults?.pipelineComplete
                      ? `Analysis complete. Processed ${analysisResults.pipelineComplete.processed_clips || displayClips.length} clips across ${analysisResults.pipelineComplete.processed_segments || 1} segments. ${displayClips.filter((c) => c.score > 0.7).length} high-risk events identified.`
                      : analysisResults?.classificationSummary
                      ? `Detected ${displayClips.length} events across ${analysisResults.classificationSummary.processed_segments || 1} segments. ${displayClips.filter((c) => c.score > 0.7).length} classified as high priority.`
                      : `Successfully analysed video footage. ${displayClips.length} events detected requiring attention.`}
                  </SummaryNote>
                </SummaryCard>

                <DetectedLabel>
                  <span className="bar" />
                  Detected Events
                  <span className="count">{displayClips.length} total</span>
                </DetectedLabel>

                {displayClips.map((clip, idx) => renderClipCard(clip, idx))}
              </>
            ) : (
              <EmptyState>
                <FiVideo size={40} />
                <p style={{ fontWeight: 500, marginBottom: 6 }}>No analysis results yet</p>
                <p>Upload a video and launch analysis to see AI detection results here.</p>
              </EmptyState>
            )}
          </MaxWidth>
        </ResultsSection>

        <Divider />

        {/* ── HISTORY TOGGLE ── */}
        <HistoryToggle>
          <ToggleBtn onClick={() => setShowHistorySection(!showHistorySection)}>
            <FiFilter size={14} />
            {showHistorySection ? "HIDE DETECTION HISTORY" : "SHOW DETECTION HISTORY"}
            {showHistorySection ? <FiChevronUp size={14} /> : <FiChevronDown size={14} />}
          </ToggleBtn>
        </HistoryToggle>

        {/* ── HISTORY SECTION ── */}
        <AnimatePresence>
          {showHistorySection && (
            <motion.div
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: "auto" }}
              exit={{ opacity: 0, height: 0 }}
              style={{ overflow: "hidden" }}
            >
              <HistorySection>
                <HistoryInner>
                  <HistoryToolbar>
                    <div>
                      <SectionEyebrow>INTELLIGENCE ARCHIVE</SectionEyebrow>
                      <SectionTitle>Detection History</SectionTitle>
                    </div>
                    <div style={{ display: "flex", gap: "1rem", alignItems: "center" }}>
                      <SearchInput>
                        <input
                          type="text"
                          placeholder="Search events..."
                          value={historySearchTerm}
                          onChange={(e) => setHistorySearchTerm(e.target.value)}
                        />
                        <button onClick={() => setHistorySearchTerm("")}>
                          {historySearchTerm ? <FiX size={13} /> : <FiSearch size={13} />}
                        </button>
                      </SearchInput>
                      {userRole === "admin" && (
                        <ClearBtn onClick={handleClearHistory} disabled={isClearing}>
                          <FiTrash2 size={12} />
                          {isClearing ? "Clearing…" : "Clear All"}
                        </ClearBtn>
                      )}
                    </div>
                  </HistoryToolbar>

                  {/* Stats */}
                  {!historyLoading && !historyError && (
                    <StatsGrid>
                      <StatCell>
                        <div className="val">{historyEvents.length}</div>
                        <div className="lbl">Total Events</div>
                      </StatCell>
                      <StatCell $accent="var(--risk-high)">
                        <div className="val">{highRiskCount}</div>
                        <div className="lbl">High Risk</div>
                      </StatCell>
                      <StatCell>
                        <div className="val">{avgScore}%</div>
                        <div className="lbl">Avg Confidence</div>
                      </StatCell>
                      <StatCell>
                        <div className="val">{filteredHistoryEvents.length}</div>
                        <div className="lbl">Showing</div>
                      </StatCell>
                    </StatsGrid>
                  )}

                  {/* Filters */}
                  <FilterPanel>
                    <FilterGroup>
                      <label>Status</label>
                      <select value={historyStatusFilter} onChange={(e) => setHistoryStatusFilter(e.target.value)}>
                        <option value="all">All Incidents</option>
                        <option value="en_revue">Under Review</option>
                        <option value="true_positive">True Positive</option>
                        <option value="false_positive">False Positive</option>
                      </select>
                    </FilterGroup>
                    <FilterGroup>
                      <label>Detected Object</label>
                      <select value={historyObjectFilter} onChange={(e) => setHistoryObjectFilter(e.target.value)}>
                        <option value="all">All Objects</option>
                        {historyObjectOptions.map((label) => (
                          <option key={label} value={label}>{label}</option>
                        ))}
                      </select>
                    </FilterGroup>
                    <FilterGroup>
                      <div className="range-header">
                        <label>Min Confidence</label>
                        <span style={{ fontSize: "0.75rem", color: "var(--gold)", fontWeight: 600 }}>
                          {Math.round(historyScoreThreshold * 100)}%
                        </span>
                      </div>
                      <input
                        type="range" min="0" max="1" step="0.01"
                        value={historyScoreThreshold}
                        onChange={(e) => setHistoryScoreThreshold(parseFloat(e.target.value))}
                      />
                    </FilterGroup>
                  </FilterPanel>

                  {/* Content */}
                  {historyLoading ? (
                    <div style={{ textAlign: "center", padding: "4rem" }}>
                      <LoadingSpinner />
                      <div style={{ fontSize: "0.78rem", color: "var(--ink-4)", letterSpacing: "1px" }}>LOADING HISTORY…</div>
                    </div>
                  ) : historyError ? (
                    <div style={{ textAlign: "center", padding: "4rem", background: "var(--cream)", border: "1px solid rgba(199,168,123,0.15)" }}>
                      <FiAlertTriangle size={28} color="var(--gold)" />
                      <p style={{ marginTop: "0.75rem", color: "var(--ink-2)", fontSize: "0.85rem" }}>{historyError}</p>
                      <CTASecondary onClick={fetchHistoryData} style={{ marginTop: "1.2rem", padding: "0.7rem 1.8rem", fontSize: "0.68rem" }}>
                        TRY AGAIN
                      </CTASecondary>
                    </div>
                  ) : filteredHistoryEvents.length === 0 ? (
                    <EmptyState>
                      <FiVideo size={36} />
                      <p style={{ fontWeight: 500, marginBottom: 4 }}>
                        {historySearchTerm ? "No matching events found" : "No incidents detected"}
                      </p>
                      <p>Adjust your filters or run a new analysis.</p>
                    </EmptyState>
                  ) : (
                    Object.entries(groupedHistoryEvents).map(([videoName, videoEvents]) => (
                      <VideoGroup key={videoName}>
                        <VideoGroupLabel>
                          <FiVideo size={12} />
                          {videoName} ({videoEvents.length})
                        </VideoGroupLabel>
                        <HistoryGrid>
                          {videoEvents.map((event) => {
                            const reviewStatus = getReviewStatus(event);
                            const severityColor = getSeverityColor(event.score);
                            const objectClasses =
                              event?.objectDetectionSummary?.classes ||
                              event?.object_detection_summary?.classes ||
                              {};
                            const objectSummary = Object.entries(objectClasses);
                            const isExpanded = expandedEventId === event._id;

                            return (
                              <div key={event._id}>
                                <EventCard
                                  $color={severityColor}
                                  onClick={() =>
                                    setExpandedEventId(isExpanded ? null : event._id)
                                  }
                                >
                                  <EventCardHead>
                                    <EventName>
                                      <FiAlertTriangle size={13} color={severityColor} />
                                      {event.eventName}
                                    </EventName>
                                    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                                      <StatusChip $s={reviewStatus}>{getStatusLabel(reviewStatus)}</StatusChip>
                                    </div>
                                    <EventMeta>
                                      <span style={{ display: "flex", alignItems: "center", gap: 4 }}>
                                        <span style={{ width: 6, height: 6, borderRadius: "50%", background: severityColor, display: "inline-block" }} />
                                        {(event.score * 100).toFixed(0)}% confidence
                                      </span>
                                      <span style={{ display: "flex", alignItems: "center", gap: 4 }}>
                                        <FiClock size={10} />
                                        {formatClipTime(event.clipTimestampSec)}
                                      </span>
                                    </EventMeta>
                                  </EventCardHead>

                                  {objectSummary.length > 0 && (
                                    <ObjectLine>
                                      {objectSummary.map(([k, v]) => `${k}: ${v}`).join(" · ")}
                                    </ObjectLine>
                                  )}
                                </EventCard>

                                <AnimatePresence>
                                  {isExpanded && (
                                    <EventExpanded
                                      initial={{ opacity: 0, height: 0 }}
                                      animate={{ opacity: 1, height: "auto" }}
                                      exit={{ opacity: 0, height: 0 }}
                                      style={{ borderLeft: `3px solid ${severityColor}`, background: "var(--cream)" }}
                                    >
                                      <div><strong>Description:</strong> {event.description || "No description available."}</div>
                                      {event.caption && (
                                        <div style={{ marginTop: 6 }}><strong>Caption:</strong> {event.caption}</div>
                                      )}
                                      <EventActions>
                                        <ReviewSelect
                                          value={reviewStatus}
                                          onChange={(e) => setEventReviewStatus(event, e.target.value, e)}
                                          onClick={(e) => e.stopPropagation()}
                                        >
                                          <option value="en_revue">Under Review</option>
                                          <option value="true_positive">True Positive</option>
                                          <option value="false_positive">False Positive</option>
                                        </ReviewSelect>
                                        <ActionBtn
                                          onClick={(e) => handleCopyPrompt(event, e)}
                                        >
                                          <FiCopy size={11} />
                                          {copiedEventId === event._id ? "Copied!" : "Copy Prompt"}
                                        </ActionBtn>
                                        <ActionBtn
                                          $primary
                                          onClick={(e) => {
                                            e.stopPropagation();
                                            handleEventClick(event);
                                          }}
                                        >
                                          <FiMessageSquare size={11} />
                                          Chat about this
                                        </ActionBtn>
                                      </EventActions>
                                    </EventExpanded>
                                  )}
                                </AnimatePresence>
                              </div>
                            );
                          })}
                        </HistoryGrid>
                      </VideoGroup>
                    ))
                  )}
                </HistoryInner>
              </HistorySection>
            </motion.div>
          )}
        </AnimatePresence>

        {/* ── ANALYSIS MODAL ── */}
        <AnimatePresence>
          {showAnalysisModal && (
            <AnalysisModal
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={closeAnalysisModal}
            >
              <ModalBox
                initial={{ scale: 0.96, y: 16 }}
                animate={{ scale: 1, y: 0 }}
                exit={{ scale: 0.96, y: 16 }}
                onClick={(e) => e.stopPropagation()}
              >
                <ModalHead>
                  <ModalTitle>Analysis Dashboard</ModalTitle>
                  <ModalClose onClick={closeAnalysisModal}>
                    <FiX size={16} />
                  </ModalClose>
                </ModalHead>
                <ModalBody>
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
                </ModalBody>
              </ModalBox>
            </AnalysisModal>
          )}
        </AnimatePresence>

        {/* ── CHAT BUBBLE ── */}
        {!showChatPopup && (
          <ChatBubble onClick={openChatPopup}>
            <FiMessageSquare size={20} />
          </ChatBubble>
        )}

        {/* ── CHAT POPUP ── */}
        <AnimatePresence>
          {showChatPopup && (
            <motion.div
              initial={{ opacity: 0, scale: 0.94, y: 16 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.94, y: 16 }}
              transition={{ duration: 0.22, ease: "easeOut" }}
              style={{
                position: "fixed",
                bottom: "5rem",
                right: "2.5rem",
                width: "360px",
                height: "520px",
                zIndex: 1001,
                overflow: "hidden",
                boxShadow: "0 30px 60px -15px rgba(46,36,31,0.3)",
                border: "1px solid rgba(199,168,123,0.2)",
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
    </>
  );
};

export default withAuth(VideoProcessingPage, ["admin", "user"]);