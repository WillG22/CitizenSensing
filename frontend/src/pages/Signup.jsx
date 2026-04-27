import { useState } from "react";
import axios from "axios";


function Signup() {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [postcode, setPostcode] = useState("");
  const [password, setPassword] = useState("");

  const handleSubmit = async (e) => {
    e.preventDefault();

    try {
      await axios.post(
        "http://localhost:5001/api/auth/signup",
        {name, email, postcode, password }
      );

      alert("Signup successful!");

    } catch (err) {
      alert("Signup failed");
      console.error(err.response?.data);
    }
  };

  return (
    <div className="auth-container">
      <form className="auth-form" onSubmit={handleSubmit}>
        <h2>Sign Up</h2>
 <input
          type="name"
          placeholder="Name"
          value={name}
          onChange={(e) => setName(e.target.value)}
          required
        />

        <input
          type="email"
          placeholder="Email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          required
        />

           <input
          type="postcode"
          placeholder="Home address Postcode"
          value={postcode}
          onChange={(e) => setPostcode(e.target.value)}
          required
        />

        <input
          type="password"
          placeholder="Password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          required
        />

        <button type="submit">Sign Up</button>

        <a href="/" className="switch-link">
          Already have an account? Login
        </a>
      </form>
    </div>
  );
}

export default Signup;
