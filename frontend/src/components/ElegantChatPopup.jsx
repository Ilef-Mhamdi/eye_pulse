// components/ElegantChatPopup.jsx
import React, { useState, useEffect, useRef, useCallback } from "react";
import styled, { keyframes, css } from "styled-components";

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL || "http://localhost:5000";

// ======================
// ANIMATIONS LUXUEUSES
// ======================
const breathe = keyframes`
  0%, 100% { opacity: 0.4; }
  50% { opacity: 0.8; }
`;

const messageAppear = keyframes`
  from {
    opacity: 0;
    transform: translateY(10px) scale(0.98);
  }
  to {
    opacity: 1;
    transform: translateY(0) scale(1);
  }
`;

const typingWave = keyframes`
  0%, 60%, 100% { transform: translateY(0); }
  30% { transform: translateY(-8px); }
`;

// ======================
// STYLED COMPONENTS
// ======================
const PopupContent = styled.div`
  display: flex;
  flex-direction: column;
  height: 100%;
  width: 100%;
  background: linear-gradient(145deg, #FFFFFF 0%, #FDFAF7 100%);
  position: relative;
  overflow: hidden;
  
  &::before {
    content: '';
    position: absolute;
    top: 0;
    left: 0;
    right: 0;
    height: 3px;
    background: linear-gradient(90deg, 
      transparent 0%, 
      #D4B896 20%, 
      #E8D5B7 50%, 
      #D4B896 80%, 
      transparent 100%);
    z-index: 1;
  }
`;

const LuxuriousHeader = styled.div`
  padding: 20px 24px 16px;
  background: linear-gradient(135deg, #FFFFFF 0%, #FEFCF9 100%);
  border-bottom: 1px solid rgba(212, 184, 150, 0.15);
  position: relative;
  flex-shrink: 0;
  
  &::after {
    content: '';
    position: absolute;
    bottom: -1px;
    left: 10%;
    width: 80%;
    height: 1px;
    background: linear-gradient(90deg, 
      transparent, 
      rgba(212, 184, 150, 0.3), 
      rgba(212, 184, 150, 0.5),
      rgba(212, 184, 150, 0.3), 
      transparent);
  }
`;

const HeaderTop = styled.div`
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 12px;
`;

const LogoArea = styled.div`
  display: flex;
  align-items: center;
  gap: 12px;
`;

const LogoIcon = styled.div`
  width: 36px;
  height: 36px;
  background: linear-gradient(135deg, #E8DBC8, #D4B896);
  border-radius: 12px;
  display: flex;
  align-items: center;
  justify-content: center;
  position: relative;
  
  &::before {
    content: '';
    position: absolute;
    inset: -1px;
    background: linear-gradient(135deg, #D4B896, #C7A87B);
    border-radius: 12px;
    z-index: -1;
    opacity: 0.5;
  }
  
  svg {
    width: 20px;
    height: 20px;
    stroke: #2E241F;
    stroke-width: 1.8;
  }
`;

const LogoText = styled.div`
  h3 {
    margin: 0;
    font-size: 1.1rem;
    font-weight: 600;
    color: #2E241F;
    letter-spacing: -0.3px;
    font-family: 'Playfair Display', serif;
  }
  
  p {
    margin: 2px 0 0;
    font-size: 0.65rem;
    color: #D4B896;
    letter-spacing: 1px;
    text-transform: uppercase;
    font-weight: 500;
  }
`;

const CloseButton = styled.button`
  width: 32px;
  height: 32px;
  border-radius: 50%;
  background: rgba(212, 184, 150, 0.08);
  border: 1px solid rgba(212, 184, 150, 0.15);
  cursor: pointer;
  color: #8B7355;
  font-size: 1.1rem;
  transition: all 0.3s ease;
  display: flex;
  align-items: center;
  justify-content: center;
  
  &:hover {
    background: rgba(212, 184, 150, 0.15);
    border-color: rgba(212, 184, 150, 0.3);
    color: #2E241F;
    transform: rotate(90deg);
  }
`;

const StatusBadge = styled.div`
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 6px 12px;
  background: rgba(212, 184, 150, 0.06);
  border-radius: 20px;
  width: fit-content;
  backdrop-filter: blur(10px);
  
  .pulse-dot {
    width: 6px;
    height: 6px;
    border-radius: 50%;
    background: ${props => props.$ok ? '#7DC98A' : '#E07A5F'};
    position: relative;
    
    &::before {
      content: '';
      position: absolute;
      inset: -3px;
      border-radius: 50%;
      background: ${props => props.$ok ? '#7DC98A' : '#E07A5F'};
      opacity: 0.4;
      animation: ${breathe} 2s ease-in-out infinite;
    }
  }
  
  .status-text {
    font-size: 0.7rem;
    font-weight: 500;
    color: ${props => props.$ok ? '#5A8A5E' : '#A05A3A'};
    letter-spacing: 0.3px;
  }
`;

