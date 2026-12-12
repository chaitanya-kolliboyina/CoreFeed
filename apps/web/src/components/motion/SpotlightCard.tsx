"use client";

import React from "react";

interface SpotlightCardProps extends React.HTMLAttributes<HTMLElement> {
  as?: "article" | "div" | "button";
  children: React.ReactNode;
}

export default function SpotlightCard({
  as = "article",
  className = "",
  onMouseMove,
  onMouseLeave,
  children,
  ...rest
}: SpotlightCardProps) {
  const handleMouseMove = (e: React.MouseEvent<HTMLElement>) => {
    const el = e.currentTarget;
    const rect = el.getBoundingClientRect();
    el.style.setProperty("--sx", `${e.clientX - rect.left}px`);
    el.style.setProperty("--sy", `${e.clientY - rect.top}px`);
    el.style.setProperty("--so", "1");
    onMouseMove?.(e);
  };

  const handleMouseLeave = (e: React.MouseEvent<HTMLElement>) => {
    e.currentTarget.style.setProperty("--so", "0");
    onMouseLeave?.(e);
  };

  const Tag = as as React.ElementType;

  return (
    <Tag
      onMouseMove={handleMouseMove}
      onMouseLeave={handleMouseLeave}
      className={`spotlight-card ${className}`}
      {...rest}
    >
      {children}
    </Tag>
  );
}
