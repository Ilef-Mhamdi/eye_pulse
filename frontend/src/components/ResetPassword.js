import React, { useState } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import styled, { keyframes, createGlobalStyle } from 'styled-components';
import axios from "axios";
import { 
  FiLock, FiCheckCircle, FiAlertCircle, FiEye, FiEyeOff, FiShield, 
  FiArrowLeft, FiKey, FiClock, FiRefreshCw, FiCheck, FiX,
  FiArrowRight, FiShield as FiShieldSolid, FiServer
} from 'react-icons/fi';

// ======================
// ANIMATIONS
// ======================
const slideUp = keyframes`
  from { opacity: 0; transform: translateY(20px); }
  to { opacity: 1; transform: translateY(0); }
`;

const modalFadeIn = keyframes`
  from { opacity: 0; backdrop-filter: blur(0px); }
  to { opacity: 1; backdrop-filter: blur(4px); }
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

const successCheck = keyframes`
  0% { transform: scale(0); opacity: 0; }
  50% { transform: scale(1.2); }
  100% { transform: scale(1); opacity: 1; }
`;

const rotateSlow = keyframes`
  from { transform: rotate(0deg); }
  to { transform: rotate(360deg); }
`;

// ======================
// STYLED COMPONENTS
// ======================
const GlobalStyle = createGlobalStyle`
  @import url('https://fonts.googleapis.com/css2?family=Inter:opsz,wght@14..32,300;14..32,400;14..32,500;14..32,600;14..32,700&display=swap');
  
  * {
    margin: 0;
    padding: 0;
    box-sizing: border-box;
  }
  
  body {
    font-family: 'Inter', -apple-system, BlinkMacSystemFont, sans-serif;
    background: #F5F0EA;
  }
