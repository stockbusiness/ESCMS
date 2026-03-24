import { useEffect } from "react";

interface SeoMetaOptions {
  title: string;
  description: string;
  canonical?: string;
  ogImage?: string;
  ogType?: string;
  keywords?: string;
  jsonLd?: object | object[];
}

function setMeta(name: string, content: string, isProperty = false) {
  const attr = isProperty ? "property" : "name";
  let el = document.querySelector(`meta[${attr}="${name}"]`) as HTMLMetaElement | null;
  if (!el) {
    el = document.createElement("meta");
    el.setAttribute(attr, name);
    document.head.appendChild(el);
  }
  el.setAttribute("content", content);
}

function setLink(rel: string, href: string) {
  let el = document.querySelector(`link[rel="${rel}"]`) as HTMLLinkElement | null;
  if (!el) {
    el = document.createElement("link");
    el.setAttribute("rel", rel);
    document.head.appendChild(el);
  }
  el.setAttribute("href", href);
}

function setJsonLd(id: string, data: object | object[]) {
  let el = document.getElementById(id) as HTMLScriptElement | null;
  if (!el) {
    el = document.createElement("script");
    el.type = "application/ld+json";
    el.id = id;
    document.head.appendChild(el);
  }
  el.textContent = JSON.stringify(data);
}

export function useSeoMeta({
  title,
  description,
  canonical,
  ogImage = "https://escms.work/icon-512.png",
  ogType = "article",
  keywords,
  jsonLd,
}: SeoMetaOptions) {
  useEffect(() => {
    const prevTitle = document.title;

    document.title = title;
    setMeta("description", description);
    if (keywords) setMeta("keywords", keywords);

    setMeta("og:title", title, true);
    setMeta("og:description", description, true);
    setMeta("og:type", ogType, true);
    setMeta("og:image", ogImage, true);
    if (canonical) {
      setMeta("og:url", canonical, true);
      setLink("canonical", canonical);
    }

    setMeta("twitter:card", "summary_large_image");
    setMeta("twitter:title", title);
    setMeta("twitter:description", description);
    setMeta("twitter:image", ogImage);

    if (jsonLd) {
      setJsonLd("page-json-ld", jsonLd);
    }

    return () => {
      document.title = prevTitle;
      const jsonLdEl = document.getElementById("page-json-ld");
      if (jsonLdEl) jsonLdEl.remove();
    };
  }, [title, description, canonical, ogImage, ogType, keywords, jsonLd]);
}
