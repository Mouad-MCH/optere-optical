import { Hero } from "@/components/hero/Hero";
import { Lab } from "@/components/lab/Lab";
import { Loader } from "@/components/loader/Loader";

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
      </main>
    </>
  );
}
