import React from "react";
import ReactDOM from "react-dom/client";
import { BrowserRouter } from "react-router-dom";
import { Analytics } from "@vercel/analytics/react";
import App from "./App";
import { ContentProvider } from "./content/ContentProvider";
import { applyCachedContent } from "./content/liveContent";
import { SmoothScroll } from "./components/motion/SmoothScroll";
import "./index.css";

// Apply the last admin-edited content we saw, so returning visitors see it immediately.
applyCachedContent();

ReactDOM.createRoot(document.getElementById("root")).render(
  <React.StrictMode>
    <BrowserRouter>
      <ContentProvider>
        <SmoothScroll>
          <App />
        </SmoothScroll>
      </ContentProvider>
    </BrowserRouter>
    <Analytics />
  </React.StrictMode>
);
