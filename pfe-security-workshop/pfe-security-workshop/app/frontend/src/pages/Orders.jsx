import React, { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { api } from "../api.js";

export default function Orders() {
  const [orders, setOrders] = useState([]);
  const [err, setErr] = useState("");
  useEffect(() => { api("/orders").then(setOrders).catch((e) => setErr(e.message)); }, []);
  return (
    <>
      <h2>My orders</h2>
      {err && <p className="err">{err}</p>}
      {orders.map((o) => (
        <div className="card" key={o.id}>
          <Link to={"/orders/" + o.id}>Order #{o.id} · view details</Link>
        </div>
      ))}
    </>
  );
}
