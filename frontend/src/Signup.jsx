import { useState } from "react";
import "./Signup.css";

export default function Signup({ goToLogin }) {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [message, setMessage] = useState('');
  const [success, setSuccess] = useState(false);

  async function handleSubmit(e) {
    e.preventDefault();
    try {
      const response = await fetch("http://localhost:3000/signup", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name, email, password })
      });
      const data = await response.json();

      if (response.ok) {
        setSuccess(true);
        setMessage("Account created!");
        setName('');
        setEmail('');
        setPassword('');
      } else {
        setSuccess(false);
        setMessage(data || "Something went wrong. Try again.");
      }
    } catch {
      setSuccess(false);
      setMessage("Can't reach the server.");
    }
  }

  return (
    <form className="auth" onSubmit={handleSubmit}>
      <h1>Sign up</h1>

      <label htmlFor="name">Name</label>
      <input type="text" id="name" value={name} onChange={e => setName(e.target.value)} />

      <label htmlFor="email">Email</label>
      <input type="email" id="email" value={email} onChange={e => setEmail(e.target.value)} />

      <label htmlFor="password">Password</label>
      <input type="password" id="password" value={password} onChange={e => setPassword(e.target.value)} />
      <small>8–15 chars: upper, lower, number, symbol</small>

      <button type="submit">Sign Up</button>

      {message && <p className={success ? "msg success" : "msg error"}>{message}</p>}

      <button type="button" className="link-button" onClick={goToLogin}>Already have an account? Log in</button>
    </form>
  );
}
