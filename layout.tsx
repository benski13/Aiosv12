// app/(app)/layout.tsx
import { Nav } from "@/components/shell/nav";

export default function AppLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-screen flex flex-col">
      <Nav />
      <main className="flex-1 max-w-[1280px] w-full mx-auto p-4 pb-24">{children}</main>
    </div>
  );
}