`;

const Container = styled.div`
  min-height: 100vh;
  display: flex;
  align-items: center;
  justify-content: center;
  background: linear-gradient(135deg, #F5F0EA 0%, #EDE5DB 100%);
  padding: 2rem;
  position: relative;
  overflow: hidden;
`;

const BackgroundPattern = styled.div`
  position: absolute;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
  opacity: 0.12;
  pointer-events: none;
  overflow: hidden;
  
  .pattern-grid {
    position: absolute;
    width: 200%;
    height: 200%;
    top: -50%;
    left: -50%;
    display: grid;
    grid-template-columns: repeat(12, 1fr);
    grid-template-rows: repeat(12, 1fr);
    animation: ${rotateSlow} 60s linear infinite;
  }
  
  .pattern-item {
    display: flex;
    align-items: center;
    justify-content: center;
    font-size: 2rem;
    color: #C7A87B;
    filter: drop-shadow(0 0 2px rgba(199,168,123,0.3));
  }
`;

const ResetContainer = styled.div`
  max-width: 460px;
  width: 100%;
  animation: ${slideUp} 0.5s ease;
  position: relative;
  z-index: 1;
`;

const Header = styled.div`
  text-align: center;
  margin-bottom: 1.5rem;
`;

const Logo = styled.div`
  display: inline-flex;
  align-items: center;
  gap: 10px;
  margin-bottom: 1rem;
  
  svg {
    font-size: 1.6rem;
    color: #C7A87B;
  }
  
  span {
    font-size: 0.9rem;
    font-weight: 500;
    letter-spacing: 3px;
    color: #2E241F;
  }
`;

const Title = styled.h1`
  font-size: 1.6rem;
  font-weight: 600;
  color: #1E1A17;
  margin-bottom: 0.25rem;
  letter-spacing: -0.5px;
`;

const Subtitle = styled.p`
  color: #9B8A77;
  font-size: 0.85rem;
`;

const Card = styled.div`
  background: white;
  border-radius: 24px;
  padding: 1.75rem;
  box-shadow: 0 10px 30px -12px rgba(0, 0, 0, 0.1);
  margin-bottom: 1rem;
  position: relative;
  z-index: 2;
`;

const SecurityBadge = styled.div`
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 8px;
  margin-bottom: 1.25rem;
  padding: 0.4rem;
  background: #F8F6F3;
  border-radius: 100px;
  width: fit-content;
  margin-left: auto;
  margin-right: auto;
  
  svg {
    font-size: 0.7rem;
    color: #C7A87B;
  }
  
  span {
    font-size: 0.65rem;
    color: #8B6946;
    font-weight: 500;
  }
`;

const Form = styled.form`
  display: flex;
  flex-direction: column;
  gap: 1rem;
`;

const InputGroup = styled.div`
  display: flex;
  flex-direction: column;
  gap: 0.4rem;
`;

const Label = styled.label`
  font-size: 0.7rem;
  font-weight: 600;
  color: #6B5845;
  display: flex;
  align-items: center;
  gap: 6px;
  
  svg {
    font-size: 0.75rem;
    color: #C7A87B;
  }
`;

const InputWrapper = styled.div`
  position: relative;
`;

const Input = styled.input`
  width: 100%;
  padding: 0.8rem 1rem;
  font-size: 0.9rem;
  border: 2px solid ${props => props.$error ? '#C0552A' : '#E8E0D5'};
  border-radius: 12px;
  background: white;
  transition: all 0.2s;
  padding-right: 2.8rem;
  
  // Disable browser's native password toggle button
  &::-ms-reveal,
  &::-ms-clear {
    display: none;
  }
  
  &[type="password"]::-webkit-credentials-auto-fill-button,
  &[type="password"]::-webkit-password-toggle-button {
    display: none !important;
    visibility: hidden;
    pointer-events: none;
  }
  
  &:focus {
    outline: none;
    border-color: #C7A87B;
  }
  
  &::placeholder {
    color: #C5B8A8;
  }
`;

const ToggleButton = styled.button`
  position: absolute;
  right: 12px;
  top: 50%;
  transform: translateY(-50%);
  background: none;
  border: none;
  cursor: pointer;
  color: #B5A898;
  padding: 4px;
  display: flex;
  align-items: center;
  justify-content: center;
  z-index: 3;
  
  &:hover {
    color: #C7A87B;
  }
`;

const StrengthSection = styled.div`
  background: #F8F6F3;
  border-radius: 12px;
  padding: 0.75rem;
  margin-top: 0.25rem;
`;

const StrengthHeader = styled.div`
  display: flex;
  justify-content: space-between;
  margin-bottom: 0.5rem;
  font-size: 0.65rem;
  color: #6B5845;
`;

const StrengthBar = styled.div`
  height: 3px;
  background: #E8E0D5;
  border-radius: 3px;
  overflow: hidden;
  margin-bottom: 0.5rem;
`;

const StrengthFill = styled.div`
  width: ${props => props.$width}%;
  height: 100%;
  background: ${props => props.$color};
  transition: width 0.3s;
`;

const RequirementList = styled.div`
  display: flex;
  flex-wrap: wrap;
  gap: 0.5rem;
  margin-top: 0.5rem;
`;

const Requirement = styled.span`
  font-size: 0.6rem;
  display: flex;
  align-items: center;
  gap: 4px;
  color: ${props => props.$met ? '#3D6B35' : '#B5A898'};
  
  svg {
    font-size: 0.65rem;
  }
`;

const MatchMessage = styled.div`
  font-size: 0.65rem;
  margin-top: 0.4rem;
  display: flex;
  align-items: center;
  gap: 6px;
  color: ${props => props.$match ? '#3D6B35' : '#C0552A'};
`;

const SubmitButton = styled.button`
  width: 100%;
  padding: 0.85rem;
  margin-top: 0.25rem;
  background: #1E1A17;
  border: none;
  border-radius: 12px;
  font-size: 0.85rem;
  font-weight: 600;
  color: white;
  cursor: pointer;
  transition: all 0.2s;
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 8px;
  
  &:hover:not(:disabled) {
    background: #C7A87B;
    transform: translateY(-1px);
  }
  
  &:disabled {
    opacity: 0.6;
    cursor: not-allowed;
  }
`;

const BackLink = styled(Link)`
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 6px;
  color: #9B8A77;
  text-decoration: none;
  font-size: 0.75rem;
  transition: color 0.2s;
  margin-top: 1rem;
  
  &:hover {
    color: #C7A87B;
  }
`;

const InfoWrapper = styled.div`
  display: flex;
  justify-content: center;
  gap: 1.5rem;
  padding: 0.75rem 0;
  background: rgba(255,255,255,0.5);
  border-radius: 16px;
  margin-bottom: 0.5rem;
  backdrop-filter: blur(4px);
`;

const InfoItem = styled.div`
  display: flex;
  align-items: center;
  gap: 6px;
  font-size: 0.7rem;
  
  svg {
    font-size: 0.7rem;
    color: #C7A87B;
  }
  
  .label {
    color: #9B8A77;
  }
  
  .value {
    font-weight: 600;
    color: #2E241F;
  }
`;

const MessageBanner = styled.div`
  padding: 0.65rem 1rem;
  border-radius: 12px;
  margin-bottom: 1rem;
  font-size: 0.75rem;
  display: flex;
  align-items: center;
  gap: 10px;
  background: ${props => props.$type === 'error' ? '#FEF2EE' : '#F0F5EE'};
  color: ${props => props.$type === 'error' ? '#C0552A' : '#3D6B35'};
  border: 1px solid ${props => props.$type === 'error' ? '#EEDDD5' : '#CBE0C5'};
`;

const SuccessCard = styled.div`
  text-align: center;
  padding: 1.5rem;
  
  .check {
    width: 56px;
    height: 56px;
    background: #7EC87E;
    border-radius: 50%;
    display: flex;
    align-items: center;
    justify-content: center;
    margin: 0 auto 1.25rem;
    animation: ${successCheck} 0.5s ease;
    
    svg {
      font-size: 1.8rem;
      color: white;
    }
  }
  
  h2 {
    font-size: 1.3rem;
    color: #2E241F;
    margin-bottom: 0.5rem;
  }
  
  p {
    color: #9B8A77;
    font-size: 0.8rem;
    margin-bottom: 1.25rem;
  }
`;

const ModalOverlay = styled.div`
  position: fixed;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
  background: rgba(30, 26, 23, 0.8);
  backdrop-filter: blur(4px);
  display: flex;
  align-items: center;
  justify-content: center;
  z-index: 1000;
  animation: ${modalFadeIn} 0.2s ease;
`;

const Modal = styled.div`
  background: white;
  border-radius: 24px;
  width: min(380px, 90%);
  animation: ${modalSlideUp} 0.3s ease;
  overflow: hidden;
`;

const ModalHeader = styled.div`
  padding: 1rem 1.25rem;
  background: #FEF2EE;
  display: flex;
  align-items: center;
  gap: 10px;
  
  svg {
    color: #C0552A;
    font-size: 1.1rem;
  }
  
  h3 {
    color: #C0552A;
    font-size: 0.95rem;
  }
`;

const ModalBody = styled.div`
  padding: 1.25rem;
  
  p {
    color: #5E4B38;
    font-size: 0.8rem;
    line-height: 1.5;
  }
`;

const ModalFooter = styled.div`
  display: flex;
  gap: 1rem;
  padding: 0 1.25rem 1.25rem;
`;

const ModalButton = styled.button`
  flex: 1;
  padding: 0.65rem;
  border-radius: 12px;
  font-weight: 600;
  font-size: 0.8rem;
  cursor: pointer;
  transition: all 0.2s;
  background: ${props => props.$primary ? '#1E1A17' : 'transparent'};
  border: ${props => props.$primary ? 'none' : '1px solid #E8E0D5'};
  color: ${props => props.$primary ? 'white' : '#6B5845'};
  
  &:hover {
    background: ${props => props.$primary ? '#C7A87B' : '#F8F6F3'};
  }
`;

// ======================
// MAIN COMPONENT
// ======================
const ResetPassword = () => {
  const { token } = useParams();
  const navigate = useNavigate();
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showNew, setShowNew] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState(null);
  const [showModal, setShowModal] = useState(false);
  const [success, setSuccess] = useState(false);

  const calculateStrength = (pwd) => {
    let score = 0;
    if (pwd.length >= 8) score++;
    if (/[A-Z]/.test(pwd)) score++;
    if (/[0-9]/.test(pwd)) score++;
    if (/[^a-zA-Z0-9]/.test(pwd)) score++;
    return score;
  };

  const strength = calculateStrength(newPassword);
  
  const strengthConfig = {
    0: { text: 'Very Weak', color: '#C0552A', width: 25 },
    1: { text: 'Weak', color: '#C0552A', width: 25 },
    2: { text: 'Fair', color: '#E8A84C', width: 50 },
    3: { text: 'Good', color: '#C7A87B', width: 75 },
    4: { text: 'Strong', color: '#7EC87E', width: 100 }
  };
  
  const currentStrength = strengthConfig[strength] || strengthConfig[0];

  const requirements = {
    length: newPassword.length >= 8,
    uppercase: /[A-Z]/.test(newPassword),
    number: /[0-9]/.test(newPassword),
    special: /[^a-zA-Z0-9]/.test(newPassword)
  };

  const allMet = Object.values(requirements).every(Boolean);
  const match = newPassword === confirmPassword && newPassword !== '';

  const handleSubmit = async (e) => {
    e.preventDefault();
    
    if (!allMet) {
      setMessage({ type: 'error', text: 'Please meet all password requirements' });
      return;
    }
    
    if (!match) {
      setMessage({ type: 'error', text: 'Passwords do not match' });
      return;
    }
    
    setLoading(true);
    setMessage(null);
    
    try {
      await axios.post(
        `http://localhost:5001/api/users/reset-password/${token}`,
        { newPassword, confirmPassword }
      );
      setSuccess(true);
      setTimeout(() => navigate('/login'), 2000);
    } catch (err) {
      setMessage({ type: 'error', text: err.response?.data?.message || 'Reset failed. Link may have expired.' });
      setShowModal(true);
    } finally {
      setLoading(false);
    }
  };

  const patternItems = Array(144).fill().map((_, i) => {
    let icon;
    if (i % 4 === 0) icon = <FiShieldSolid />;
    else if (i % 4 === 1) icon = <FiLock />;
    else if (i % 4 === 2) icon = <FiKey />;
    else icon = <FiShield />;
    return <div key={i} className="pattern-item">{icon}</div>;
  });

  if (success) {
    return (
      <>
        <GlobalStyle />
        <Container>
          <BackgroundPattern>
            <div className="pattern-grid">{patternItems}</div>
          </BackgroundPattern>
          <ResetContainer>
            <Header>
              <Logo>
                <FiShieldSolid />
                <span>EYEPULSE</span>
              </Logo>
            </Header>
            <Card>
              <SuccessCard>
                <div className="check">
                  <FiCheckCircle />
                </div>
                <h2>Password Reset Complete</h2>
                <p>Your password has been updated successfully.</p>
                <SubmitButton as="div" style={{ background: '#7EC87E', cursor: 'default' }}>
                  Redirecting to login <FiArrowRight />
                </SubmitButton>
              </SuccessCard>
            </Card>
          </ResetContainer>
        </Container>
      </>
    );
  }

  return (
    <>
      <GlobalStyle />
      <Container>
        <BackgroundPattern>
          <div className="pattern-grid">{patternItems}</div>
        </BackgroundPattern>
        
        <ResetContainer>
          <Header>
            <Logo>
              <FiShieldSolid />
              <span>EYEPULSE</span>
            </Logo>
            <Title>Reset password</Title>
            <Subtitle>Create a new password for your account</Subtitle>
          </Header>
          
          <Card>
            <SecurityBadge>
              <FiShieldSolid />
              <span>SECURE CONNECTION</span>
            </SecurityBadge>
            
            {message && (
              <MessageBanner $type={message.type}>
                {message.type === 'error' ? <FiAlertCircle /> : <FiCheckCircle />}
                {message.text}
              </MessageBanner>
            )}
            
            <Form onSubmit={handleSubmit}>
              <InputGroup>
                <Label><FiKey /> New password</Label>
                <InputWrapper>
                  <Input
                    type={showNew ? "text" : "password"}
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                    placeholder="Enter new password"
                    required
                  />
                  <ToggleButton type="button" onClick={() => setShowNew(!showNew)}>
                    {showNew ? <FiEyeOff /> : <FiEye />}
                  </ToggleButton>
                </InputWrapper>
              </InputGroup>
              
              {newPassword && (
                <StrengthSection>
                  <StrengthHeader>
                    <span>Password strength</span>
                    <span style={{ color: currentStrength.color }}>{currentStrength.text}</span>
                  </StrengthHeader>
                  <StrengthBar>
                    <StrengthFill $width={currentStrength.width} $color={currentStrength.color} />
                  </StrengthBar>
                  <RequirementList>
                    <Requirement $met={requirements.length}>
                      {requirements.length ? <FiCheck /> : <FiX />} 8+ chars
                    </Requirement>
                    <Requirement $met={requirements.uppercase}>
                      {requirements.uppercase ? <FiCheck /> : <FiX />} Uppercase
                    </Requirement>
                    <Requirement $met={requirements.number}>
                      {requirements.number ? <FiCheck /> : <FiX />} Number
                    </Requirement>
                    <Requirement $met={requirements.special}>
                      {requirements.special ? <FiCheck /> : <FiX />} Special char
                    </Requirement>
                  </RequirementList>
                </StrengthSection>
              )}
              
              <InputGroup>
                <Label><FiLock /> Confirm password</Label>
                <InputWrapper>
                  <Input
                    type={showConfirm ? "text" : "password"}
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    placeholder="Confirm new password"
                    required
                    $error={confirmPassword && !match}
                  />
                  <ToggleButton type="button" onClick={() => setShowConfirm(!showConfirm)}>
                    {showConfirm ? <FiEyeOff /> : <FiEye />}
                  </ToggleButton>
                </InputWrapper>
                {confirmPassword && (
                  <MatchMessage $match={match}>
                    {match ? <FiCheckCircle /> : <FiAlertCircle />}
                    {match ? 'Passwords match' : 'Passwords do not match'}
                  </MatchMessage>
                )}
              </InputGroup>
              
              <SubmitButton type="submit" disabled={loading || !allMet || !match}>
                {loading ? 'Resetting...' : 'Reset password'}
                {!loading && <FiArrowRight />}
              </SubmitButton>
            </Form>
          </Card>
          
          <InfoWrapper>
            <InfoItem>
              <FiClock />
              <span className="label">Link expires:</span>
              <span className="value">24 hours</span>
            </InfoItem>
            <InfoItem>
              <FiServer />
              <span className="label">Encryption:</span>
              <span className="value">AES-256</span>
            </InfoItem>
          </InfoWrapper>
          
          <BackLink to="/login">
            <FiArrowLeft /> Back to sign in
          </BackLink>
        </ResetContainer>
      </Container>
      
      {showModal && (
        <ModalOverlay onClick={() => setShowModal(false)}>
          <Modal onClick={(e) => e.stopPropagation()}>
            <ModalHeader>
              <FiAlertCircle />
              <h3>Reset link expired</h3>
            </ModalHeader>
            <ModalBody>
              <p>This password reset link is no longer valid. Links expire after 24 hours for security.</p>
            </ModalBody>
            <ModalFooter>
              <ModalButton onClick={() => setShowModal(false)}>Close</ModalButton>
              <ModalButton $primary onClick={() => navigate('/forgot-password')}>
                Request new link
              </ModalButton>
            </ModalFooter>
          </Modal>
        </ModalOverlay>
      )}
    </>
  );
};

export default ResetPassword;