"use client";

import { useEffect, useState } from "react";
import { stripHtml } from "@/lib/api/home/home.catalog";

const ALLOWED_TAGS = new Set([
  "P",
  "BR",
  "UL",
  "OL",
  "LI",
  "STRONG",
  "B",
  "EM",
  "I",
  "H2",
  "H3",
  "H4",
  "BLOCKQUOTE",
  "A",
  "IMG",
  "HR",
]);

function looksLikeHtml(value: string) {
  return /<[a-z][\s\S]*>/i.test(value);
}

function sanitizeHtml(value: string) {
  if (typeof window === "undefined") return stripHtml(value);

  const doc = new DOMParser().parseFromString(value, "text/html");

  const walk = (node: Node) => {
    for (const child of Array.from(node.childNodes)) {
      if (child.nodeType !== Node.ELEMENT_NODE) continue;

      const element = child as HTMLElement;
      if (!ALLOWED_TAGS.has(element.tagName)) {
        node.replaceChild(doc.createTextNode(element.textContent || ""), element);
        continue;
      }

      for (const attribute of Array.from(element.attributes)) {
        const name = attribute.name.toLowerCase();
        if (name.startsWith("on") || name === "style" || name === "class") {
          element.removeAttribute(attribute.name);
          continue;
        }

        if (element.tagName === "A" && name === "href") {
          const href = attribute.value.trim();
          if (!/^(https?:|mailto:|#|\/)/i.test(href)) {
            element.removeAttribute(attribute.name);
          } else {
            element.setAttribute("target", "_blank");
            element.setAttribute("rel", "noopener noreferrer");
          }
          continue;
        }

        if (element.tagName === "IMG" && (name === "src" || name === "alt")) {
          if (name === "src" && !/^(https?:|\/)/i.test(attribute.value.trim())) {
            element.removeAttribute(attribute.name);
          }
          continue;
        }

        if (!["href", "src", "alt", "target", "rel"].includes(name)) {
          element.removeAttribute(attribute.name);
        }
      }

      walk(element);
    }
  };

  walk(doc.body);
  return doc.body.innerHTML;
}

export function AnnouncementRichText({ content }: { content: string }) {
  const isHtml = looksLikeHtml(content);
  const [safeHtml, setSafeHtml] = useState<string | null>(null);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      setSafeHtml(isHtml ? sanitizeHtml(content) : null);
    }, 0);

    return () => window.clearTimeout(timer);
  }, [content, isHtml]);

  if (!isHtml) {
    return (
      <p className="whitespace-pre-wrap break-words text-sm leading-relaxed text-slate-600">
        {content}
      </p>
    );
  }

  if (safeHtml === null) {
    return (
      <p className="whitespace-pre-wrap break-words text-sm leading-relaxed text-slate-600">
        {stripHtml(content)}
      </p>
    );
  }

  return (
    <div
      className="materi-richtext break-words text-sm leading-relaxed text-slate-600"
      dangerouslySetInnerHTML={{ __html: safeHtml }}
    />
  );
}
