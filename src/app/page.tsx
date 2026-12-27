import { Book } from "@/components/book/Book";
import { Footer } from "@/components/footer/Footer";
import { FramesGrid } from "@/components/frames/FramesGrid";
import { Hero } from "@/components/hero/Hero";
import { Lab } from "@/components/lab/Lab";
import { Loader } from "@/components/loader/Loader";
import { Reels } from "@/components/reels/Reels";
import { Reviews } from "@/components/reviews/Reviews";
import { Steps } from "@/components/steps/Steps";
import { TryOnTeaser } from "@/components/tryon/TryOnTeaser";

export default function Home() {
  return (
    <>
      <Loader />
      {/* without JavaScript there is no animation: no loader, and The Lab shows its still version */}
      <noscript>
        <style>{".site-loader{display:none}#lab{height:auto!important}#lab>:first-child{display:none!important}#lab>:last-child{display:grid!important}"}</style>
      </noscript>
      <main>
        <Hero />
        <Lab />
        <FramesGrid />
        <TryOnTeaser />
        <Steps />
        <Reels />
        <Reviews />
        <Book />
      </main>
      <Footer />
    </>
  );
}
