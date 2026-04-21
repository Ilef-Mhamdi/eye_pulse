import React, { useState, useRef, useEffect, useCallback, forwardRef, useImperativeHandle } from "react";
import MessageInput from "./MessageInput";
import Notifications from "./Notifications";
import { motion, AnimatePresence } from "framer-motion";
import styled, { keyframes, css } from "styled-components";
import useAuthAxios from "../utils/axiostoken";
import {
  FiUpload,
  FiCpu,
  FiTarget,
  FiBarChart2,
  FiCheckCircle,
  FiLoader,
  FiClock,
  FiAlertCircle,
  FiActivity,
  FiTrendingUp,
  FiShield,
  FiMessageSquare,
  FiInfo
} from "react-icons/fi";

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL || "http://localhost:5000";
const RECENT_ANALYSES_STORAGE_KEY = "anomalens_recent_analyses_v1";
const CLIP_REVIEW_STORAGE_KEY = "anomalens_clip_review_v1";

// ======================
// ELEGANT ANIMATIONS
// ======================
const fadeIn = keyframes`
  from { opacity: 0; transform: translateY(10px); }
  to { opacity: 1; transform: translateY(0); }
`;

const slideUp = keyframes`
  from { opacity: 0; transform: translateY(20px); }
  to { opacity: 1; transform: translateY(0); }
`;

const spinAnimation = keyframes`
  to { transform: rotate(360deg); }
`;

const pulse = keyframes`
  0%, 100% { opacity: 0.6; transform: scale(1); }
  50% { opacity: 1; transform: scale(1.2); }
`;

const progressGlow = keyframes`
  0% { filter: drop-shadow(0 0 2px rgba(199, 168, 123, 0.3)); }
  100% { filter: drop-shadow(0 0 6px rgba(199, 168, 123, 0.6)); }
`;

// ======================
// STYLED COMPONENTS
// ======================
const ChatContainer = styled.div`
  display: flex;
  flex-direction: column;
  height: 100%;
  width: 100%;
  background: #FEFCF9;
  border-radius: 1.5rem;
  overflow: hidden;
`;

const ChatContent = styled.div`
  flex: 1;
  display: flex;
  flex-direction: column;
  height: 100%;
  width: 100%;
  min-width: 0;
  background: #FEFCF9;
  overflow-y: auto;
  overflow-x: hidden;
  
  &::-webkit-scrollbar {
    width: 6px;
  }
  
  &::-webkit-scrollbar-track {
    background: rgba(217, 198, 176, 0.1);
    border-radius: 3px;
  }
  
  &::-webkit-scrollbar-thumb {
    background: rgba(199, 168, 123, 0.4);
    border-radius: 3px;
    
    &:hover {
      background: rgba(199, 168, 123, 0.6);
    }
  }
`;

const ChatHeader = styled.div`
  padding: 20px 24px;
  border-bottom: 1px solid rgba(217, 198, 176, 0.25);
  background: linear-gradient(135deg, #FFFFFF 0%, #FEFCF9 100%);
  position: sticky;
  top: 0;
  z-index: 10;
`;

const HeaderTitle = styled.div`
  display: flex;
  justify-content: space-between;
  align-items: center;
  flex-wrap: wrap;
  gap: 1rem;
  
  h2 {
    margin: 0;
    font-size: 1.3rem;
    font-weight: 500;
    color: #2E241F;
  }
  
  p {
    margin: 4px 0 0;
    font-size: 0.75rem;
    color: #A89B88;
  }
`;

const LaunchAnalysisButton = styled.button`
  padding: 10px 24px;
  background: ${props => {
    if (props.$completed) return 'linear-gradient(135deg, #8DAA7A, #067647)';
    if (props.$analyzing) return 'linear-gradient(135deg, #B8A992, #9B8A74)';
    return 'linear-gradient(135deg, #E8DBC8, #D9C6B0)';
  }};
  border: none;
  border-radius: 2rem;
  font-size: 0.85rem;
  font-weight: 600;
  color: ${props => props.$completed ? '#FFFFFF' : '#2E241F'};
  cursor: ${props => (props.$analyzing || props.$completed) ? 'default' : 'pointer'};
  transition: all 0.3s ease;
  display: flex;
  align-items: center;
  gap: 8px;
  opacity: ${props => (props.$analyzing || props.$completed) ? 0.8 : 1};
  
  &:hover {
    transform: ${props => (props.$analyzing || props.$completed) ? 'none' : 'translateY(-2px)'};
    box-shadow: ${props => (props.$analyzing || props.$completed) ? 'none' : '0 4px 12px rgba(199, 168, 123, 0.3)'};
  }
  
  svg {
    animation: ${props => props.$analyzing ? css`${spinAnimation} 1s linear infinite` : 'none'};
  }
`;

// ======================
// STEP-BY-STEP PROGRESS TRACKER
// ======================
const ProgressTracker = styled(motion.div)`
  background: linear-gradient(135deg, #FFFFFF 0%, #FEFCF9 100%);
  border-radius: 1rem;
  margin: 0 24px 20px 24px;
  padding: 20px;
  border: 1px solid rgba(199, 168, 123, 0.15);
  box-shadow: 0 4px 12px rgba(0, 0, 0, 0.02);
`;

const ProgressTitle = styled.div`
  display: flex;
  align-items: center;
  gap: 8px;
  margin-bottom: 20px;
  
  h4 {
    margin: 0;
    font-size: 0.9rem;
    font-weight: 600;
    color: #2E241F;
  }
  
  .status-badge {
    font-size: 0.7rem;
    padding: 2px 10px;
    border-radius: 20px;
    background: ${props => {
      if (props.$status === 'running') return 'rgba(199, 168, 123, 0.15)';
      if (props.$status === 'completed') return 'rgba(6, 118, 71, 0.1)';
      if (props.$status === 'error') return 'rgba(217, 45, 32, 0.1)';
      return 'rgba(168, 153, 136, 0.1)';
    }};
    color: ${props => {
      if (props.$status === 'running') return '#C7A87B';
      if (props.$status === 'completed') return '#067647';
      if (props.$status === 'error') return '#D92D20';
      return '#A89B88';
    }};
  }
`;

const StepsContainer = styled.div`
  display: flex;
  justify-content: space-between;
  position: relative;
  margin-bottom: 24px;
  
  &::before {
    content: '';
    position: absolute;
    top: 24px;
    left: 40px;
    right: 40px;
    height: 2px;
    background: linear-gradient(90deg, #E8DBC8, #D9C6B0, #C7A87B, #D9C6B0, #E8DBC8);
    z-index: 0;
  }
  
  @media (max-width: 768px) {
    flex-direction: column;
    gap: 16px;
    
    &::before {
      display: none;
    }
  }
`;

const StepItem = styled.div`
  flex: 1;
  text-align: center;
  position: relative;
  z-index: 1;
`;

const StepIconWrapper = styled.div`
  width: 48px;
  height: 48px;
  background: ${props => {
    if (props.$status === 'completed') return 'linear-gradient(135deg, #E8DBC8, #C7A87B)';
    if (props.$status === 'active') return '#FFFFFF';
    return '#F5F0EB';
  }};
  border: 2px solid ${props => {
    if (props.$status === 'completed') return '#C7A87B';
    if (props.$status === 'active') return '#C7A87B';
    return '#E8DBC8';
  }};
  border-radius: 50%;
  display: flex;
  align-items: center;
  justify-content: center;
  margin: 0 auto 12px;
  transition: all 0.3s ease;
  box-shadow: ${props => props.$status === 'active' ? '0 0 0 4px rgba(199, 168, 123, 0.2)' : 'none'};
  
  svg {
    width: 22px;
    height: 22px;
    color: ${props => {
      if (props.$status === 'completed') return '#2E241F';
      if (props.$status === 'active') return '#C7A87B';
      return '#B8A992';
    }};
  }
  
  ${props => props.$status === 'active' && css`
    animation: ${pulse} 2s ease-in-out infinite;
  `}
`;