const MessagesContainer = styled.div`
  flex: 1;
  overflow-y: auto;
  padding: 24px;
  display: flex;
  flex-direction: column;
  gap: 20px;
  background: linear-gradient(180deg, #FEFCF9 0%, #FDFAF7 100%);
  
  &::-webkit-scrollbar {
    width: 4px;
  }
  
  &::-webkit-scrollbar-track {
    background: rgba(212, 184, 150, 0.05);
    border-radius: 2px;
  }
  
  &::-webkit-scrollbar-thumb {
    background: rgba(212, 184, 150, 0.3);
    border-radius: 2px;
    
    &:hover {
      background: rgba(212, 184, 150, 0.5);
    }
  }
`;

const MessageWrapper = styled.div`
  display: flex;
  flex-direction: column;
  align-items: ${props => props.$isUser ? "flex-end" : "flex-start"};
  max-width: 85%;
  align-self: ${props => props.$isUser ? "flex-end" : "flex-start"};
  animation: ${messageAppear} 0.4s cubic-bezier(0.2, 0.9, 0.4, 1.1);
`;

const MessageBubble = styled.div`
  background: ${props => props.$isUser 
    ? "linear-gradient(135deg, #E8DBC8, #D9C6B0)" 
    : "#FFFFFF"};
  color: #2E241F;
  padding: 12px 18px;
  border-radius: ${props => props.$isUser 
    ? "20px 20px 4px 20px" 
    : "20px 20px 20px 4px"};
  font-size: 0.85rem;
  line-height: 1.5;
  font-weight: 400;
  letter-spacing: 0.2px;
  box-shadow: ${props => props.$isUser
    ? "0 4px 12px rgba(199, 168, 123, 0.12)"
    : "0 2px 8px rgba(0, 0, 0, 0.04)"};
  border: ${props => !props.$isUser ? "1px solid rgba(212, 184, 150, 0.15)" : "none"};
  position: relative;
  
  ${props => !props.$isUser && `
    &::before {
      content: '';
      position: absolute;
      left: -6px;
      top: 12px;
      width: 10px;
      height: 10px;
      background: #FFFFFF;
      border-left: 1px solid rgba(212, 184, 150, 0.15);
      border-bottom: 1px solid rgba(212, 184, 150, 0.15);
      transform: rotate(45deg);
      border-radius: 0 0 0 2px;
    }
  `}
`;

const MessageTime = styled.span`
  font-size: 0.6rem;
  color: #C0AE98;
  margin-top: 6px;
  margin-left: ${props => props.$isUser ? "0" : "12px"};
  margin-right: ${props => props.$isUser ? "12px" : "0"};
  font-weight: 400;
  letter-spacing: 0.3px;
`;

const TypingIndicator = styled.div`
  display: flex;
  align-items: center;
  gap: 12px;
  padding-left: 12px;
  animation: ${messageAppear} 0.3s ease;
  
  .typing-bubble {
    background: #FFFFFF;
    padding: 12px 20px;
    border-radius: 20px 20px 20px 4px;
    border: 1px solid rgba(212, 184, 150, 0.15);
    display: flex;
    gap: 6px;
    align-items: center;
    box-shadow: 0 2px 8px rgba(0, 0, 0, 0.04);
  }
  
  .dot {
    width: 6px;
    height: 6px;
    border-radius: 50%;
    background: #D4B896;
    display: inline-block;
    animation: ${typingWave} 1.2s ease-in-out infinite;
    
    &:nth-child(1) { animation-delay: 0s; }
    &:nth-child(2) { animation-delay: 0.15s; }
    &:nth-child(3) { animation-delay: 0.3s; }
  }
`;

const SuggestionsContainer = styled.div`
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  padding: 16px 24px;
  border-top: 1px solid rgba(212, 184, 150, 0.08);
  background: rgba(255, 255, 255, 0.95);
  backdrop-filter: blur(10px);
  flex-shrink: 0;
`;

const SuggestionButton = styled.button`
  background: rgba(212, 184, 150, 0.06);
  border: 1px solid rgba(212, 184, 150, 0.12);
  border-radius: 24px;
  padding: 6px 16px;
  font-size: 0.75rem;
  color: #7A6045;
  cursor: pointer;
  transition: all 0.3s cubic-bezier(0.2, 0.9, 0.4, 1.1);
  font-weight: 500;
  letter-spacing: 0.2px;
  
  &:hover {
    background: rgba(212, 184, 150, 0.12);
    border-color: rgba(212, 184, 150, 0.25);
    color: #2E241F;
    transform: translateY(-2px);
  }
`;

