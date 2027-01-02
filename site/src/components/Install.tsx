import { RELEASES_URL } from "@/config";
import { useLanguage } from "@/language";

import { DownloadIcon } from "./Links";

export function Install() {
  const ja = useLanguage().lang === "ja";
  return (
    <section
      className="download wrap"
      id="install"
      aria-labelledby="install-title"
    >
      <h2 id="install-title">
        {ja ? "Simple Archiver をダウンロード" : "Get Simple Archiver."}
      </h2>
      <p>
        {ja
          ? "GitHub Releases でお使いのOSに合ったインストーラーを選んでください。"
          : "Download the installer for your Mac or Windows PC from GitHub Releases."}
      </p>
      <div className="installers">
        {["macOS  ·  DMG", "Windows  ·  EXE / MSI"].map((label) => (
          <a
            key={label}
            className="download-link"
            href={RELEASES_URL}
            rel="noreferrer"
            target="_blank"
          >
            <DownloadIcon />
            {label}
          </a>
        ))}
      </div>
      <p className="warning">
        {ja
          ? "macOS 版は Apple の公証を受けておらず、Windows 版は未署名です。初回起動時に警告が表示される場合があります。"
          : "The macOS app isn’t notarized and the Windows installer is unsigned. Your system may show a warning when you first open the app."}
      </p>
    </section>
  );
}
