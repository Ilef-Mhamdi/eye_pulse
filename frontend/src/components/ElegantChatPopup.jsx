// components/ElegantChatPopup.jsx
import React, { useState, useEffect, useRef, useCallback } from "react";
import styled, { keyframes, css } from "styled-components";
import { FiX, FiSend, FiClock, FiRefreshCw } from "react-icons/fi";

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL || "http://localhost:5000";

// ======================
// PREMIUM ANIMATIONS (compact)
// ======================
const fadeSlideUp = keyframes`
  from { opacity: 0; transform: translateY(8px); }
  to   { opacity: 1; transform: translateY(0); }
`;

const breathe = keyframes`
  0%, 100% { opacity: 0.4; transform: scale(1); }
  50%       { opacity: 0.8; transform: scale(1.2); }
`;

const typingWave = keyframes`
  0%, 60%, 100% { transform: translateY(0); }
  30%           { transform: translateY(-4px); }
`;

const rotateSuggestion = keyframes`
  from { opacity: 0; transform: translateY(4px); }
  to   { opacity: 1; transform: translateY(0); }
`;

// ======================
// COMPACT STYLED COMPONENTS
// ======================
const PopupContainer = styled.div`
  height: 100%;
  width: 100%;
  background: rgba(254, 252, 249, 0.96);
  backdrop-filter: blur(20px);
  border-radius: 24px;
  border: 1px solid rgba(199, 168, 123, 0.3);
  box-shadow: 0 20px 35px -15px rgba(46, 36, 31, 0.3), inset 0 1px 0 rgba(255, 255, 255, 0.6);
  overflow: hidden;
  display: flex;
  flex-direction: column;
  position: relative;

  &::before {
    content: '';
    position: absolute;
    top: -50%;
    left: -20%;
    width: 140%;
    height: 140%;
    background: radial-gradient(circle at 30% 20%, rgba(199,168,123,0.08), transparent 70%);
    pointer-events: none;
  }
`;

const LuxuriousHeader = styled.div`
  padding: 14px 20px 10px;
  background: linear-gradient(135deg, rgba(255,255,255,0.5) 0%, rgba(249,245,239,0.3) 100%);
  border-bottom: 1px solid rgba(199, 168, 123, 0.2);
  position: relative;
  z-index: 2;

  &::after {
    content: '';
    position: absolute;
    bottom: -1px;
    left: 10%;
    width: 80%;
    height: 1.5px;
    background: linear-gradient(90deg, transparent, #C7A87B, #E8DBC8, #C7A87B, transparent);
  }
`;

const HeaderTop = styled.div`
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 10px;
`;

const LogoArea = styled.div`
  display: flex;
  align-items: center;
  gap: 10px;
`;

const LogoIcon = styled.div`
  width: 34px;
  height: 34px;
  background: linear-gradient(135deg, #E8DBC8, #C7A87B);
  border-radius: 12px;
  display: flex;
  align-items: center;
  justify-content: center;
  box-shadow: 0 4px 10px rgba(199, 168, 123, 0.25);

  svg {
    width: 18px;
    height: 18px;
    stroke: #2E241F;
    stroke-width: 1.7;
  }
`;

const LogoText = styled.div`
  h3 {
    margin: 0;
    font-family: 'Playfair Display', serif;
    font-size: 1rem;
    font-weight: 600;
    color: #2E241F;
    letter-spacing: -0.2px;
  }
  p {
    margin: 1px 0 0;
    font-size: 0.55rem;
    letter-spacing: 2px;
    color: #C7A87B;
    text-transform: uppercase;
    font-weight: 500;
  }
`;

const CloseButton = styled.button`
  width: 28px;
  height: 28px;
  border-radius: 50%;
  background: rgba(199, 168, 123, 0.08);
  border: 1px solid rgba(199, 168, 123, 0.2);
  cursor: pointer;
  color: #8B6946;
  transition: all 0.25s ease;
  display: flex;
  align-items: center;
  justify-content: center;

  &:hover {
    background: rgba(199, 168, 123, 0.2);
    border-color: #C7A87B;
    color: #2E241F;
    transform: rotate(90deg);
  }
`;

