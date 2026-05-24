export const metadata = { title: "AI Chat", description: "Multi-model AI chatbot" };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body style={{ margin: 0, fontFamily: "'Inter', -apple-system, system-ui, sans-serif", background: "#0f0f0f", color: "#e0e0e0", height: "100vh", overflow: "hidden" }}>
        {children}
      </body>
    </html>
  );
}