const StepLabel = styled.div`
  font-size: 0.75rem;
  font-weight: 600;
  color: ${props => {
    if (props.$status === 'completed') return '#C7A87B';
    if (props.$status === 'active') return '#C7A87B';
    return '#A89B88';
  }};
  margin-bottom: 4px;
`;

const StepStatus = styled.div`
  font-size: 0.65rem;
  color: ${props => {
    if (props.$status === 'completed') return '#067647';
    if (props.$status === 'active') return '#C7A87B';
    return '#B8A992';
  }};
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 4px;
`;

const ProgressBarContainer = styled.div`
  background: rgba(217, 198, 176, 0.15);
  border-radius: 20px;
  height: 6px;
  overflow: hidden;
  margin: 20px 0;
`;

const ProgressFill = styled.div`
  width: ${props => props.$progress}%;
  height: 100%;
  background: linear-gradient(90deg, #E8DBC8, #C7A87B, #D9C6B0);
  border-radius: 20px;
  transition: width 0.5s cubic-bezier(0.2, 0.9, 0.4, 1.1);
  position: relative;
  overflow: hidden;
  
  &::after {
    content: '';
    position: absolute;
    top: 0;
    left: 0;
    right: 0;
    bottom: 0;
    background: linear-gradient(90deg, transparent, rgba(255, 255, 255, 0.3), transparent);
    animation: ${progressGlow} 1.5s infinite;
  }
`;

const CurrentOperation = styled.div`
  background: rgba(199, 168, 123, 0.05);
  border-radius: 0.75rem;
  padding: 12px 16px;
  display: flex;
  align-items: center;
  gap: 12px;
  border-left: 3px solid #C7A87B;
  margin-bottom: 16px;
  
  .pulse-dot {
    width: 8px;
    height: 8px;
    background: #C7A87B;
    border-radius: 50%;
    animation: ${pulse} 1.5s ease-in-out infinite;
  }
  
  .operation-text {
    flex: 1;
    font-size: 0.8rem;
    color: #5E4B38;
    
    strong {
      color: #C7A87B;
      font-weight: 600;
    }
  }
  
  .spinner {
    width: 16px;
    height: 16px;
    border: 2px solid rgba(199, 168, 123, 0.2);
    border-top-color: #C7A87B;
    border-radius: 50%;
    animation: ${spinAnimation} 0.8s linear infinite;
  }
`;

const StatsGrid = styled.div`
  display: grid;
  grid-template-columns: repeat(4, 1fr);
  gap: 12px;
  margin-top: 16px;
  
  @media (max-width: 768px) {
    grid-template-columns: repeat(2, 1fr);
  }
`;

const StatCard = styled.div`
  background: #FFFFFF;
  border-radius: 0.75rem;
  padding: 12px;
  text-align: center;
  border: 1px solid rgba(199, 168, 123, 0.1);
  
  .stat-value {
    font-size: 1.4rem;
    font-weight: 700;
    color: #C7A87B;
    line-height: 1.2;
  }
  
  .stat-label {
    font-size: 0.65rem;
    color: #A89B88;
    text-transform: uppercase;
    letter-spacing: 0.5px;
    margin-top: 4px;
  }
`;

const ErrorMessage = styled.div`
  background: rgba(217, 45, 32, 0.08);
  border-radius: 0.75rem;
  padding: 12px;
  margin-top: 16px;
  display: flex;
  align-items: center;
  gap: 10px;
  color: #D92D20;
  font-size: 0.75rem;
  
  svg {
    flex-shrink: 0;
  }
`;

// ======================
// ENHANCED MESSAGES SECTION - MUCH MORE VISIBLE
// ======================
const MessagesSection = styled.div`
  background: #FFFFFF;
  border-radius: 1rem;
  margin: 0 24px 20px 24px;
  border: 1px solid rgba(199, 168, 123, 0.12);
  overflow: hidden;
`;

const MessagesHeader = styled.div`
  padding: 12px 20px;
  background: linear-gradient(135deg, #FEFCF9 0%, #F9F5EF 100%);
  border-bottom: 1px solid rgba(199, 168, 123, 0.12);
  display: flex;
  align-items: center;
  gap: 8px;
  
  svg {
    color: #C7A87B;
  }
  
  span {
    font-size: 0.75rem;
    font-weight: 600;
    color: #5E4B38;
    text-transform: uppercase;
    letter-spacing: 0.5px;
  }
`;

const MessagesList = styled.div`
  padding: 16px 20px;
  max-height: 300px;
  overflow-y: auto;
  display: flex;
  flex-direction: column;
  gap: 12px;
  
  &::-webkit-scrollbar {
    width: 4px;
  }
  
  &::-webkit-scrollbar-track {
    background: rgba(217, 198, 176, 0.1);
    border-radius: 2px;
  }
  
  &::-webkit-scrollbar-thumb {
    background: rgba(199, 168, 123, 0.3);
    border-radius: 2px;
  }
`;

const SystemMessage = styled.div`
  display: flex;
  align-items: flex-start;
  gap: 10px;
  padding: 10px 14px;
  background: #FEFCF9;
  border-radius: 0.75rem;
  border-left: 3px solid #C7A87B;
  font-size: 0.8rem;
  color: #5E4B38;
  line-height: 1.5;
  
  svg {
    flex-shrink: 0;
    margin-top: 2px;
    color: #C7A87B;
  }
  
  .message-content {
    flex: 1;
  }
  
  .message-time {
    font-size: 0.65rem;
    color: #B8A992;
    margin-left: 12px;
    white-space: nowrap;
  }
`;

const LogMessage = styled.div`
  display: flex;
  align-items: flex-start;
  gap: 10px;
  padding: 8px 14px;
  background: rgba(199, 168, 123, 0.04);
  border-radius: 0.75rem;
  font-size: 0.75rem;
  color: #8B765C;
  font-family: 'SF Mono', Monaco, 'Cascadia Code', monospace;
  
  svg {
    flex-shrink: 0;
    margin-top: 2px;
    color: #B8A992;
  }
  
  .message-content {
    flex: 1;
    word-break: break-word;
  }
`;

const UserMessage = styled.div`
  display: flex;
  align-items: flex-start;
  gap: 10px;
  padding: 10px 14px;
  background: linear-gradient(135deg, #E8DBC8 0%, #D9C6B0 100%);
  border-radius: 0.75rem;
  font-size: 0.8rem;
  color: #2E241F;
  
  svg {
    flex-shrink: 0;
    margin-top: 2px;
    color: #2E241F;
  }
  
  .message-content {
    flex: 1;
  }
`;

// ======================
// OTHER STYLED COMPONENTS
// ======================
const OverviewGrid = styled.div`
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(220px, 1fr));
  gap: 16px;
  padding: 20px 24px;
  background: #FEFCF9;
  border-bottom: 1px solid rgba(199, 168, 123, 0.1);
`;

const OverviewCard = styled.div`
  background: #FFFFFF;
  border-radius: 1rem;
  padding: 16px 20px;
  border: 1px solid rgba(199, 168, 123, 0.12);
  transition: all 0.3s ease;
  
  &:hover {
    border-color: rgba(199, 168, 123, 0.3);
    box-shadow: 0 4px 12px rgba(0, 0, 0, 0.04);
  }
`;

