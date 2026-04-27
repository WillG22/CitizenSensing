
import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import axios from "axios";
import "../styles/header.css";

const API = "http://localhost:5001";
function Header() {
  const navigate = useNavigate();
  const [isMenuOpen, setIsMenuOpen] = useState(false);
const [currentUser, setCurrentUser] = useState(null);
  const token       = localStorage.getItem("token");

  const handleLogout = () => {
    localStorage.removeItem("token");
    navigate("/");
  };

  const toggleMenu = () => {
    setIsMenuOpen(!isMenuOpen);
  };

  useEffect(() => {
  if (!token) return;

  axios.get(`${API}/api/users/me`, {
    headers: { Authorization: `Bearer ${token}` },
  })
  .then((res) => {
    setCurrentUser(res.data);

    // optional: keep localStorage updated
    localStorage.setItem("user", JSON.stringify(res.data));
  })
  .catch(console.error);
}, [token]);

  return (
    <header>
      <div className="logo">CitizenSense</div>

      {/* Hamburger Button - Visible only on mobile */}
      <button 
        className="hamburger" 
        onClick={toggleMenu}
        aria-label="Toggle navigation menu"
      >
        <span className={`bar ${isMenuOpen ? 'open' : ''}`}></span>
        <span className={`bar ${isMenuOpen ? 'open' : ''}`}></span>
        <span className={`bar ${isMenuOpen ? 'open' : ''}`}></span>
      </button>

      {/* Navigation */}
      <nav className={isMenuOpen ? "nav active" : "nav"}>
        <Link to="/home" onClick={() => setIsMenuOpen(false)}>Home</Link>
        <Link to="/dashboard" onClick={() => setIsMenuOpen(false)}>Dashboard</Link>
        <Link
  to="/submit-report"
  onClick={(e) => {
    if (currentUser?.status === "banned" || currentUser?.status === "flagged") {
      e.preventDefault();
      alert("You cannot submit reports as you are banned or flagged.");
      return;
    }
    setIsMenuOpen(false);
  }}
  className={
    currentUser?.status === "banned" || currentUser?.status === "flagged"
      ? "disabled-link"
      : ""
  }
>
  Submit Report
</Link>
        <Link to="/Contact" onClick={() => setIsMenuOpen(false)}>Contact</Link>
        <Link to="/Profile" onClick={() => setIsMenuOpen(false)}>Profile</Link>
        
        <button 
          onClick={() => {
            handleLogout();
            setIsMenuOpen(false);
          }}
          className="logout-btn"
        >
          Log Out
        </button>
      </nav>
    </header>
  );
}

export default Header;