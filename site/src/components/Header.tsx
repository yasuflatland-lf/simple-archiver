import { useLanguage } from "@/language";

import { Brand, DownloadIcon, GitHubLink } from "./Links";

export function Header() {
  const { lang, setLang } = useLanguage();
  const ja = lang === "ja";
  return (
    <header id="top">
      <nav
        className="fluid-nav"
        aria-label={ja ? "メインナビゲーション" : "Main navigation"}
      >
        <Brand />
        <div className="sections">
          <a href="#overview">{ja ? "概要" : "Overview"}</a>
          <a href="#workflow">{ja ? "使い方" : "How it works"}</a>
          <a href="#install">{ja ? "インストール" : "Install"}</a>
        </div>
        <div className="tools">
          <fieldset className="langs" aria-label={ja ? "表示言語" : "Language"}>
            <button
              type="button"
              lang="ja"
              aria-pressed={ja}
              onClick={() => setLang("ja")}
            >
              日本語
            </button>
            <button
              type="button"
              lang="en"
              aria-pressed={!ja}
              onClick={() => setLang("en")}
            >
              EN
            </button>
          </fieldset>
          <a href="#install" className="download-link nav-download">
            <DownloadIcon />
            <span>{ja ? "ダウンロード" : "Download"}</span>
          </a>
          <GitHubLink />
        </div>
      </nav>
    </header>
  );
}
