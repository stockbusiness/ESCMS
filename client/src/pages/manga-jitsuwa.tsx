import { useParams } from "wouter";
import { MangaSeriesPage, SeriesConfig } from "@/components/manga-series-page";

const config: SeriesConfig = {
  slug: "jitsuwa",
  seriesTitle: "マンガでわかる EC担当者のほぼ実話",
  seriesDescription: "EC運営者のリアルな経験談を4コマ漫画で再現。あるある共感で読む、実話ベースのEC奮闘記。",
  accentClass: "bg-amber-600",
  accentBg: "bg-amber-50",
  accentBorder: "border-amber-200",
  accentText: "text-amber-600",
  accentHover: "hover:border-amber-400",
  episodes: [
    {
      id: 1,
      title: "売れる前の孤独",
      subtitle: "全部一人でやっていた最初の頃",
      keywords: "EC担当者,一人運営,実話,EC奮闘記,スタートアップ,ESCMS",
      available: true,
      panels: [
        { img: "/manga/jitsuwa/ep01p1.png", dialogue: "受注・梱包・発送…\n全部一人でやってる", title: "「受注・梱包・発送・問い合わせ…全部一人だ」", desc: "EC立ち上げ初期。受注確認から梱包・発送・お問い合わせ対応まで全て1人でこなす田中さん。気づけば深夜2時になっていました。" },
        { img: "/manga/jitsuwa/ep01p2.png", dialogue: "ミスしても誰にも\n聞けない...", title: "「ミスをしても誰にも聞けない」", desc: "チームがいないから、やり方が合っているかもわからない。送り状の記入ミス、梱包の粗さ…小さなミスが積み重なり、評価が下がっていきます。" },
        { img: "/manga/jitsuwa/ep01p3.png", dialogue: "これ一つで全部\n管理できるの？！", title: "ESCMSで業務が整理された！", desc: "ESCMSを導入したことで、受注管理・在庫管理・出荷指示が1つの画面に集約。業務フローが可視化され、ミスが大幅に減りました。" },
        { img: "/manga/jitsuwa/ep01p4.png", dialogue: "本来の仕事に\n集中できる！", title: "「ようやく本来の仕事に集中できる」", desc: "作業的な業務が効率化されたことで、商品選定・写真撮影・広告改善といった本来やりたかった仕事に時間を使えるようになりました。" },
      ],
    },
    {
      id: 2,
      title: "モール手数料の罠",
      subtitle: "売上は増えているのに利益が出ない謎",
      keywords: "モール手数料,Amazon手数料,楽天手数料,EC利益,手数料計算,ESCMS",
      available: true,
      panels: [
        { img: "/manga/jitsuwa/ep02p1.png", dialogue: "100万売れた！\nでも手残りは数万円...", title: "「今月100万売れた！でも手元に残ったのは…」", desc: "売上が100万円を突破して喜んでいたのも束の間、計算してみると手数料・送料・広告費を引いた手残りはわずか数万円でした。" },
        { img: "/manga/jitsuwa/ep02p2.png", dialogue: "どこで利益が\n消えているの？", title: "「どこで利益が消えているのかわからない」", desc: "Amazonの販売手数料・FBA保管料・広告費。楽天のシステム料・R-SKU料・決済手数料。各モールの手数料体系が複雑すぎて把握できません。" },
        { img: "/manga/jitsuwa/ep02p3.png", dialogue: "SKUごとの実利益が\nリアルタイムでわかる！", title: "商品ごとの実利益がリアルタイムでわかる！", desc: "ESCMSが全手数料・広告費・原価を自動で集計し、SKUごとの実利益を計算。どの商品が本当に稼いでいるかが一目でわかります。" },
        { img: "/manga/jitsuwa/ep02p4.png", dialogue: "赤字商品を整理したら\n利益が3倍に！", title: "「赤字商品を整理したら利益が3倍になった」", desc: "利益の見えないまま売っていた商品を整理し、利益率の高い商品に集中。売上は少し下がっても、手残り利益は3倍近くになりました。" },
      ],
    },
    {
      id: 3,
      title: "クレーム対応の嵐",
      subtitle: "繁忙期に連続する問い合わせとの戦い",
      keywords: "クレーム対応,EC問い合わせ,返品対応,繁忙期,顧客対応,ESCMS",
      available: true,
      panels: [
        { img: "/manga/jitsuwa/ep03p1.png", dialogue: "クリスマス前日に\n100件のクレームが！", title: "「クリスマス前日に100件の問い合わせが来た」", desc: "年間最大の繁忙期、クリスマス直前。荷物が届かない・商品が違う・包装が壊れていた…あらゆる種類の問い合わせが同時に100件以上届きました。" },
        { img: "/manga/jitsuwa/ep03p2.png", dialogue: "モールごとバラバラで\n把握できない！", title: "「モールごとにバラバラで把握できない」", desc: "Amazonはセラーセントラルのメッセージ、楽天はRMSのメール、Yahoo!はストアクリエイター。全部バラバラで、どれが未対応かもわかりません。" },
        { img: "/manga/jitsuwa/ep03p3.png", dialogue: "全モールの問い合わせが\n1か所に集約！", title: "全モールの問い合わせが1か所に集約！", desc: "ESCMSの統合受信ボックスで全モールの問い合わせを一元管理。未対応件数がひと目でわかり、対応漏れゼロで繁忙期を乗り切れます。" },
        { img: "/manga/jitsuwa/ep03p4.png", dialogue: "翌年は余裕で\n乗り越えられた！", title: "「翌年の繁忙期は余裕で乗り越えられた」", desc: "ESCMSで問い合わせ管理を体系化してからは、繁忙期のクレームも落ち着いて対応できるように。リピート率も上がりました。" },
      ],
    },
    {
      id: 4,
      title: "競合に値負けした日",
      subtitle: "価格競争に疲れ果てた本当の理由",
      keywords: "価格競争,値下げ,EC競合,粗利管理,競争戦略,ESCMS",
      available: true,
      panels: [
        { img: "/manga/jitsuwa/ep04p1.png", dialogue: "また競合が\n値下げしてきた...", title: "「また競合が値下げしてきた...」", desc: "ランキング上位の競合が突然500円値下げ。売上が急落し、こちらも値下げで対抗するしかない。その繰り返しで利益率はどんどん下がっていきます。" },
        { img: "/manga/jitsuwa/ep04p2.png", dialogue: "値下げ合戦で\n誰も得しない！", title: "「値下げ合戦で誰も得しない」", desc: "値下げ競争に巻き込まれると、利益は削れる一方。「なぜこの価格で売っているのか」という根拠を持てないまま、消耗戦が続きます。" },
        { img: "/manga/jitsuwa/ep04p3.png", dialogue: "利益ラインを守った\n価格設定ができる！", title: "値下げしても利益が出る商品を特定！", desc: "ESCMSで商品ごとの原価・手数料・送料を把握し、最低利益ラインを設定。「ここまでなら値下げできる」という根拠を持った価格設定が可能になります。" },
        { img: "/manga/jitsuwa/ep04p4.png", dialogue: "価格ではなく\n価値で勝負しよう！", title: "「価格ではなく価値で勝負するようになった」", desc: "利益管理ができてからは、無駄な値下げをしなくなりました。商品の差別化・レビュー改善・ブランド強化で価格競争から脱却しました。" },
      ],
    },
    {
      id: 5,
      title: "ESCMSで変わった１年",
      subtitle: "導入前と導入後でこんなに変わった",
      keywords: "ESCMS導入,EC改善,業務効率化,EC成長,導入事例,ESCMS",
      available: true,
      panels: [
        { img: "/manga/jitsuwa/ep05p1.png", dialogue: "1年前の自分に\n教えてあげたい...", title: "「1年前の自分に教えてあげたい」", desc: "ESCMSを導入してから1年。深夜まで続いていた作業、見えなかった利益、クレームの嵐…あの頃がまるで別の話のように感じます。" },
        { img: "/manga/jitsuwa/ep05p2.png", dialogue: "残業ゼロ・利益率2倍\nクレーム8割減！", title: "「残業ゼロ・利益率2倍・クレーム8割減」", desc: "残業時間はほぼゼロ、利益率は2倍以上、クレーム件数は8割減少。数字で見ると、ESCMSが事業に与えたインパクトの大きさを実感します。" },
        { img: "/manga/jitsuwa/ep05p3.png", dialogue: "データで動けば\n判断が変わる！", title: "データが見えると判断が変わる", desc: "「感覚」ではなく「データ」で動けるようになりました。どの商品を仕入れるか、どのモールに注力するか、すべてを数字で判断できます。" },
        { img: "/manga/jitsuwa/ep05p4.png", dialogue: "次のステージへ\nESCMSと一緒に！", title: "「次のステージへ。ESCMSと一緒に」", desc: "ESCMSは単なる管理ツールではなく、事業の成長パートナーです。あなたのEC事業も、データで動く次のステージへ進みませんか？" },
      ],
    },
  ],
};

export default function MangaJitsuwa() {
  const params = useParams<{ id?: string }>();
  const episodeId = parseInt(params.id ?? "1", 10) || 1;
  return <MangaSeriesPage config={config} episodeId={episodeId} />;
}
