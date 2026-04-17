import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  FiSearch,
  FiX,
  FiChevronLeft,
  FiChevronRight,
  FiAlertTriangle,
  FiClock,
  FiVideo,
  FiChevronDown,
  FiChevronUp,
  FiInfo,
  FiSettings,
  FiCopy,
  FiTrash2,
  FiFilter
} from 'react-icons/fi';
import { useNavigate } from 'react-router-dom';
import { jwtDecode } from 'jwt-decode';
import useAuthAxios from '../utils/axiostoken';
import styled, { keyframes } from 'styled-components';

// ======================
// ANIMATIONS
// ======================
const fadeIn = keyframes`
  from { opacity: 0; transform: translateY(10px); }
  to { opacity: 1; transform: translateY(0); }
`;

const slideIn = keyframes`
  from { opacity: 0; transform: translateX(-10px); }
  to { opacity: 1; transform: translateX(0); }
`;

const shimmer = keyframes`
  0% { background-position: -200% center; }
  100% { background-position: 200% center; }
`;

// ======================
// STYLED COMPONENTS - Beige & White Theme
// ======================
const SidebarContainer = styled(motion.div)`
  height: 100vh;
  background: linear-gradient(135deg, #FEFCF9 0%, #FAF7F2 100%);
  border-right: 1px solid rgba(217, 198, 176, 0.3);
  display: flex;
  flex-direction: column;
  padding: 24px 16px;
  overflow: hidden;
  box-sizing: border-box;
  position: relative;
  box-shadow: 2px 0 12px rgba(0, 0, 0, 0.02);
`;

const FilterSection = styled.div`
  background: #FFFFFF;
  border-radius: 1rem;
  padding: 16px;
  margin-bottom: 20px;
  border: 1px solid rgba(217, 198, 176, 0.25);
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.02);
  transition: all 0.3s ease;
  
  &:hover {
    border-color: rgba(199, 168, 123, 0.4);
    box-shadow: 0 4px 12px rgba(0, 0, 0, 0.04);
  }
`;

const FilterHeader = styled.div`
  display: flex;
  align-items: center;
  gap: 8px;
  margin-bottom: 16px;
  padding-bottom: 12px;
  border-bottom: 1px solid rgba(217, 198, 176, 0.2);
  
  svg {
    color: #C7A87B;
    stroke-width: 1.5;
  }
  
  span {
    font-size: 0.75rem;
    font-weight: 600;
    text-transform: uppercase;
    letter-spacing: 1px;
    background: linear-gradient(135deg, #5E4B38 0%, #8B765C 100%);
    -webkit-background-clip: text;
    background-clip: text;
    color: transparent;
  }
`;

const FilterGroup = styled.div`
  display: flex;
  flex-direction: column;
  gap: 8px;
  margin-bottom: 16px;
  
  &:last-child {
    margin-bottom: 0;
  }
`;

const FilterLabel = styled.label`
  font-size: 0.7rem;
  font-weight: 600;
  color: #A89B88;
  text-transform: uppercase;
  letter-spacing: 0.8px;
  display: flex;
  align-items: center;
  gap: 6px;
  
  &::before {
    content: '';
    width: 12px;
    height: 1px;
    background: linear-gradient(90deg, #C7A87B, #E8DBC8);
  }
`;

const StyledSelect = styled.select`
  padding: 10px 12px;
  border-radius: 0.75rem;
  border: 1.5px solid #F0EAE2;
  background: #FFFFFF;
  font-size: 0.85rem;
  font-weight: 500;
  color: #2E241F;
  cursor: pointer;
  transition: all 0.2s ease;
  font-family: 'Inter', sans-serif;
  outline: none;
  
  &:focus {
    border-color: #C7A87B;
    box-shadow: 0 0 0 3px rgba(199, 168, 123, 0.1);
  }
  
  &:hover {
    border-color: #D9C6B0;
  }
`;

const ScoreSliderWrapper = styled.div`
  display: flex;
  flex-direction: column;
  gap: 8px;
`;

