import { useParams } from "wouter";
import { MangaSeriesPage, SeriesConfig } from "@/components/manga-series-page";

const config: SeriesConfig = {
  slug: "newbie",
  seriesTitle: "マンガでわかる 新人ECスタッフ奮闘記",
  seriesDescription: "EC未経験の新人スタッフが失敗しながら成長していく物語。EC担当者必見の共感ストーリー。",
  accentClass: "bg-rose-600",
  accentBg: "bg-rose-50",
  accentBorder: "border-rose-200",
  accentText: "text-rose-600",
  accentHover: "hover:border-rose-400",
  episodes: [
    {
      id: 1,
      title: "入社初日の洗礼",
      subtitle: "管理画面の多さに目が回った",
      keywords: "EC新人,EC担当者,EC初心者,新人研修,EC業務,ESCMS",
      available: true,
      panels: [
        { img: "/manga/newbie/ep01p1.png", dialogue: "管理画面が\nこんなに多いの？！", title: "「えっ、管理画面がこんなに多いんですか？」", desc: "EC担当者として配属された新人の佐藤さん。Amazonセラーセントラル・楽天RMS・Yahoo!ストアクリエイター・Shopify管理画面…初日から頭が混乱しました。" },
        { img: "/manga/newbie/ep01p2.png", dialogue: "どれが何のシステムか\nわかりません...", title: "「どれが何のためのシステムなのかわかりません」", desc: "各モールの管理画面を開くたびに、UIも操作方法も全部違う。受注確認・在庫更新・問い合わせ返信…どこでやるのかが全くわかりません。" },
        { img: "/manga/newbie/ep01p3.png", dialogue: "ESCMSで1画面で\n全部できる！", title: "ESCMSを使えば1画面で全部できる！", desc: "ESCMSに登録したら、全モールの受注・在庫・顧客・問い合わせが1画面に集約。「ここを見れば全部わかる」という状態になり、混乱が解消されました。" },
        { img: "/manga/newbie/ep01p4.png", dialogue: "1週間でEC業務の\n全体像がつかめた！", title: "「1週間でEC業務の全体像がつかめました」", desc: "ESCMSのシンプルな統合画面のおかげで、1週間でEC業務のフロー全体を把握できた佐藤さん。先輩から「覚えが早い」と褒められました。" },
      ],
    },
    {
      id: 2,
      title: "初めての受注処理",
      subtitle: "手順を覚えながら試行錯誤の日々",
      keywords: "受注処理,EC業務,出荷指示,在庫確認,新人EC,ESCMS",
      available: true,
      panels: [
        { img: "/manga/newbie/ep02p1.png", dialogue: "受注が入ったら\n何をすればいい？", title: "「受注が入ったら何をすればいいんですか？」", desc: "初めての受注が入り、先輩に手順を聞く佐藤さん。注文確認→在庫確認→出荷指示→送り状発行→ステータス更新…覚えるべきことが多い！" },
        { img: "/manga/newbie/ep02p2.png", dialogue: "間違えてキャンセル\n処理してしまった！", title: "「手順を間違えてキャンセル処理してしまった...」", desc: "焦って操作した結果、誤ってキャンセル処理してしまったことも。お客様への謝罪・再注文のお願い…最悪の経験から学んだ大切な教訓です。" },
        { img: "/manga/newbie/ep02p3.png", dialogue: "ESCMSが次の手順を\n自動でガイド！", title: "ESCMSのワークフローが手順をガイド！", desc: "ESCMSのステータス管理機能が、受注から発送完了まで順番通りに誘導してくれます。「次にやるべきこと」が常に明確なので、ミスが激減しました。" },
        { img: "/manga/newbie/ep02p4.png", dialogue: "1か月で100件の\n受注を一人でこなした！", title: "「1か月で100件の受注を一人でこなせた！」", desc: "ESCMSのサポートで受注処理を体系的に覚えた佐藤さん。入社1か月後には1日100件の受注を一人で処理できるように成長しました。" },
      ],
    },
    {
      id: 3,
      title: "クレーム対応デビュー",
      subtitle: "最初のクレームは怖かった",
      keywords: "クレーム対応,EC問い合わせ,顧客対応,新人クレーム,EC対応,ESCMS",
      available: true,
      panels: [
        { img: "/manga/newbie/ep03p1.png", dialogue: "商品が壊れていた！\n謝罪しろ！", title: "「商品が壊れていた！なんで謝罪しないんだ！」", desc: "入社2か月目、佐藤さんに最初の強いクレームが届きました。どう返信すればいいか分からず、固まってしまいました。" },
        { img: "/manga/newbie/ep03p2.png", dialogue: "何が起きたのか\nすぐわからない！", title: "「何が起きたのか、どの注文かもすぐわからない」", desc: "お客様の名前・注文番号・商品を瞬時に照合できず、事実確認に時間がかかってしまいました。お客様の怒りがさらに増してしまいます。" },
        { img: "/manga/newbie/ep03p3.png", dialogue: "顧客情報・注文・履歴が\n10秒でわかる！", title: "ESCMSで顧客情報・注文・購入履歴がすぐわかる！", desc: "ESCMSで顧客名を検索するだけで、注文履歴・配送状況・過去の問い合わせが全て表示。事実確認が10秒でできるため、迅速な対応が可能になります。" },
        { img: "/manga/newbie/ep03p4.png", dialogue: "素早い対応で\nクレームがお礼に変わった！", title: "「素早い対応で、クレームがお礼に変わった」", desc: "迅速な商品交換対応でお客様の怒りが鎮まり、最後には「対応が丁寧だった」というレビューをもらえた佐藤さん。クレーム対応の自信がつきました。" },
      ],
    },
    {
      id: 4,
      title: "在庫管理を任される",
      subtitle: "一人で回す怖さと責任感",
      keywords: "在庫管理,在庫担当,発注業務,EC在庫,新人EC,ESCMS",
      available: true,
      panels: [
        { img: "/manga/newbie/ep04p1.png", dialogue: "来月から在庫管理も\n担当してね", title: "「来月から在庫管理も担当してね」", desc: "入社3か月目、先輩から在庫管理を任された佐藤さん。受注処理だけでも大変なのに、仕入れ発注・在庫監視・欠品防止まで追加されました。" },
        { img: "/manga/newbie/ep04p2.png", dialogue: "売れ筋商品が\n欠品してた！", title: "「気づいたら売れ筋商品が欠品していた...」", desc: "Excelで在庫を管理していたが、リアルタイムで数字が更新されず、気づいた時には人気商品が欠品状態。先輩に怒られてしまいました。" },
        { img: "/manga/newbie/ep04p3.png", dialogue: "低在庫アラートが来た！\nすぐ発注します！", title: "ESCMSの低在庫アラートで欠品を防止！", desc: "ESCMSに在庫閾値を設定したら、在庫が一定数を下回った瞬間にアラートが届くように。欠品する前に発注できる体制が整いました。" },
        { img: "/manga/newbie/ep04p4.png", dialogue: "欠品ゼロを\n3か月連続達成！", title: "「欠品ゼロを3か月連続達成！先輩に認められた」", desc: "ESCMSのアラート機能で在庫管理が安定し、欠品ゼロを3か月連続達成。先輩から「完全に任せられる」と認めてもらえました。" },
      ],
    },
    {
      id: 5,
      title: "半年後の成長",
      subtitle: "ESCMSと一緒に一人前になった",
      keywords: "EC成長,EC担当者成長,EC業務習得,新人EC半年,ESCMS",
      available: true,
      panels: [
        { img: "/manga/newbie/ep05p1.png", dialogue: "入社半年でEC業務が\n全部一人でできる！", title: "「入社半年でEC業務が全部一人でできるように」", desc: "入社初日に管理画面の数に目を回していた佐藤さん。半年後には受注処理・在庫管理・クレーム対応・広告管理まで全て一人でこなせるようになりました。" },
        { img: "/manga/newbie/ep05p2.png", dialogue: "ESCMSがなかったら\n3年かかっていたかも！", title: "「ESCMSがなかったら3年かかっていたかも」", desc: "全モールの情報が1画面に集約され、業務フローがシステムでガイドされる環境があったから、短期間で全体像を掴めました。ツールの力を実感しています。" },
        { img: "/manga/newbie/ep05p3.png", dialogue: "次は自分が\n新人を教える番！", title: "次は自分が新人を教える番になった！", desc: "半年で成長した佐藤さんに、今度は新人の後輩が配属されました。「ESCMSさえ使えれば、EC業務はすぐ覚えられるよ」と自信を持って教えられます。" },
        { img: "/manga/newbie/ep05p4.png", dialogue: "ECの仕事って\n実はすごく面白い！", title: "「ECの仕事って、実はすごく面白い」", desc: "データを見て判断する・施策が売上に直結する・お客様から感謝される。ESCMSで業務が整理された後のEC仕事は、本当に面白い職種です。" },
      ],
    },
  ],
};

export default function MangaNewbie() {
  const params = useParams<{ id?: string }>();
  const episodeId = parseInt(params.id ?? "1", 10) || 1;
  return <MangaSeriesPage config={config} episodeId={episodeId} />;
}
