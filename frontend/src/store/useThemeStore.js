import { create } from "zustand";

const getInitialTheme = () => {
  const saved = localStorage.getItem("studymate_theme");
  if (saved === "dark" || saved === "light") {
    return saved;
  }
  return "light"; // Light theme is primary default
};

const applyThemeClass = (theme) => {
  const root = document.documentElement;
  if (theme === "dark") {
    root.classList.add("dark");
  } else {
    root.classList.remove("dark");
  }
};

const initialTheme = getInitialTheme();
applyThemeClass(initialTheme);

export const useThemeStore = create((set) => ({
  theme: initialTheme,
  toggleTheme: () =>
    set((state) => {
      const nextTheme = state.theme === "light" ? "dark" : "light";
      localStorage.setItem("studymate_theme", nextTheme);
      applyThemeClass(nextTheme);
      return { theme: nextTheme };
    }),
}));