const InputContainer = styled.div`
  padding: 20px 24px;
  background: linear-gradient(135deg, #FFFFFF 0%, #FEFCF9 100%);
  border-top: 1px solid rgba(212, 184, 150, 0.08);
  position: relative;
  flex-shrink: 0;
  
  &::before {
    content: '';
    position: absolute;
    top: -1px;
    left: 10%;
    width: 80%;
    height: 1px;
    background: linear-gradient(90deg, 
      transparent, 
      rgba(212, 184, 150, 0.2), 
      rgba(212, 184, 150, 0.3),
      rgba(212, 184, 150, 0.2), 
      transparent);
  }
`;

const InputForm = styled.form`
  display: flex;
  gap: 12px;
  align-items: center;
`;

const Input = styled.input`
  flex: 1;
  padding: 12px 18px;
  border: 1.5px solid rgba(212, 184, 150, 0.15);
  border-radius: 32px;
  font-size: 0.85rem;
  outline: none;
  background: #FFFFFF;
  font-family: 'Inter', system-ui, sans-serif;
  transition: all 0.3s ease;
  color: #2E241F;
  font-weight: 400;
  
  &::placeholder {
    color: #C8B8A2;
    font-weight: 400;
    letter-spacing: 0.2px;
  }
  
  &:focus {
    border-color: #D4B896;
    box-shadow: 0 0 0 3px rgba(212, 184, 150, 0.08);
  }
`;