const StatusBadge = styled.div`
  display: inline-flex;
  align-items: center;
  gap: 8px;
  padding: 4px 12px;
  background: rgba(46, 36, 31, 0.04);
  border-radius: 30px;
  border: 0.5px solid rgba(199, 168, 123, 0.25);
  backdrop-filter: blur(4px);

  .pulse-dot {
    width: 6px;
    height: 6px;
    border-radius: 50%;
    background: ${({ $ok }) => ($ok ? '#1E8449' : '#C0392B')};
    animation: ${breathe} 1.8s ease-in-out infinite;
  }

  .status-text {
    font-size: 0.65rem;
    font-weight: 500;
    letter-spacing: 0.5px;
    color: ${({ $ok }) => ($ok ? '#2E241F' : '#8B6946')};
  }
`;

const MessagesContainer = styled.div`
  flex: 1;
  overflow-y: auto;
  padding: 16px 20px;
  display: flex;
  flex-direction: column;
  gap: 14px;
  background: rgba(254, 252, 249, 0.3);
  scroll-behavior: smooth;

  &::-webkit-scrollbar {
    width: 3px;
  }
  &::-webkit-scrollbar-track {
    background: rgba(199, 168, 123, 0.08);
    border-radius: 3px;
  }
  &::-webkit-scrollbar-thumb {
    background: rgba(199, 168, 123, 0.5);
    border-radius: 3px;
  }
`;

const MessageWrapper = styled.div`
  display: flex;
  flex-direction: column;
  align-items: ${({ $isUser }) => ($isUser ? "flex-end" : "flex-start")};
  max-width: 88%;
  align-self: ${({ $isUser }) => ($isUser ? "flex-end" : "flex-start")};
  animation: ${fadeSlideUp} 0.3s ease;
`;

const MessageBubble = styled.div`
  background: ${({ $isUser }) =>
    $isUser
      ? "linear-gradient(135deg, #E8DBC8, #D4B896)"
      : "rgba(255, 255, 255, 0.95)"};
  color: #2E241F;
  padding: 8px 14px;
  border-radius: ${({ $isUser }) =>
    $isUser ? "18px 18px 4px 18px" : "18px 18px 18px 4px"};
  font-size: 0.8rem;
  line-height: 1.45;
  font-weight: 400;
  font-family: 'DM Sans', system-ui, sans-serif;
  box-shadow: ${({ $isUser }) =>
    $isUser
      ? "0 4px 10px rgba(199, 168, 123, 0.15)"
      : "0 1px 4px rgba(0, 0, 0, 0.04)"};
  border: ${({ $isUser }) =>
    $isUser ? "none" : "1px solid rgba(199, 168, 123, 0.2)"};
  position: relative;

  ${({ $isUser }) =>
    !$isUser &&
    `
    border-left: 2px solid #C7A87B;
    &::before {
      content: '';
      position: absolute;
      left: -6px;
      top: 12px;
      width: 8px;
      height: 8px;
      background: rgba(255,255,255,0.95);
      border-left: 1px solid rgba(199,168,123,0.2);
      border-bottom: 1px solid rgba(199,168,123,0.2);
      transform: rotate(45deg);
      border-radius: 0 0 0 2px;
    }
  `}
`;

const MessageTime = styled.div`
  font-size: 0.55rem;
  color: #9B8A74;
  margin-top: 4px;
  margin-left: ${({ $isUser }) => ($isUser ? "0" : "12px")};
  margin-right: ${({ $isUser }) => ($isUser ? "12px" : "0")};
  display: flex;
  align-items: center;
  gap: 4px;
  letter-spacing: 0.2px;

  svg {
    width: 9px;
    height: 9px;
  }
`;

const TypingIndicator = styled.div`
  display: flex;
  align-items: center;
  gap: 8px;
  padding-left: 8px;

  .typing-bubble {
    background: rgba(255, 255, 255, 0.95);
    backdrop-filter: blur(4px);
    padding: 8px 14px;
    border-radius: 18px 18px 18px 4px;
    border: 1px solid rgba(199, 168, 123, 0.2);
    display: flex;
    gap: 6px;
    align-items: center;
  }

  .dot {
    width: 5px;
    height: 5px;
    border-radius: 50%;
    background: #C7A87B;
    animation: ${typingWave} 1.2s ease-in-out infinite;

    &:nth-child(1) { animation-delay: 0s; }
    &:nth-child(2) { animation-delay: 0.15s; }
    &:nth-child(3) { animation-delay: 0.3s; }
  }
`;

