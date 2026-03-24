import { useParams } from "wouter";
import { MangaSeriesPage, SeriesConfig } from "@/components/manga-series-page";

const config: SeriesConfig = {
  slug: "terms",
  seriesTitle: "マンガでわかる EC用語辞典",
  seriesDescription: "CVR・LTV・ROAS…EC必須用語を4コマ漫画でわかりやすく解説。EC担当者の教科書として使える用語辞典マンガ。",
  accentClass: "bg-teal-600",
  accentBg: "bg-teal-50",
  accentBorder: "border-teal-200",
  accentText: "text-teal-600",
  accentHover: "hover:border-teal-400",
  episodes: [
    {
      id: 1,
      title: "CVRって何ですか？",
      subtitle: "コンバージョン率が上がると売上が劇的に変わる",
      keywords: "CVR,コンバージョン率,EC用語,購入率,EC改善,ESCMS",
      available: true,
      panels: [
        { img: "/manga/terms/ep01p1.png", dialogue: "CVRってよく聞くけど\n何ですか？", title: "「CVRってよく聞くけど何ですか？」", desc: "CVRとはConversion Rate（コンバージョン率）の略。ECにおいては「商品ページを見た人のうち、実際に購入した人の割合」を指します。" },
        { img: "/manga/terms/ep01p2.png", dialogue: "1000人来て10人だけ\n購入でCVR1%！", title: "「1000人来て10人しか買わないとCVR1%」", desc: "月間1万PVのページでCVR1%なら100件の注文。CVRを2%に改善するだけで注文数が2倍に。広告費ゼロで売上を倍増できる最重要指標です。" },
        { img: "/manga/terms/ep01p3.png", dialogue: "画像・レビュー・説明文\n改善でCVRアップ！", title: "CVRを上げる3つの方法！", desc: "①商品画像の品質向上 ②レビュー数の増加 ③商品説明文の改善。ESCMSで売上データとCVRを紐付けて分析し、改善ポイントを特定できます。" },
        { img: "/manga/terms/ep01p4.png", dialogue: "CVRが1%→2.5%に！\n売上も2.5倍に！", title: "「商品ページを改善したらCVRが1%→2.5%になった」", desc: "画像・レビュー・説明文を改善したらCVRが1%から2.5%に向上。同じ広告費で売上が2.5倍になりました。CVRはEC最重要KPIの一つです。" },
      ],
    },
    {
      id: 2,
      title: "LTVとは？",
      subtitle: "顧客生涯価値が経営を変える",
      keywords: "LTV,顧客生涯価値,EC用語,リピーター,CRM,ESCMS",
      available: true,
      panels: [
        { img: "/manga/terms/ep02p1.png", dialogue: "LTVって\nLifetime Valueですか？", title: "「LTVってLifetime Valueのことですか？」", desc: "LTVとはLifetime Value（顧客生涯価値）の略。1人の顧客が生涯を通じて自社にもたらす売上・利益の合計値です。ECにおいて最重要指標の一つ。" },
        { img: "/manga/terms/ep02p2.png", dialogue: "新規獲得コストは\nリピーターの5倍以上！", title: "「新規客獲得コストはリピーター維持の5倍以上」", desc: "マーケティングの法則として「新規顧客獲得コストはリピーター維持コストの5倍以上」と言われます。LTVを高めることが利益最大化の近道です。" },
        { img: "/manga/terms/ep02p3.png", dialogue: "ESCMSで顧客LTVを\nリアルタイム可視化！", title: "ESCMSで顧客のLTVを可視化！", desc: "ESCMSの顧客分析機能で、1人ひとりのLTVをリアルタイムで計算・表示。高LTV顧客への特別対応・低LTV顧客の再購入促進施策を立案できます。" },
        { img: "/manga/terms/ep02p4.png", dialogue: "VIP上位100人を\n大切にしたら安定した！", title: "「LTV上位100人を大切にしたら売上が安定した」", desc: "LTVを可視化してから、上位100人のVIP顧客に特別オファーを実施。リピート購入が増え、売上の安定性が大幅に向上しました。" },
      ],
    },
    {
      id: 3,
      title: "FBAとFBMの違い",
      subtitle: "Amazon物流の仕組みを理解する",
      keywords: "FBA,FBM,Amazon物流,Amazon出品,Fulfillment,ESCMS",
      available: true,
      panels: [
        { img: "/manga/terms/ep03p1.png", dialogue: "FBAとFBMって\n何が違うの？", title: "「FBAとFBMって何が違うの？」", desc: "FBAはFulfillment By Amazon（アマゾン出荷）、FBMはFulfillment By Merchant（セラー出荷）。どちらを使うかで利益率・作業量が大きく変わります。" },
        { img: "/manga/terms/ep03p2.png", dialogue: "FBAはプライム対応だが\n手数料が高い！", title: "「FBAはプライム対応で売れやすいが手数料が高い」", desc: "FBAを使うとAmazonプライムバッジが付き、翌日配送が可能になり売上が増加。しかし保管料・FBA手数料・返送料などのコストも発生します。" },
        { img: "/manga/terms/ep03p3.png", dialogue: "商品ごとにFBA・FBMを\n最適化できる！", title: "商品カテゴリ別にFBA・FBMを最適化！", desc: "ESCMSで商品ごとのFBA・FBM手数料を自動計算し、どちらが有利かを表示。回転の速い商品はFBA・低回転商品はFBMという最適な選択ができます。" },
        { img: "/manga/terms/ep03p4.png", dialogue: "FBA/FBM最適化で\n年間100万円削減！", title: "「FBA/FBM最適化で年間100万円のコスト削減」", desc: "商品ごとにFBA・FBMを最適化した結果、倉庫保管料と物流コストが大幅に削減。年間100万円以上のコスト改善に成功しました。" },
      ],
    },
    {
      id: 4,
      title: "GMVって何ですか？",
      subtitle: "流通総額と実収益の違いを理解する",
      keywords: "GMV,流通総額,EC用語,売上指標,ビジネス指標,ESCMS",
      available: true,
      panels: [
        { img: "/manga/terms/ep04p1.png", dialogue: "GMV1億円って\nよくわからない...", title: "「GMV1億円って言われてもよくわからない」", desc: "GMVとはGross Merchandise Value（流通取引総額）。ECプラットフォームで取引された商品の総額を指します。実際に自社に入る収益とは異なります。" },
        { img: "/manga/terms/ep04p2.png", dialogue: "手数料を引くと実収益は\nこんなに少ない！", title: "「GMVと実収益の差がこんなに大きいとは...」", desc: "GMV1億円でも、モール手数料・広告費・送料・原価を引くと実収益は数千万円になることも。GMVで喜んでいると経営判断を誤ります。" },
        { img: "/manga/terms/ep04p3.png", dialogue: "ESCMSは実利益を\nリアルタイム表示！", title: "ESCMSはGMVではなく実収益を表示！", desc: "ESCMSのダッシュボードは表面的なGMVではなく、全費用を差し引いた「実利益」をリアルタイムで表示。本当の経営状態を正確に把握できます。" },
        { img: "/manga/terms/ep04p4.png", dialogue: "実収益ベースで動いたら\n経営判断が変わった！", title: "「実収益ベースで動いたら経営判断が変わった」", desc: "GMVから実収益への視点転換で、本当に儲かる商品・チャネルに集中できるように。数字の本質を見ることで、EC経営の質が上がりました。" },
      ],
    },
    {
      id: 5,
      title: "ROASって何ですか？",
      subtitle: "広告費用対効果の正しい計算と活用法",
      keywords: "ROAS,広告費用対効果,EC広告,ROI,Amazon広告,ESCMS",
      available: true,
      panels: [
        { img: "/manga/terms/ep05p1.png", dialogue: "ROASとROI\nどっちを見ればいい？", title: "「ROASとROI、どっちを見ればいいの？」", desc: "ROASはReturn On Ad Spend（広告費用対効果）。広告費1円あたり何円の売上を生んだかを示します。ROIは利益ベース、ROASは売上ベースです。" },
        { img: "/manga/terms/ep05p2.png", dialogue: "ROAS300%でも\n赤字になることがある！", title: "「ROAS300%は儲かってる？損してる？」", desc: "ROAS300%は広告費1万円→売上3万円を意味します。しかし原価・手数料・送料を差し引くと赤字になることも。ROASだけで判断は危険です。" },
        { img: "/manga/terms/ep05p3.png", dialogue: "利益ベースのROASで\n広告を管理しよう！", title: "ESCMSで広告ごとの実利益ROASを計算！", desc: "ESCMSが広告費・売上・原価・手数料を自動で紐付け、「利益ベースのROAS」を計算。赤字広告を即座に発見し、予算配分を最適化できます。" },
        { img: "/manga/terms/ep05p4.png", dialogue: "利益ROASで管理したら\n広告費が半分に！", title: "「利益ROASで管理したら広告費が半分で済んだ」", desc: "利益ベースのROASで広告を管理したら、赤字キャンペーンを停止して予算を集中。広告費は半分になったのに利益は増えるという結果になりました。" },
      ],
    },
  ],
};

export default function MangaTerms() {
  const params = useParams<{ id?: string }>();
  const episodeId = parseInt(params.id ?? "1", 10) || 1;
  return <MangaSeriesPage config={config} episodeId={episodeId} />;
}