const SendButton = styled.button`
  width: 44px;
  height: 44px;
  border-radius: 50%;
  border: none;
  flex-shrink: 0;
  cursor: ${props => props.$disabled ? 'not-allowed' : 'pointer'};
  display: flex;
  align-items: center;
  justify-content: center;
  transition: all 0.3s cubic-bezier(0.2, 0.9, 0.4, 1.1);
  position: relative;
  overflow: hidden;

  ${props => props.$disabled ? css`
    background: #EDE7DC;
    svg { color: #C4B09A; }
  ` : css`
    background: linear-gradient(135deg, #E8DBC8, #D4B896);
    box-shadow: 0 4px 12px rgba(212, 184, 150, 0.3);
    svg { color: #2E241F; }

    &::before {
      content: '';
      position: absolute;
      inset: 0;
      background: linear-gradient(135deg, #D4B896, #C7A87B);
      opacity: 0;
      transition: opacity 0.3s ease;
    }

    &:hover::before {
      opacity: 0.15;
    }
    
    &:hover {
      transform: translateY(-2px) scale(1.05);
      box-shadow: 0 6px 20px rgba(212, 184, 150, 0.4);
    }
    
    &:active {
      transform: translateY(0) scale(1);
    }
  `}

  svg {
    width: 18px;
    height: 18px;
    position: relative;
    z-index: 1;
  }
`;

const ErrorMessage = styled.div`
  font-size: 0.7rem;
  color: #E07A5F;
  margin-top: 12px;
  text-align: center;
  padding: 8px 12px;
  background: rgba(224, 122, 95, 0.06);
  border-radius: 12px;
  letter-spacing: 0.3px;
`;

const FramesGrid = styled.div`
  margin-top: 12px;
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(130px, 1fr));
  gap: 10px;
`;

const FrameCard = styled.a`
  text-decoration: none;
  border-radius: 12px;
  overflow: hidden;
  border: 1px solid rgba(212, 184, 150, 0.15);
  background: #FFFFFF;
  transition: all 0.3s cubic-bezier(0.2, 0.9, 0.4, 1.1);
  display: block;
  position: relative;

  &:hover {
    border-color: #D4B896;
    box-shadow: 0 8px 20px rgba(0, 0, 0, 0.08);
    transform: translateY(-3px);
  }

  img {
    width: 100%;
    height: 80px;
    object-fit: cover;
    display: block;
  }
  
  .info {
    padding: 10px 12px;
    font-size: 0.7rem;
    color: #8B7055;
    line-height: 1.4;
    background: #FFFFFF;
  }
  
  .info strong {
    display: block;
    color: #2E241F;
    font-size: 0.75rem;
    margin-bottom: 4px;
    font-weight: 600;
  }
`;

// ======================
// HELPER FUNCTIONS (copiées de ChatWindow)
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
// MAIN COMPONENT
// ======================
const ElegantChatPopup = ({ videoContext = null, contextEvent = null, onClose = null }) => {
  const [messages, setMessages] = useState([
    { 
      role: "assistant", 
      content: "Bonjour. Je suis l'assistant analytique EyePulse. Posez-moi une question sur vos analyses vidéo ou sur un événement détecté.", 
      time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) 
    }
  ]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [runtime, setRuntime] = useState(null);
  const scrollableRef = useRef(null);

  // Fetch runtime status (comme ChatPage)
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

  // Auto-scroll
  useEffect(() => {
    if (scrollableRef.current) {
      scrollableRef.current.scrollTop = scrollableRef.current.scrollHeight;
    }
  }, [messages, loading]);

  const formatTime = () => {
    return new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  };

  // Fonction buildCtx exactement comme dans ChatPage
  const buildCtx = useCallback(() => {
    // Priorité à contextEvent (événement d'historique)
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
    
    // Sinon, utiliser videoContext (upload récent avec résultats d'analyse)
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
          text: clip.caption || clip.description || `Anomalie: ${clip.classification}`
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
    
    // Contexte vide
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
      
      console.log("Sending to backend with context:", ctx); // Debug
      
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
      if (!res.ok) throw new Error(data?.error || "Erreur LLM");
      
      const assistantMessage = {
        role: "assistant",
        content: data.response || "Réponse vide.",
        evidenceFrames: Array.isArray(data.evidence_frames) ? data.evidence_frames : [],
        fallback: !!data.fallback,
        usedMultimodal: !!data.used_multimodal,
        model: data.model || null,
        time: formatTime(),
      };
      setMessages(prev => [...prev, assistantMessage]);
    } catch (err) {
      const msg = err?.message || "Impossible de contacter le backend.";
      setError(msg);
      const errorMessage = { role: "assistant", content: `Erreur : ${msg}`, time: formatTime() };
      setMessages(prev => [...prev, errorMessage]);
    } finally {
      setLoading(false);
    }
  };

  const apiOk = runtime?.openrouterApiKeyConfigured;

  // Suggestions comme dans ChatPage
  const getSuggestions = () => {
    if (contextEvent || (videoContext && videoContext.analysisResults && videoContext.analysisResults.clips?.length > 0)) {
      return [
        "Pourquoi c'est anormal ?",
        "Quels objets sont détectés ?",
        "Décris l'évolution temporelle",
        "Indices visuels de cette scène ?"
      ];
    }
    return [
      "Analyser une anomalie récente",
      "Résumé des détections du jour",
      "Quelles zones sont surveillées ?",
      "Comment améliorer la détection ?"
    ];
  };

  const suggestions = getSuggestions();

  const handleClose = () => {
    if (onClose) {
      onClose();
    }
  };

  return (
    <PopupContent>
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
          <CloseButton onClick={handleClose}>✕</CloseButton>
        </HeaderTop>
        <StatusBadge $ok={apiOk}>
          <div className="pulse-dot" />
          <span className="status-text">
            {apiOk ? 'Connecté' : 'Mode hors ligne'}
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
                  // Normaliser l'URL de l'image
                  const frameUrl = frame.frameUrl || frame.image_url;
                  const normalizedUrl = frameUrl ? normalizePublicAssetUrl(frameUrl) : null;
                  return (
                    <FrameCard key={fi} href={normalizedUrl || "#"} target="_blank" rel="noreferrer">
                      {normalizedUrl && <img src={normalizedUrl} alt="" />}
                      <div className="info">
                        <strong>{frame.classification || "Détection"}</strong>
                        t={Number(frame.timestampSec || frame.timestamp || 0).toFixed(2)}s · 
                        {(Number(frame.score || 0) * 100).toFixed(0)}%
                      </div>
                    </FrameCard>
                  );
                })}
              </FramesGrid>
            )}
            
            <MessageTime $isUser={msg.role === "user"}>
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
      
      <SuggestionsContainer>
        {suggestions.map(s => (
          <SuggestionButton key={s} onClick={() => setInput(s)}>
            {s}
          </SuggestionButton>
        ))}
      </SuggestionsContainer>
      
      <InputContainer>
        <InputForm onSubmit={sendMessage}>
          <Input
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="Posez votre question..."
          />
          <SendButton 
            type="submit" 
            $disabled={loading || !input.trim()}
            disabled={loading || !input.trim()}
          >
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <line x1="22" y1="2" x2="11" y2="13"/>
              <polygon points="22 2 15 22 11 13 2 9 22 2"/>
            </svg>
          </SendButton>
        </InputForm>
        {error && (
          <ErrorMessage>
            ⚠ {error}
          </ErrorMessage>
        )}
      </InputContainer>
    </PopupContent>
  );
};

export default ElegantChatPopup;