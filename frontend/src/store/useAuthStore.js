import { create } from "zustand";
import api from "../lib/api";

const storedUser = (() => {
  try {
    const raw = localStorage.getItem("studymate_user");
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
})();

export const useAuthStore = create((set) => ({
  user: storedUser,
  token: localStorage.getItem("studymate_token") || null,
  isLoading: false,

  setAuth: (user, token) => {
    localStorage.setItem("studymate_token", token);
    localStorage.setItem("studymate_user", JSON.stringify(user));
    set({ user, token });
  },

  register: async (payload) => {
    set({ isLoading: true });
    try {
      const { data } = await api.post("/auth/register", payload);
      localStorage.setItem("studymate_token", data.token);
      localStorage.setItem("studymate_user", JSON.stringify(data.user));
      set({ user: data.user, token: data.token, isLoading: false });
      return data;
    } catch (error) {
      set({ isLoading: false });
      throw error;
    }
  },

  login: async (payload) => {
    set({ isLoading: true });
    try {
      const { data } = await api.post("/auth/login", payload);
      localStorage.setItem("studymate_token", data.token);
      localStorage.setItem("studymate_user", JSON.stringify(data.user));
      set({ user: data.user, token: data.token, isLoading: false });
      return data;
    } catch (error) {
      set({ isLoading: false });
      throw error;
    }
  },

  fetchMe: async () => {
    try {
      const { data } = await api.get("/auth/me");
      localStorage.setItem("studymate_user", JSON.stringify(data.user));
      set({ user: data.user });
    } catch {
      localStorage.removeItem("studymate_token");
      localStorage.removeItem("studymate_user");
      set({ user: null, token: null });
    }
  },

  logout: () => {
    localStorage.removeItem("studymate_token");
    localStorage.removeItem("studymate_user");
    set({ user: null, token: null });
  },
}));
