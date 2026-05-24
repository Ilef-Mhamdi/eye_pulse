import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { FiBell, FiAlertTriangle, FiInfo, FiClock, FiTrash2, FiCheckCircle, FiX, FiFilter, FiEye, FiEyeOff } from 'react-icons/fi';
import styled, { keyframes } from 'styled-components';

const fadeSlide = keyframes`
  from { opacity: 0; transform: translateX(20px); }
  to { opacity: 1; transform: translateX(0); }
`;

const Panel = styled.div`
  height: 100%;
  display: flex;
  flex-direction: column;
  background: linear-gradient(135deg, #FEFCF9 0%, #FAF7F2 100%);
  border-radius: 1rem;
  overflow: hidden;
`;

const Header = styled.div`
  padding: 1rem 1.2rem;
  background: rgba(255, 255, 255, 0.7);
  backdrop-filter: blur(8px);
  border-bottom: 1px solid rgba(199, 168, 123, 0.2);
  display: flex;
  align-items: center;
  justify-content: space-between;
  
  h3 {
    font-size: 0.85rem;
    font-weight: 600;
    color: #2E241F;
    display: flex;
    align-items: center;
    gap: 8px;
    margin: 0;
    letter-spacing: 0.5px;
    
    svg {
      color: #C7A87B;
    }
  }
  
  .close-btn {
    background: transparent;
    border: none;
    cursor: pointer;
    color: #A89B88;
    display: flex;
    align-items: center;
    gap: 4px;
    font-size: 0.7rem;
    padding: 4px 8px;
    border-radius: 2rem;
    transition: all 0.2s;
    
    &:hover {
      background: rgba(199, 168, 123, 0.1);
      color: #C7A87B;
    }
  }
`;

const FilterBar = styled.div`
  display: flex;
  gap: 8px;
  padding: 12px 1.2rem;
  border-bottom: 1px solid rgba(199, 168, 123, 0.1);
  background: rgba(255, 255, 255, 0.5);
`;

const FilterChip = styled.button`
  padding: 4px 12px;
  border-radius: 2rem;
  font-size: 0.7rem;
  font-weight: 500;
  border: 1px solid ${props => props.$active ? '#C7A87B' : 'rgba(199, 168, 123, 0.3)'};
  background: ${props => props.$active ? 'linear-gradient(135deg, #E8DBC8, #D9C6B0)' : '#FFFFFF'};
  color: ${props => props.$active ? '#2E241F' : '#8B765C'};
  cursor: pointer;
  transition: all 0.2s;
  display: flex;
  align-items: center;
  gap: 6px;

  &:hover {
    border-color: #C7A87B;
    transform: translateY(-1px);
  }

  svg {
    font-size: 12px;
  }
`;

const ActionBar = styled.div`
  display: flex;
  justify-content: flex-end;
  padding: 8px 1.2rem;
  border-bottom: 1px solid rgba(199, 168, 123, 0.1);
  
  button {
    background: transparent;
    border: none;
    font-size: 0.65rem;
    color: #A89B88;
    cursor: pointer;
    display: flex;
    align-items: center;
    gap: 4px;
    padding: 4px 8px;
    border-radius: 2rem;
    transition: all 0.2s;
    
    &:hover {
      background: rgba(199, 168, 123, 0.1);
      color: #C7A87B;
    }
  }
`;

const NotificationList = styled.div`
  flex: 1;
  overflow-y: auto;
  padding: 0.5rem;
  
  &::-webkit-scrollbar {
    width: 4px;
  }
  &::-webkit-scrollbar-track {
    background: rgba(162, 139, 111, 0.1);
    border-radius: 2px;
  }
  &::-webkit-scrollbar-thumb {
    background: rgba(162, 139, 111, 0.4);
    border-radius: 2px;
  }
`;

const NotificationItem = styled(motion.div)`
  background: ${props => props.$read ? '#FAF7F2' : '#FFFFFF'};
  border-radius: 0.75rem;
  padding: 0.8rem;
  margin-bottom: 0.5rem;
  border-left: 3px solid ${props => {
    if (props.$type === 'clip') {
      const score = props.$score || 0;
      if (score > 0.7) return '#D92D20';
      if (score > 0.5) return '#E67E22';
      return '#8DAA7A';
    }
    return '#C7A87B';
  }};
  box-shadow: 0 1px 2px rgba(0, 0, 0, 0.02);
  transition: all 0.2s;
  opacity: ${props => props.$read ? 0.7 : 1};
  cursor: pointer;
  
  &:hover {
    transform: translateX(-2px);
    box-shadow: 0 4px 12px rgba(0, 0, 0, 0.04);
    opacity: 1;
  }
`;

const ItemHeader = styled.div`
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 6px;
  
  .type-badge {
    font-size: 0.6rem;
    font-weight: 600;
    text-transform: uppercase;
    letter-spacing: 0.5px;
    padding: 2px 8px;
    border-radius: 1rem;
    background: ${props => {
      if (props.$type === 'clip') return 'rgba(199, 168, 123, 0.15)';
      return 'rgba(199, 168, 123, 0.08)';
    }};
    color: #8B6946;
    display: flex;
    align-items: center;
    gap: 4px;
  }
  
  .time {
    font-size: 0.6rem;
    color: #B8A992;
    display: flex;
    align-items: center;
    gap: 3px;
  }
`;

const ItemContent = styled.div`
  font-size: 0.75rem;
  color: #5E4B38;
  line-height: 1.4;
  
  strong {
    color: #C7A87B;
    font-weight: 600;
  }
`;

