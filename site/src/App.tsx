import { Footer } from "@/components/Footer";
import { Header } from "@/components/Header";
import { Hero } from "@/components/Hero";
import { Install } from "@/components/Install";
import { Overview } from "@/components/Overview";
import { UsageMovie } from "@/components/UsageMovie";
import { LanguageProvider } from "@/language";
export function App() {
  return (
    <LanguageProvider>
      <Header />
      <main>
        <Hero />
        <Overview />
        <UsageMovie />
        <Install />
      </main>
      <Footer />
    </LanguageProvider>
  );
}