const CardLabel = styled.div`
  font-size: 0.7rem;
  text-transform: uppercase;
  letter-spacing: 0.8px;
  color: #A89B88;
  margin-bottom: 8px;
`;

const CardValue = styled.div`
  font-size: 1.6rem;
  font-weight: 600;
  color: #2E241F;
  margin-bottom: 4px;
`;

const CardTrend = styled.div`
  font-size: 0.7rem;
  color: #8DAA7A;
`;

const VideoPlayerContainer = styled.div`
  padding: 0 24px 16px 24px;
`;

const SegmentHeader = styled.div`
  text-align: center;
  margin: 16px 0;
  
  span {
    background: #F2E8DA;
    color: #5E4B38;
    padding: 8px 20px;
    border-radius: 2rem;
    font-size: 0.8rem;
    font-weight: 500;
    letter-spacing: 0.3px;
  }
`;

const ClipCard = styled(motion.div)`
  background: #FFFFFF;
  border: 2px solid ${props => 
    props.$score > 0.7 ? "#D92D20" :
    props.$score > 0.5 ? "#E67E22" : "#8DAA7A"
  };
  border-radius: 1rem;
  padding: 12px;
  max-width: 280px;
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.04);
  align-self: flex-start;
  cursor: pointer;
  transition: all 0.3s ease;
  
  &:hover {
    transform: translateY(-2px);
    box-shadow: 0 8px 20px rgba(199, 168, 123, 0.12);
  }
`;

const ClipPreview = styled.img`
  width: 100%;
  height: 120px;
  object-fit: cover;
  border-radius: 0.75rem;
  margin-bottom: 8px;
  background: linear-gradient(135deg, #F0EAE2, #FAF7F2);
`;

const ClipInfoContainer = styled.div`
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-top: 8px;
`;

const ClipScore = styled.span`
  padding: 2px 8px;
  border-radius: 1rem;
  font-size: 0.7rem;
  font-weight: 600;
  background: ${props => 
    props.$score > 0.7 ? "#FEF3F2" :
    props.$score > 0.5 ? "#FEF9E6" : "#ECFDF3"
  };
  color: ${props => 
    props.$score > 0.7 ? "#D92D20" :
    props.$score > 0.5 ? "#E67E22" : "#067647"
  };
`;

const ClipTime = styled.span`
  font-size: 0.7rem;
  color: #A89B88;
`;

const InputArea = styled.div`
  padding: 16px 24px;
  border-top: 1px solid rgba(199, 168, 123, 0.12);
  background: #FFFFFF;
  position: sticky;
  bottom: 0;
  ${props => props.$hidden && `
    display: none;
  `}
`;

const ClipModal = styled.div`
  position: fixed;
  bottom: 20px;
  right: 20px;
  width: 320px;
  background: #FFFFFF;
  border-radius: 1rem;
  padding: 16px;
  box-shadow: 0 20px 40px rgba(0, 0, 0, 0.15);
  z-index: 1000;
  border: 1px solid rgba(199, 168, 123, 0.25);
  animation: ${slideUp} 0.3s ease;
`;

const ModalHeader = styled.div`
  display: flex;
  justify-content: space-between;
  margin-bottom: 12px;
`;

const ModalTitle = styled.strong`
  color: #2E241F;
`;

const CloseButton = styled.button`
  background: none;
  border: none;
  cursor: pointer;
  font-size: 1rem;
  color: #A89B88;
  
  &:hover {
    color: #C7A87B;
  }
`;

const NotificationsPanel = styled.div`
  display: none;
`;

// ======================
// ANALYSIS STEPS DEFINITION
// ======================
const ANALYSIS_STEPS = [
  { id: "upload", label: "Upload", icon: FiUpload, description: "Uploading video" },
  { id: "extract", label: "Extract", icon: FiCpu, description: "Extracting frames" },
  { id: "detect", label: "Detect", icon: FiTarget, description: "Detecting objects" },
  { id: "analyze", label: "Analyze", icon: FiBarChart2, description: "Analyzing anomalies" },
  { id: "results", label: "Results", icon: FiCheckCircle, description: "Generating report" },
];

// ======================
// HELPER FUNCTIONS
// ======================
const readJsonStorage = (key, fallback) => {
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return fallback;
    const parsed = JSON.parse(raw);
    return parsed ?? fallback;
  } catch {
    return fallback;
  }
};

const writeJsonStorage = (key, value) => {
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // ignore
  }
};

const clamp = (value, min, max) => Math.min(max, Math.max(min, value));
const toNumber = (value, fallback = 0) => {
  const n = Number(value);
  return Number.isFinite(n) ? n : fallback;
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
  return `${BACKEND_URL}/${rel}`;
};

const formatTime = (seconds) => {
  if (isNaN(seconds)) return "00:00";
  const mins = Math.floor(seconds / 60);
  const secs = Math.floor(seconds % 60);
  return `${mins.toString().padStart(2, "0")}:${secs.toString().padStart(2, "0")}`;
};

