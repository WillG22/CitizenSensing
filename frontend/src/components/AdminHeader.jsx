import React from "react";
import { Link, useNavigate } from "react-router-dom";
import "../styles/header.css";

function Header() {
  const navigate = useNavigate();

  const handleLogout = () => {
    localStorage.removeItem("token");
    navigate("/"); // redirect to login
  };

  return (
    <header>
      <div className="logo">Admin CitizenSense</div>
      <nav>
        <Link to="/Adminhome">Home</Link>
        <Link to="/Admindashboard">Dashboard</Link>
        <Link to="/AdminReport">Reports</Link>
        <Link to="/AdminUsers">Users</Link>
        <Link to="/profile">User Profile</Link>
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
          Log Out
        </button>
      </nav>
    </header>
  );
}

export default Header;
