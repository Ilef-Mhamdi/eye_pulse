import React from "react";
import { useNavigate } from "react-router-dom";
import styled from "styled-components";

const TabsContainer = styled.div`
  position: fixed;
  top: 80px;
  right: ${props => props.right}px;
  z-index: ${props => props.zIndex};
  display: flex;
  gap: 8px;
  background: rgba(46, 36, 31, 0.92);
  backdrop-filter: blur(12px);
  border-radius: 3rem;
  padding: 6px;
  box-shadow: 0 4px 20px rgba(0, 0, 0, 0.08);
  border: 1px solid rgba(232, 219, 200, 0.2);
  
  @media (max-width: 768px) {
    top: 70px;
    right: 16px;
  }
`;

const TabButton = styled.button`
  border: none;
  background: ${props => props.active ? "linear-gradient(135deg, #E8DBC8 0%, #D9C6B0 100%)" : "transparent"};
  color: ${props => props.active ? "#2E241F" : "#EFE8DF"};
  border-radius: 2rem;
  padding: 8px 20px;
  font-size: 0.85rem;
  font-weight: 600;
  cursor: ${props => props.active ? "default" : "pointer"};
  transition: all 0.3s ease;
  letter-spacing: 0.3px;
  
  &:hover {
    background: ${props => props.active ? "linear-gradient(135deg, #E8DBC8 0%, #D9C6B0 100%)" : "rgba(232, 219, 200, 0.2)"};
    transform: ${props => props.active ? "none" : "translateY(-1px)"};
  }
`;

const TABS = [
  { key: "dashboard", label: "Dashboard", path: "/dashboard" },
  { key: "analysis", label: "New Analysis", path: "/analysis" },
  { key: "chat", label: "AI Chat", path: "/chatpage" },
];

const WorkspaceTabs = ({ active, right = 24, zIndex = 1000 }) => {
  const navigate = useNavigate();

  return (
    <TabsContainer right={right} zIndex={zIndex}>
      {TABS.map((tab) => (
        <TabButton
          key={tab.key}
          active={tab.key === active}
          onClick={tab.key === active ? undefined : () => navigate(tab.path)}
        >
          {tab.label}
        </TabButton>
      ))}
    </TabsContainer>
  );
};

export default WorkspaceTabs;