// ContactUs.jsx - Classy, non-scrollable, with rotating icon grid + email functionality + success modal
import React, { useState } from "react";
import { useNavigate } from "react-router-dom";
import { motion, AnimatePresence } from "framer-motion";
import styled, { keyframes, createGlobalStyle } from "styled-components";
import axios from "axios";
import {
  FiMail, FiPhone, FiMapPin, FiSend, FiCheckCircle,
  FiClock, FiShield, FiMessageSquare, FiInbox, FiAtSign,
  FiPaperclip, FiStar, FiHeart, FiSmile, FiAlertCircle, FiX
} from "react-icons/fi";

const logoImage = "/logo_eyepulse (1).png";

// ====================== ANIMATIONS ======================
const rotateSlow = keyframes`
  from { transform: rotate(0deg); }
  to { transform: rotate(360deg); }
`;

const shimmerGold = keyframes`
  0% { background-position: -200% center; }
  100% { background-position: 200% center; }
`;

const fadeIn = keyframes`
  from { opacity: 0; transform: translateY(10px); }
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

// ====================== GLOBAL STYLES (no @import – fonts are in public/index.html) ======================
const GlobalStyle = createGlobalStyle`
  * {
    margin: 0;
    padding: 0;
    box-sizing: border-box;
  }
  
  body {
    font-family: 'Inter', system-ui, sans-serif;
    overflow: hidden;
    background: #FEFCF9;
  }
  
  ::selection {
    background: rgba(199, 168, 123, 0.3);
    color: #2E241F;
  }
  
  ::-webkit-scrollbar {
    display: none;
  }
