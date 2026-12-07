"use client";

import React from "react";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import rehypeRaw from "rehype-raw";
import rehypeSanitize, { defaultSchema } from "rehype-sanitize";
import rehypeHighlight from "rehype-highlight";
import type { Components } from "react-markdown";
import { slugifyHeading } from "@/lib/markdown";

const sanitizeSchema = {
  ...defaultSchema,
  tagNames: [
    ...(defaultSchema.tagNames || []),
    "img",
    "div",
    "details",
    "summary",
    "figure",
    "figcaption",
  ],
  attributes: {
    ...defaultSchema.attributes,
    img: ["src", "alt", "width", "height"],
    div: [],
    details: ["open"],
    summary: [],
  },
};

interface PostContentProps {
  content: string;
}

function getNodeText(node: React.ReactNode): string {
  if (typeof node === "string" || typeof node === "number") {
    return String(node);
  }
  if (Array.isArray(node)) {
    return node.map(getNodeText).join("");
  }
  if (React.isValidElement<{ children?: React.ReactNode }>(node)) {
    return getNodeText(node.props.children);
  }
  return "";
}

const components: Components = {
  h2: ({ children, ...props }) => {
    const id = slugifyHeading(getNodeText(children));
    return (
      <h2 id={id} {...props}>
        {children}
      </h2>
    );
  },
  h3: ({ children, ...props }) => {
    const id = slugifyHeading(getNodeText(children));
    return (
      <h3 id={id} {...props}>
        {children}
      </h3>
    );
  },
  a: ({ href, children, ...props }) => (
    <a
      href={href}
      target={href?.startsWith("http") ? "_blank" : undefined}
      rel={href?.startsWith("http") ? "noopener noreferrer" : undefined}
      {...props}
    >
      {children}
    </a>
  ),
};

export function PostContent({ content }: PostContentProps) {
  return (
    <div className="prose prose-neutral dark:prose-invert max-w-[68ch] prose-headings:scroll-mt-20 prose-headings:font-display prose-headings:font-bold prose-a:text-primary prose-blockquote:rounded-r-lg prose-blockquote:border-primary/60 prose-blockquote:bg-muted/40 prose-blockquote:py-1 prose-blockquote:pr-4 prose-code:text-primary">
      <ReactMarkdown
        remarkPlugins={[remarkGfm]}
        rehypePlugins={[rehypeRaw, [rehypeSanitize, sanitizeSchema], rehypeHighlight]}
        components={components}
      >
        {content}
      </ReactMarkdown>
    </div>
  );
}
