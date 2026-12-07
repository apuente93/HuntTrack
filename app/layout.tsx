import type { Metadata } from "next";
import { GeistSans } from "geist/font/sans";
import { GeistMono } from "geist/font/mono";
import { Toaster } from "sonner";
import { WorkspaceShell } from "@/components/workspace/shell";
import "./globals.css";

export const metadata: Metadata = {
  title: { default: "HuntTrack", template: "%s | HuntTrack" },
  description: "A local-first workspace for job applications, resumes, and outreach."
};

const initialTheme = `try{var mode=localStorage.getItem("hunttrack-theme");document.documentElement.dataset.theme=mode==="light"||mode==="system"&&matchMedia("(prefers-color-scheme: light)").matches?"light":"dark"}catch{}`;

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return <html lang="en" data-theme="dark" suppressHydrationWarning>
    <head><script dangerouslySetInnerHTML={{ __html: initialTheme }} /></head>
    <body className={GeistSans.variable + " " + GeistMono.variable + " min-h-screen font-sans antialiased"}>
      <WorkspaceShell>{children}</WorkspaceShell>
      <Toaster position="bottom-right" theme="system" />
    </body>
  </html>;
}
