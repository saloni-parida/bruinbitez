import { useState } from "react";
import "./Signup.css";

export default function Login({ goToGroups }) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [message, setMessage] = useState('');
  const [success, setSuccess] = useState(false);

  async function handleSubmit(e) {
    e.preventDefault();
    try {
      const response = await fetch("http://localhost:3000/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password })
      });
      const data = await response.json();

      if (response.ok) {
        goToGroups();
        setSuccess(true);
        setMessage(data);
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
      <h1>Log In</h1>

      <label htmlFor="email">Email</label>
      <input type="email" id="email" value={email} onChange={e => setEmail(e.target.value)} />

      <label htmlFor="password">Password</label>
      <input type="password" id="password" value={password} onChange={e => setPassword(e.target.value)} />

      <button type="submit">Login</button>

      {message && <p className={success ? "msg success" : "msg error"}>{message}</p>}
    </form>
  );
}
