import React, { useEffect, useState } from "react";
import { useParams } from "react-router-dom";
import { api } from "../api.js";

export default function Product({ user }) {
  const { id } = useParams();
  const [p, setP] = useState(null);
  const [body, setBody] = useState("");
  const load = () => api("/products/" + id).then(setP);
  useEffect(() => { load(); }, [id]);

  const submit = async (e) => {
    e.preventDefault();
    await api(`/products/${id}/reviews`, { method: "POST", body: { body } });
    setBody("");
    load();
  };

  const del = async (reviewId) => {
    await api(`/products/${id}/reviews/${reviewId}`, { method: "DELETE" });
    load();
  };

  if (!p) return <p>Loading...</p>;
  return (
    <>
      <h2>{p.name}</h2>
      <p>{p.description} - <b>{p.price} TND</b></p>
      <h3>Reviews</h3>
      {p.reviews.map((r) => (
        <div className="card" key={r.id}>
          <b>{r.author}</b>
          {user && (user.username === r.author || user.role === "admin") && (
            <button style={{ float: "right", fontSize: 11, padding: "2px 10px", marginLeft: 8 }} onClick={() => del(r.id)}>Delete</button>
          )}
          {/* Review rendered as raw HTML -> stored XSS */}
          <div dangerouslySetInnerHTML={{ __html: r.body }} />
        </div>
      ))}
      {user ? (
        <form onSubmit={submit}>
          <textarea value={body} onChange={(e) => setBody(e.target.value)} placeholder="Write a review" />
          <button>Post review</button>
        </form>
      ) : <p>Log in to write a review.</p>}
    </>
  );
}
