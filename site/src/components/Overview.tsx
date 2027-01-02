import progress from "@/assets/progress.png";
import { useLanguage } from "@/language";

export function Overview() {
  const ja = useLanguage().lang === "ja";
  return (
    <div className="product wrap">
      <img
        className="actual"
        width="2080"
        height="924"
        src={progress}
        alt={
          ja
            ? "Simple Archiver で10件を処理中。命名ルールと残り時間が表示されている画面"
            : "Simple Archiver processing ten items, with naming settings and estimated time remaining"
        }
      />
    </div>
  );
}
