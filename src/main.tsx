import React from "react";
import { createRoot } from "react-dom/client";
import "@fontsource-variable/inter";
import "@fontsource/noto-nastaliq-urdu/400.css";
import { App } from "./App";
import "./style.css";
import "./doctor-layout.css";
createRoot(document.getElementById("root")!).render(<App />);
