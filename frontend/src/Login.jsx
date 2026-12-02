import { useState } from "react";
import "./Signup.css";

export default function Login({ goToGroups, goToSignup, notice }) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [message, setMessage] = useState('');
  const [success, setSuccess] = useState(false);

  async function handleSubmit(e) {
    e.preventDefault();
    try {
      const response = await fetch("/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password })
      });
      const data = await response.json();

      if (response.ok) {
        goToGroups(data.token);
        setSuccess(true);
        setMessage("Login successful");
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
      {notice && <p className="msg success">{notice}</p>}

      <label htmlFor="email">Email</label>
      <input type="email" id="email" value={email} onChange={e => setEmail(e.target.value)} />

      <label htmlFor="password">Password</label>
      <input type="password" id="password" value={password} onChange={e => setPassword(e.target.value)} />

      <button type="submit">Login</button>

      {message && <p className={success ? "msg success" : "msg error"}>{message}</p>}

      <button type="button" className="link-button" onClick={goToSignup}>No account? Sign up</button>
    </form>
  );
}
