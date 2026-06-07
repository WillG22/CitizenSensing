import React, { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import "../styles/header.css";

function Header() {
  const navigate = useNavigate();
const [isMenuOpen, setIsMenuOpen] = useState(false);
  const handleLogout = () => {
    localStorage.removeItem("token");
    navigate("/login"); // redirect to login
  };

  const toggleMenu = () => {
    setIsMenuOpen(!isMenuOpen);
  };
  return (
    <header>
      <div className="logo">CitizenSense</div>
       <button 
        className="hamburger" 
        onClick={toggleMenu}
        aria-label="Toggle navigation menu"
      >
        <span className={`bar ${isMenuOpen ? 'open' : ''}`}></span>
        <span className={`bar ${isMenuOpen ? 'open' : ''}`}></span>
        <span className={`bar ${isMenuOpen ? 'open' : ''}`}></span>
      </button>

      <nav className={isMenuOpen ? "nav active" : "nav"}>
        
        <button
          onClick={handleLogout}
          style={{
            marginLeft: "20px",
            padding: "5px 10px",
            cursor: "pointer",
            background: "#ff4d4d",
            color: "white",
            border: "none",
            borderRadius: "5px",
          }}
        >
          Sign/Log in
        </button>
      </nav>
    </header>
  );
}

export default Header;
