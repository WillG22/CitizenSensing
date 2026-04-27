import { useState } from "react";
import axios from "axios";
import { useNavigate } from "react-router-dom";

function Login() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const navigate = useNavigate(); 

  const handleSubmit = async (e) => {
    e.preventDefault();

    try {
      const res = await axios.post(
        "http://localhost:5001/api/auth/login",
        { email, password }
      );

      localStorage.setItem("token", res.data.token);
      localStorage.setItem("user", JSON.stringify(res.data.user));
      localStorage.setItem("role", res.data.user.role);

if (res.data.user.role === "admin") {
  navigate("/adminhome");
} else {
  navigate("/home");
}

  } catch (err) {
    alert("Login failed");
    console.error(err.response?.data);
  }
};

  

  return (
    <div className="auth-container">
      <form className="auth-form" onSubmit={handleSubmit}>
        <h2>Login</h2>

        <input
          type="email"
          placeholder="Email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          required
        />

        <input
          type="password"
          placeholder="Password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          required
        />

        <button type="submit">Login</button>
<section>
        <a href="/signup" className="switch-link">
          Don't have an account? Sign Up
        </a>
        <a href="/ResPass" className="switch-link">
          Forgotten Password?
        </a>
        </section>
      </form>
    </div>
  );
}

export default Login;
