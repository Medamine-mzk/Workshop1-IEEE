import React, { useEffect, useState } from "react";
import { api } from "../api.js";

export default function Admin() {
  const [users, setUsers] = useState([]);
  const [err, setErr] = useState("");
  useEffect(() => { api("/admin/users").then(setUsers).catch((e) => setErr(e.message)); }, []);
  return (
    <>
      <h2>Admin - users</h2>
      {err && <p className="err">{err}</p>}
      <table>
        <thead><tr><th>ID</th><th>User</th><th>Role</th><th>Email</th></tr></thead>
        <tbody>
          {users.map((u) => (
            <tr key={u.id}><td>{u.id}</td><td>{u.username}</td><td>{u.role}</td><td>{u.email}</td></tr>
          ))}
        </tbody>
      </table>
    </>
  );
}