const SuggestionBar = styled.div`
  display: flex;
  align-items: center;
  justify-content: space-between;
  background: rgba(255, 255, 255, 0.75);
  backdrop-filter: blur(8px);
  margin: 0 16px 12px 16px;
  padding: 6px 12px;
  border-radius: 40px;
  border: 1px solid rgba(199, 168, 123, 0.2);
  transition: all 0.2s ease;
`;

const SuggestionLabel = styled.span`
  font-size: 0.6rem;
  font-weight: 600;
  color: #8B6946;
  letter-spacing: 1px;
  text-transform: uppercase;
  margin-right: 8px;
`;

const RotatingSuggestion = styled.div`
  flex: 1;
  font-size: 0.75rem;
  color: #2E241F;
  font-weight: 500;
  cursor: pointer;
  display: flex;
  align-items: center;
  gap: 6px;
  animation: ${rotateSuggestion} 0.25s ease;
  white-space: nowrap;
  overflow-x: hidden;
  text-overflow: ellipsis;

  &:hover {
    color: #C7A87B;
  }
`;

const NextSuggestionButton = styled.button`
  background: transparent;
  border: none;
  display: flex;
  align-items: center;
  justify-content: center;
  cursor: pointer;
  color: #B8A992;
  padding: 4px;
  border-radius: 50%;
  transition: all 0.2s ease;

  &:hover {
    color: #C7A87B;
    background: rgba(199, 168, 123, 0.1);
    transform: rotate(90deg);
  }
`;

const InputContainer = styled.div`
  padding: 12px 20px 16px;
  background: rgba(254, 252, 249, 0.7);
  backdrop-filter: blur(12px);
  border-top: 1px solid rgba(199, 168, 123, 0.12);
  position: relative;
  z-index: 2;
`;

const InputForm = styled.form`
  display: flex;
  gap: 8px;
  align-items: center;
`;

const Input = styled.input`
  flex: 1;
  padding: 8px 14px;
  border: 1.5px solid rgba(199, 168, 123, 0.25);
  border-radius: 40px;
  font-size: 0.8rem;
  outline: none;
  background: #FFFFFF;
  font-family: 'DM Sans', sans-serif;
  transition: all 0.2s ease;
  color: #2E241F;

  &::placeholder {
    color: #B8A992;
    font-size: 0.75rem;
  }

  &:focus {
    border-color: #C7A87B;
    box-shadow: 0 0 0 2px rgba(199, 168, 123, 0.1);
  }
`;

