import React, { useState, useEffect } from 'react';
import styled, { keyframes } from 'styled-components';
import { useNavigate, Link } from 'react-router-dom';
import logoImage from './logo_eyepulse (1).png';
import cameraVideo from './CameraOnWall.mp4';

// ======================
// ANIMATIONS
// ======================
const slideUp = keyframes`
  from { opacity: 0; transform: translateY(20px); }
  to { opacity: 1; transform: translateY(0); }
`;

const fadeIn = keyframes`
  from { opacity: 0; }
  to { opacity: 1; }
`;

const subtleGlow = keyframes`
  0% { opacity: 0.6; }
  100% { opacity: 1; }
`;

const modalFadeIn = keyframes`
  from { opacity: 0; }
  to { opacity: 1; }
`;

const modalSlideUp = keyframes`
  from { 
    opacity: 0;
    transform: translateY(30px) scale(0.96);
  }
  to { 
    opacity: 1;
    transform: translateY(0) scale(1);
  }
`;

// ======================
// STYLED COMPONENTS
// ======================
const Container = styled.div`
  display: flex;
  align-items: center;
  justify-content: center;
  width: 100vw;
  height: 100vh;
  overflow: hidden;
  background: #F0EBE3;
  font-family: 'DM Sans', 'Inter', -apple-system, BlinkMacSystemFont, sans-serif;
  padding: 1.5rem;
  box-sizing: border-box;
`;

const Card = styled.div`
  display: flex;
  align-items: stretch;
  width: min(1080px, 100%);
  height: min(680px, calc(100vh - 3rem));
  background: #FFFFFF;
  border-radius: 28px;
  box-shadow:
    0 0 0 1px rgba(0,0,0,0.03),
    0 20px 40px -12px rgba(0,0,0,0.12),
    0 40px 80px -20px rgba(0,0,0,0.15);
  overflow: hidden;
  animation: ${slideUp} 0.55s cubic-bezier(0.16, 1, 0.3, 1);
`;

// Left side — Video panel (EXACTLY preserved)
const VisualSide = styled.div`
  flex: 1.1;
  position: relative;
  overflow: hidden;
  align-self: stretch;

  @media (max-width: 768px) {
    display: none;
  }
`;

const StyledVideo = styled.video`
  position: absolute;
  top: 48.4%;
  left: 50%;
  transform: translate(-50%, -50%);
  min-width: 100%;
  min-height: 100%;
  width: auto;
  height: auto;
  object-fit: cover;
  display: block;
`;

const VideoOverlay = styled.div`
  position: absolute;
  inset: 0;
  background: linear-gradient(
    to bottom,
    transparent 0%,
    transparent 50%,
    rgba(10, 8, 6, 0.55) 100%
  );
  pointer-events: none;
`;

const BrandBadge = styled.div`
  position: absolute;
  top: 24px;
  left: 24px;
  z-index: 3;
  display: flex;
  align-items: center;
  gap: 8px;
  background: rgba(255,255,255,0.12);
  backdrop-filter: blur(12px);
  -webkit-backdrop-filter: blur(12px);
  border: 1px solid rgba(255,255,255,0.18);
  border-radius: 100px;
  padding: 6px 14px 6px 8px;
`;

const BrandDot = styled.div`
  width: 8px;
  height: 8px;
  border-radius: 50%;
  background: #C7A87B;
  box-shadow: 0 0 0 2px rgba(199,168,123,0.3);
`;

const BrandLabel = styled.span`
  font-size: 0.7rem;
  font-weight: 600;
  color: rgba(255,255,255,0.9);
  letter-spacing: 0.6px;
  text-transform: uppercase;
`;

const VisualContent = styled.div`
  position: absolute;
  bottom: 32px;
  left: 28px;
  right: 28px;
  z-index: 3;
  animation: ${fadeIn} 1s ease 0.3s both;
`;

const VisualTitle = styled.h3`
  color: #FFFFFF;
  font-size: 1.35rem;
  font-weight: 600;
  margin: 0 0 6px 0;
  letter-spacing: -0.3px;
`;

const VisualSubtitle = styled.p`
  color: rgba(255, 255, 255, 0.72);
  font-size: 0.78rem;
  margin: 0;
  line-height: 1.6;
  letter-spacing: 0.1px;
`;

const StatusRow = styled.div`
  display: flex;
  align-items: center;
  gap: 6px;
  margin-top: 14px;
`;

const StatusDot = styled.div`
  width: 6px;
  height: 6px;
  border-radius: 50%;
  background: #7EC87E;
  box-shadow: 0 0 0 2px rgba(126,200,126,0.25);
  animation: ${subtleGlow} 1.2s ease-in-out infinite alternate;
`;

