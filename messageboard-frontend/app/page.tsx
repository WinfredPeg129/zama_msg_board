"use client";

import dynamic from "next/dynamic";

// Dynamic import to avoid hydration issues with wallet connections
const MessageBoardApp = dynamic(
  () => import("../components/MessageBoardApp").then(mod => ({ default: mod.MessageBoardApp })),
  { ssr: false }
);

export default function HomePage() {
  return <MessageBoardApp />;
}
