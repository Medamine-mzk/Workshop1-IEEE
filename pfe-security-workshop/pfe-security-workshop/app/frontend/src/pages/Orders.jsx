import React, { useEffect, useState } from "react";
import { api } from "../api.js";

export default function Orders() {
  const [orders, setOrders] = useState([]);
  const [one, setOne] = useState(null);
  const [err, setErr] = useState("");
  useEffect(() => { api("/orders").then(setOrders).catch((e) => setErr(e.message)); }, []);
  const open = (id) => api("/orders/" + id).then(setOne).catch((e) => setErr(e.message));
  return (
    <>
      <h2>My orders</h2>
      {err && <p className="err">{err}</p>}
      {orders.map((o) => (
        <div className="card" key={o.id}>
          Order #{o.id} <button onClick={() => open(o.id)}>Details</button>
        </div>
      ))}
      {one && <pre>{JSON.stringify(one, null, 2)}</pre>}
    </>
  );
}