const ScoreHeader = styled.div`
  display: flex;
  justify-content: space-between;
  align-items: center;
  font-size: 0.7rem;
  font-weight: 600;
  color: #A89B88;
  text-transform: uppercase;
  letter-spacing: 0.8px;
`;

const ScoreValue = styled.span`
  color: #C7A87B;
  font-weight: 700;
  font-size: 0.8rem;
  background: rgba(199, 168, 123, 0.1);
  padding: 2px 10px;
  border-radius: 20px;
`;

const StyledSlider = styled.input`
  width: 100%;
  height: 4px;
  -webkit-appearance: none;
  background: linear-gradient(90deg, #F0EAE2 0%, #E8DBC8 ${props => props.value * 100}%, #F0EAE2 ${props => props.value * 100}%);
  border-radius: 2px;
  outline: none;
  
  &::-webkit-slider-thumb {
    -webkit-appearance: none;
    width: 16px;
    height: 16px;
    border-radius: 50%;
    background: #C7A87B;
    cursor: pointer;
    border: 2px solid #FFFFFF;
    box-shadow: 0 2px 6px rgba(0, 0, 0, 0.1);
    transition: transform 0.2s ease;
  }
  
  &::-webkit-slider-thumb:hover {
    transform: scale(1.2);
  }
`;

const EventCard = styled(motion.div)`
  background: #FFFFFF;
  border-radius: 0.75rem;
  padding: 12px;
  cursor: pointer;
  box-shadow: 0 1px 3px rgba(0, 0, 0, 0.03);
  border-left: 3px solid ${props => props.severityColor};
  transition: all 0.3s ease;
  margin-bottom: 8px;
  
  &:hover {
    transform: translateX(2px);
    box-shadow: 0 4px 12px rgba(0, 0, 0, 0.06);
    border-color: ${props => props.severityColor};
  }
`;

const EventTitle = styled.div`
  display: flex;
  align-items: center;
  gap: 8px;
  margin-bottom: 8px;
`;

const EventName = styled.div`
  font-weight: 600;
  flex: 1;
  color: #2E241F;
  font-size: 0.85rem;
  line-height: 1.3;
`;

const Badge = styled.span`
  font-size: 0.65rem;
  padding: 3px 8px;
  border-radius: 20px;
  background: ${props => {
    switch(props.status) {
      case 'true_positive': return '#ECFDF5';
      case 'false_positive': return '#FEF2F2';
      default: return '#F3F4F6';
    }
  }};
  color: ${props => {
    switch(props.status) {
      case 'true_positive': return '#067647';
      case 'false_positive': return '#D92D20';
      default: return '#6B7280';
    }
  }};
  font-weight: 500;
  white-space: nowrap;
`;

const ScoreIndicator = styled.div`
  display: flex;
  align-items: center;
  gap: 6px;
  font-size: 0.7rem;
  color: #9B8A74;
`;

const Dot = styled.span`
  width: 6px;
  height: 6px;
  border-radius: 50%;
  background-color: ${props => props.color};
`;

const ExpandableContent = styled(motion.div)`
  overflow: hidden;
  background: #FEFCF9;
  border-left: 3px solid ${props => props.severityColor};
  padding: 0 12px;
`;

const ExpandableInner = styled.div`
  padding: 12px;
  font-size: 0.8rem;
  color: #5E4B38;
  line-height: 1.5;
  border-top: 1px solid rgba(217, 198, 176, 0.2);
`;

const StatusSelect = styled.select`
  border: 1px solid rgba(199, 168, 123, 0.3);
  background: #FFFFFF;
  border-radius: 0.5rem;
  padding: 6px 10px;
  font-size: 0.75rem;
  color: #2E241F;
  cursor: pointer;
  outline: none;
  
  &:focus {
    border-color: #C7A87B;
  }
`;

