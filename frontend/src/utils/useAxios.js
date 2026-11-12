import axios from "axios";
import jwt_decode from "jwt-decode";
import dayjs from "dayjs";
import { useContext, useMemo } from "react";
import AuthContext from "../context/AuthContext";

const baseURL = "/";

const useAxios = () => {
  const { authTokens, setAuthTokens } = useContext(AuthContext);

  const axiosInstance = useMemo(() => {
    const instance = axios.create({
      baseURL,
      headers: { Authorization: authTokens?.access ? `Bearer ${authTokens.access}` : "" }
    });

    instance.interceptors.request.use(async (req) => {
      if (!authTokens?.access) return req;

      try {
        // Check if token is expired
        const user = jwt_decode(authTokens.access);
        const isExpired = dayjs.unix(user.exp).diff(dayjs()) < 1;

        if (!isExpired) return req;

        // Token is expired, refresh it
        const response = await axios.post(`${baseURL}api/token/refresh/`, {
          refresh: authTokens.refresh
        });

        // Update tokens and headers
        setAuthTokens(response.data);
        req.headers.Authorization = `Bearer ${response.data.access}`;
      } catch (error) {
        // If refresh token also expired, log out user
        console.error("Error refreshing token:", error);
        setAuthTokens(null);
      }

      return req;
    });

    return instance;
  }, [authTokens?.access, authTokens?.refresh, setAuthTokens]);

  return axiosInstance;
};

export default useAxios;
