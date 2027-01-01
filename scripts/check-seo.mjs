import { readFileSync, existsSync } from "node:fs";
import assert from "node:assert/strict";
import { JSDOM } from "jsdom";
import { locations } from "../src/data/locations.ts";

const read = (file) => readFileSync("dist/" + file, "utf8");
const site = "https://jelajah.ptiums.id/";
const sitemap = new JSDOM(read("sitemap.xml"), {
  contentType: "application/xml",
});
const urls = [...sitemap.window.document.querySelectorAll("loc")].map(
  (node) => node.textContent,
);
const { scope } = JSON.parse(read("site.webmanifest"));
assert.equal(urls.length, locations.length + 10);
assert.equal(new Set(urls).size, urls.length);
assert(read("robots.txt").includes(site + "sitemap.xml"));
const titles = new Set();
for (const url of urls) {
  assert(url.startsWith(site) && !url.includes("?"));
  const path = url.slice(site.length);
  const { window } = new JSDOM(read(path + "index.html"));
  const doc = window.document;
  assert.equal(doc.querySelectorAll("h1").length, 1, url);
  assert.equal(
    doc.querySelector("link[rel=canonical]").getAttribute("href"),
    url,
  );
  assert(doc.querySelector("meta[name=description]").content);
  assert(!titles.has(doc.title));
  titles.add(doc.title);
  const graph = JSON.parse(
    doc.querySelector('script[type="application/ld+json"]').textContent,
  )["@graph"];
  assert(graph.length >= 2);
  const image = doc.querySelector('meta[property="og:image"]').content;
  assert(
    image.startsWith(site) && existsSync("dist/" + image.slice(site.length)),
  );
  if (path) assert(!doc.querySelector("script[src]"));
  for (const node of doc.querySelectorAll(
    "a[href],link[href],img[src],script[src]",
  )) {
    const ref = node.getAttribute("href") || node.getAttribute("src");
    if (ref.startsWith("https://")) continue;
    assert(ref.startsWith(scope), ref);
    const local = ref.slice(scope.length).split("?")[0];
    assert(
      existsSync(
        "dist/" +
          local +
          (local === "" || local.endsWith("/") ? "index.html" : ""),
      ),
      ref,
    );
  }
  const place = locations.find((p) => path === "lokasi/" + p.slug + "/");
  if (place)
    assert.equal(
      doc.querySelector("a.play").getAttribute("href"),
      scope + "?tujuan=" + place.id,
    );
  window.close();
}
console.log("SEO checks passed:", urls.length);