// ======================
// MAIN CHATWINDOW COMPONENT
// ======================
const ChatWindow = forwardRef(({ 
  showLlmPanel = true, 
  interfaceMode = "full", 
  externalSelectedEvent = null, 
  showDetailedAnalysis = false, 
  uploadedVideoUrl = null,
  onResultsUpdate = null,
  hideInput = false
}, ref) => {
  // ======================
  // STATE VARIABLES
  // ======================
  const [messages, setMessages] = useState([
    { sender: "system", text: "Welcome to EyePulse - AI-Powered Video Intelligence", type: "system" },
  ]);
  const playbackVideoRef = useRef(null);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);
  const [selectedClip, setSelectedClip] = useState(null);
  const [showClipDetails, setShowClipDetails] = useState(false);
  const messagesContainerRef = useRef(null);
  const [representativeClips, setRepresentativeClips] = useState([]);
  
  const [analysisProgress, setAnalysisProgress] = useState({
    status: "idle",
    currentStep: 0,
    stepStatuses: ["pending", "pending", "pending", "pending", "pending"],
    progressPercent: 0,
    processedSegments: 0,
    totalSegments: 0,
    processedClips: 0,
    anomalousClips: 0,
    currentOperation: "Ready to start analysis",
    filename: null,
    error: null,
    startedAt: null,
    completedAt: null,
  });
  
  const [recentAnalyses, setRecentAnalyses] = useState(() => {
    const stored = readJsonStorage(RECENT_ANALYSES_STORAGE_KEY, []);
    return Array.isArray(stored) ? stored : [];
  });
  const [reviewStatusByClip, setReviewStatusByClip] = useState(() =>
    readJsonStorage(CLIP_REVIEW_STORAGE_KEY, {})
  );
  const [latestVideoUrl, setLatestVideoUrl] = useState(null);
  const [latestLiveStream, setLatestLiveStream] = useState(null);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [analysisCompleted, setAnalysisCompleted] = useState(false);
  const [segmentClassification, setSegmentClassification] = useState(null);
  
  const topClipsRef = useRef([]);
  const messagesRef = useRef([]);
  const eventSourceRef = useRef(null);
  
  useEffect(() => {
    messagesRef.current = messages;
  }, [messages]);

  // ======================
  // HELPER FUNCTIONS
  // ======================
  const getClipStartSec = (clip) => {
    if (!clip || typeof clip !== "object") return 0;
    const fps = toNumber(clip.fps, 0);
    const startFrame = toNumber(clip.start_frame, NaN);
    if (fps > 0 && Number.isFinite(startFrame)) {
      return Math.max(0, startFrame / fps);
    }
    return Math.max(0, toNumber(clip.timestamp, 0));
  };

  const handleSeek = (time) => {
    if (!playbackVideoRef.current) return;
    const el = playbackVideoRef.current;
    const maxDuration = Number.isFinite(el.duration) ? el.duration : null;
    const nextTime = maxDuration != null ? Math.min(Math.max(0, time), maxDuration) : Math.max(0, time);
    el.currentTime = nextTime;
    setCurrentTime(nextTime);
  };

  const handlePlayPause = () => {
    if (!playbackVideoRef.current) return;
    const el = playbackVideoRef.current;
    if (!el.paused && !el.ended) {
      el.pause();
    } else {
      const playPromise = el.play();
      if (playPromise && typeof playPromise.catch === "function") {
        playPromise.catch(() => {});
      }
    }
  };

  const handleClipClick = (clip) => {
    const clipSeekTime = getClipStartSec(clip);
    if (selectedClip && selectedClip.id === clip.id) {
      setShowClipDetails(!showClipDetails);
    } else {
      setSelectedClip(clip);
      setShowClipDetails(true);
    }
    if (playbackVideoRef.current) {
      handleSeek(clipSeekTime);
    }
  };

  const resetTimeline = () => {
    setCurrentTime(0);
    setDuration(0);
    setRepresentativeClips([]);
    setSelectedClip(null);
    setShowClipDetails(false);
    setSegmentClassification(null);
    if (playbackVideoRef.current) {
      playbackVideoRef.current.pause();
      setIsPlaying(false);
    }
  };

  const upsertRecentAnalysis = (entry) => {
    if (!entry) return;
    setRecentAnalyses((prev) => {
      const key = String(entry.runId || entry.filename || entry.startedAt || Date.now());
      const next = [...prev];
      const idx = next.findIndex(
        (item) =>
          String(item.runId || item.filename || item.startedAt) === key ||
          (item.filename && entry.filename && item.filename === entry.filename && item.status === "running")
      );
      if (idx >= 0) {
        next[idx] = { ...next[idx], ...entry, runId: key };
      } else {
        next.unshift({ ...entry, runId: key });
      }
      return next.slice(0, 12);
    });
  };

  const updateProgress = useCallback((data) => {
    const progress = data.progressPercent || 0;
    
    let currentStepIndex = 0;
    if (progress < 10) currentStepIndex = 0;
    else if (progress < 30) currentStepIndex = 1;
    else if (progress < 60) currentStepIndex = 2;
    else if (progress < 85) currentStepIndex = 3;
    else currentStepIndex = 4;
    
    const newStepStatuses = [...analysisProgress.stepStatuses];
    for (let i = 0; i < currentStepIndex; i++) {
      if (newStepStatuses[i] !== "completed") {
        newStepStatuses[i] = "completed";
      }
    }
    if (currentStepIndex < 5 && newStepStatuses[currentStepIndex] !== "completed") {
      newStepStatuses[currentStepIndex] = "active";
    }
    
    setAnalysisProgress(prev => ({
      ...prev,
      currentStep: currentStepIndex,
      stepStatuses: newStepStatuses,
      progressPercent: progress,
      processedSegments: data.processed_segments || prev.processedSegments,
      totalSegments: data.total_segments || prev.totalSegments,
      processedClips: data.processed_clips || prev.processedClips,
      anomalousClips: data.anomalous_clips || prev.anomalousClips,
      currentOperation: data.current_step || ANALYSIS_STEPS[currentStepIndex]?.description || "Processing...",
    }));
    
    window.dispatchEvent(new CustomEvent('analysis-progress', { 
      detail: { 
        type: "analysis_progress",
        progressPercent: progress,
        processed_segments: data.processed_segments,
        total_segments: data.total_segments,
        processed_clips: data.processed_clips,
        anomalous_clips: data.anomalous_clips,
        current_step: data.current_step || ANALYSIS_STEPS[currentStepIndex]?.description
      } 
    }));
  }, [analysisProgress.stepStatuses]);

  // ======================
  // Process Clip Data
  // ======================
  const processClipData = useCallback((clipData, eventType) => {
    const sseType = clipData.type || eventType;
    console.log(`Processing ${sseType} clip data:`, clipData);
    
    let imageUrlResolved = null;
    let previewBase64 = null;
    
    if (clipData.preview_base64) {
      const raw = clipData.preview_base64;
      if (String(raw).startsWith("data:image/")) {
        imageUrlResolved = raw;
        previewBase64 = raw;
      } else {
        previewBase64 = raw;
        imageUrlResolved = `data:image/jpeg;base64,${raw}`;
      }
    } 
    else if (clipData.previewBase64) {
      const raw = clipData.previewBase64;
      if (String(raw).startsWith("data:image/")) {
        imageUrlResolved = raw;
        previewBase64 = raw;
      } else {
        previewBase64 = raw;
        imageUrlResolved = `data:image/jpeg;base64,${raw}`;
      }
    }
    else if (clipData.image_url && String(clipData.image_url).startsWith("data:image/")) {
      imageUrlResolved = clipData.image_url;
    }
    else if (clipData.image_url) {
      imageUrlResolved = normalizePublicAssetUrl(clipData.image_url);
    } 
    else if (clipData.imageUrl) {
      imageUrlResolved = normalizePublicAssetUrl(clipData.imageUrl);
    } 
    else if (clipData.frame_paths && clipData.frame_paths.length > 0) {
      imageUrlResolved = normalizePublicAssetUrl(clipData.frame_paths[0]);
    }
    else if (clipData.frameUrls && clipData.frameUrls.length > 0) {
      imageUrlResolved = normalizePublicAssetUrl(clipData.frameUrls[0]);
    }
    
    let cleanId = clipData.id || clipData.clip_id || clipData.video_clip_id;
    if (cleanId && typeof cleanId === 'string') {
      const match = cleanId.match(/segment_(\d+)_clip_(\d+)/);
      if (match) {
        cleanId = `segment_${match[1]}_clip_${match[2]}`;
      }
    }
    
    const boundingBoxes = clipData.bounding_boxes || clipData.boundingBoxes || [];
    const objectDetectionSummary = clipData.object_detection_summary || clipData.objectDetectionSummary || {};
    
    const trackIds = boundingBoxes
      .map(b => b.trackId || b.track_id)
      .filter(id => id !== -1 && id !== undefined && id !== null);
    const uniqueTrackIds = [...new Set(trackIds)];
    
    const classification = clipData.classification || clipData.eventName || clipData.segmentPredictedClass || "Unclassified";
    const score = toNumber(clipData.score, 0);
    const timestamp = toNumber(clipData.timestamp, toNumber(clipData.clipTimestampSec, 0));
    const start_frame = toNumber(clipData.start_frame, toNumber(clipData.startFrame, 0));
    const end_frame = toNumber(clipData.end_frame, toNumber(clipData.endFrame, 0));
    
    const normalizedClip = {
      id: cleanId || `clip-${Date.now()}`,
      clip_id: cleanId,
      score: score,
      score_source: clipData.score_source || clipData.scoreSource || "local_model",
      classification: classification,
      eventName: clipData.eventName || classification,
      segmentPredictedClass: clipData.segmentPredictedClass || clipData.segment_predicted_class || classification,
      timestamp: timestamp,
      start_frame: start_frame,
      end_frame: end_frame,
      caption: clipData.caption || "",
      description: clipData.description || "",
      preview_base64: imageUrlResolved && String(imageUrlResolved).startsWith("data:image/") ? imageUrlResolved : (previewBase64 && !String(previewBase64).startsWith("data:image/") ? `data:image/jpeg;base64,${previewBase64}` : previewBase64),
      previewBase64: imageUrlResolved && String(imageUrlResolved).startsWith("data:image/") ? imageUrlResolved : (previewBase64 && !String(previewBase64).startsWith("data:image/") ? `data:image/jpeg;base64,${previewBase64}` : previewBase64),
      imageUrlResolved: imageUrlResolved,
      boundingBoxes: boundingBoxes,
      bounding_boxes: boundingBoxes,
      objectDetectionSummary: objectDetectionSummary,
      object_detection_summary: objectDetectionSummary,
      trackIds: uniqueTrackIds,
      fps: toNumber(clipData.fps, 30),
      frame_paths: clipData.frame_paths || clipData.framePaths || [],
      frame_captions: clipData.frame_captions || clipData.frameCaptions || [],
      sourceEvent: sseType,
      is_anomalous_clip: clipData.is_anomalous_clip ?? clipData.isAnomalousClip,
      adaptive_threshold: clipData.adaptive_threshold ?? clipData.adaptiveThreshold,
      segment_summary_class: clipData.segment_summary_class,
      segment_predicted_class: clipData.segment_predicted_class,
      fixed_threshold: clipData.fixed_threshold,
      anomalous_clips_in_segment: clipData.anomalous_clips_in_segment,
    };
    
    if (sseType === "clip_scored") {
      const existingIndex = topClipsRef.current.findIndex(c => c.id === normalizedClip.id);
      if (existingIndex >= 0) {
        topClipsRef.current[existingIndex] = {
          ...topClipsRef.current[existingIndex],
          score: normalizedClip.score,
          score_source: normalizedClip.score_source,
        };
      }
      return;
    }
    
    const existingIndex = topClipsRef.current.findIndex(c => c.id === normalizedClip.id);
    if (existingIndex >= 0) {
      topClipsRef.current[existingIndex] = normalizedClip;
    } else {
      topClipsRef.current.push(normalizedClip);
    }
    
    topClipsRef.current = topClipsRef.current.sort((a, b) => b.score - a.score);
    
    const resultClips = topClipsRef.current.filter(
      (c) => c.sourceEvent === "clip_result" || c.sourceEvent === "clip_processed"
    );
    setRepresentativeClips(resultClips);
    
    if (clipData.segment_predicted_class) {
      setSegmentClassification(clipData.segment_predicted_class);
    }
    
    setMessages((prev) => [...prev, { 
      sender: "system", 
      type: "clip", 
      ...normalizedClip 
    }]);
    
    const classificationSummary = sseType === "clip_result" && clipData.segment_summary_class != null ? {
      class: clipData.segment_summary_class,
      segmentPredictedClass: clipData.segment_predicted_class,
      anomalousClips: clipData.anomalous_clips_in_segment,
      adaptive_threshold: clipData.adaptive_threshold,
      fixed_threshold: clipData.fixed_threshold,
    } : undefined;

    if (onResultsUpdate) {
      onResultsUpdate({
        videoName: analysisProgress.filename,
        timestamp: new Date().toISOString(),
        clips: resultClips,
        classification: clipData.segment_predicted_class || segmentClassification,
        classificationSummary,
        logs: messagesRef.current.filter(m => m.type === "log").map(m => m.text)
      });
    }
  }, [analysisProgress.filename, onResultsUpdate, segmentClassification]);

  // ======================
  // handleSend FUNCTION
  // ======================
  const handleSend = useCallback((textOrClip, type = "chat", sender = "system") => {
    console.log("ChatWindow handleSend called:", { type, textOrClip });

    if (type === "analysis_run_started" && typeof textOrClip === "object") {
      const startedAt = textOrClip.startedAt || new Date().toISOString();
      setAnalysisProgress({
        status: "running",
        currentStep: 0,
        stepStatuses: ["active", "pending", "pending", "pending", "pending"],
        progressPercent: 0,
        processedSegments: 0,
        totalSegments: 0,
        processedClips: 0,
        anomalousClips: 0,
        currentOperation: "Initializing video analysis...",
        filename: textOrClip.filename || null,
        error: null,
        startedAt,
        completedAt: null,
      });
      setIsAnalyzing(true);
      setAnalysisCompleted(false);
      topClipsRef.current = [];
      setSegmentClassification(null);
      
      window.dispatchEvent(new CustomEvent('analysis-progress', { 
        detail: { 
          type: "analysis_run_started",
          ...textOrClip 
        } 
      }));
      
      upsertRecentAnalysis({
        filename: textOrClip.filename || "video",
        startedAt,
        status: "running",
        source: textOrClip.source || "file",
      });
      return;
    }

    if (type === "analysis_progress" && typeof textOrClip === "object") {
      if (textOrClip.classification && textOrClip.classification !== "Unclassified") {
        setSegmentClassification(textOrClip.classification);
      }
      
      const progressPercent = clamp(toNumber(textOrClip.progress_percent, 0), 0, 100);
      updateProgress({
        progressPercent,
        processed_segments: textOrClip.processed_segments,
        total_segments: textOrClip.total_segments,
        processed_clips: textOrClip.processed_clips,
        anomalous_clips: textOrClip.anomalous_clips,
        current_step: textOrClip.current_step,
      });
      
      return;
    }

    if (type === "analysis_complete" && typeof textOrClip === "object") {
      const completedAt = new Date().toISOString();
      
      setAnalysisProgress(prev => ({
        ...prev,
        status: "completed",
        currentStep: 4,
        stepStatuses: ["completed", "completed", "completed", "completed", "completed"],
        progressPercent: 100,
        completedAt,
        currentOperation: "Analysis complete. Results ready.",
        error: textOrClip.error || null,
      }));
      
      setIsAnalyzing(false);
      setAnalysisCompleted(true);
      
      window.dispatchEvent(new CustomEvent('analysis-progress', { 
        detail: { 
          type: "analysis_complete",
          ...textOrClip
        } 
      }));
      
      if (onResultsUpdate) {
        const resultClips = topClipsRef.current.filter(
          (c) => c.sourceEvent === "clip_result" || c.sourceEvent === "clip_processed"
        );
        onResultsUpdate({
          videoName: analysisProgress.filename || textOrClip.video_name,
          timestamp: new Date().toISOString(),
          clips: resultClips,
          classification: segmentClassification,
          pipelineComplete: textOrClip,
          logs: messagesRef.current.filter(m => m.type === "log").map(m => m.text),
          status: "completed"
        });
      }
      return;
    }

    if (type === "analysis_error" && typeof textOrClip === "object") {
      setAnalysisProgress(prev => ({
        ...prev,
        status: "error",
        currentStep: prev.currentStep,
        error: textOrClip.error || "Unknown analysis error",
        currentOperation: `Error: ${textOrClip.error || "Analysis failed"}`,
      }));
      setIsAnalyzing(false);
      
      window.dispatchEvent(new CustomEvent('analysis-progress', { 
        detail: { 
          type: "analysis_error",
          error: textOrClip.error || "Unknown error"
        } 
      }));
      
      return;
    }

    if (type === "clip" && typeof textOrClip === "object") {
      processClipData(textOrClip, textOrClip.type || "clip");
      return;
    }

    if (type === "segment_header" && typeof textOrClip === "object") {
      setMessages((prev) => [
        ...prev,
        {
          sender,
          type: "segment_header",
          segmentNumber: textOrClip.segmentNumber,
          startTime: textOrClip.startTime,
          endTime: textOrClip.endTime,
        },
      ]);
      return;
    }

    if (type === "video" && typeof textOrClip === "object") {
      resetTimeline();
      topClipsRef.current = [];
      const videoUrlToSet = textOrClip.video_url || textOrClip.videoUrl;
      setLatestVideoUrl(videoUrlToSet);
      setMessages((prev) => [
        ...prev,
        {
          sender,
          type: "video",
          videoUrl: videoUrlToSet,
          filename: textOrClip.filename,
          id: `video-${Date.now()}`,
        },
      ]);
      return;
    }

    if (type === "log" && typeof textOrClip === "string") {
      setMessages((prev) => [...prev, { sender, type, text: textOrClip }]);
      return;
    }

    setMessages((prev) => [...prev, { sender, type, text: textOrClip }]);
  }, [analysisProgress.filename, onResultsUpdate, processClipData, segmentClassification, updateProgress]);

  // ======================
  // START ANALYSIS FUNCTION
  // ======================
  const startAnalysis = useCallback(() => {
    if (!latestVideoUrl) return;
    
    localStorage.removeItem('eyepulse_analysis_results_v1');
    if (onResultsUpdate) {
      onResultsUpdate(null);
    }
    
    window.dispatchEvent(new CustomEvent('new-analysis-start'));
    
    fetch(latestVideoUrl)
      .then(res => res.blob())
      .then(blob => {
        const file = new File([blob], "uploaded_video.mp4", { type: "video/mp4" });
        const formData = new FormData();
        formData.append("video", file, "uploaded_video.mp4");
        
        handleSend({ 
          type: "analysis_run_started", 
          filename: "uploaded_video.mp4", 
          startedAt: new Date().toISOString(),
          source: "file"
        }, "analysis_run_started");
        
        fetch(`${BACKEND_URL}/upload`, {
          method: "POST",
          body: formData,
        })
          .then(response => response.json())
          .then(data => {
            if (data.error) throw new Error(data.error);
            handleSend({ video_url: `${BACKEND_URL}${data.video_url}`, filename: data.filename }, "video");
            handleSend("Upload successful, starting segment-by-segment processing...", "log");
            
            if (eventSourceRef.current) {
              eventSourceRef.current.close();
            }
            
            const eventSource = new EventSource(`${BACKEND_URL}/stream_results?filename=${encodeURIComponent(data.filename)}`);
            eventSourceRef.current = eventSource;
            
            eventSource.onmessage = (event) => {
              try {
                const eventData = JSON.parse(event.data);
                console.log("SSE Event received:", eventData.type, eventData);
                
                if (eventData.error && !eventData.type) {
                  handleSend(`Error: ${eventData.error}`, "log");
                } else {
                  switch (eventData.type) {
                    case "segment_start":
                      handleSend(
                        {
                          segmentNumber: eventData.segmentNumber ?? Math.floor((eventData.segment_time || 0) / 30) + 1,
                          startTime: typeof eventData.segment_time === "number" ? eventData.segment_time.toFixed(1) : String(eventData.startTime ?? ""),
                          endTime: (eventData.segment_time != null && eventData.segment_end != null && eventData.segment_start != null && eventData.fps)
                            ? (eventData.segment_time + (eventData.segment_end - eventData.segment_start) / eventData.fps).toFixed(1)
                            : String(eventData.endTime ?? ""),
                        },
                        "segment_header"
                      );
                      if (eventData.segmentClass) {
                        handleSend({ classification: eventData.segmentClass }, "analysis_progress");
                      }
                      break;
                    case "clip_result":
                      handleSend(eventData, "clip");
                      break;
                    case "clip_processed":
                      console.log("Received clip_processed with full data:", eventData);
                      handleSend(eventData, "clip");
                      break;
                    case "clip_scored":
                      console.log("Received clip_scored:", eventData);
                      handleSend(eventData, "clip");
                      break;
                    case "analysis_complete":
                      handleSend(eventData, "analysis_complete");
                      handleSend(`Analysis complete - ${eventData.processed_clips || 0} clips processed.`, "log");
                      eventSource.close();
                      eventSourceRef.current = null;
                      break;
                    case "analysis_error":
                      handleSend(eventData, "analysis_error");
                      handleSend(`Analysis error: ${eventData.error || "unknown error"}`, "log");
                      eventSource.close();
                      eventSourceRef.current = null;
                      break;
                    default:
                      if (eventData.type === "clips_scored" || eventData.type === "top_clips_selected") {
                        handleSend(eventData, "analysis_progress");
                      } else if (eventData.type) {
                        handleSend(eventData, "analysis_progress");
                      }
                  }
                }
              } catch (e) {
                console.error("Error parsing SSE message:", e);
                handleSend(`Error parsing message: ${e.message}`, "log");
              }
            };
            
            eventSource.onerror = (err) => {
              console.error("SSE connection error:", err);
              handleSend("SSE connection error. Check if backend is running.", "log");
              eventSource.close();
              eventSourceRef.current = null;
            };
          })
          .catch(error => {
            console.error("Upload error:", error);
            handleSend(`Failed to upload video: ${error.message}`, "log");
            setIsAnalyzing(false);
            setAnalysisProgress(prev => ({ ...prev, status: "error", error: error.message }));
          });
      })
      .catch(error => {
        console.error("Fetch video error:", error);
        handleSend(`Failed to load video: ${error.message}`, "log");
        setIsAnalyzing(false);
      });
  }, [latestVideoUrl, onResultsUpdate, handleSend]);

  // Cleanup EventSource on unmount
  useEffect(() => {
    return () => {
      if (eventSourceRef.current) {
        eventSourceRef.current.close();
      }
    };
  }, []);

  // ======================
  // EXPOSE METHODS TO PARENT
  // ======================
  useImperativeHandle(ref, () => ({
    handleSend: (textOrClip, type = "chat", sender = "system") => {
      handleSend(textOrClip, type, sender);
    },
    handleClipClick: (clip) => {
      handleClipClick(clip);
    }
  }));

  // ======================
  // EFFECT HOOKS
  // ======================
  useEffect(() => {
    writeJsonStorage(RECENT_ANALYSES_STORAGE_KEY, recentAnalyses.slice(0, 12));
  }, [recentAnalyses]);

  useEffect(() => {
    writeJsonStorage(CLIP_REVIEW_STORAGE_KEY, reviewStatusByClip || {});
  }, [reviewStatusByClip]);

  useEffect(() => {
    if (messagesContainerRef.current) {
      messagesContainerRef.current.scrollTop = messagesContainerRef.current.scrollHeight;
    }
  }, [messages]);

  useEffect(() => {
    if (uploadedVideoUrl) {
      setLatestVideoUrl(uploadedVideoUrl);
    }
  }, [uploadedVideoUrl]);

  // ======================
  // COMPUTED VALUES
  // ======================
  const anomalousClips = representativeClips.filter(c => c.score > 0.5);
  const totalClips = anomalousClips.length;
  const highRiskClips = anomalousClips.filter(c => c.score > 0.7).length;
  const avgScore = totalClips > 0 
    ? anomalousClips.reduce((sum, c) => sum + (c.score || 0), 0) / totalClips 
    : 0;

  const hasVideo = latestVideoUrl && !latestLiveStream;
  const canAnalyze = hasVideo && analysisProgress.status === "idle" && !isAnalyzing && !analysisCompleted;

  const getStatusText = () => {
    if (analysisProgress.status === "running") return "● Running";
    if (analysisProgress.status === "completed") return "✓ Complete";
    if (analysisProgress.status === "error") return "✕ Error";
    return "○ Idle";
  };

  // ======================
  // RENDER PROGRESS TRACKER
  // ======================
  const renderProgressTracker = () => {
    const trackerStatus = analysisProgress.status;
    
    return (
      <ProgressTracker
        initial={{ opacity: 0, y: -20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4 }}
      >
        <ProgressTitle $status={trackerStatus}>
          <h4>Analysis Pipeline</h4>
          <span className="status-badge">
            {trackerStatus === "running" && "IN PROGRESS"}
            {trackerStatus === "completed" && "COMPLETED"}
            {trackerStatus === "error" && "ERROR"}
          </span>
        </ProgressTitle>
        
        <StepsContainer>
          {ANALYSIS_STEPS.map((step, idx) => {
            const status = analysisProgress.stepStatuses[idx];
            const isActive = status === "active";
            const isCompleted = status === "completed";
            const Icon = step.icon;
            
            return (
              <StepItem key={step.id}>
                <StepIconWrapper $status={status}>
                  {isCompleted ? <FiCheckCircle /> : <Icon />}
                </StepIconWrapper>
                <StepLabel $status={status}>{step.label}</StepLabel>
                <StepStatus $status={status}>
                  {isCompleted && <FiCheckCircle size={10} />}
                  {isActive && <FiLoader size={10} />}
                  {status === "pending" && <FiClock size={10} />}
                  <span>
                    {isCompleted ? "Done" : isActive ? "Processing" : "Pending"}
                  </span>
                </StepStatus>
              </StepItem>
            );
          })}
        </StepsContainer>
        
        <ProgressBarContainer>
          <ProgressFill $progress={analysisProgress.progressPercent} />
        </ProgressBarContainer>
        
        <CurrentOperation>
          <div className="pulse-dot" />
          <div className="operation-text">
            <strong>Current operation:</strong> {analysisProgress.currentOperation}
          </div>
          {analysisProgress.status === "running" && <div className="spinner" />}
        </CurrentOperation>
        
        <StatsGrid>
          <StatCard>
            <div className="stat-value">
              {analysisProgress.processedSegments}/{analysisProgress.totalSegments || '?'}
            </div>
            <div className="stat-label">Segments</div>
          </StatCard>
          <StatCard>
            <div className="stat-value">{analysisProgress.processedClips}</div>
            <div className="stat-label">Clips</div>
          </StatCard>
          <StatCard>
            <div className="stat-value" style={{ color: analysisProgress.anomalousClips > 0 ? '#D92D20' : '#C7A87B' }}>
              {analysisProgress.anomalousClips}
            </div>
            <div className="stat-label">Anomalies</div>
          </StatCard>
          <StatCard>
            <div className="stat-value">{Math.round(analysisProgress.progressPercent)}%</div>
            <div className="stat-label">Complete</div>
          </StatCard>
        </StatsGrid>
        
        {analysisProgress.error && (
          <ErrorMessage>
            <FiAlertCircle size={16} />
            {analysisProgress.error}
          </ErrorMessage>
        )}
      </ProgressTracker>
    );
  };

  // ======================
  // RENDER ENHANCED MESSAGES SECTION
  // ======================
  const renderMessages = () => {
    // Filter out clip messages for the main feed, show only system messages, logs, and user messages
    const displayMessages = messages.filter(msg => 
      msg.type !== "clip" && msg.type !== "video" && msg.type !== "segment_header"
    );
    
    if (displayMessages.length === 0) return null;
    
    return (
      <MessagesSection>
        <MessagesHeader>
          <FiMessageSquare size={14} />
          <span>Activity Log</span>
        </MessagesHeader>
        <MessagesList ref={messagesContainerRef}>
          {displayMessages.map((msg, idx) => {
            const time = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' });
            
            if (msg.type === "log") {
              return (
                <LogMessage key={idx}>
                  <FiInfo size={12} />
                  <div className="message-content">{msg.text}</div>
                  <div className="message-time">{time}</div>
                </LogMessage>
              );
            }
            
            if (msg.sender?.toLowerCase() === "utilisateur") {
              return (
                <UserMessage key={idx}>
                  <FiMessageSquare size={12} />
                  <div className="message-content">{msg.text}</div>
                  <div className="message-time">{time}</div>
                </UserMessage>
              );
            }
            
            return (
              <SystemMessage key={idx}>
                <FiActivity size={12} />
                <div className="message-content">{msg.text}</div>
                <div className="message-time">{time}</div>
              </SystemMessage>
            );
          })}
        </MessagesList>
      </MessagesSection>
    );
  };

  // ======================
  // RENDER CLIP CARDS (separate section)
  // ======================
  const renderClipCards = () => {
    const clipMessages = messages.filter(msg => msg.type === "clip" && (msg.imageUrlResolved || msg.preview_base64));
    
    if (clipMessages.length === 0) return null;
    
    return (
      <MessagesSection>
        <MessagesHeader>
          <FiTarget size={14} />
          <span>Detected Clips</span>
        </MessagesHeader>
        <MessagesList>
          {clipMessages.map((msg, idx) => {
            const imageToShow = msg.preview_base64 || msg.imageUrlResolved;
            const trackIds = msg.trackIds || [];
            const objectClasses = msg.objectDetectionSummary?.classes || {};
            const score = msg.score || 0;
            
            return (
              <ClipCard
                key={idx}
                $score={score}
                initial={{ opacity: 0, scale: 0.95 }}
                animate={{ opacity: 1, scale: 1 }}
                onClick={() => handleClipClick(msg)}
              >
                <ClipPreview 
                  src={imageToShow} 
                  alt="clip" 
                  onError={(e) => {
                    console.error("Failed to load clip image:", imageToShow);
                    e.target.style.display = 'none';
                  }}
                />
                
                {trackIds.length > 0 && (
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: '4px', marginTop: '6px', marginBottom: '6px' }}>
                    {trackIds.slice(0, 3).map(trackId => (
                      <span key={trackId} style={{
                        background: 'rgba(199, 168, 123, 0.2)',
                        padding: '2px 8px',
                        borderRadius: '20px',
                        fontSize: '10px',
                        fontFamily: 'monospace',
                      }}>
                        ID {trackId}
                      </span>
                    ))}
                    {trackIds.length > 3 && <span style={{ fontSize: '10px', color: '#8B765C' }}>+{trackIds.length - 3}</span>}
                  </div>
                )}
                
                {Object.keys(objectClasses).length > 0 && (
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: '4px', marginTop: '4px', marginBottom: '6px' }}>
                    {Object.entries(objectClasses).slice(0, 3).map(([className, count]) => (
                      <span key={className} style={{
                        background: '#F0EAE2',
                        padding: '2px 8px',
                        borderRadius: '20px',
                        fontSize: '10px',
                      }}>
                        {className}: {count}
                      </span>
                    ))}
                    {Object.keys(objectClasses).length > 3 && (
                      <span style={{ fontSize: '10px', color: '#8B765C' }}>
                        +{Object.keys(objectClasses).length - 3}
                      </span>
                    )}
                  </div>
                )}
                
                <ClipInfoContainer>
                  <ClipScore $score={score}>
                    Score: {Math.round((score || 0) * 100)}%
                  </ClipScore>
                  <ClipTime>{formatTime(msg.timestamp)}</ClipTime>
                </ClipInfoContainer>
                
                {msg.classification && msg.classification !== "Unclassified" && (
                  <div style={{ fontSize: "0.75rem", color: "#D92D20", marginTop: "6px", fontWeight: 600 }}>
                    {msg.classification}
                  </div>
                )}
                
                {msg.caption && (
                  <div style={{ fontSize: "0.7rem", color: "#8B765C", marginTop: "4px" }}>
                    {msg.caption.length > 60 ? `${msg.caption.substring(0, 60)}...` : msg.caption}
                  </div>
                )}
                
                {msg.description && (
                  <div style={{ fontSize: "0.65rem", color: "#9B8A74", marginTop: "4px" }}>
                    {msg.description.length > 80 ? `${msg.description.substring(0, 80)}...` : msg.description}
                  </div>
                )}
              </ClipCard>
            );
          })}
        </MessagesList>
      </MessagesSection>
    );
  };

  // ======================
  // RENDER
  // ======================
  return (
    <ChatContainer>
      <ChatContent>
        <ChatHeader>
          <HeaderTitle>
            <div>
              <h2>Video Analysis Dashboard</h2>
              <p>Real-time anomaly detection and monitoring</p>
            </div>
            <div style={{ display: 'flex', gap: '12px' }}>
              {canAnalyze && (
                <LaunchAnalysisButton onClick={startAnalysis}>
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none">
                    <path d="M5 3L19 12L5 21V3Z" fill="currentColor" stroke="currentColor" strokeWidth="1.5"/>
                  </svg>
                  Launch Analysis
                </LaunchAnalysisButton>
              )}
              {isAnalyzing && (
                <LaunchAnalysisButton $analyzing={true} disabled>
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none">
                    <circle cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="2" fill="none"/>
                    <path d="M12 2L12 6" stroke="currentColor" strokeWidth="2"/>
                  </svg>
                  Analyzing...
                </LaunchAnalysisButton>
              )}
              {analysisCompleted && analysisProgress.status === "completed" && (
                <LaunchAnalysisButton $completed={true} disabled>
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none">
                    <path d="M20 6L9 17L4 12" stroke="currentColor" strokeWidth="2" strokeLinecap="round"/>
                  </svg>
                  Analysis Complete
                </LaunchAnalysisButton>
              )}
            </div>
          </HeaderTitle>
        </ChatHeader>

        {/* STEP-BY-STEP PROGRESS TRACKER */}
        {(analysisProgress.status === "running" || analysisProgress.status === "completed" || analysisProgress.status === "error") && 
          renderProgressTracker()
        }

        <OverviewGrid>
          <OverviewCard>
            <CardLabel>Analysis Status</CardLabel>
            <CardValue>{getStatusText()}</CardValue>
            {analysisProgress.progressPercent > 0 && analysisProgress.status === "running" && (
              <CardTrend>{Math.round(analysisProgress.progressPercent)}% processed</CardTrend>
            )}
          </OverviewCard>
          
          <OverviewCard>
            <CardLabel>Detected Anomalies</CardLabel>
            <CardValue>{totalClips}</CardValue>
            {highRiskClips > 0 && <CardTrend>{highRiskClips} high risk</CardTrend>}
          </OverviewCard>
          
          <OverviewCard>
            <CardLabel>Average Confidence</CardLabel>
            <CardValue>{Math.round(avgScore * 100)}%</CardValue>
            <CardTrend>Based on AI scoring</CardTrend>
          </OverviewCard>
        </OverviewGrid>

        {hasVideo && (
          <VideoPlayerContainer>
            <video
              ref={playbackVideoRef}
              src={latestVideoUrl}
              controls
              onTimeUpdate={() => {
                if (playbackVideoRef.current) {
                  setCurrentTime(playbackVideoRef.current.currentTime);
                  setDuration(playbackVideoRef.current.duration);
                  setIsPlaying(!playbackVideoRef.current.paused);
                }
              }}
              style={{ width: "100%", borderRadius: "1rem", maxHeight: "200px", objectFit: "contain", background: "#0A0812" }}
            />
            <div style={{ display: "flex", gap: "12px", alignItems: "center", marginTop: "12px" }}>
              <button onClick={handlePlayPause} style={{ padding: "6px 16px", background: "linear-gradient(135deg, #E8DBC8, #D9C6B0)", border: "none", borderRadius: "2rem", fontSize: "0.8rem", fontWeight: 600, color: "#2E241F", cursor: "pointer" }}>
                {isPlaying ? "Pause" : "Play"}
              </button>
              <span style={{ fontSize: "0.8rem", color: "#8B765C" }}>{formatTime(currentTime)} / {formatTime(duration)}</span>
            </div>
          </VideoPlayerContainer>
        )}

        {/* ENHANCED MESSAGES SECTION - MUCH MORE VISIBLE */}
        {renderMessages()}
        
        {/* CLIP CARDS SECTION */}
        {renderClipCards()}

        <InputArea $hidden={hideInput}>
          <MessageInput onSend={handleSend} />
        </InputArea>

        {showClipDetails && selectedClip && (
          <ClipModal>
            <ModalHeader>
              <ModalTitle>Clip Details</ModalTitle>
              <CloseButton onClick={() => setShowClipDetails(false)}>✕</CloseButton>
            </ModalHeader>
            {(selectedClip.preview_base64 || selectedClip.imageUrlResolved) && (
              <img 
                src={selectedClip.preview_base64 || selectedClip.imageUrlResolved} 
                alt="clip" 
                style={{ width: "100%", borderRadius: "0.75rem", marginBottom: "12px" }} 
              />
            )}
            
            {selectedClip.classification && selectedClip.classification !== "Unclassified" && (
              <div style={{ marginBottom: "12px", padding: "8px 12px", background: "#FEF2F2", borderRadius: "0.5rem", borderLeft: "3px solid #D92D20" }}>
                <strong style={{ color: "#D92D20" }}>Classification:</strong>
                <div style={{ fontSize: "1rem", fontWeight: 600, marginTop: "4px", color: "#2E241F" }}>
                  {selectedClip.classification}
                </div>
              </div>
            )}
            
            {selectedClip.trackIds && selectedClip.trackIds.length > 0 && (
              <div style={{ marginBottom: "12px" }}>
                <strong>Track IDs:</strong>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px', marginTop: '6px' }}>
                  {selectedClip.trackIds.map(trackId => (
                    <span key={trackId} style={{
                      background: 'rgba(199, 168, 123, 0.2)',
                      padding: '4px 12px',
                      borderRadius: '20px',
                      fontSize: '12px',
                      fontFamily: 'monospace',
                    }}>
                      ID {trackId}
                    </span>
                  ))}
                </div>
              </div>
            )}
            
            {selectedClip.objectDetectionSummary?.classes && Object.keys(selectedClip.objectDetectionSummary.classes).length > 0 && (
              <div style={{ marginBottom: "12px" }}>
                <strong>Objects Detected:</strong>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px', marginTop: '6px' }}>
                  {Object.entries(selectedClip.objectDetectionSummary.classes).map(([className, count]) => (
                    <span key={className} style={{
                      background: '#F0EAE2',
                      padding: '4px 12px',
                      borderRadius: '20px',
                      fontSize: '12px',
                    }}>
                      {className}: {count}
                    </span>
                  ))}
                </div>
              </div>
            )}
            
            <div style={{ fontSize: "0.85rem", color: "#5E4B38", marginBottom: "8px" }}>
              <strong>Score:</strong> {Math.round((selectedClip.score || 0) * 100)}%
            </div>
            
            {selectedClip.caption && (
              <div style={{ fontSize: "0.8rem", color: "#8B765C", marginBottom: "8px" }}>
                <strong>Caption:</strong> {selectedClip.caption}
              </div>
            )}
            
            {selectedClip.description && (
              <div style={{ fontSize: "0.8rem", color: "#8B765C", marginBottom: "8px" }}>
                <strong>Description:</strong> {selectedClip.description}
              </div>
            )}
            
            <div style={{ fontSize: "0.75rem", color: "#A89B88" }}>
              Time: {formatTime(selectedClip.timestamp)}
            </div>
          </ClipModal>
        )}
      </ChatContent>

      <NotificationsPanel>
        <Notifications notifications={messages.filter(m => m.type === "clip")} />
      </NotificationsPanel>
    </ChatContainer>
  );
});

ChatWindow.displayName = 'ChatWindow';

export default ChatWindow;