const StatusText = styled.span`
  font-size: 0.68rem;
  color: rgba(255,255,255,0.6);
  letter-spacing: 0.3px;
  text-transform: uppercase;
  font-weight: 500;
`;

// Right side — Form panel (optimized height to prevent scrolling)
const FormSide = styled.div`
  flex: 0.9;
  padding: 2rem 2.5rem;
  background: #FFFFFF;
  display: flex;
  flex-direction: column;
  justify-content: center;
  overflow-y: auto;
  overflow-x: hidden;

  @media (max-width: 768px) {
    flex: 1;
    padding: 1.8rem;
  }

  &::-webkit-scrollbar {
    width: 3px;
  }

  &::-webkit-scrollbar-track {
    background: #F0EBE3;
    border-radius: 4px;
  }

  &::-webkit-scrollbar-thumb {
    background: #C7A87B;
    border-radius: 4px;
  }
`;

const LogoLink = styled(Link)`
  display: inline-flex;
  align-items: center;
  gap: 10px;
  margin-bottom: 1.5rem;
  text-decoration: none;
  transition: opacity 0.2s ease;

  &:hover {
    opacity: 0.8;
  }
`;

const Logo = styled.img`
  height: 40px;
  width: auto;
  object-fit: contain;
`;

const LogoText = styled.span`
  font-size: 1.15rem;
  font-weight: 700;
  color: #1E1A17;
  letter-spacing: -0.3px;
  background: linear-gradient(135deg, #1E1A17 0%, #C7A87B 100%);
  -webkit-background-clip: text;
  -webkit-text-fill-color: transparent;
  background-clip: text;
`;

const WelcomeSection = styled.div`
  margin-bottom: 1.5rem;
`;

const Title = styled.h1`
  font-size: 1.6rem;
  font-weight: 700;
  color: #1E1A17;
  margin: 0 0 6px 0;
  letter-spacing: -0.5px;
  background: linear-gradient(135deg, #1E1A17 0%, #3A2E25 100%);
  -webkit-background-clip: text;
  -webkit-text-fill-color: transparent;
  background-clip: text;
`;

const Description = styled.p`
  font-size: 0.8rem;
  color: #9B8A77;
  margin: 0;
  line-height: 1.5;
  font-weight: 400;
`;

const Form = styled.form`
  display: flex;
  flex-direction: column;
  gap: 1rem;
`;

const InputRow = styled.div`
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 1rem;
`;

const InputWrapper = styled.div`
  display: flex;
  flex-direction: column;
  gap: 0.4rem;
`;

const Label = styled.label`
  font-size: 0.65rem;
  font-weight: 700;
  color: #6B5845;
  text-transform: uppercase;
  letter-spacing: 0.8px;
`;

const Input = styled.input`
  width: 100%;
  padding: 0.7rem 0;
  font-size: 0.85rem;
  border: none;
  border-bottom: 2px solid #E8E0D5;
  background: transparent;
  color: #1E1A17;
  transition: all 0.2s ease;
  box-sizing: border-box;
  font-family: inherit;

  &:focus {
    outline: none;
    border-bottom-color: #C7A87B;
    padding-bottom: 0.65rem;
  }

  &::placeholder {
    color: #C5B8A8;
    font-size: 0.8rem;
    font-weight: 400;
  }

  &:disabled {
    opacity: 0.5;
  }
`;

const ErrorText = styled.span`
  font-size: 0.6rem;
  color: #C0552A;
  font-weight: 500;
  margin-top: 2px;
`;

const HintText = styled.span`
  font-size: 0.6rem;
  color: #B0A090;
  margin-top: 2px;
`;

const SubmitButton = styled.button`
  width: 100%;
  padding: 0.8rem;
  margin-top: 0.3rem;
  background: linear-gradient(135deg, #1E1A17 0%, #2E2822 100%);
  border: none;
  border-radius: 12px;
  font-size: 0.8rem;
  font-weight: 600;
  color: #FFFFFF;
  cursor: pointer;
  transition: all 0.3s ease;
  letter-spacing: 0.5px;
  font-family: inherit;
  position: relative;
  overflow: hidden;

  &::before {
    content: '';
    position: absolute;
    top: 0;
    left: -100%;
    width: 100%;
    height: 100%;
    background: linear-gradient(90deg, transparent, rgba(255,255,255,0.1), transparent);
    transition: left 0.5s ease;
  }

  &:hover:not(:disabled) {
    background: linear-gradient(135deg, #2E2822 0%, #3A3028 100%);
    transform: translateY(-2px);
    box-shadow: 0 6px 16px rgba(30, 26, 23, 0.2);
    
    &::before {
      left: 100%;
    }
  }

  &:active:not(:disabled) {
    transform: translateY(0);
    box-shadow: 0 3px 10px rgba(30, 26, 23, 0.1);
  }

  &:disabled {
    opacity: 0.6;
    cursor: not-allowed;
  }
`;

