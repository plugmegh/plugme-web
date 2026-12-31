import { siteConfig } from "@/lib/config";

export default function Home() {
  return (
    <main className="flex flex-1 items-center justify-center">
      <h1 className="text-3xl font-semibold">{siteConfig.name}</h1>
    </main>
  );
}
