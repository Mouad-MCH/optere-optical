import { Hero } from "@/components/hero/Hero";
import { Loader } from "@/components/loader/Loader";

export default function Home() {
  return (
    <>
      <Loader />
      {/* without JavaScript there is no animation, so no loader either */}
      <noscript>
        <style>{".site-loader{display:none}"}</style>
      </noscript>
      <main>
        <Hero />
      </main>
    </>
  );
}
