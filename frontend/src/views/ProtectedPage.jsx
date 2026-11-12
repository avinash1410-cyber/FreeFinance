import React, { useState, useEffect, useContext } from "react";
import { useNavigate } from "react-router-dom";
import useAxios from "../utils/useAxios";
import AuthContext from "../context/AuthContext";

function ProtectedPage({ requireAuth = false }) {
  const { user } = useContext(AuthContext);
  const api = useAxios();
  const navigate = useNavigate();

  useEffect(() => {
    if (requireAuth && !user) {
      navigate("/login");
      return;
    }

    if (user) {
      api.get("/account/test/").catch(() => {});
    }
  }, [user, requireAuth, navigate, api]);

  return null;
}

export default ProtectedPage;
