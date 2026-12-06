import React, { useState } from "react";
import { useNavigate } from "react-router-dom";
import { api } from "../api.js";

export default function Login({ onLogin }) {
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [msg, setMsg] = useState("");
  const navigate = useNavigate();

  const login = async (e) => {
    e.preventDefault();
    try {
      const { token, user } = await api("/auth/login", { method: "POST", body: { username, password } });
      localStorage.setItem("token", token); // trade-off: readable by XSS; mitigated by CSP + no XSS sinks (see docs)
      localStorage.setItem("user", JSON.stringify(user));
      onLogin(user);
      navigate("/");
    } catch (err) {
      setMsg(err.message);
    }
  };
  const register = async () => {
    try {
      await api("/auth/register", { method: "POST", body: { username, password } });
      setMsg("Account created - you can log in now.");
    } catch (err) {
      setMsg(err.message);
    }
  };

  return (
    <form onSubmit={login}>
      <h2>Login</h2>
      <input value={username} onChange={(e) => setUsername(e.target.value)} placeholder="Username" />
      <input type="password" value={password} onChange={(e) => setPassword(e.target.value)} placeholder="Password" />
      <button>Login</button>
      <button type="button" onClick={register}>Register</button>
      {msg && <p className="err">{msg}</p>}
    </form>
  );
}
