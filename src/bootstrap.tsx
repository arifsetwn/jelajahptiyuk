import { reached } from "./loading";
import "./styles.css";
import { StrictMode } from "react";
import { createRoot } from "react-dom/client";

export async function start() {
  const Page = new URLSearchParams(location.search).has("moderator")
    ? (await import("./menfess/Board")).Moderator
    : ["1", "2", "3", "4"].includes(
          new URLSearchParams(location.search).get("batch") ?? "",
        )
      ? (await import("./components/BatchPreview")).BatchPreview
      : new URLSearchParams(location.search).get("map") === "ums"
        ? (await import("./components/UmsMap")).UmsMapPage
        : (await import("./App")).default;
  reached(25);
  createRoot(document.getElementById("root")!).render(
    <StrictMode>
      <Page />
    </StrictMode>,
  );
}