const CopyButton = styled.button`
  display: inline-flex;
  align-items: center;
  gap: 6px;
  border: 1px solid rgba(199, 168, 123, 0.3);
  background: #FFFFFF;
  border-radius: 0.5rem;
  padding: 6px 10px;
  cursor: pointer;
  font-size: 0.75rem;
  color: #8B765C;
  transition: all 0.2s ease;
  
  &:hover {
    background: rgba(199, 168, 123, 0.05);
    border-color: #C7A87B;
    color: #C7A87B;
  }
`;

const EmptyState = styled.div`
  text-align: center;
  padding: 40px 20px;
  background: linear-gradient(135deg, #FEFCF9 0%, #FFFFFF 100%);
  border-radius: 1rem;
  margin: 10px;
  border: 1px solid rgba(199, 168, 123, 0.15);
`;

const EmptyIcon = styled.div`
  font-size: 2rem;
  margin-bottom: 12px;
  color: #E8DBC8;
`;

const EmptyTitle = styled.p`
  font-size: 0.85rem;
  font-weight: 500;
  color: #5E4B38;
  margin-bottom: 6px;
`;

const EmptySubtitle = styled.p`
  font-size: 0.7rem;
  color: #A89B88;
`;

// ======================
// ERROR STYLES - WARM BROWN THEME
// ======================
const ErrorContainer = styled.div`
  text-align: center;
  padding: 32px 20px;
  background: linear-gradient(135deg, #FDF8F2 0%, #FBF5EC 100%);
  border-radius: 1rem;
  margin: 16px 10px;
  border: 1px solid rgba(199, 168, 123, 0.25);
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.02);
`;

const ErrorIcon = styled.div`
  font-size: 2.5rem;
  margin-bottom: 12px;
  color: #C7A87B;
  opacity: 0.8;
`;

const ErrorMessage = styled.p`
  font-size: 0.85rem;
  color: #8B6946;
  margin-bottom: 16px;
  font-weight: 500;
  line-height: 1.4;
`;

const ErrorHint = styled.p`
  font-size: 0.7rem;
  color: #B8A992;
  margin-bottom: 20px;
`;


const RetryButton = styled.button`
  padding: 8px 24px;
  background: linear-gradient(135deg, #E8DBC8 0%, #D9C6B0 100%);
  border: none;
  border-radius: 2rem;
  font-size: 0.8rem;
  font-weight: 600;
  color: #2E241F;
  cursor: pointer;
  transition: all 0.3s ease;
  box-shadow: 0 2px 6px rgba(0, 0, 0, 0.05);
  
  &:hover {
    transform: translateY(-2px);
    box-shadow: 0 4px 12px rgba(199, 168, 123, 0.25);
    background: linear-gradient(135deg, #F0E2D2 0%, #E8DBC8 100%);
  }
  
  &:active {
    transform: translateY(0);
  }
`;

const LoadingContainer = styled.div`
  text-align: center;
  padding: 40px 20px;
  color: #A89B88;
`;

const LoadingSpinner = styled.div`
  width: 32px;
  height: 32px;
  border: 2px solid #F0EAE2;
  border-top-color: #C7A87B;
  border-radius: 50%;
  animation: spin 0.8s linear infinite;
  margin: 0 auto 12px;
  
  @keyframes spin {
    to { transform: rotate(360deg); }
  }
`;

const VideoGroup = styled.div`
  margin-bottom: 16px;
`;

const VideoGroupTitle = styled.div`
  font-size: 0.7rem;
  font-weight: 600;
  color: #C7A87B;
  background: rgba(199, 168, 123, 0.08);
  border-radius: 0.5rem;
  padding: 6px 10px;
  margin-bottom: 8px;
  text-transform: uppercase;
  letter-spacing: 0.5px;
`;

const CLIP_REVIEW_STORAGE_KEY = 'anomalens_clip_review_v1';

