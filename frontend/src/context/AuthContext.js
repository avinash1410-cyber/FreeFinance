import { createContext, useState, useEffect } from "react";
import jwt_decode from "jwt-decode";
import { useNavigate } from "react-router-dom";

const AuthContext = createContext();

export default AuthContext;

export const AuthProvider = ({ children }) => {
  const [authTokens, setAuthTokens] = useState(() =>
    localStorage.getItem("authTokens")
      ? JSON.parse(localStorage.getItem("authTokens"))
      : null
  );
  const [user, setUser] = useState(() =>
    localStorage.getItem("authTokens")
      ? jwt_decode(localStorage.getItem("authTokens"))
      : null
  );
  const [loading, setLoading] = useState(true);

  const history = useNavigate();

  const loginUser = async (username, password) => {
    try {
      const response = await fetch("/api/token/", {
        method: "POST",
        headers: {
          "Content-Type": "application/json"
        },
        body: JSON.stringify({
          username,
          password
        })
      });
      const data = await response.json();

      if (response.status === 200) {
        setAuthTokens(data);
        setUser(jwt_decode(data.access));
        localStorage.setItem("authTokens", JSON.stringify(data));
        history("/");
        return { success: true };
      } else {
        const errorMsg =
          data.detail === "No active account found with the given credentials"
            ? "Invalid username or password. Please verify your credentials."
            : data.detail || "Authentication failed. Please try again.";
        return { success: false, error: errorMsg };
      }
    } catch (err) {
      return {
        success: false,
        error: "Unable to connect to authentication server. Please try again later."
      };
    }
  };

  const logoutUser = () => {
    setAuthTokens(null);
    setUser(null);
    localStorage.removeItem("authTokens");
    history("/login");
  };

  const loginWithTokens = (tokens) => {
    setAuthTokens(tokens);
    setUser(jwt_decode(tokens.access));
    localStorage.setItem("authTokens", JSON.stringify(tokens));
  };

  const contextData = {
    user,
    setUser,
    authTokens,
    setAuthTokens,
    loginUser,
    loginWithTokens,
    logoutUser,
  };

  useEffect(() => {
    // 1. Check if tokens passed via URL redirect
    const params = new URLSearchParams(window.location.search);
    const access = params.get('access');
    const refresh = params.get('refresh');
    if (access && refresh) {
      const tokens = { access, refresh };
      setAuthTokens(tokens);
      setUser(jwt_decode(access));
      localStorage.setItem("authTokens", JSON.stringify(tokens));
      const url = new URL(window.location);
      url.searchParams.delete('access');
      url.searchParams.delete('refresh');
      window.history.replaceState({}, document.title, url.toString());
      setLoading(false);
      return;
    }

    // 2. If already in localStorage, restore session
    if (authTokens) {
      setUser(jwt_decode(authTokens.access));
      setLoading(false);
      return;
    }

    // 3. Auto-login if a Demat broker account is active
    fetch('/api/broker/session/')
      .then((res) => res.json())
      .then((data) => {
        if (data.authenticated && data.tokens) {
          setAuthTokens(data.tokens);
          setUser(jwt_decode(data.tokens.access));
          localStorage.setItem("authTokens", JSON.stringify(data.tokens));
        }
      })
      .catch(() => {})
      .finally(() => {
        setLoading(false);
      });
  }, [authTokens]);

  return (
    <AuthContext.Provider value={contextData}>
      {loading ? null : children}
    </AuthContext.Provider>
  );
};
