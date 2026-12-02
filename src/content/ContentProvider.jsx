import { createContext, useContext, useEffect, useState } from "react";
import { API_URL, applyContent, fetchLiveContent } from "./liveContent";

const ContentVersion = createContext(0);
const ContentReady = createContext(true);

/** Fetches admin-edited content once on load and bumps a version so the page re-renders with it. */
export function ContentProvider({ children }) {
  const [version, setVersion] = useState(0);
  // True once the admin content has been fetched (or there is no admin API).
  const [ready, setReady] = useState(!API_URL);

  useEffect(() => {
    let active = true;
    fetchLiveContent().then((content) => {
      if (!active) return;
      if (content) {
        applyContent(content);
        setVersion((v) => v + 1);
      }
      setReady(true);
    });
    const onUpdate = () => setVersion((v) => v + 1);
    window.addEventListener("rtl-content-updated", onUpdate);
    return () => {
      active = false;
      window.removeEventListener("rtl-content-updated", onUpdate);
    };
  }, []);

  return (
    <ContentReady.Provider value={ready}>
      <ContentVersion.Provider value={version}>{children}</ContentVersion.Provider>
    </ContentReady.Provider>
  );
}

export const useContentVersion = () => useContext(ContentVersion);
export const useContentReady = () => useContext(ContentReady);