const readReviewMap = () => {
  try {
    const raw = window.localStorage.getItem(CLIP_REVIEW_STORAGE_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === 'object' ? parsed : {};
  } catch {
    return {};
  }
};

const writeReviewMap = (value) => {
  try {
    window.localStorage.setItem(CLIP_REVIEW_STORAGE_KEY, JSON.stringify(value || {}));
  } catch {
    // ignore
  }
};

const reviewKeyForEvent = (event) =>
  String(event?.videoClipId || event?.clipId || event?._id || 'event');

const Sidebar = ({ onSelectEvent }) => {
  const [searchTerm, setSearchTerm] = useState('');
  const [isSearchActive, setIsSearchActive] = useState(false);
  const [isCollapsed, setIsCollapsed] = useState(false);
  const [events, setEvents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [expandedEventId, setExpandedEventId] = useState(null);
  const [userRole, setUserRole] = useState(null);
  const [copiedEventId, setCopiedEventId] = useState(null);
  const [isClearing, setIsClearing] = useState(false);
  const [statusFilter, setStatusFilter] = useState('all');
  const [objectFilter, setObjectFilter] = useState('all');
  const [scoreThreshold, setScoreThreshold] = useState(0);
  const [reviewStatusMap, setReviewStatusMap] = useState(() => readReviewMap());
  const navigate = useNavigate();
  const axiosInstance = useAuthAxios();

  const fetchData = async () => {
    try {
      const eventsRes = await axiosInstance.get('/api/historique');
      const sortedEvents = eventsRes.data.sort((a, b) =>
        new Date(b.timestamp) - new Date(a.timestamp)
      );
      setEvents(sortedEvents);

      try {
        const token = localStorage.getItem("authToken");
        const decoded = jwtDecode(token);
        setUserRole(decoded.role);
      } catch (roleErr) {
        console.error('Error fetching role:', roleErr);
        setUserRole(null);
      }

      setLoading(false);
    } catch (err) {
      console.error('Failed to fetch data:', err);
      setError('Failed to load data. Please try again later.');
      setLoading(false);
    }
  };
  
  useEffect(() => {
    fetchData();
  }, []);

  useEffect(() => {
    const onFocus = () => setReviewStatusMap(readReviewMap());
    window.addEventListener('focus', onFocus);
    return () => window.removeEventListener('focus', onFocus);
  }, []);

  const highlightMatches = (text) => {
    if (!searchTerm) return text;
    const regex = new RegExp(`(${searchTerm})`, 'gi');
    return text.split(regex).map((part, i) => 
      regex.test(part) ? <strong key={i} style={{ color: '#C7A87B' }}>{part}</strong> : part
    );
  };

  const filteredEvents = events.filter(event => {
    if (!searchTerm) return true;
    const searchLower = searchTerm.toLowerCase();
    return (
      event.eventName.toLowerCase().includes(searchLower) ||
      event.videoName.toLowerCase().includes(searchLower) ||
      (event.description && event.description.toLowerCase().includes(searchLower)) ||
      (event.caption && event.caption.toLowerCase().includes(searchLower))
    );
  }).filter((event) => {
    const score = Number(event?.score || 0);
    if (Number.isFinite(score) && score < scoreThreshold) return false;

    const currentStatus = reviewStatusMap[reviewKeyForEvent(event)] || 'en_revue';
    if (statusFilter !== 'all' && currentStatus !== statusFilter) return false;

    if (objectFilter !== 'all') {
      const classes = event?.objectDetectionSummary?.classes || event?.object_detection_summary?.classes || {};
      if (!Object.prototype.hasOwnProperty.call(classes, objectFilter)) return false;
    }
    return true;
  });

  const objectFilterOptions = Array.from(new Set(
    events.flatMap((event) => Object.keys(event?.objectDetectionSummary?.classes || event?.object_detection_summary?.classes || {}))
  )).sort((a, b) => a.localeCompare(b));

  const groupedEvents = filteredEvents.reduce((acc, event) => {
    const key = event.videoName || 'Unknown video';
    if (!acc[key]) acc[key] = [];
    acc[key].push(event);
    return acc;
  }, {});

  const handleEventClick = (eventId) => {
    setExpandedEventId(expandedEventId === eventId ? null : eventId);
    const selectedEvent = events.find(e => e._id === eventId);
    if (onSelectEvent) onSelectEvent(selectedEvent);
  };

  const handleSearchChange = (e) => setSearchTerm(e.target.value);
  
  const toggleSearch = () => {
    if (isCollapsed) {
      setIsCollapsed(false);
      setTimeout(() => setIsSearchActive(true), 300);
    } else {
      setIsSearchActive(!isSearchActive);
      if (isSearchActive) setSearchTerm('');
    }
  };

  const toggleSidebar = () => setIsCollapsed(!isCollapsed);
  const handleAdminSettings = () => navigate('/admin');

  const formatTimestamp = (timestamp) => new Date(timestamp).toLocaleString();

  const formatClipTime = (sec) => {
    if (typeof sec !== 'number' || Number.isNaN(sec)) return 'n/a';
    const mins = Math.floor(sec / 60);
    const secs = sec - mins * 60;
    return `${String(mins).padStart(2, '0')}:${secs.toFixed(2).padStart(5, '0')}`;
  };

  const buildPromptForEvent = (event) => {
    const frameCaptions = Array.isArray(event.frameCaptions) ? event.frameCaptions.slice(0, 4) : [];
    const frameUrls = Array.isArray(event.frameUrls) ? event.frameUrls.slice(0, 3) : [];
    const captionLines = frameCaptions.map(
      (fc) => `- t=${Number(fc?.timestampSec || 0).toFixed(2)}s | caption=${fc?.caption || 'n/a'}`
    );
    const frameUrlLines = frameUrls.map((u) => `- ${u}`);

    return [
      `videoName: ${event.videoName || 'n/a'}`,
      `eventName: ${event.eventName || 'n/a'}`,
      `classification: ${event.classification || 'n/a'}`,
      `videoClipId: ${event.videoClipId || 'n/a'}`,
      `clipId: ${event.clipId || 'n/a'}`,
      `clipTimestampSec: ${Number(event.clipTimestampSec || 0).toFixed(2)}`,
      `score: ${Number(event.score || 0).toFixed(4)}`,
      `caption: ${event.caption || 'n/a'}`,
      `description: ${event.description || 'n/a'}`,
      `startFrame: ${event.startFrame ?? 'n/a'}, endFrame: ${event.endFrame ?? 'n/a'}, centerFrame: ${event.centerFrame ?? 'n/a'}`,
      'frameCaptions:',
      ...(captionLines.length ? captionLines : ['- n/a']),
      'frameUrls:',
      ...(frameUrlLines.length ? frameUrlLines : ['- n/a']),
      'Task: Analyse ce clip et dis si la scène est normale ou suspecte, avec justification courte.',
    ].join('\n');
  };

  const handleCopyPrompt = async (event, e) => {
    e.stopPropagation();
    try {
      await navigator.clipboard.writeText(buildPromptForEvent(event));
      setCopiedEventId(event._id);
      setTimeout(() => setCopiedEventId(null), 1500);
    } catch (err) {
      console.error('Clipboard copy failed', err);
    }
  };

  const handleClearHistory = async () => {
    const ok = window.confirm('Delete all history events? This action cannot be undone.');
    if (!ok) return;

    try {
      setIsClearing(true);
      await axiosInstance.delete('/api/historique');
      setExpandedEventId(null);
      setCopiedEventId(null);
      await fetchData();
    } catch (err) {
      console.error('Failed to clear history:', err);
      setError('Failed to clear history.');
    } finally {
      setIsClearing(false);
    }
  };

  const getReviewStatus = (event) => reviewStatusMap[reviewKeyForEvent(event)] || 'en_revue';

  const setEventReviewStatus = (event, status, e) => {
    if (e) e.stopPropagation();
    setReviewStatusMap((prev) => {
      const next = { ...(prev || {}), [reviewKeyForEvent(event)]: status };
      writeReviewMap(next);
      return next;
    });
  };

  const getSeverityColor = (score) => {
    if (score > 0.7) return '#D92D20';
    if (score > 0.5) return '#E67E22';
    return '#067647';
  };

  const getStatusLabel = (status) => {
    switch(status) {
      case 'true_positive': return 'Vrai positif';
      case 'false_positive': return 'Faux positif';
      default: return 'En revue';
    }
  };

  const renderEventCard = (event) => {
    const reviewStatus = getReviewStatus(event);
    const severityColor = getSeverityColor(event.score);
    const objectClasses = event?.objectDetectionSummary?.classes || event?.object_detection_summary?.classes || {};
    const objectSummary = Object.entries(objectClasses);

    return (
      <div key={event._id}>
        <EventCard
          severityColor={severityColor}
          whileHover={{ scale: 1.01 }}
          whileTap={{ scale: 0.99 }}
          onClick={() => handleEventClick(event._id)}
        >
          <EventTitle>
            <FiAlertTriangle size={14} color={severityColor} />
            <EventName>{highlightMatches(event.eventName)}</EventName>
            <Badge status={reviewStatus}>{getStatusLabel(reviewStatus)}</Badge>
          </EventTitle>

          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '6px' }}>
            <FiVideo size={12} color="#A89B88" />
            <span style={{ fontSize: '0.7rem', color: '#9B8A74' }}>
              {highlightMatches(event.videoClipId || event.clipId || 'n/a')}
            </span>
          </div>

          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <ScoreIndicator>
              <Dot color={severityColor} />
              <span>Score: {(event.score * 100).toFixed(0)}%</span>
            </ScoreIndicator>
            <ScoreIndicator>
              <FiClock size={12} />
              <span>{formatClipTime(event.clipTimestampSec)}</span>
            </ScoreIndicator>
          </div>

          {objectSummary.length > 0 && (
            <div style={{ marginTop: '6px', fontSize: '0.65rem', color: '#A89B88', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
              {objectSummary.map(([k, v]) => `${k}:${v}`).join(' · ')}
            </div>
          )}
        </EventCard>

        <AnimatePresence>
          {expandedEventId === event._id && (
            <ExpandableContent
              severityColor={severityColor}
              initial={{ height: 0, opacity: 0 }}
              animate={{ height: 'auto', opacity: 1 }}
              exit={{ height: 0, opacity: 0 }}
              transition={{ duration: 0.2 }}
            >
              <ExpandableInner>
                <div style={{ display: 'flex', alignItems: 'center', gap: '6px', marginBottom: '10px' }}>
                  <FiInfo size={14} color={severityColor} />
                  <strong>Detailed Description:</strong>
                </div>
                {highlightMatches(event.description || 'No description available')}

                <div style={{ marginTop: '10px' }}>
                  <strong>Caption:</strong> {highlightMatches(event.caption || 'n/a')}
                </div>

                <div style={{ marginTop: '8px', fontSize: '0.7rem', color: '#9B8A74' }}>
                  <strong>Frames:</strong> {event.startFrame ?? 'n/a'} → {event.endFrame ?? 'n/a'}
                </div>

                <div style={{ marginTop: '10px', display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
                  <StatusSelect
                    value={reviewStatus}
                    onChange={(e) => setEventReviewStatus(event, e.target.value, e)}
                    onClick={(e) => e.stopPropagation()}
                  >
                    <option value="en_revue">En revue</option>
                    <option value="true_positive">Vrai positif</option>
                    <option value="false_positive">Faux positif</option>
                  </StatusSelect>
                  <CopyButton onClick={(e) => handleCopyPrompt(event, e)}>
                    <FiCopy size={12} />
                    {copiedEventId === event._id ? 'Copied!' : 'Copy Prompt'}
                  </CopyButton>
                </div>
              </ExpandableInner>
            </ExpandableContent>
          )}
        </AnimatePresence>
      </div>
    );
  };

  return (
    <SidebarContainer
      initial={{ width: 300 }}
      animate={{ width: isCollapsed ? 80 : 300 }}
      transition={{ duration: 0.3 }}
    >
      {/* Top Controls */}
      <div style={{
        display: 'flex',
        flexDirection: isCollapsed ? 'column' : 'row',
        alignItems: 'center',
        justifyContent: isCollapsed ? 'center' : 'space-between',
        marginBottom: '20px',
        gap: '12px',
      }}>
        <motion.button
          onClick={toggleSidebar}
          whileHover={{ scale: 1.05 }}
          whileTap={{ scale: 0.95 }}
          style={{
            cursor: 'pointer',
            fontSize: '20px',
            width: '36px',
            height: '36px',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            border: 'none',
            background: '#FFFFFF',
            borderRadius: '0.75rem',
            color: '#C7A87B',
            boxShadow: '0 1px 3px rgba(0,0,0,0.05)',
            transition: 'all 0.2s ease',
          }}
        >
          {isCollapsed ? <FiChevronRight /> : <FiChevronLeft />}
        </motion.button>

        {!isCollapsed && (
          <div>
            <AnimatePresence mode="wait" initial={false}>
              {isSearchActive ? (
                <motion.div
                  key="searchInput"
                  initial={{ width: 0, opacity: 0 }}
                  animate={{ width: 160, opacity: 1 }}
                  exit={{ width: 0, opacity: 0 }}
                  transition={{ duration: 0.3 }}
                  style={{ overflow: 'hidden', position: 'relative' }}
                >
                  <input
                    type="text"
                    value={searchTerm}
                    onChange={handleSearchChange}
                    placeholder="Search events..."
                    autoFocus
                    style={{
                      padding: '8px 30px 8px 14px',
                      borderRadius: '2rem',
                      border: '1.5px solid #F0EAE2',
                      width: '100%',
                      outline: 'none',
                      fontSize: '0.8rem',
                      background: '#FFFFFF',
                      fontFamily: 'Inter, sans-serif',
                    }}
                  />
                  <button
                    onClick={toggleSearch}
                    style={{
                      position: 'absolute',
                      right: '8px',
                      top: '50%',
                      transform: 'translateY(-50%)',
                      background: 'transparent',
                      border: 'none',
                      cursor: 'pointer',
                      padding: '4px',
                      color: '#A89B88',
                    }}
                  >
                    <FiX size={14} />
                  </button>
                </motion.div>
              ) : (
                <motion.button
                  key="searchIcon"
                  onClick={toggleSearch}
                  whileHover={{ scale: 1.05 }}
                  whileTap={{ scale: 0.95 }}
                  style={{
                    cursor: 'pointer',
                    fontSize: '18px',
                    width: '36px',
                    height: '36px',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    border: 'none',
                    background: '#FFFFFF',
                    borderRadius: '0.75rem',
                    color: '#C7A87B',
                    boxShadow: '0 1px 3px rgba(0,0,0,0.05)',
                  }}
                >
                  <FiSearch />
                </motion.button>
              )}
            </AnimatePresence>
          </div>
        )}

        {!isCollapsed && userRole === 'admin' && (
          <div style={{ display: 'flex', gap: '6px' }}>
            <motion.button
              onClick={handleClearHistory}
              whileHover={{ scale: 1.05 }}
              whileTap={{ scale: 0.95 }}
              disabled={isClearing}
              style={{
                cursor: isClearing ? 'not-allowed' : 'pointer',
                fontSize: '16px',
                width: '32px',
                height: '32px',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                border: 'none',
                background: '#FFFFFF',
                borderRadius: '0.75rem',
                color: '#D92D20',
                opacity: isClearing ? 0.5 : 1,
              }}
            >
              <FiTrash2 />
            </motion.button>
            <motion.button
              onClick={handleAdminSettings}
              whileHover={{ scale: 1.05 }}
              whileTap={{ scale: 0.95 }}
              style={{
                cursor: 'pointer',
                fontSize: '16px',
                width: '32px',
                height: '32px',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                border: 'none',
                background: '#FFFFFF',
                borderRadius: '0.75rem',
                color: '#C7A87B',
              }}
            >
              <FiSettings />
            </motion.button>
          </div>
        )}
      </div>

      {/* Filters Section - REDESIGNED WITH BEIGE THEME */}
      {!isCollapsed && (
        <FilterSection>
          <FilterHeader>
            <FiFilter size={14} />
            <span>Filter Incidents</span>
          </FilterHeader>
          
          <FilterGroup>
            <FilterLabel>Status</FilterLabel>
            <StyledSelect value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)}>
              <option value="all">All Incidents</option>
              <option value="en_revue">Under Review</option>
              <option value="true_positive">True Positive</option>
              <option value="false_positive">False Positive</option>
            </StyledSelect>
          </FilterGroup>
          
          <FilterGroup>
            <FilterLabel>Detected Object</FilterLabel>
            <StyledSelect value={objectFilter} onChange={(e) => setObjectFilter(e.target.value)}>
              <option value="all">All Objects</option>
              {objectFilterOptions.map((label) => (
                <option key={label} value={label}>{label}</option>
              ))}
            </StyledSelect>
          </FilterGroup>
          
          <FilterGroup>
            <ScoreSliderWrapper>
              <ScoreHeader>
                <span>Minimum Confidence Score</span>
                <ScoreValue>{Math.round(scoreThreshold * 100)}%</ScoreValue>
              </ScoreHeader>
              <StyledSlider
                type="range"
                min="0"
                max="1"
                step="0.01"
                value={scoreThreshold}
                onChange={(e) => setScoreThreshold(Number(e.target.value))}
              />
            </ScoreSliderWrapper>
          </FilterGroup>
        </FilterSection>
      )}

      {/* Events List */}
      <AnimatePresence>
        {!isCollapsed && (
          <motion.div
            key="eventsList"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            style={{ 
              flex: 1, 
              overflowY: 'auto', 
              padding: '0 8px',
              scrollbarWidth: 'thin',
            }}
          >
            {loading ? (
              <LoadingContainer>
                <LoadingSpinner />
                <div style={{ fontSize: '0.75rem', color: '#A89B88' }}>Loading events...</div>
              </LoadingContainer>
            ) : error ? (
              <ErrorContainer>
                <ErrorIcon>
                  <svg width="32" height="32" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
                    <path d="M12 8V12M12 16H12.01M21 12C21 16.9706 16.9706 21 12 21C7.02944 21 3 16.9706 3 12C3 7.02944 7.02944 3 12 3C16.9706 3 21 7.02944 21 12Z" 
                      stroke="#C7A87B" strokeWidth="1.5" strokeLinecap="round"/>
                    <circle cx="12" cy="16" r="0.5" fill="#C7A87B" stroke="#C7A87B"/>
                  </svg>
                </ErrorIcon>
                <ErrorMessage>Unable to load incident data</ErrorMessage>
                <ErrorHint>Connection issue or server unavailable</ErrorHint>
                <RetryButton onClick={() => window.location.reload()}>
                  Try Again
                </RetryButton>
              </ErrorContainer>
            ) : filteredEvents.length === 0 ? (
              <EmptyState>
                <EmptyIcon>◌</EmptyIcon>
                <EmptyTitle>{searchTerm ? 'No matching events found' : 'No incidents detected'}</EmptyTitle>
                <EmptySubtitle>
                  {searchTerm ? 'Try a different search term' : 'Upload a video to start monitoring'}
                </EmptySubtitle>
              </EmptyState>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '12px', paddingBottom: '10px' }}>
                {Object.entries(groupedEvents).map(([videoName, videoEvents]) => (
                  <VideoGroup key={videoName}>
                    <VideoGroupTitle>
                      {highlightMatches(videoName)} ({videoEvents.length})
                    </VideoGroupTitle>
                    {videoEvents.map(renderEventCard)}
                  </VideoGroup>
                ))}
              </div>
            )}
          </motion.div>
        )}
      </AnimatePresence>

      {/* Footer */}
      <AnimatePresence>
        {!isCollapsed && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            style={{
              textAlign: 'center',
              marginTop: 'auto',
              paddingTop: '16px',
              borderTop: '1px solid rgba(217, 198, 176, 0.2)',
            }}
          >
            <div style={{ fontSize: '0.7rem', color: '#A89B88' }}>
              {events.length} {events.length === 1 ? 'event' : 'events'} detected
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </SidebarContainer>
  );
};

export default Sidebar;