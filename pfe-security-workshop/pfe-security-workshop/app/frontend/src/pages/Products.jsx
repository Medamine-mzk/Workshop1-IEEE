import React, { useEffect, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { api } from "../api.js";

export default function Products() {
  const [params, setParams] = useSearchParams();
  const q = params.get("q") || "";
  const [items, setItems] = useState([]);
  const [text, setText] = useState(q);
  const [error, setError] = useState("");

  useEffect(() => {
    api("/products?q=" + q).then(setItems).catch((e) => setError(e.message));
  }, [q]);

  return (
    <>
      <h2>Products</h2>
      <form onSubmit={(e) => { e.preventDefault(); setParams(text ? { q: text } : {}); }}>
        <input value={text} onChange={(e) => setText(e.target.value)} placeholder="Search..." />
        <button>Search</button>
      </form>
      {/* The search term is injected as raw HTML */}
      {q && <p dangerouslySetInnerHTML={{ __html: `Results for: <b>${q}</b>` }} />}
      {error && <p className="err">{error}</p>}
      <div className="grid">
        {items.map((p) => (
          <div className="card" key={p.id}>
            <h3><Link to={`/product/${p.id}`}>{p.name}</Link></h3>
            <p>{p.description}</p>
            <b>{p.price} TND</b>
          </div>
        ))}
      </div>
    </>
  );
}
