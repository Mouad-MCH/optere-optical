import styles from "./section.module.css";

export interface Title {
  before: string;
  accent: string;
  after: string;
}

/** Kicker + big serif title with one italic accent word + optional intro, revealed on scroll. */
export function Heading({ id, kicker, title, intro }: { id: string; kicker: string; title: Title; intro?: string }) {
  return (
    <header className={styles.head}>
      <p className={styles.kicker} data-reveal="up">
        {kicker}
      </p>
      <h2 id={id} className={styles.title} data-reveal="lines">
        {title.before}
        {title.accent && <em className="accent">{title.accent}</em>}
        {title.after}
      </h2>
      {intro && (
        <p className={styles.intro} data-reveal="up">
          {intro}
        </p>
      )}
    </header>
  );
}
