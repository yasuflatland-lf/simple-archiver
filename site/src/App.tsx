import { Footer } from "@/components/Footer";
import { Header } from "@/components/Header";
import { Hero } from "@/components/Hero";
import { Install } from "@/components/Install";
import { Overview } from "@/components/Overview";
import { Workflow } from "@/components/Workflow";
import { LanguageProvider } from "@/language";
export function App() {
  return (
    <LanguageProvider>
      <Header />
      <main>
        <Hero />
        <Overview />
        <Workflow />
        <Install />
      </main>
      <Footer />
    </LanguageProvider>
  );
}
