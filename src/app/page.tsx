import { site } from "@/content/site";
import styles from "./page.module.css";

// Temporary setup page: shows the colours and fonts until the hero is built (build step 3).
const swatches = [
  { name: "cream", hex: "#ECE7DF" },
  { name: "sage", hex: "#8FA58A" },
  { name: "lime", hex: "#C8E66B" },
  { name: "forest", hex: "#1F3326" },
  { name: "ink", hex: "#1C1F1A" },
];

export default function Home() {
  return (
    <main className={styles.main}>
      <p className={styles.kicker}>{site.tagline}</p>
      <h1 className={styles.title}>
        Frames for however <em className="accent">you see</em> the world
      </h1>
      <p className={styles.lead}>{site.description}</p>

      <ul className={styles.swatches}>
        {swatches.map((s) => (
          <li key={s.name}>
            <span className={styles.chip} style={{ background: s.hex }} />
            <span>{s.name}</span>
            <code>{s.hex}</code>
          </li>
        ))}
      </ul>

      <a className={styles.cta} href="#">
        Book a fitting
      </a>
    </main>
  );
}
