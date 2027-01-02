import type { ReactNode } from "react";

import done from "@/assets/done.png";
import next from "@/assets/next.png";
import { useLanguage } from "@/language";

import { ReorderDemo } from "./ReorderDemo";

import "./workflow.css";

type ExampleProps = {
  id: "add" | "order" | "run";
  title: string;
  description: ReactNode;
  children: ReactNode;
};

function Example({ id, title, description, children }: ExampleProps) {
  return (
    <section className="walk" id={id} aria-labelledby={id + "-title"}>
      <div className="description">
        <h3 id={id + "-title"}>{title}</h3>
        <p id={id + "-copy"}>{description}</p>
      </div>
      <div className="still">{children}</div>
    </section>
  );
}

export function Workflow() {
  const ja = useLanguage().lang === "ja";
  return (
    <section id="workflow" className="wrap" aria-labelledby="workflow-title">
      <h2 id="workflow-title">
        {ja ? "ワンストップで" : "How Simple Archiver"}
        <br />
        <span>{ja ? "3つの処理を完結" : "creates and names your ZIPs"}</span>
      </h2>
      <Example
        id="add"
        title={ja ? "形式をZIPにそろえる" : "One ZIP for each item"}
        description={
          ja
            ? "RAR、フォルダ、ZIPの3件をまとめてドロップすると、それぞれが別のZIPになります。RARとZIPは自動で展開してから圧縮し直します。"
            : "Drop a RAR file, a folder, and a ZIP file into the queue together. Simple Archiver unpacks both archives, then creates three separate ZIP files."
        }
      >
        <img
          className="actual"
          src={done}
          alt={
            ja
              ? "Kyoto.rar、Osakaフォルダ、Tokyo.zipから3つのZIPを作成した結果。"
              : "Kyoto.rar, the Osaka folder and Tokyo.zip saved as three separate ZIP files."
          }
          width="1088"
          height="416"
          loading="lazy"
        />
      </Example>
      <Example
        id="order"
        title={ja ? "並べた順に連番を付ける" : "Number files in any order"}
        description={
          ja ? (
            <>
              <code>Osaka</code> を2番目から先頭にドラッグすると、出力名が{" "}
              <code>photo_02.zip</code> から <code>photo_01.zip</code>{" "}
              に変わります。実行前に全件の名前を確認できます。
            </>
          ) : (
            <>
              Drag a row to change its number. Move <code>Osaka</code> to the
              top and its preview changes from <code>photo_02.zip</code> to{" "}
              <code>photo_01.zip</code>. You can check every filename before you
              click <b>Run</b>.
            </>
          )
        }
      >
        <ReorderDemo />
      </Example>
      <Example
        id="run"
        title={ja ? "次も続きの番号から" : "Pick up where you left off"}
        description={
          ja ? (
            <>
              <code>photo_03.zip</code> まで作成して <b>New batch</b>{" "}
              を押すと、次は <code>photo_04.zip</code>{" "}
              から始まります。開始番号は自分で指定することもできます。
            </>
          ) : (
            <>
              If your first batch ends with <code>photo_03.zip</code>, click{" "}
              <b>New batch</b>. The next one starts at <code>photo_04.zip</code>
              . You can also set the starting number yourself.
            </>
          )
        }
      >
        <img
          className="actual"
          src={next}
          alt={
            ja
              ? "前回の3件を処理した後、開始番号が4になり、出力名にphoto_04.zipが表示された画面。"
              : "After three items, Start # is 4 and the next filename is photo_04.zip."
          }
          width="1640"
          height="640"
          loading="lazy"
        />
      </Example>
    </section>
  );
}
