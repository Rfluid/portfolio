import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import "../i18n";
import "../index.css";
import FilesApp from "./FilesApp";

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <FilesApp />
  </StrictMode>,
);