const ScoreChip = styled.span`
  display: inline-block;
  padding: 2px 8px;
  border-radius: 2rem;
  font-size: 0.65rem;
  font-weight: 600;
  margin-top: 6px;
  background: ${props => {
    if (props.$score > 0.7) return '#FEF3F2';
    if (props.$score > 0.5) return '#FEF9E6';
    return '#ECFDF3';
  }};
  color: ${props => {
    if (props.$score > 0.7) return '#D92D20';
    if (props.$score > 0.5) return '#E67E22';
    return '#067647';
  }};
`;

const EmptyState = styled.div`
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  height: 100%;
  text-align: center;
  padding: 2rem;
  color: #B8A992;
  
  svg {
    font-size: 2rem;
    margin-bottom: 0.5rem;
    opacity: 0.5;
  }
  
  p {
    font-size: 0.7rem;
    margin: 0;
  }
`;

const Notifications = ({ notifications = [], filter = 'all', onFilterChange, readStatus = {}, onMarkRead, onClearAll, onClose }) => {
  const [items, setItems] = useState([]);
  
  useEffect(() => {
    // Keep only last 30 notifications, newest first
    const newItems = [...notifications].reverse().slice(0, 30);
    setItems(newItems);
  }, [notifications]);
  
  const formatTime = () => {
    return new Date().toLocaleTimeString([], { hour: '2-digit', minute:'2-digit', second:'2-digit' });
  };
  
  const filteredItems = items.filter(item => {
    if (filter === 'anomaly') return item.type === 'clip';
    if (filter === 'system') return item.type === 'log';
    return true;
  });
  
  const unreadCount = filteredItems.filter(item => !readStatus[item.id]).length;
  
  const handleMarkRead = (id) => {
    if (onMarkRead) onMarkRead(id);
  };
  
  const handleMarkAllRead = () => {
    filteredItems.forEach(item => {
      if (!readStatus[item.id]) onMarkRead?.(item.id);
    });
  };
  
  const getClipMessage = (notification) => {
    const score = notification.score || 0;
    const classification = notification.classification || 'Anomaly';
    const confidence = Math.round(score * 100);
    return (
      <>
        <ItemContent>
          <strong>{classification}</strong> detected with {confidence}% confidence.
          {notification.caption && (
            <div style={{ marginTop: 4, fontSize: '0.7rem', color: '#8B765C' }}>
              {notification.caption.substring(0, 60)}
            </div>
          )}
        </ItemContent>
        <ScoreChip $score={score}>
          Score: {confidence}%
        </ScoreChip>
      </>
    );
  };
  
  const getLogMessage = (notification) => {
    return (
      <ItemContent>
        <FiInfo size={10} style={{ display: 'inline', marginRight: 6, color: '#C7A87B' }} />
        {notification.text || notification.message || 'System update'}
      </ItemContent>
    );
  };
  
  return (
    <Panel>
      <Header>
        <h3>
          <FiBell size={14} />
          Notifications
          {unreadCount > 0 && <span style={{ fontSize: '0.6rem', background: '#C7A87B20', padding: '2px 6px', borderRadius: '1rem' }}>{unreadCount}</span>}
        </h3>
        <button className="close-btn" onClick={onClose}>
          <FiX size={14} />
          Close
        </button>
      </Header>
      
      <FilterBar>
        <FilterChip $active={filter === 'all'} onClick={() => onFilterChange?.('all')}>
          <FiEye size={11} /> All
        </FilterChip>
        <FilterChip $active={filter === 'anomaly'} onClick={() => onFilterChange?.('anomaly')}>
          <FiAlertTriangle size={11} /> Anomalies
        </FilterChip>
        <FilterChip $active={filter === 'system'} onClick={() => onFilterChange?.('system')}>
          <FiInfo size={11} /> System
        </FilterChip>
      </FilterBar>
      
      <ActionBar>
        <button onClick={handleMarkAllRead}>
          <FiCheckCircle size={11} /> Mark all read
        </button>
        <button onClick={onClearAll}>
          <FiTrash2 size={11} /> Clear all
        </button>
      </ActionBar>
      
      <NotificationList>
        <AnimatePresence initial={false}>
          {filteredItems.length === 0 ? (
            <EmptyState>
              <FiBell size={28} />
              <p>No notifications</p>
              <p style={{ fontSize: '0.65rem' }}>Events will appear here</p>
            </EmptyState>
          ) : (
            filteredItems.map((notif, idx) => {
              const isRead = readStatus[notif.id] || false;
              return (
                <NotificationItem
                  key={notif.id || idx}
                  $type={notif.type}
                  $score={notif.score}
                  $read={isRead}
                  onClick={() => !isRead && handleMarkRead(notif.id)}
                  initial={{ opacity: 0, x: 20 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: 20 }}
                  transition={{ duration: 0.2, delay: idx * 0.02 }}
                >
                  <ItemHeader $type={notif.type}>
                    <span className="type-badge">
                      {notif.type === 'clip' ? (
                        <>
                          <FiAlertTriangle size={9} />
                          Anomaly
                        </>
                      ) : (
                        <>
                          <FiInfo size={9} />
                          System
                        </>
                      )}
                    </span>
                    <span className="time">
                      <FiClock size={9} /> {formatTime()}
                    </span>
                  </ItemHeader>
                  {notif.type === 'clip' ? getClipMessage(notif) : getLogMessage(notif)}
                </NotificationItem>
              );
            })
          )}
        </AnimatePresence>
      </NotificationList>
    </Panel>
  );
};

export default Notifications;