// Divider with elegant "OR"
const Divider = styled.div`
  display: flex;
  align-items: center;
  text-align: center;
  margin: 0.8rem 0 0.6rem;

  &::before, &::after {
    content: '';
    flex: 1;
    border-bottom: 1px solid #E8E0D5;
  }

  span {
    margin: 0 12px;
    font-size: 0.65rem;
    font-weight: 500;
    color: #B5A898;
    letter-spacing: 0.5px;
    text-transform: uppercase;
  }
`;

// Social Buttons Container
const SocialButtons = styled.div`
  display: flex;
  gap: 12px;
  margin-bottom: 0.8rem;
`;

const SocialButton = styled.button`
  flex: 1;
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 10px;
  padding: 0.65rem 0;
  background: #FFFFFF;
  border: 1px solid #E8E0D5;
  border-radius: 12px;
  cursor: pointer;
  transition: all 0.2s ease;
  font-family: inherit;

  &:hover {
    background: #FAF8F5;
    border-color: #C7A87B;
    transform: translateY(-1px);
  }

  &:active {
    transform: translateY(0);
  }

  svg {
    width: 18px;
    height: 18px;
  }

  span {
    font-size: 0.75rem;
    font-weight: 500;
    color: #4A3E34;
    letter-spacing: 0.2px;
  }
`;

const FooterRow = styled.div`
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-top: 1rem;
  padding-top: 0.5rem;
  border-top: 1px solid #F0EBE3;
`;

const LoginLink = styled(Link)`
  font-size: 0.75rem;
  color: #9B8A77;
  text-decoration: none;
  transition: all 0.2s ease;

  strong {
    color: #C7A87B;
    font-weight: 600;
    transition: color 0.2s ease;
  }

  &:hover {
    color: #6B5845;

    strong {
      color: #B08040;
    }
  }
`;

const TermsLink = styled.a`
  font-size: 0.6rem;
  color: #B5A898;
  text-decoration: none;
  transition: color 0.2s ease;
  cursor: pointer;

  &:hover {
    color: #C7A87B;
    text-decoration: underline;
  }
`;

const TermsSeparator = styled.span`
  font-size: 0.6rem;
  color: #B5A898;
  margin: 0 4px;
`;

const MessageBanner = styled.div`
  padding: 0.7rem 1rem;
  border-radius: 12px;
  margin-bottom: 1rem;
  font-size: 0.75rem;
  font-weight: 500;
  background: ${({ type }) => type === 'success' ? '#F0F5EE' : '#FEF2EE'};
  color: ${({ type }) => type === 'success' ? '#3D6B35' : '#C0552A'};
  border: 1px solid ${({ type }) => type === 'success' ? '#CBE0C5' : '#EEDDD5'};
  line-height: 1.4;
`;

const StrengthIndicator = styled.div`
  display: flex;
  gap: 4px;
  margin-top: 4px;
`;

const StrengthBar = styled.div`
  flex: 1;
  height: 2px;
  background: ${({ $active, $color }) => $active ? $color : '#E8E0D5'};
  border-radius: 2px;
  transition: all 0.3s ease;
`;

// ======================
// MODAL COMPONENTS
// ======================
const ModalOverlay = styled.div`
  position: fixed;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
  background: rgba(30, 26, 23, 0.75);
  backdrop-filter: blur(4px);
  display: flex;
  align-items: center;
  justify-content: center;
  z-index: 1000;
  animation: ${modalFadeIn} 0.2s ease;
`;

const ModalContainer = styled.div`
  width: min(560px, 90vw);
  max-height: 80vh;
  background: #FFFFFF;
  border-radius: 24px;
  box-shadow: 0 25px 50px -12px rgba(0, 0, 0, 0.35);
  animation: ${modalSlideUp} 0.3s cubic-bezier(0.16, 1, 0.3, 1);
  overflow: hidden;
  display: flex;
  flex-direction: column;
`;

const ModalHeader = styled.div`
  padding: 1.25rem 1.5rem;
  border-bottom: 1px solid #F0EBE3;
  display: flex;
  align-items: center;
  justify-content: space-between;
  background: #FFFFFF;
`;

