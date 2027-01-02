import { useLanguage } from "@/language";

import { Brand, GitHubLink } from "./Links";

export function Footer() {
  const { lang } = useLanguage();
  return (
    <footer className="wrap">
      <Brand />
      <div className="tools">
        <a href="#top">{lang === "ja" ? "ページ上部へ ↑" : "Back to top ↑"}</a>
        <GitHubLink />
      </div>
      <small lang="en">© SENN Project 2027</small>
    </footer>
  );
}
