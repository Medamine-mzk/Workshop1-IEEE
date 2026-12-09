import React, { useState } from "react";
import { Link, Route, Routes, useNavigate } from "react-router-dom";
import Products from "./pages/Products.jsx";
import Product from "./pages/Product.jsx";
import Login from "./pages/Login.jsx";
import Orders from "./pages/Orders.jsx";
import OrderDetail from "./pages/OrderDetail.jsx";
import Admin from "./pages/Admin.jsx";

export default function App() {
  const [user, setUser] = useState(() => JSON.parse(localStorage.getItem("user") || "null"));
  const navigate = useNavigate();
  const logout = () => {
    localStorage.clear();
    setUser(null);
    navigate("/");
  };
  return (
    <>
      <nav>
        <b>CampusShop</b>
        <Link to="/">Products</Link>
        {user && <Link to="/orders">My orders</Link>}
        {/* Admin link is only hidden in the UI - this is NOT access control */}
        {user?.role === "admin" && <Link to="/admin">Admin</Link>}
        <span className="spacer" />
        {user ? (
          <>
            <span>Hi {user.username}</span>
            <button onClick={logout}>Logout</button>
          </>
        ) : (
          <Link to="/login">Login / Register</Link>
        )}
      </nav>
      <main>
        <Routes>
          <Route path="/" element={<Products />} />
          <Route path="/product/:id" element={<Product user={user} />} />
          <Route path="/login" element={<Login onLogin={setUser} />} />
          <Route path="/orders" element={<Orders />} />
          <Route path="/orders/:id" element={<OrderDetail />} />
          <Route path="/admin" element={<Admin />} />
        </Routes>
      </main>
      <div style={{ position: "fixed", bottom: 0, left: 0, right: 0, zIndex: 50, background: "#101828", color: "#ffd24a", fontSize: "12px", textAlign: "center", padding: "4px 10px", fontFamily: "monospace" }}>
        ⚠ SANDBOX · deliberately vulnerable training app · all data is fake · IEEE workshop use only · will be deleted after the talk
      </div>
    </>
  );
}