const ModalTitle = styled.h2`
  font-size: 1.2rem;
  font-weight: 700;
  color: #1E1A17;
  margin: 0;
  letter-spacing: -0.3px;
  background: linear-gradient(135deg, #1E1A17 0%, #C7A87B 100%);
  -webkit-background-clip: text;
  -webkit-text-fill-color: transparent;
  background-clip: text;
`;

const CloseButton = styled.button`
  background: none;
  border: none;
  cursor: pointer;
  font-size: 1.5rem;
  line-height: 1;
  color: #B5A898;
  transition: all 0.2s ease;
  padding: 4px 8px;
  border-radius: 8px;

  &:hover {
    color: #C0552A;
    background: #FEF2EE;
  }
`;

const ModalContent = styled.div`
  padding: 1.5rem;
  overflow-y: auto;
  flex: 1;

  &::-webkit-scrollbar {
    width: 4px;
  }

  &::-webkit-scrollbar-track {
    background: #F0EBE3;
    border-radius: 4px;
  }

  &::-webkit-scrollbar-thumb {
    background: #C7A87B;
    border-radius: 4px;
  }
`;

const ModalSection = styled.div`
  margin-bottom: 1.5rem;

  &:last-child {
    margin-bottom: 0;
  }
`;

const ModalSubtitle = styled.h3`
  font-size: 0.85rem;
  font-weight: 700;
  color: #6B5845;
  text-transform: uppercase;
  letter-spacing: 0.8px;
  margin: 0 0 0.75rem 0;
`;

const ModalText = styled.p`
  font-size: 0.8rem;
  line-height: 1.6;
  color: #4A3E34;
  margin: 0 0 0.75rem 0;
`;

const ModalList = styled.ul`
  margin: 0.5rem 0 0.75rem 1.25rem;
  padding: 0;
`;

const ModalListItem = styled.li`
  font-size: 0.8rem;
  line-height: 1.6;
  color: #4A3E34;
  margin-bottom: 0.4rem;
`;

const ModalHighlight = styled.span`
  color: #C7A87B;
  font-weight: 600;
`;

const ModalBadge = styled.div`
  display: inline-block;
  background: #F0EBE3;
  padding: 0.2rem 0.6rem;
  border-radius: 20px;
  font-size: 0.65rem;
  font-weight: 600;
  color: #C7A87B;
  letter-spacing: 0.3px;
  margin-right: 0.5rem;
`;

const LastUpdated = styled.div`
  margin-top: 1.5rem;
  padding-top: 1rem;
  border-top: 1px solid #F0EBE3;
  font-size: 0.6rem;
  color: #B5A898;
  text-align: right;
`;

// ======================
// SVG ICONS (Real logos, no emojis)
// ======================
const GoogleIcon = () => (
  <svg viewBox="0 0 24 24" width="18" height="18" xmlns="http://www.w3.org/2000/svg">
    <path d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" fill="#4285F4" />
    <path d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" fill="#34A853" />
    <path d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z" fill="#FBBC05" />
    <path d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" fill="#EA4335" />
  </svg>
);

const GithubIcon = () => (
  <svg viewBox="0 0 24 24" width="18" height="18" xmlns="http://www.w3.org/2000/svg" fill="#1E1A17">
    <path d="M12 2C6.48 2 2 6.48 2 12c0 4.42 2.87 8.17 6.84 9.49.5.09.68-.21.68-.48 0-.24-.01-.88-.01-1.72-2.78.6-3.37-1.34-3.37-1.34-.46-1.16-1.11-1.47-1.11-1.47-.91-.62.07-.61.07-.61 1 .07 1.53 1.03 1.53 1.03.89 1.52 2.34 1.08 2.91.83.09-.65.35-1.09.63-1.34-2.22-.25-4.55-1.11-4.55-4.94 0-1.09.39-1.98 1.03-2.68-.1-.25-.45-1.27.1-2.64 0 0 .84-.27 2.75 1.02.8-.22 1.65-.33 2.5-.33.85 0 1.7.11 2.5.33 1.91-1.29 2.75-1.02 2.75-1.02.55 1.37.2 2.39.1 2.64.64.7 1.03 1.59 1.03 2.68 0 3.84-2.34 4.68-4.57 4.93.36.31.68.92.68 1.85 0 1.34-.01 2.42-.01 2.75 0 .27.18.58.69.48C19.13 20.17 22 16.42 22 12c0-5.52-4.48-10-10-10z" />
  </svg>
);

