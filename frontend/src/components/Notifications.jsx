import React, { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { FiBell, FiUser, FiLogOut, FiSave, FiSliders, FiAlertCircle, FiChevronDown, FiChevronUp, FiX, FiCheck } from 'react-icons/fi';
import { useNavigate } from 'react-router-dom';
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
  from { opacity: 0; transform: translateX(20px); }
  to { opacity: 1; transform: translateX(0); }
`;

const pulse = keyframes`
  0% { box-shadow: 0 0 0 0 rgba(199, 168, 123, 0.4); }
  70% { box-shadow: 0 0 0 6px rgba(199, 168, 123, 0); }
  100% { box-shadow: 0 0 0 0 rgba(199, 168, 123, 0); }
`;

// ======================
// STYLED COMPONENTS - BEIGE & BROWN THEME
// ======================
const Container = styled(motion.div)`
  position: relative;
  top: 0;
  right: 0;
  height: 100vh;
  width: 280px;
  background: linear-gradient(135deg, #FEFCF9 0%, #FAF7F2 100%);
  padding: 24px 20px;
  box-shadow: -2px 0 20px rgba(0, 0, 0, 0.03);
  z-index: 1000;
  display: flex;
  flex-direction: column;
  border-left: 1px solid rgba(217, 198, 176, 0.3);
  overflow-y: auto;
`;

const IconButton = styled(motion.button)`
  cursor: pointer;
  font-size: 18px;
  width: 38px;
  height: 38px;
  display: flex;
  align-items: center;
  justify-content: center;
  border: 1px solid rgba(199, 168, 123, 0.2);
  background: #FFFFFF;
  color: #C7A87B;
  border-radius: 0.75rem;
  transition: all 0.2s ease;
  
  &:hover {
    background: #FEFCF9;
    border-color: #C7A87B;
    color: #B88F5A;
  }
`;

const Badge = styled.span`
  position: absolute;
  top: 2px;
  right: 2px;
  width: 10px;
  height: 10px;
  background: #D92D20;
  border-radius: 50%;
  border: 2px solid #FFFFFF;
  animation: ${pulse} 2s infinite;
`;

const NotificationMessage = styled(motion.div)`
  position: fixed;
  top: 70px;
  right: 300px;
  width: 280px;
  background: linear-gradient(135deg, #FEF7E8 0%, #FDF3E2 100%);
  color: #8B6946;
  padding: 16px;
  border-radius: 1rem;
  border: 1px solid rgba(199, 168, 123, 0.3);
  font-size: 0.8rem;
  font-weight: 500;
  line-height: 1.4;
  box-shadow: 0 8px 24px rgba(0, 0, 0, 0.08);
  z-index: 2000;
  backdrop-filter: blur(8px);
`;

const ParameterCard = styled(motion.div)`
  background: #FFFFFF;
  border-radius: 1rem;
  padding: 18px;
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.02);
  margin-bottom: 20px;
  border: 1px solid rgba(217, 198, 176, 0.25);
  transition: all 0.3s ease;
  
  &:hover {
    border-color: rgba(199, 168, 123, 0.4);
    box-shadow: 0 4px 12px rgba(0, 0, 0, 0.04);
  }
`;

const CardHeader = styled.div`
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 16px;
  color: #5E4B38;
`;

const CardTitle = styled.div`
  display: flex;
  align-items: center;
  gap: 8px;
  cursor: pointer;
  font-weight: 500;
  
  svg {
    color: #C7A87B;
  }
  
  h3 {
    margin: 0;
    font-size: 0.85rem;
    font-weight: 600;
    color: #2E241F;
    letter-spacing: 0.3px;
  }
`;

const EditButton = styled(motion.button)`
  background: ${props => props.editing ? 'linear-gradient(135deg, #E8DBC8, #D9C6B0)' : 'transparent'};
  color: ${props => props.editing ? '#2E241F' : '#C7A87B'};
  border: 1px solid rgba(199, 168, 123, 0.3);
  border-radius: 1.5rem;
  padding: 6px 14px;
  font-size: 0.7rem;
  font-weight: 500;
  cursor: pointer;
  transition: all 0.2s ease;
  
  &:hover {
    background: linear-gradient(135deg, #E8DBC8, #D9C6B0);
    color: #2E241F;
    transform: translateY(-1px);
  }
`;

const InputGroup = styled.div`
  margin-bottom: 18px;
  
  &:last-child {
    margin-bottom: 0;
  }
`;

const Label = styled.label`
  display: block;
  margin-bottom: 6px;
  font-size: 0.7rem;
  font-weight: 600;
  color: #A89B88;
  text-transform: uppercase;
  letter-spacing: 0.8px;
`;

const Description = styled.span`
  display: block;
  font-size: 0.65rem;
  color: #B8A992;
  font-weight: normal;
  margin-top: 2px;
  text-transform: none;
`;

const StyledInput = styled.input`
  width: 100%;
  padding: 10px 12px;
  font-size: 0.85rem;
  border-radius: 0.75rem;
  border: 1.5px solid ${props => props.error ? '#D92D20' : (props.editing ? '#E8DBC8' : '#F0EAE2')};
  background: ${props => props.editing ? '#FEFCF9' : '#FAF7F2'};
  color: #2E241F;
  outline: none;
  transition: all 0.2s ease;
  font-family: 'Inter', sans-serif;
  
  &:focus {
    border-color: #C7A87B;
    box-shadow: 0 0 0 3px rgba(199, 168, 123, 0.1);
  }
  
  &:disabled {
    cursor: not-allowed;
    opacity: 0.7;
  }
`;

const ErrorMessage = styled(motion.div)`
  display: flex;
  align-items: center;
  gap: 6px;
  color: #D92D20;
  font-size: 0.65rem;
  margin-top: 6px;
`;

const OptionButtons = styled.div`
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  margin-top: 10px;
`;

const OptionButton = styled(motion.button)`
  padding: 6px 12px;
  font-size: 0.7rem;
  border-radius: 1.5rem;
  border: 1px solid ${props => props.active ? '#C7A87B' : 'rgba(199, 168, 123, 0.2)'};
  background: ${props => props.active ? 'linear-gradient(135deg, #E8DBC8, #D9C6B0)' : '#FFFFFF'};
  color: ${props => props.active ? '#2E241F' : '#8B765C'};
  cursor: pointer;
  transition: all 0.2s ease;
  
  &:hover {
    border-color: #C7A87B;
    transform: translateY(-1px);
  }
`;

const SuccessMessage = styled(motion.div)`
  margin-top: 16px;
  padding: 10px;
  background: #ECFDF5;
  color: #067647;
  border-radius: 0.75rem;
  font-size: 0.7rem;
  text-align: center;
  border: 1px solid rgba(6, 118, 71, 0.2);
`;

const ErrorToast = styled(motion.div)`
  margin-top: 16px;
  padding: 10px;
  background: #FEF7E8;
  color: #D92D20;
  border-radius: 0.75rem;
  font-size: 0.7rem;
  text-align: center;
  border: 1px solid rgba(217, 45, 32, 0.2);
`;

const RuntimeCard = styled(motion.div)`
  background: #FFFFFF;
  border-radius: 0.75rem;
  padding: 14px;
  margin-bottom: 16px;
  border: 1px solid rgba(217, 198, 176, 0.25);
`;

const RuntimeTitle = styled.div`
  font-size: 0.7rem;
  font-weight: 600;
  color: #5E4B38;
  text-transform: uppercase;
  letter-spacing: 0.8px;
  margin-bottom: 10px;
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

const RuntimeRow = styled.div`
  display: flex;
  justify-content: space-between;
  align-items: center;
  font-size: 0.7rem;
  padding: 6px 0;
  border-bottom: 1px solid rgba(217, 198, 176, 0.1);
  
  &:last-child {
    border-bottom: none;
  }
`;

const RuntimeLabel = styled.span`
  color: #A89B88;
  font-weight: 500;
`;

const RuntimeValue = styled.span`
  color: ${props => props.status === 'success' ? '#067647' : '#B8A992'};
  font-weight: 500;
`;

const ModalOverlay = styled(motion.div)`
  position: fixed;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
  background: rgba(46, 36, 31, 0.6);
  backdrop-filter: blur(4px);
  display: flex;
  align-items: center;
  justify-content: center;
  z-index: 2000;
`;

const ModalContent = styled(motion.div)`
  background: #FFFFFF;
  border-radius: 1.5rem;
  padding: 28px;
  max-width: 400px;
  width: 90%;
  box-shadow: 0 20px 40px rgba(0, 0, 0, 0.15);
  border: 1px solid rgba(199, 168, 123, 0.2);
`;

const ModalTitle = styled.h3`
  margin: 0 0 12px 0;
  color: #2E241F;
  display: flex;
  align-items: center;
  gap: 10px;
  font-size: 1.1rem;
  font-weight: 600;
  
  svg {
    color: #C7A87B;
  }
`;

const ModalText = styled.p`
  margin-bottom: 24px;
  color: #5E4B38;
  font-size: 0.85rem;
  line-height: 1.5;
`;

const ModalButtons = styled.div`
  display: flex;
  justify-content: flex-end;
  gap: 12px;
`;

const ModalButton = styled(motion.button)`
  padding: 8px 20px;
  border-radius: 2rem;
  font-size: 0.8rem;
  font-weight: 500;
  cursor: pointer;
  transition: all 0.2s ease;
  border: none;
  
  &.cancel {
    background: transparent;
    border: 1px solid rgba(199, 168, 123, 0.3);
    color: #8B765C;
    
    &:hover {
      background: rgba(199, 168, 123, 0.05);
      border-color: #C7A87B;
    }
  }
  
  &.confirm {
    background: linear-gradient(135deg, #E8DBC8, #D9C6B0);
    color: #2E241F;
    
    &:hover {
      transform: translateY(-1px);
      box-shadow: 0 4px 12px rgba(199, 168, 123, 0.25);
    }
  }
`;

const PY_BACKEND_URL = process.env.REACT_APP_BACKEND_URL || 'http://localhost:5000';

const Notifications = ({ notifications = [], onParamsChange }) => {
  const [open, setOpen] = useState(false);
  const dropdownRef = useRef(null);
  const [expanded, setExpanded] = useState(true);
  const navigate = useNavigate();
  const [showLogoutConfirm, setShowLogoutConfirm] = useState(false);
  const axiosInstance = useAuthAxios();

  const [params, setParams] = useState({
    clip_length: '16',
    top_k: '4',
    stride: '1'
  });

  const [errors, setErrors] = useState({
    clip_length: '',
    top_k: '',
    stride: ''
  });

  const [isEditing, setIsEditing] = useState(false);
  const [saveSuccess, setSaveSuccess] = useState(false);
  const [saveError, setSaveError] = useState('');
  const [runtimeInfo, setRuntimeInfo] = useState(null);
  const [loadingRuntime, setLoadingRuntime] = useState(false);

  const validateParams = () => {
    const newErrors = {
      clip_length: '',
      top_k: '',
      stride: ''
    };

    let isValid = true;

    if (!['8', '16', '32', '64', '128'].includes(params.clip_length)) {
      newErrors.clip_length = 'Must be 8, 16, 32, 64, or 128';
      isValid = false;
    }

    if (isNaN(params.top_k) || parseInt(params.top_k, 10) > 5 || parseInt(params.top_k, 10) < 1) {
      newErrors.top_k = 'Must be between 1 and 5';
      isValid = false;
    }

    if (isNaN(params.stride) || parseInt(params.stride, 10) > 5 || parseInt(params.stride, 10) < 1) {
      newErrors.stride = 'Must be between 1 and 5';
      isValid = false;
    }

    setErrors(newErrors);
    return isValid;
  };

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setParams((prev) => ({ ...prev, [name]: value }));
    
    if (errors[name]) {
      setErrors(prev => ({ ...prev, [name]: '' }));
    }
  };

  const handleSave = async () => {
    setSaveError('');
    if (validateParams()) {
      try {
        const response = await axiosInstance.post(`${PY_BACKEND_URL}/api/clip_params`, {
          clip_length: params.clip_length,
          top_k: params.top_k,
          stride: params.stride
        }, {
          headers: { 'Content-Type': 'application/json' }
        });

        setIsEditing(false);
        setSaveSuccess(true);
        setTimeout(() => setSaveSuccess(false), 2000);

        if (response?.data?.runtime) {
          setRuntimeInfo(response.data.runtime);
        }

        if (onParamsChange) {
          onParamsChange({
            clip_length: parseInt(params.clip_length, 10),
            top_k: parseInt(params.top_k, 10),
            stride: parseInt(params.stride, 10)
          });
        }
      } catch (err) {
        const msg = err?.response?.data?.message || err?.message || 'Unable to save parameters.';
        setSaveError(msg);
      }
    }
  };

  const handleLogout = () => setShowLogoutConfirm(true);
  const confirmLogout = () => {
    localStorage.removeItem('authToken');
    delete axiosInstance.defaults.headers.common['Authorization'];
    navigate('/login');
    setShowLogoutConfirm(false);
  };
  const cancelLogout = () => setShowLogoutConfirm(false);
  const handleUserClick = () => navigate('/change-password');

  const abnormalClips = notifications.filter(c => c.score >= 0.65);
  const hasAnomaly = abnormalClips.length > 0;
  const scores = abnormalClips.map(c => c.score.toFixed(2)).join(', ');

  useEffect(() => {
    const handleClickOutside = (e) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target)) {
        setOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  useEffect(() => {
    if (onParamsChange) {
      onParamsChange({
        clip_length: parseInt(params.clip_length, 10),
        top_k: parseInt(params.top_k, 10),
        stride: parseInt(params.stride, 10)
      });
    }
  }, [onParamsChange, params.clip_length, params.top_k, params.stride]);

  useEffect(() => {
    let isMounted = true;
    const loadRuntimeAndParams = async () => {
      setLoadingRuntime(true);
      try {
        const response = await axiosInstance.get(`${PY_BACKEND_URL}/api/clip_params`);
        const data = response?.data || {};
        const current = data.data || {};
        if (isMounted && current) {
          setParams((prev) => ({
            ...prev,
            clip_length: String(current.clip_length ?? prev.clip_length),
            top_k: String(current.top_k ?? prev.top_k),
            stride: String(current.stride ?? prev.stride),
          }));
          if (data.runtime) setRuntimeInfo(data.runtime);
        }
      } catch (err) {
        if (!isMounted) return;
        const fallbackMsg = err?.response?.data?.message || err?.message || 'Runtime backend unavailable';
        setSaveError((prev) => prev || fallbackMsg);
        try {
          const runtimeRes = await axiosInstance.get(`${PY_BACKEND_URL}/api/runtime_status`);
          if (isMounted && runtimeRes?.data) setRuntimeInfo(runtimeRes.data);
        } catch {
          // ignore
        }
      } finally {
        if (isMounted) setLoadingRuntime(false);
      }
    };

    loadRuntimeAndParams();
    return () => { isMounted = false; };
  }, []);

  const parameterDescriptions = {
    clip_length: 'Number of frames in each video clip',
    top_k: 'Number of top representative clips',
    stride: 'Frame sampling rate for processing'
  };

  return (
    <Container
      initial={{ opacity: 0, x: 20 }}
      animate={{ opacity: 1, x: 0 }}
      transition={{ duration: 0.3 }}
    >
      {/* Logout Confirmation Modal */}
      <AnimatePresence>
        {showLogoutConfirm && (
          <ModalOverlay
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
          >
            <ModalContent
              initial={{ scale: 0.9, y: 20 }}
              animate={{ scale: 1, y: 0 }}
              exit={{ scale: 0.9, y: -20 }}
            >
              <ModalTitle>
                <FiAlertCircle size={22} />
                Confirm Logout
              </ModalTitle>
              <ModalText>
                Are you sure you want to logout from the application?
              </ModalText>
              <ModalButtons>
                <ModalButton className="cancel" onClick={cancelLogout}>
                  <FiX size={14} style={{ marginRight: '6px' }} />
                  Cancel
                </ModalButton>
                <ModalButton className="confirm" onClick={confirmLogout}>
                  <FiCheck size={14} style={{ marginRight: '6px' }} />
                  Yes, Logout
                </ModalButton>
              </ModalButtons>
            </ModalContent>
          </ModalOverlay>
        )}
      </AnimatePresence>

      {/* Top Buttons */}
      <div style={{ display: 'flex', justifyContent: 'space-around', marginBottom: '24px' }}>
        <div style={{ position: 'relative' }} ref={dropdownRef}>
          <IconButton
            onClick={() => setOpen(!open)}
            whileHover={{ scale: 1.05 }}
            whileTap={{ scale: 0.95 }}
          >
            <FiBell />
            {hasAnomaly && <Badge />}
          </IconButton>

          {open && hasAnomaly && (
            <NotificationMessage
              initial={{ opacity: 0, y: -10 }}
              animate={{ opacity: 1, y: 0 }}
            >
              <strong>⚠️ {abnormalClips.length} anomaly clip{abnormalClips.length > 1 ? 's' : ''} detected</strong>
              <div style={{ marginTop: '6px', fontSize: '0.7rem' }}>Scores: {scores}</div>
              <div style={{ marginTop: '4px', fontSize: '0.7rem', color: '#B8A992' }}>Be careful, something is happening.</div>
            </NotificationMessage>
          )}
        </div>

        <IconButton
          onClick={handleUserClick}
          whileHover={{ scale: 1.05 }}
          whileTap={{ scale: 0.95 }}
        >
          <FiUser />
        </IconButton>

        <IconButton
          onClick={handleLogout}
          whileHover={{ scale: 1.05 }}
          whileTap={{ scale: 0.95 }}
        >
          <FiLogOut />
        </IconButton>
      </div>

      {/* Parameters Card */}
      <ParameterCard
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.1 }}
      >
        <CardHeader>
          <CardTitle onClick={() => setExpanded(!expanded)}>
            <FiSliders size={16} />
            <h3>Parameters</h3>
            {expanded ? <FiChevronUp size={14} /> : <FiChevronDown size={14} />}
          </CardTitle>
          
          <AnimatePresence>
            {expanded && (
              <EditButton
                editing={isEditing}
                onClick={() => isEditing ? handleSave() : setIsEditing(true)}
                whileHover={{ scale: 1.02 }}
                whileTap={{ scale: 0.98 }}
              >
                {isEditing ? <FiSave size={12} style={{ marginRight: '4px' }} /> : null}
                {isEditing ? 'Save' : 'Edit'}
              </EditButton>
            )}
          </AnimatePresence>
        </CardHeader>

        <AnimatePresence>
          {expanded && (
            <motion.div
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: 'auto' }}
              exit={{ opacity: 0, height: 0 }}
              transition={{ duration: 0.3 }}
              style={{ overflow: 'hidden' }}
            >
              {Object.entries(params).map(([field, value], idx) => (
                <InputGroup key={field}>
                  <Label>
                    {field.replace(/_/g, ' ')}
                    <Description>{parameterDescriptions[field]}</Description>
                  </Label>
                  <StyledInput
                    name={field}
                    value={value}
                    onChange={handleInputChange}
                    disabled={!isEditing}
                    editing={isEditing}
                    error={errors[field]}
                  />
                  {errors[field] && (
                    <ErrorMessage
                      initial={{ opacity: 0, y: -5 }}
                      animate={{ opacity: 1, y: 0 }}
                    >
                      <FiAlertCircle size={12} />
                      <span>{errors[field]}</span>
                    </ErrorMessage>
                  )}
                  
                  {field === 'clip_length' && isEditing && !errors.clip_length && (
                    <OptionButtons>
                      {[8, 16, 32, 64, 128].map(option => (
                        <OptionButton
                          key={option}
                          active={params.clip_length === option.toString()}
                          onClick={() => setParams(prev => ({ ...prev, clip_length: option.toString() }))}
                          whileHover={{ scale: 1.02 }}
                          whileTap={{ scale: 0.98 }}
                        >
                          {option}
                        </OptionButton>
                      ))}
                    </OptionButtons>
                  )}
                </InputGroup>
              ))}
              
              <AnimatePresence>
                {saveSuccess && (
                  <SuccessMessage
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -10 }}
                  >
                    ✓ Parameters saved successfully!
                  </SuccessMessage>
                )}
              </AnimatePresence>
              
              <AnimatePresence>
                {saveError && (
                  <ErrorToast
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -10 }}
                  >
                    ⚠ {saveError}
                  </ErrorToast>
                )}
              </AnimatePresence>
            </motion.div>
          )}
        </AnimatePresence>
      </ParameterCard>

      {/* Runtime Info Card */}
      <RuntimeCard
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.2 }}
      >
        <RuntimeTitle>Runtime Backend</RuntimeTitle>
        {loadingRuntime ? (
          <div style={{ fontSize: '0.7rem', color: '#B8A992', textAlign: 'center', padding: '10px' }}>
            Loading...
          </div>
        ) : (
          <>
            <RuntimeRow>
              <RuntimeLabel>API Key OpenRouter:</RuntimeLabel>
              <RuntimeValue status={runtimeInfo?.openrouterApiKeyConfigured ? 'success' : ''}>
                {runtimeInfo?.openrouterApiKeyConfigured ? 'Configured ✓' : 'Not configured'}
              </RuntimeValue>
            </RuntimeRow>
            <RuntimeRow>
              <RuntimeLabel>Caption provider:</RuntimeLabel>
              <RuntimeValue>{runtimeInfo?.captionProvider || 'n/a'}</RuntimeValue>
            </RuntimeRow>
            <RuntimeRow>
              <RuntimeLabel>Caption model:</RuntimeLabel>
              <RuntimeValue>{runtimeInfo?.captionModel || 'n/a'}</RuntimeValue>
            </RuntimeRow>
          </>
        )}
      </RuntimeCard>
    </Container>
  );
};

export default Notifications;