`;

// ====================== STYLED COMPONENTS ======================
const PageContainer = styled.div`
  height: 100vh;
  width: 100%;
  background: linear-gradient(135deg, #FEFCF9 0%, #F8F5F0 100%);
  display: flex;
  flex-direction: column;
  overflow: hidden;
  position: relative;
`;

const BackgroundPattern = styled.div`
  position: absolute;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
  opacity: 0.2;
  pointer-events: none;
  overflow: hidden;
  z-index: 0;
  
  .pattern-grid {
    position: absolute;
    width: 200%;
    height: 200%;
    top: -50%;
    left: -50%;
    display: grid;
    grid-template-columns: repeat(12, 1fr);
    grid-template-rows: repeat(12, 1fr);
    animation: ${rotateSlow} 80s linear infinite;
  }
  
  .pattern-item {
    display: flex;
    align-items: center;
    justify-content: center;
    font-size: 1.8rem;
    color: #C7A87B;
    filter: drop-shadow(0 0 2px rgba(199,168,123,0.3));
  }
`;

const SoftOverlay = styled.div`
  position: absolute;
  top: 0;
  left: 0;
  width: 100%;
  height: 100%;
  background: radial-gradient(circle at 30% 40%, rgba(199,168,123,0.02) 0%, transparent 70%);
  z-index: 0;
  pointer-events: none;
`;

const NavBar = styled.nav`
  flex-shrink: 0;
  padding: 0.8rem 5rem;
  background: rgba(254, 252, 249, 0.95);
  backdrop-filter: blur(8px);
  border-bottom: 1px solid rgba(199, 168, 123, 0.2);
  position: relative;
  z-index: 2;

  @media (max-width: 968px) {
    padding: 0.8rem 1.5rem;
  }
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

  img {
    height: 34px;
    width: auto;
  }

  span {
    font-size: 1rem;
    font-weight: 400;
    letter-spacing: 5px;
    color: #2E241F;
    font-family: 'Playfair Display', serif;
  }
`;

const NavLinks = styled.div`
  display: flex;
  gap: 3rem;
  align-items: center;

  @media (max-width: 768px) {
    display: none;
  }
`;

const NavLink = styled.a`
  color: #5E4B38;
  text-decoration: none;
  font-size: 0.75rem;
  font-weight: 400;
  letter-spacing: 2px;
  cursor: pointer;
  transition: all 0.3s;
  
  &:hover {
    color: #C7A87B;
    letter-spacing: 2.5px;
  }
`;

const MainContent = styled.div`
  flex: 1;
  display: flex;
  flex-direction: column;
  justify-content: center;
  padding: 0.5rem 5rem;
  max-width: 1300px;
  margin: 0 auto;
  width: 100%;
  position: relative;
  z-index: 2;
  animation: ${fadeIn} 0.5s ease;

  @media (max-width: 968px) {
    padding: 0.5rem 1.5rem;
    justify-content: flex-start;
    overflow-y: auto;
  }
`;

const HeroSection = styled.div`
  text-align: center;
  margin-bottom: 1.5rem;
`;

const GoldLine = styled.div`
  width: 60px;
  height: 1px;
  background: linear-gradient(90deg, transparent, #C7A87B, transparent);
  margin: 0 auto 1rem auto;
`;

const HeroTitle = styled.h1`
  font-size: 2.5rem;
  font-weight: 400;
  color: #2E241F;
  font-family: 'Playfair Display', serif;
  margin-bottom: 0.5rem;
  
  .gold-text {
    background: linear-gradient(120deg, #C7A87B, #8B6946, #C7A87B);
    background-size: 200% auto;
    -webkit-background-clip: text;
    background-clip: text;
    color: transparent;
    animation: ${shimmerGold} 4s linear infinite;
    font-weight: 600;
  }

  @media (max-width: 768px) {
    font-size: 2rem;
  }
`;

const HeroSubtitle = styled.p`
  font-size: 0.85rem;
  color: #9B8A74;
  max-width: 550px;
  margin: 0 auto;
  line-height: 1.6;
  letter-spacing: 0.3px;
`;

const TwoColumn = styled.div`
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 2rem;
  align-items: stretch;
  
  @media (max-width: 968px) {
    grid-template-columns: 1fr;
    gap: 1.5rem;
  }
`;

const InfoPanel = styled.div`
  background: rgba(255, 255, 255, 0.9);
  backdrop-filter: blur(4px);
  padding: 1.8rem;
  border: 1px solid rgba(199, 168, 123, 0.25);
  border-radius: 16px;
  box-shadow: 0 8px 20px -8px rgba(0, 0, 0, 0.08);
  display: flex;
  flex-direction: column;
  justify-content: space-between;
  transition: all 0.3s;
  
  &:hover {
    border-color: rgba(199, 168, 123, 0.4);
    box-shadow: 0 12px 28px -10px rgba(199, 168, 123, 0.15);
  }
`;

const InfoTitle = styled.h3`
  font-size: 1.4rem;
  font-weight: 500;
  color: #2E241F;
  font-family: 'Playfair Display', serif;
  margin-bottom: 0.6rem;
  
  span {
    color: #C7A87B;
  }
`;

const InfoDescription = styled.p`
  color: #8A7A68;
  font-size: 0.8rem;
  line-height: 1.6;
  margin-bottom: 1.8rem;
`;

const ContactItem = styled.div`
  display: flex;
  align-items: center;
  gap: 0.8rem;
  padding: 0.8rem 0;
  border-bottom: 1px solid rgba(199, 168, 123, 0.12);
  
  svg {
    color: #C7A87B;
    font-size: 1.2rem;
    min-width: 24px;
  }
  
  .details {
    h4 {
      font-size: 0.75rem;
      font-weight: 600;
      color: #2E241F;
      margin-bottom: 0.15rem;
      letter-spacing: 0.5px;
    }
    p, a {
      font-size: 0.75rem;
      color: #8A7A68;
      text-decoration: none;
      transition: color 0.2s;
      
      &:hover {
        color: #C7A87B;
      }
    }
  }
`;

const BadgeGroup = styled.div`
  margin-top: 1.8rem;
  display: flex;
  flex-direction: column;
  gap: 0.8rem;
`;

const Badge = styled.div`
  display: flex;
  align-items: center;
  gap: 0.8rem;
  padding: 0.7rem 1rem;
  background: rgba(252, 250, 248, 0.95);
  border-left: 3px solid #C7A87B;
  border-radius: 8px;
  transition: all 0.2s;
  
  &:hover {
    background: #FFFFFF;
    transform: translateX(3px);
  }
  
  svg {
    color: #C7A87B;
    font-size: 1rem;
  }
  
  .badge-text {
    p:first-child {
      font-size: 0.65rem;
      letter-spacing: 1.5px;
      color: #C7A87B;
      margin-bottom: 0.1rem;
      font-weight: 500;
    }
    p:last-child {
      font-size: 0.7rem;
      color: #5E4B38;
    }
  }
`;

const FormPanel = styled.form`
  background: rgba(255, 255, 255, 0.9);
  backdrop-filter: blur(4px);
  padding: 1.8rem;
  border: 1px solid rgba(199, 168, 123, 0.25);
  border-radius: 16px;
  box-shadow: 0 8px 20px -8px rgba(0, 0, 0, 0.08);
  display: flex;
  flex-direction: column;
  justify-content: center;
  transition: all 0.3s;
  
  &:hover {
    border-color: rgba(199, 168, 123, 0.4);
    box-shadow: 0 12px 28px -10px rgba(199, 168, 123, 0.15);
  }
`;

const FormGroup = styled.div`
  margin-bottom: 1.3rem;
  
  label {
    display: block;
    font-size: 0.65rem;
    letter-spacing: 1.2px;
    color: #2E241F;
    margin-bottom: 0.4rem;
    font-weight: 500;
    text-transform: uppercase;
  }
  
  input, textarea {
    width: 100%;
    padding: 0.7rem 0;
    background: transparent;
    border: none;
    border-bottom: 1px solid rgba(199, 168, 123, 0.3);
    font-family: 'Inter', sans-serif;
    font-size: 0.85rem;
    color: #2E241F;
    transition: all 0.25s;
    
    &:focus {
      outline: none;
      border-bottom-color: #C7A87B;
      border-bottom-width: 1.5px;
    }
    
    &::placeholder {
      color: #C8BCAB;
      font-size: 0.75rem;
      font-weight: 300;
    }
  }
  
  textarea {
    resize: vertical;
    min-height: 70px;
  }
`;

const SubmitButton = styled(motion.button)`
  width: 100%;
  padding: 0.8rem;
  background: #2E241F;
  border: none;
  border-radius: 40px;
  font-size: 0.7rem;
  font-weight: 500;
  color: #FFFFFF;
  cursor: pointer;
  letter-spacing: 2px;
  transition: all 0.3s ease;
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 0.5rem;
  margin-top: 0.5rem;

  &:hover:not(:disabled) {
    background: #C7A87B;
    letter-spacing: 3px;
    transform: translateY(-2px);
    box-shadow: 0 8px 20px -8px rgba(199,168,123,0.5);
  }
  
  &:disabled {
    opacity: 0.6;
    cursor: not-allowed;
    transform: none;
  }
`;

const ErrorMessage = styled.div`
  margin-top: 1rem;
  padding: 0.6rem;
  background: rgba(192, 85, 42, 0.1);
  border-radius: 40px;
  color: #C0552A;
  font-size: 0.7rem;
  text-align: center;
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 0.5rem;
  
  svg {
    color: #C0552A;
  }
`;

const FooterBar = styled.div`
  flex-shrink: 0;
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 0.5rem 5rem;
  border-top: 1px solid rgba(199, 168, 123, 0.15);
  background: rgba(255, 255, 255, 0.95);
  backdrop-filter: blur(4px);
  font-size: 0.6rem;
  color: #B8A88A;
  position: relative;
  z-index: 2;

  @media (max-width: 768px) {
    padding: 0.5rem 1.5rem;
    flex-direction: column;
    gap: 0.3rem;
  }
`;

const FooterLinks = styled.div`
  display: flex;
  gap: 1.2rem;
  
  a {
    color: #B8A88A;
    text-decoration: none;
    cursor: pointer;
    transition: color 0.2s;
    
    &:hover {
      color: #C7A87B;
    }
  }
`;

// ====================== MODAL COMPONENTS ======================
const ModalOverlay = styled.div`
  position: fixed;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
  background: rgba(30, 26, 23, 0.85);
  backdrop-filter: blur(4px);
  display: flex;
  align-items: center;
  justify-content: center;
  z-index: 1000;
  animation: ${modalFadeIn} 0.3s ease;
`;

const ModalCard = styled.div`
  background: white;
  border-radius: 32px;
  width: min(400px, 90%);
  padding: 2rem 1.5rem;
  text-align: center;
  animation: ${modalSlideUp} 0.4s cubic-bezier(0.2, 0.9, 0.4, 1.1);
  box-shadow: 0 20px 40px -12px rgba(0, 0, 0, 0.3);
  position: relative;
`;

const CloseButton = styled.button`
  position: absolute;
  top: 1rem;
  right: 1rem;
  background: none;
  border: none;
  font-size: 1.2rem;
  cursor: pointer;
  color: #B8A88A;
  transition: color 0.2s;
  
  &:hover {
    color: #C7A87B;
  }
`;

const CheckIcon = styled.div`
  width: 70px;
  height: 70px;
  background: #C7A87B;
  border-radius: 50%;
  display: flex;
  align-items: center;
  justify-content: center;
  margin: 0 auto 1.5rem;
  animation: ${successCheck} 0.5s ease;
  
  svg {
    font-size: 2.5rem;
    color: white;
  }
`;

const ModalTitle = styled.h3`
  font-size: 1.6rem;
  font-family: 'Playfair Display', serif;
  color: #2E241F;
  margin-bottom: 0.5rem;
`;

const ModalMessage = styled.p`
  color: #8A7A68;
  font-size: 0.9rem;
  line-height: 1.5;
  margin-bottom: 1.8rem;
`;

const ModalButton = styled.button`
  background: #2E241F;
  border: none;
  border-radius: 40px;
  padding: 0.7rem 1.5rem;
  color: white;
  font-size: 0.8rem;
  font-weight: 500;
  letter-spacing: 1px;
  cursor: pointer;
  transition: all 0.2s;
  
  &:hover {
    background: #C7A87B;
    transform: translateY(-2px);
  }
`;

// ====================== MAIN COMPONENT ======================
const ContactUs = () => {
  const navigate = useNavigate();
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    message: ''
  });
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [showSuccessModal, setShowSuccessModal] = useState(false);

  const handleChange = (e) => {
    setFormData({
      ...formData,
      [e.target.name]: e.target.value
    });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setErrorMsg('');
    
    try {
      await axios.post('http://localhost:5001/api/contact/send', {
        name: formData.name,
        email: formData.email,
        message: formData.message
      });
      
      // Clear form and show modal
      setFormData({ name: '', email: '', message: '' });
      setShowSuccessModal(true);
    } catch (err) {
      console.error('Contact form error:', err);
      const errorMsgText = err.response?.data?.message || 'Failed to send message. Please try again later.';
      setErrorMsg(errorMsgText);
      setTimeout(() => setErrorMsg(''), 6000);
    } finally {
      setLoading(false);
    }
  };

  const closeModal = () => {
    setShowSuccessModal(false);
  };

  // Background icons for rotating grid
  const bgIcons = [
    FiMail, FiMessageSquare, FiSend, FiInbox, FiAtSign, 
    FiPaperclip, FiStar, FiHeart, FiSmile
  ];
  const patternItems = Array(144).fill().map((_, i) => {
    const Icon = bgIcons[i % bgIcons.length];
    return (
      <div key={i} className="pattern-item">
        <Icon />
      </div>
    );
  });

  return (
    <>
      <GlobalStyle />
      <PageContainer>
        <BackgroundPattern>
          <div className="pattern-grid">{patternItems}</div>
        </BackgroundPattern>
        <SoftOverlay />

        <NavBar>
          <NavContent>
            <Logo onClick={() => navigate('/')}>
              <img src={logoImage} alt="EyePulse" />
              <span>EYEPULSE</span>
            </Logo>
            <NavLinks>
              <NavLink onClick={() => navigate('/')}>HOME</NavLink>
              <NavLink onClick={() => navigate('/')}>INTELLIGENCE</NavLink>
              <NavLink onClick={() => navigate('/')}>PLATFORM</NavLink>
              <NavLink onClick={() => navigate('/')}>INSIGHTS</NavLink>
              <NavLink onClick={() => navigate('/contact')} style={{ color: '#C7A87B' }}>CONTACT</NavLink>
            </NavLinks>
          </NavContent>
        </NavBar>

        <MainContent>
          <HeroSection>
            <GoldLine />
            <HeroTitle>
              Let's <span className="gold-text">connect</span>
            </HeroTitle>
            <HeroSubtitle>
              Have a question or ready to transform your security infrastructure?<br />
              Our team is here to help.
            </HeroSubtitle>
          </HeroSection>

          <TwoColumn>
            <InfoPanel>
              <div>
                <InfoTitle>
                  Get in <span>touch</span>
                </InfoTitle>
                <InfoDescription>
                  Whether you need a demo, have a specific question, or want a custom solution — we're just a message away.
                </InfoDescription>

                <ContactItem>
                  <FiMail />
                  <div className="details">
                    <h4>Email</h4>
                    <a href="mailto:hello@eyepulse.ai">hello@eyepulse.ai</a>
                  </div>
                </ContactItem>

                <ContactItem>
                  <FiPhone />
                  <div className="details">
                    <h4>Phone</h4>
                    <a href="tel:+15551234567">+1 (555) 123-4567</a>
                  </div>
                </ContactItem>

                <ContactItem>
                  <FiMapPin />
                  <div className="details">
                    <h4>Headquarters</h4>
                    <p>330 Madison Avenue, New York, NY 10017</p>
                  </div>
                </ContactItem>
              </div>

              <BadgeGroup>
                <Badge>
                  <FiClock />
                  <div className="badge-text">
                    <p>RESPONSE TIME</p>
                    <p>&lt; 4 hours during business days</p>
                  </div>
                </Badge>
                <Badge>
                  <FiShield />
                  <div className="badge-text">
                    <p>SECURITY COMMITMENT</p>
                    <p>End‑to‑end encrypted, SOC 2 Type II</p>
                  </div>
                </Badge>
              </BadgeGroup>
            </InfoPanel>

            <FormPanel onSubmit={handleSubmit}>
              <FormGroup>
                <label>FULL NAME</label>
                <input
                  type="text"
                  name="name"
                  value={formData.name}
                  onChange={handleChange}
                  placeholder="Jane Cooper"
                  required
                  disabled={loading}
                />
              </FormGroup>

              <FormGroup>
                <label>EMAIL ADDRESS</label>
                <input
                  type="email"
                  name="email"
                  value={formData.email}
                  onChange={handleChange}
                  placeholder="hello@company.com"
                  required
                  disabled={loading}
                />
              </FormGroup>

              <FormGroup>
                <label>MESSAGE</label>
                <textarea
                  name="message"
                  value={formData.message}
                  onChange={handleChange}
                  placeholder="Tell us about your security needs..."
                  required
                  disabled={loading}
                />
              </FormGroup>

              <SubmitButton
                type="submit"
                whileHover={{ scale: 1.01 }}
                whileTap={{ scale: 0.99 }}
                disabled={loading}
              >
                {loading ? 'SENDING...' : 'SEND MESSAGE'} <FiSend />
              </SubmitButton>

              {errorMsg && (
                <ErrorMessage>
                  <FiAlertCircle /> {errorMsg}
                </ErrorMessage>
              )}
            </FormPanel>
          </TwoColumn>
        </MainContent>

        <FooterBar>
          <span>© 2024 EYEPULSE — PREDICTIVE AI SECURITY</span>
          <FooterLinks>
            <a onClick={() => navigate('/')}>Privacy</a>
            <a onClick={() => navigate('/')}>Terms</a>
            <a onClick={() => navigate('/')}>Status</a>
          </FooterLinks>
        </FooterBar>
      </PageContainer>

      {/* Success Modal */}
      <AnimatePresence>
        {showSuccessModal && (
          <ModalOverlay onClick={closeModal}>
            <ModalCard onClick={(e) => e.stopPropagation()}>
              <CloseButton onClick={closeModal}>
                <FiX />
              </CloseButton>
              <CheckIcon>
                <FiCheckCircle />
              </CheckIcon>
              <ModalTitle>Message sent!</ModalTitle>
              <ModalMessage>
                Thank you for reaching out. <br />
                Our team will get back to you within 24 hours.
              </ModalMessage>
              <ModalButton onClick={closeModal}>Got it, thanks</ModalButton>
            </ModalCard>
          </ModalOverlay>
        )}
      </AnimatePresence>
    </>
  );
};

export default ContactUs;