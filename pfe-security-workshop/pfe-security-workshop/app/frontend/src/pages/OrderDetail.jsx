import React, { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { api } from "../api.js";

// Demo 3's bug lives here on purpose: this page asks the server for ANY order id,
// and the server answers without checking ownership (IDOR / broken authorization).
// The fix comes later in the talk: the server must filter by the logged-in user too.
export default function OrderDetail() {
  const { id } = useParams();
  const [order, setOrder] = useState(null);
  const [err, setErr] = useState("");
  useEffect(() => {
    setOrder(null);
    setErr("");
    api("/orders/" + id).then(setOrder).catch((e) => setErr(e.message));
  }, [id]);
  return (
    <>
      <h2>Order #{id} details</h2>
      {err && <p className="err">{err}</p>}
      {order && (
        <div className="card">
          <p>Address: <b>{order.address}</b></p>
          <p>Card: <b>•••• {order.card_last4}</b></p>
          <pre>{JSON.stringify(order, null, 2)}</pre>
          <Link to="/orders">← My orders</Link>
        </div>
      )}
    </>
  );
}