const SendButton = styled.button`
  width: 36px;
  height: 36px;
  border-radius: 50%;
  border: none;
  flex-shrink: 0;
  cursor: ${({ $disabled }) => ($disabled ? 'not-allowed' : 'pointer')};
  display: flex;
  align-items: center;
  justify-content: center;
  transition: all 0.25s ease;
  position: relative;
  overflow: hidden;

  ${({ $disabled }) =>
    $disabled
      ? css`
          background: #EDE7DC;
          svg { color: #C4B09A; }
        `
      : css`
          background: linear-gradient(135deg, #E8DBC8, #C7A87B);
          box-shadow: 0 4px 10px rgba(199, 168, 123, 0.25);
          svg { color: #2E241F; }

          &::before {
            content: '';
            position: absolute;
            inset: 0;
            background: linear-gradient(135deg, #C7A87B, #B89A6E);
            opacity: 0;
            transition: opacity 0.2s ease;
          }

          &:hover::before {
            opacity: 0.2;
          }
          &:hover {
            transform: translateY(-1px) scale(1.02);
          }
          &:active {
            transform: translateY(1px);
          }
        `}

  svg {
    width: 14px;
    height: 14px;
    position: relative;
    z-index: 1;
  }
`;

const ErrorMessage = styled.div`
  font-size: 0.65rem;
  color: #C0392B;
  margin-top: 8px;
  text-align: center;
  padding: 6px 10px;
  background: rgba(192, 57, 43, 0.05);
  border-radius: 30px;
`;

const FramesGrid = styled.div`
  margin-top: 8px;
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(110px, 1fr));
  gap: 8px;
`;

const FrameCard = styled.a`
  text-decoration: none;
  border-radius: 12px;
  overflow: hidden;
  background: #FFFFFF;
  border: 1px solid rgba(199, 168, 123, 0.2);
  transition: all 0.2s ease;
  display: block;
  box-shadow: 0 1px 4px rgba(0, 0, 0, 0.02);

  &:hover {
    border-color: #C7A87B;
    transform: translateY(-2px);
    box-shadow: 0 6px 14px -8px rgba(46, 36, 31, 0.15);
  }

  img {
    width: 100%;
    height: 70px;
    object-fit: cover;
    background: #F2EBE0;
  }

  .info {
    padding: 6px 8px;
    font-size: 0.6rem;
    color: #5E4B38;
    line-height: 1.3;
    background: #FFFFFF;
    border-top: 1px solid rgba(199, 168, 123, 0.1);
  }

  .info strong {
    display: block;
    color: #2E241F;
    font-size: 0.65rem;
    margin-bottom: 2px;
    font-weight: 600;
  }
`;

// ======================
// HELPERS (unchanged)
// ======================
const toNumber = (value, fallback = 0) => {
  const n = Number(value);
  return Number.isFinite(n) ? n : fallback;
};

const normalizePublicAssetUrl = (pathOrUrl) => {
  if (!pathOrUrl || typeof pathOrUrl !== "string") return null;
  const value = pathOrUrl.trim();
  if (!value) return null;
  if (value.startsWith("http://") || value.startsWith("https://") || value.startsWith("data:image/")) {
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

// ======================
// MAIN COMPONENT (same logic, compact UI)
// ======================
const ElegantChatPopup = ({ videoContext = null, contextEvent = null, onClose = null }) => {
  const [messages, setMessages] = useState([
    {
      role: "assistant",
      content: "Hello. I am the EyePulse analytical assistant. Ask me anything about your video analysis or detected events.",
      time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
    }
  ]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [runtime, setRuntime] = useState(null);
  const scrollableRef = useRef(null);

  // Rotating suggestions (compact list)
  const suggestionList = [
    "Why is this abnormal?",
    "What objects are detected?",
    "Describe temporal evolution",
    "Visual cues in this scene?",
    "Summarize recent anomalies",
    "Which zones are monitored?"
  ];
  const [currentSuggestionIndex, setCurrentSuggestionIndex] = useState(0);
  const suggestionIntervalRef = useRef(null);

  const rotateSuggestion = useCallback(() => {
    setCurrentSuggestionIndex((prev) => (prev + 1) % suggestionList.length);
  }, [suggestionList.length]);

  useEffect(() => {
    suggestionIntervalRef.current = setInterval(rotateSuggestion, 6000);
    return () => clearInterval(suggestionIntervalRef.current);
  }, [rotateSuggestion]);

  const handleNextSuggestion = () => {
    rotateSuggestion();
    clearInterval(suggestionIntervalRef.current);
    suggestionIntervalRef.current = setInterval(rotateSuggestion, 6000);
  };

  const setSuggestionToInput = () => {
    setInput(suggestionList[currentSuggestionIndex]);
  };

  // Fetch runtime status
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

  const formatTime = () => new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });

  const buildCtx = useCallback(() => {
    // ... identical to previous version, no changes needed
    if (contextEvent && typeof contextEvent === "object") {
      const clipId = contextEvent.clipId || null;
      const score = toNumber(contextEvent.score);
      const ts = toNumber(contextEvent.clipTimestampSec);
      const fc = Array.isArray(contextEvent.frameCaptions)
        ? contextEvent.frameCaptions.map(f => ({
            clipId,
            timestamp: toNumber(f?.timestampSec, ts),
            score,
            text: f?.caption || ""
          }))
        : [];
      const dp = [];
      if (contextEvent.caption) dp.push(`Caption: ${contextEvent.caption}`);
      if (contextEvent.description) dp.push(`Description: ${contextEvent.description}`);

      const top = {
        id: contextEvent.videoClipId || contextEvent.clipId || "clip",
        videoName: contextEvent.videoName || null,
        score,
        classification: contextEvent.classification || contextEvent.eventName || "Unknown",
        timestamp: ts,
        start_frame: contextEvent.startFrame ?? 0,
        end_frame: contextEvent.endFrame ?? 0,
        caption: contextEvent.caption || null,
        description: contextEvent.description || null,
        object_detection_summary: contextEvent.objectDetectionSummary || {},
        temporal_context: contextEvent.temporalContext || null,
      };

      return {
        lastVideo: {
          type: "historique",
          id: contextEvent.videoClipId || clipId || "historique",
          filename: contextEvent.videoName || null,
          videoUrl: null
        },
        selectedClip: { ...top },
        topAnomalies: [top],
        frameDescriptions: [
          ...(dp.length ? [{ clipId: contextEvent.videoClipId || clipId || "clip", timestamp: ts, score, text: dp.join(" | ") }] : []),
          ...fc.filter(i => i.text),
        ],
        allDetectedClips: [top],
        videoMetadata: {
          fps: toNumber(contextEvent.fps),
          total_frames: toNumber(contextEvent.videoTotalFrames),
          duration: toNumber(contextEvent.videoDurationSec),
          width: 0,
          height: 0
        },
        backendRuntime: runtime ? {
          openrouterApiKeyConfigured: !!runtime.openrouterApiKeyConfigured,
          captionProvider: runtime.captionProvider || null,
          captionModel: runtime.captionModel || null,
          routes: runtime.routes || {},
        } : undefined,
      };
    }

    if (videoContext && videoContext.analysisResults && videoContext.analysisResults.clips) {
      const clips = videoContext.analysisResults.clips;
      const topClips = clips.sort((a, b) => b.score - a.score).slice(0, 4);

      return {
        lastVideo: {
          type: "upload",
          id: videoContext.id || Date.now().toString(),
          filename: videoContext.filename || "uploaded_video.mp4",
          videoUrl: videoContext.videoUrl || null,
        },
        selectedClip: topClips[0] || null,
        topAnomalies: topClips,
        frameDescriptions: topClips.map(clip => ({
          clipId: clip.id,
          timestamp: clip.timestamp || 0,
          score: clip.score || 0,
          text: clip.caption || clip.description || `Anomaly: ${clip.classification}`
        })),
        allDetectedClips: topClips,
        videoMetadata: {
          fps: 30,
          duration: videoContext.duration || 0,
          width: 0,
          height: 0
        },
        backendRuntime: runtime ? {
          openrouterApiKeyConfigured: !!runtime.openrouterApiKeyConfigured,
          captionProvider: runtime.captionProvider || null,
          captionModel: runtime.captionModel || null,
          routes: runtime.routes || {},
        } : undefined,
      };
    }

    return {
      backendRuntime: runtime ? {
        openrouterApiKeyConfigured: !!runtime.openrouterApiKeyConfigured,
        captionProvider: runtime.captionProvider || null,
        captionModel: runtime.captionModel || null,
        routes: runtime.routes || {},
      } : undefined,
    };
  }, [contextEvent, videoContext, runtime]);

  const sendMessage = async (e) => {
    e.preventDefault();
    const prompt = input.trim();
    if (!prompt || loading) return;

    const userMessage = { role: "user", content: prompt, time: formatTime() };
    setMessages(prev => [...prev, userMessage]);
    setInput("");
    setLoading(true);
    setError("");

    try {
      const history = messages.map(m => ({ role: m.role, content: m.content }));
      const ctx = buildCtx();

      const res = await fetch(`${BACKEND_URL}/chat_llm`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          message: prompt,
          history,
          context: ctx,
          videoName: contextEvent?.videoName || videoContext?.filename || undefined
        }),
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data?.error || "LLM error");

      const assistantMessage = {
        role: "assistant",
        content: data.response || "Empty response.",
        evidenceFrames: Array.isArray(data.evidence_frames) ? data.evidence_frames : [],
        fallback: !!data.fallback,
        usedMultimodal: !!data.used_multimodal,
        model: data.model || null,
        time: formatTime(),
      };
      setMessages(prev => [...prev, assistantMessage]);
    } catch (err) {
      const msg = err?.message || "Unable to reach the backend.";
      setError(msg);
      const errorMessage = { role: "assistant", content: `Error: ${msg}`, time: formatTime() };
      setMessages(prev => [...prev, errorMessage]);
    } finally {
      setLoading(false);
    }
  };

  const apiOk = runtime?.openrouterApiKeyConfigured;

  return (
    <PopupContainer>
      <LuxuriousHeader>
        <HeaderTop>
          <LogoArea>
            <LogoIcon>
              <svg viewBox="0 0 24 24" fill="none">
                <path d="M21 15C21 15.5304 20.7893 16.0391 20.4142 16.4142C20.0391 16.7893 19.5304 17 19 17H7L3 21V5C3 4.46957 3.21071 3.96086 3.58579 3.58579C3.96086 3.21071 4.46957 3 5 3H19C19.5304 3 20.0391 3.21071 20.4142 3.58579C20.7893 3.96086 21 4.46957 21 5V15Z" stroke="#2E241F" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
                <path d="M8 8H16M8 12H12" stroke="#2E241F" strokeWidth="1.5" strokeLinecap="round"/>
              </svg>
            </LogoIcon>
            <LogoText>
              <h3>EyePulse AI</h3>
              <p>VISION INTELLIGENCE</p>
            </LogoText>
          </LogoArea>
          <CloseButton onClick={onClose}>
            <FiX size={14} />
          </CloseButton>
        </HeaderTop>
        <StatusBadge $ok={apiOk}>
          <div className="pulse-dot" />
          <span className="status-text">
            {apiOk ? 'Connected' : 'Offline mode'}
          </span>
        </StatusBadge>
      </LuxuriousHeader>

      <MessagesContainer ref={scrollableRef}>
        {messages.map((msg, idx) => (
          <MessageWrapper key={idx} $isUser={msg.role === "user"}>
            <MessageBubble $isUser={msg.role === "user"}>
              {msg.content}
            </MessageBubble>

            {Array.isArray(msg.evidenceFrames) && msg.evidenceFrames.length > 0 && (
              <FramesGrid>
                {msg.evidenceFrames.map((frame, fi) => {
                  const frameUrl = frame.frameUrl || frame.image_url;
                  const normalizedUrl = frameUrl ? normalizePublicAssetUrl(frameUrl) : null;
                  return (
                    <FrameCard key={fi} href={normalizedUrl || "#"} target="_blank" rel="noreferrer">
                      {normalizedUrl && <img src={normalizedUrl} alt="" />}
                      <div className="info">
                        <strong>{frame.classification || "Detection"}</strong>
                        t={Number(frame.timestampSec || frame.timestamp || 0).toFixed(2)}s · 
                        {(Number(frame.score || 0) * 100).toFixed(0)}%
                      </div>
                    </FrameCard>
                  );
                })}
              </FramesGrid>
            )}

            <MessageTime $isUser={msg.role === "user"}>
              <FiClock />
              {msg.time}
              {msg.model && ` · ${msg.model}`}
              {msg.fallback ? " · fallback" : ""}
              {msg.usedMultimodal ? " · multimodal" : ""}
            </MessageTime>
          </MessageWrapper>
        ))}

        {loading && (
          <TypingIndicator>
            <div className="typing-bubble">
              <div className="dot" />
              <div className="dot" />
              <div className="dot" />
            </div>
          </TypingIndicator>
        )}
      </MessagesContainer>

      <SuggestionBar>
        <SuggestionLabel>SUGGESTION</SuggestionLabel>
        <RotatingSuggestion onClick={setSuggestionToInput}>
          {suggestionList[currentSuggestionIndex]}
        </RotatingSuggestion>
        <NextSuggestionButton onClick={handleNextSuggestion} title="Next suggestion">
          <FiRefreshCw size={12} />
        </NextSuggestionButton>
      </SuggestionBar>

      <InputContainer>
        <InputForm onSubmit={sendMessage}>
          <Input
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="Ask your question..."
          />
          <SendButton
            type="submit"
            $disabled={loading || !input.trim()}
            disabled={loading || !input.trim()}
          >
            <FiSend />
          </SendButton>
        </InputForm>
        {error && <ErrorMessage>⚠ {error}</ErrorMessage>}
      </InputContainer>
    </PopupContainer>
  );
};

export default ElegantChatPopup;