const MicrosoftIcon = () => (
  <svg viewBox="0 0 24 24" width="18" height="18" xmlns="http://www.w3.org/2000/svg">
    <path d="M11.4 11.4H2.6V2.6h8.8v8.8zM2.6 21.4h8.8v-8.8H2.6v8.8zM21.4 11.4h-8.8V2.6h8.8v8.8zM21.4 21.4h-8.8v-8.8h8.8v8.8z" fill="#F25022" />
    <path d="M21.4 21.4h-8.8v-8.8h8.8v8.8z" fill="#7FBA00" />
    <path d="M21.4 11.4h-8.8V2.6h8.8v8.8z" fill="#00A4EF" />
    <path d="M11.4 21.4H2.6v-8.8h8.8v8.8z" fill="#FFB900" />
  </svg>
);

// ======================
// MAIN COMPONENT
// ======================
const SignUp = () => {
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    password: '',
    confirmPassword: ''
  });
  const [loading, setLoading] = useState(false);
  const [socialLoading, setSocialLoading] = useState(null);
  const [message, setMessage] = useState(null);
  const [errors, setErrors] = useState({});
  const [passwordStrength, setPasswordStrength] = useState(0);
  const [activeModal, setActiveModal] = useState(null); // 'terms' or 'privacy'
  const navigate = useNavigate();


    // Handle OAuth callback for signup
  useEffect(() => {
    const urlParams = new URLSearchParams(window.location.search);
    const oauthToken = urlParams.get('oauth_token');
    const oauthProvider = urlParams.get('oauth_provider');
    const oauthError = urlParams.get('oauth_error');
    
    if (oauthError) {
      setMessage({ 
        type: 'error', 
        text: `${oauthProvider || 'OAuth'} sign up failed. Please try again.` 
      });
      window.history.replaceState({}, '', window.location.pathname);
      return;
    }
    
    if (oauthToken) {
      localStorage.setItem('authToken', oauthToken);
      setMessage({ 
        type: 'success', 
        text: `Account created with ${oauthProvider}! Redirecting...` 
      });
      setTimeout(() => {
        navigate('/processing');
      }, 1500);
      window.history.replaceState({}, '', window.location.pathname);
    }
  }, [navigate]);

  const calculatePasswordStrength = (password) => {
    let strength = 0;
    if (password.length >= 8) strength++;
    if (password.match(/[a-z]/) && password.match(/[A-Z]/)) strength++;
    if (password.match(/[0-9]/)) strength++;
    if (password.match(/[^a-zA-Z0-9]/)) strength++;
    return strength;
  };

  const handlePasswordChange = (e) => {
    const { value } = e.target;
    setFormData(prev => ({ ...prev, password: value }));
    setPasswordStrength(calculatePasswordStrength(value));
    if (errors.password) {
      setErrors(prev => ({ ...prev, password: '' }));
    }
  };

  const validateForm = () => {
    const newErrors = {};

    if (!formData.name.trim()) {
      newErrors.name = 'Name is required';
    }

    if (!formData.email) {
      newErrors.email = 'Email is required';
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(formData.email)) {
      newErrors.email = 'Enter a valid email';
    }

    if (!formData.password) {
      newErrors.password = 'Password is required';
    } else if (formData.password.length < 8) {
      newErrors.password = 'Minimum 8 characters';
    }

    if (formData.password !== formData.confirmPassword) {
      newErrors.confirmPassword = "Passwords don't match";
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
    if (errors[name]) {
      setErrors(prev => ({ ...prev, [name]: '' }));
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    console.log('=== FORM SUBMITTED ===', formData);

    if (!validateForm()) return;

    setLoading(true);
    setMessage(null);

    try {
      const response = await fetch('http://localhost:5001/api/users/addUser', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: formData.name.trim(),
          email: formData.email.toLowerCase().trim(),
          password: formData.password,
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || data.message || 'Registration failed');
      }

      setMessage({
        type: 'success',
        text: 'Account created! Check your email to activate your account.'
      });

      setFormData({ name: '', email: '', password: '', confirmPassword: '' });
      setPasswordStrength(0);

      setTimeout(() => navigate('/login'), 3000);

    } catch (error) {
      setMessage({
        type: 'error',
        text: error.message || 'Registration failed. Please try again.'
      });
    } finally {
      setLoading(false);
    }
  };

  // Social sign-up handlers with real OAuth
  const handleSocialSignUp = (provider) => {
    setSocialLoading(provider);
    
    const oauthUrls = {
      Google: 'http://localhost:5001/api/oauth/google',
      GitHub: 'http://localhost:5001/api/oauth/github',
      Microsoft: 'http://localhost:5001/api/oauth/microsoft'
    };
    
    window.location.href = oauthUrls[provider];
  };

  const getStrengthColor = () => {
    if (passwordStrength <= 1) return '#C0552A';
    if (passwordStrength === 2) return '#E8A84C';
    if (passwordStrength === 3) return '#C7A87B';
    return '#7EC87E';
  };

  const getStrengthText = () => {
    if (passwordStrength <= 1) return 'Weak';
    if (passwordStrength === 2) return 'Fair';
    if (passwordStrength === 3) return 'Good';
    return 'Strong';
  };

  const openModal = (type) => setActiveModal(type);
  const closeModal = () => setActiveModal(null);

  // Modal content components
  const TermsModal = () => (
    <ModalOverlay onClick={closeModal}>
      <ModalContainer onClick={(e) => e.stopPropagation()}>
        <ModalHeader>
          <ModalTitle>Terms of Service</ModalTitle>
          <CloseButton onClick={closeModal}>✕</CloseButton>
        </ModalHeader>
        <ModalContent>
          <ModalSection>
            <ModalBadge>Effective from Jan 1, 2024</ModalBadge>
            <ModalText>
              Welcome to <ModalHighlight>EyePulse</ModalHighlight>. By accessing or using our AI-powered surveillance 
              and anomaly detection platform, you agree to be bound by these Terms of Service.
            </ModalText>
          </ModalSection>

          <ModalSection>
            <ModalSubtitle>1. Service Description</ModalSubtitle>
            <ModalText>
              EyePulse provides real-time video surveillance analysis using artificial intelligence to detect 
              anomalies, unusual activities, and security threats. Our platform processes video feeds from 
              authorized cameras to generate alerts and insights for security monitoring purposes.
            </ModalText>
          </ModalSection>

          <ModalSection>
            <ModalSubtitle>2. User Obligations</ModalSubtitle>
            <ModalList>
              <ModalListItem>You must provide accurate and complete registration information</ModalListItem>
              <ModalListItem>You are responsible for maintaining the security of your account credentials</ModalListItem>
              <ModalListItem>You shall not use the service for any illegal or unauthorized purpose</ModalListItem>
              <ModalListItem>You shall not attempt to reverse engineer or bypass our security measures</ModalListItem>
              <ModalListItem>You must comply with all applicable local, state, and federal surveillance laws</ModalListItem>
            </ModalList>
          </ModalSection>

          <ModalSection>
            <ModalSubtitle>3. AI & Data Processing</ModalSubtitle>
            <ModalText>
              Our AI models analyze video streams in real-time to detect anomalies. By using EyePulse, you acknowledge that:
            </ModalText>
            <ModalList>
              <ModalListItem>Video data is processed using computer vision algorithms</ModalListItem>
              <ModalListItem>Detection accuracy may vary based on environmental conditions</ModalListItem>
              <ModalListItem>False positives and false negatives may occur</ModalListItem>
              <ModalListItem>Critical decisions should be reviewed by human operators</ModalListItem>
            </ModalList>
          </ModalSection>

          <ModalSection>
            <ModalSubtitle>4. Privacy & Data Protection</ModalSubtitle>
            <ModalText>
              We take data privacy seriously. All video feeds are encrypted in transit and at rest. 
              For detailed information about how we collect, use, and protect your data, please refer to our 
              <TermsLink onClick={() => { closeModal(); setTimeout(() => openModal('privacy'), 100); }}> Privacy Policy</TermsLink>.
            </ModalText>
          </ModalSection>

          <ModalSection>
            <ModalSubtitle>5. Limitations of Liability</ModalSubtitle>
            <ModalText>
              EyePulse provides AI-powered surveillance as a supporting tool, not as a replacement for human security personnel. 
              We are not liable for any damages resulting from missed detections, false alerts, or system downtime. 
              Users assume full responsibility for security decisions made based on our platform.
            </ModalText>
          </ModalSection>

          <ModalSection>
            <ModalSubtitle>6. Service Modifications</ModalSubtitle>
            <ModalText>
              We reserve the right to modify, suspend, or discontinue any part of the service at any time. 
              Material changes to these terms will be communicated via email or through the platform.
            </ModalText>
          </ModalSection>

          <LastUpdated>Last updated: January 1, 2024</LastUpdated>
        </ModalContent>
      </ModalContainer>
    </ModalOverlay>
  );

  const PrivacyModal = () => (
    <ModalOverlay onClick={closeModal}>
      <ModalContainer onClick={(e) => e.stopPropagation()}>
        <ModalHeader>
          <ModalTitle>Privacy Policy</ModalTitle>
          <CloseButton onClick={closeModal}>✕</CloseButton>
        </ModalHeader>
        <ModalContent>
          <ModalSection>
            <ModalBadge>GDPR Compliant</ModalBadge>
            <ModalText>
              At <ModalHighlight>EyePulse</ModalHighlight>, we are committed to protecting your privacy and handling your data 
              with transparency. This policy explains how we collect, use, and safeguard information when you use our 
              AI surveillance platform.
            </ModalText>
          </ModalSection>

          <ModalSection>
            <ModalSubtitle>Information We Collect</ModalSubtitle>
            <ModalList>
              <ModalListItem><ModalHighlight>Account Information:</ModalHighlight> Name, email address, and authentication credentials</ModalListItem>
              <ModalListItem><ModalHighlight>Video Feeds:</ModalHighlight> Live and recorded surveillance footage from authorized cameras</ModalListItem>
              <ModalListItem><ModalHighlight>Detection Data:</ModalHighlight> Anomaly events, timestamps, confidence scores, and bounding box coordinates</ModalListItem>
              <ModalListItem><ModalHighlight>Usage Analytics:</ModalHighlight> Platform interactions, alert acknowledgments, and feature usage patterns</ModalListItem>
              <ModalListItem><ModalHighlight>Device Information:</ModalHighlight> IP addresses, browser types, and access timestamps for security auditing</ModalListItem>
            </ModalList>
          </ModalSection>

          <ModalSection>
            <ModalSubtitle>How We Use Your Data</ModalSubtitle>
            <ModalList>
              <ModalListItem>Operate and maintain the anomaly detection service</ModalListItem>
              <ModalListItem>Improve AI model accuracy through anonymized training data</ModalListItem>
              <ModalListItem>Generate security alerts and incident reports</ModalListItem>
              <ModalListItem>Comply with legal obligations and security audits</ModalListItem>
              <ModalListItem>Communicate service updates and critical notifications</ModalListItem>
            </ModalList>
          </ModalSection>

          <ModalSection>
            <ModalSubtitle>Data Retention</ModalSubtitle>
            <ModalText>
              Video footage is retained according to your organization's retention policy (default: 30 days). 
              Detection logs are stored for 90 days for audit purposes. You may request data deletion at any time 
              by contacting our support team.
            </ModalText>
          </ModalSection>

          <ModalSection>
            <ModalSubtitle>Data Sharing & Third Parties</ModalSubtitle>
            <ModalText>
              We do not sell your personal data. We may share information with:
            </ModalText>
            <ModalList>
              <ModalListItem><ModalHighlight>Service Providers:</ModalHighlight> Cloud hosting, CDN, and analytics partners bound by confidentiality</ModalListItem>
              <ModalListItem><ModalHighlight>Legal Authorities:</ModalHighlight> When required by law or to protect safety and security</ModalListItem>
              <ModalListItem><ModalHighlight>Your Organization:</ModalHighlight> As requested by authorized administrators</ModalListItem>
            </ModalList>
          </ModalSection>

          <ModalSection>
            <ModalSubtitle>Security Measures</ModalSubtitle>
            <ModalText>
              We implement enterprise-grade security including:
            </ModalText>
            <ModalList>
              <ModalListItem>End-to-end encryption for all video streams (TLS 1.3)</ModalListItem>
              <ModalListItem>Role-based access control (RBAC) for sensitive data</ModalListItem>
              <ModalListItem>Regular security audits and penetration testing</ModalListItem>
              <ModalListItem>Multi-factor authentication support</ModalListItem>
            </ModalList>
          </ModalSection>

          <ModalSection>
            <ModalSubtitle>Your Rights</ModalSubtitle>
            <ModalText>
              Depending on your jurisdiction, you may have the right to:
            </ModalText>
            <ModalList>
              <ModalListItem>Access, correct, or delete your personal data</ModalListItem>
              <ModalListItem>Export your data in a portable format</ModalListItem>
              <ModalListItem>Opt out of certain data processing activities</ModalListItem>
              <ModalListItem>Lodge a complaint with supervisory authorities</ModalListItem>
            </ModalList>
          </ModalSection>

          <LastUpdated>Last updated: January 1, 2024</LastUpdated>
        </ModalContent>
      </ModalContainer>
    </ModalOverlay>
  );

  return (
    <Container>
      <Card>
        {/* Left — Video Panel (EXACTLY preserved) */}
        <VisualSide>
          <StyledVideo autoPlay loop muted playsInline>
            <source src={cameraVideo} type="video/mp4" />
          </StyledVideo>
          <VideoOverlay />

          <BrandBadge>
            <BrandDot />
            <BrandLabel>EyePulse</BrandLabel>
          </BrandBadge>

          <VisualContent>
            <VisualTitle>Intelligent Surveillance</VisualTitle>
            <VisualSubtitle>
              Real-time monitoring & anomaly detection<br />
              powered by computer vision.
            </VisualSubtitle>
            <StatusRow>
              <StatusDot />
              <StatusText>Live monitoring active</StatusText>
            </StatusRow>
          </VisualContent>
        </VisualSide>

        {/* Right — Form Panel */}
        <FormSide>
          <LogoLink to="/">
            <Logo src={logoImage} alt="EyePulse" />
            <LogoText>EyePulse</LogoText>
          </LogoLink>

          <WelcomeSection>
            <Title>Create account</Title>
            <Description>Join the future of intelligent surveillance</Description>
          </WelcomeSection>

          {message && (
            <MessageBanner type={message.type}>
              {message.text}
            </MessageBanner>
          )}

          <Form onSubmit={handleSubmit}>
            <InputRow>
              <InputWrapper>
                <Label>Full name</Label>
                <Input
                  type="text"
                  name="name"
                  value={formData.name}
                  onChange={handleChange}
                  placeholder="John Doe"
                  disabled={loading || socialLoading}
                />
                {errors.name && <ErrorText>{errors.name}</ErrorText>}
              </InputWrapper>

              <InputWrapper>
                <Label>Email address</Label>
                <Input
                  type="email"
                  name="email"
                  value={formData.email}
                  onChange={handleChange}
                  placeholder="hello@eyepulse.com"
                  disabled={loading || socialLoading}
                />
                {errors.email && <ErrorText>{errors.email}</ErrorText>}
              </InputWrapper>
            </InputRow>

            <InputRow>
              <InputWrapper>
                <Label>Password</Label>
                <Input
                  type="password"
                  name="password"
                  value={formData.password}
                  onChange={handlePasswordChange}
                  placeholder="8+ characters"
                  disabled={loading || socialLoading}
                />
                {errors.password && <ErrorText>{errors.password}</ErrorText>}
                {!errors.password && formData.password && (
                  <>
                    <StrengthIndicator>
                      {[...Array(4)].map((_, i) => (
                        <StrengthBar 
                          key={i} 
                          $active={i < passwordStrength}
                          $color={getStrengthColor()}
                        />
                      ))}
                    </StrengthIndicator>
                    <HintText>
                      Password strength: {getStrengthText()}
                    </HintText>
                  </>
                )}
                {!formData.password && <HintText>Minimum 8 characters</HintText>}
              </InputWrapper>

              <InputWrapper>
                <Label>Confirm password</Label>
                <Input
                  type="password"
                  name="confirmPassword"
                  value={formData.confirmPassword}
                  onChange={handleChange}
                  placeholder="Repeat password"
                  disabled={loading || socialLoading}
                />
                {errors.confirmPassword && <ErrorText>{errors.confirmPassword}</ErrorText>}
                {!errors.confirmPassword && formData.confirmPassword && formData.password === formData.confirmPassword && (
                  <HintText>Passwords match</HintText>
                )}
              </InputWrapper>
            </InputRow>

            <SubmitButton type="submit" disabled={loading || socialLoading}>
              {loading ? 'Creating account...' : 'Create account'}
            </SubmitButton>
          </Form>

          {/* Elegant Divider */}
          <Divider>
            <span>Or continue with</span>
          </Divider>

          {/* Social Buttons with official-looking logos */}
          <SocialButtons>
            <SocialButton 
              onClick={() => handleSocialSignUp('Google')}
              disabled={loading || socialLoading}
            >
              <GoogleIcon />
              <span>Google</span>
            </SocialButton>
            <SocialButton 
              onClick={() => handleSocialSignUp('GitHub')}
              disabled={loading || socialLoading}
            >
              <GithubIcon />
              <span>GitHub</span>
            </SocialButton>
            <SocialButton 
              onClick={() => handleSocialSignUp('Microsoft')}
              disabled={loading || socialLoading}
            >
              <MicrosoftIcon />
              <span>Microsoft</span>
            </SocialButton>
          </SocialButtons>

          <FooterRow>
            <LoginLink to="/login">
              Have an account? <strong>Sign in</strong>
            </LoginLink>
            <div>
              <TermsLink onClick={() => openModal('terms')}>Terms</TermsLink>
              <TermsSeparator>·</TermsSeparator>
              <TermsLink onClick={() => openModal('privacy')}>Privacy</TermsLink>
            </div>
          </FooterRow>
        </FormSide>
      </Card>

      {/* Modals */}
      {activeModal === 'terms' && <TermsModal />}
      {activeModal === 'privacy' && <PrivacyModal />}
    </Container>
  );
};

export default SignUp;