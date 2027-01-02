import { useLanguage } from "@/language";

import "./hero.css";

const examples = [
  { source: "Kyoto.rar", output: "photo_01.zip", folder: false },
  { source: "Osaka", output: "photo_02.zip", folder: true },
  { source: "Tokyo.zip", output: "photo_03.zip", folder: false },
];

function FileStack({ side }: { side: "source" | "output" }) {
  return (
    <div className="stack">
      {examples.map((item) => (
        <div key={item.source} className="file">
          <svg
            width="16"
            height="16"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.65"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
          >
            <path
              d={
                side === "source" && item.folder
                  ? "M3 5Q3 4 5 4H9L12 7H20Q22 7 22 9V18Q22 20 20 20H4Q2 20 2 18V6Z"
                  : "M6 2H15L20 7V20Q20 22 18 22H6Q4 22 4 20V4Q4 2 6 2ZM15 2V7H20M10 3V5M12 6V8M10 9V11M10 14H13V17H10Z"
              }
            />
          </svg>
          {item[side]}
        </div>
      ))}
    </div>
  );
}

function ConversionDiagram() {
  const pairs = examples.map(({ source, output }) => source + " → " + output);
  return (
    <figure className="art" aria-label={pairs.join(", ")}>
      <FileStack side="source" />
      <div className="center">
        <svg
          className="routing"
          viewBox="0 0 100 100"
          preserveAspectRatio="none"
          aria-hidden="true"
        >
          <g fill="none" stroke="#858cd08c" strokeWidth="1.1">
            <path d="M0 0 C26 0 20 41 43 41" />
            <path d="M0 50 H43" />
            <path d="M0 100 C26 100 20 59 43 59" />
            <path d="M57 41 C80 41 74 0 100 0" />
            <path d="M57 50 H100" />
            <path d="M57 59 C80 59 74 100 100 100" />
          </g>
          <g fill="none" strokeWidth="4" strokeLinecap="round" stroke="#bcc4ff">
            <path
              pathLength="100"
              strokeDasharray="0.01 1500"
              strokeDashoffset="-63"
              d="M0 50 H43"
            />
            <path
              pathLength="100"
              strokeDasharray="0.01 100"
              strokeDashoffset="-99"
              d="M0 100 C26 100 20 59 43 59"
            />
            <path
              pathLength="100"
              strokeDasharray="0.01 100"
              strokeDashoffset="-89"
              d="M57 41 C80 41 74 0 100 0"
            />
          </g>
        </svg>
        <span className="mark" />
      </div>
      <FileStack side="output" />
    </figure>
  );
}

export function Hero() {
  const ja = useLanguage().lang === "ja";
  return (
    <section className="hero wrap" id="overview" aria-labelledby="hero-title">
      <div className="headline">
        <h1 id="hero-title">
          {ja ? "RARもフォルダも、" : "Turn mixed archives"}
          <br />
          {ja ? "連番のZIPに。" : "into numbered ZIPs."}
        </h1>
        <p>
          {ja
            ? "RAR、ZIP、フォルダをまとめてドロップ。名前の付け方を決めると、並べた順にZIPを作成します。"
            : "Drop in RAR files, ZIP files, and folders. Drag them into the order you want and preview the filenames before you run the batch."}
        </p>
      </div>
      <ConversionDiagram />
    </section>
  );
}
