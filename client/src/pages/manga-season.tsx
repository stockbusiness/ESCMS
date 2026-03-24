import { useParams } from "wouter";
import { MangaSeriesPage, SeriesConfig } from "@/components/manga-series-page";

const config: SeriesConfig = {
  slug: "season",
  seriesTitle: "マンガでわかる 季節商戦攻略",
  seriesDescription: "バレンタイン・母の日・クリスマス…季節イベントの攻略法を4コマ漫画で解説。売上を最大化する仕込みのコツ。",
  accentClass: "bg-emerald-600",
  accentBg: "bg-emerald-50",
  accentBorder: "border-emerald-200",
  accentText: "text-emerald-600",
  accentHover: "hover:border-emerald-400",
  episodes: [
    {
      id: 1,
      title: "バレンタイン攻略",
      subtitle: "2か月前からの仕込みが命",
      keywords: "バレンタイン,季節商戦,ギフト需要,EC販促,2月売上,ESCMS",
      available: true,
      panels: [
        { img: "/manga/season/ep01p1.png", dialogue: "バレンタインの準備、\nもう始まってますか？", title: "「バレンタインの準備、もう始まってますか？」", desc: "バレンタイン商戦は2月14日が本番だが、実は12月から準備しないと間に合わない。仕入れ・商品ページ・広告・ギフトラッピングの手配が全て必要です。" },
        { img: "/manga/season/ep01p2.png", dialogue: "直前に気づいたら\n手遅れでした...", title: "「直前に気づいたら手遅れでした...」", desc: "昨年は1月下旬に慌ててギフト向けラッピングを手配しようとしたが、業者の納期が間に合わず。結果、ライバルに完全に遅れを取りました。" },
        { img: "/manga/season/ep01p3.png", dialogue: "過去データで\n需要を予測できる！", title: "過去データから売れる商品と数量を予測！", desc: "ESCMSの需要予測機能で過去のバレンタイン期間の売上データを分析。どの商品が何個売れるかを事前に把握し、12月に余裕を持って仕入れられます。" },
        { img: "/manga/season/ep01p4.png", dialogue: "2か月前から動いて\n売上3倍になった！", title: "「今年は2か月前から動いて売上3倍になった」", desc: "早めの仕込みで商品・ページ・広告が完璧に整い、バレンタイン当日に向けてトラフィックが集中。昨年の3倍の売上を達成しました。" },
      ],
    },
    {
      id: 2,
      title: "母の日で売上倍増",
      subtitle: "ギフト需要の取り方と商品演出",
      keywords: "母の日,ギフト販売,EC演出,季節販促,5月売上,ESCMS",
      available: true,
      panels: [
        { img: "/manga/season/ep02p1.png", dialogue: "母の日は「贈りもの」の\n見せ方が全てです！", title: "「母の日は『贈りもの』の見せ方が全てです」", desc: "母の日商戦で重要なのは商品そのものより「贈りもの」としての見せ方。ギフトボックス・熨斗・メッセージカード対応の有無が売上を大きく左右します。" },
        { img: "/manga/season/ep02p2.png", dialogue: "ギフト対応してないだけで\n購入されなかった！", title: "「ギフト対応してないだけで購入されなかった」", desc: "昨年、良い商品を揃えながらもギフトラッピング非対応で購入機会を逃していたことに気づきました。検索結果でも「ギフト対応」フィルターで弾かれていました。" },
        { img: "/manga/season/ep02p3.png", dialogue: "母の日LPを\n全モールに一括展開！", title: "母の日LP・ギフト対応ページを全モールに展開！", desc: "ESCMSの商品一括更新機能で、全モールに母の日専用LP・ギフト対応設定を一括反映。1か所の更新で全7モールが同時に変更されます。" },
        { img: "/manga/season/ep02p4.png", dialogue: "ギフト対応で\n母の日売上が2.3倍！", title: "「ギフト対応を整えたら母の日売上が2.3倍に」", desc: "ギフトボックス・熨斗・メッセージカードを全対応させた結果、母の日当日の売上が前年比2.3倍を記録。次のシーズンも早めに仕込む習慣ができました。" },
      ],
    },
    {
      id: 3,
      title: "夏のクリアランス",
      subtitle: "不良在庫を利益に変える売り切り戦略",
      keywords: "クリアランスセール,在庫処分,不良在庫,夏物在庫,EC在庫,ESCMS",
      available: true,
      panels: [
        { img: "/manga/season/ep03p1.png", dialogue: "8月末に夏物在庫が\n大量に残った...", title: "「8月末、夏物在庫が大量に残ってしまった...」", desc: "夏物の仕入れが多すぎて、シーズン終わりに大量在庫を抱えてしまいました。このまま倉庫に置いておくと保管コストが発生し続けます。" },
        { img: "/manga/season/ep03p2.png", dialogue: "倉庫費用が毎月かかるのに\n売れない！", title: "「倉庫費用が毎月かかっているのに売れない」", desc: "FBAの保管料・自社倉庫の固定費…在庫が売れない間もコストは発生。9月になれば季節が変わり、さらに売れにくくなります。" },
        { img: "/manga/season/ep03p3.png", dialogue: "在庫消化セールを\n全モール同時展開！", title: "在庫消化セールを全モール同時展開！", desc: "ESCMSで全モールへの一括価格変更・セールバナー更新を実行。特定商品に「クリアランス」フラグを立て、集中的に売り切り施策を展開します。" },
        { img: "/manga/season/ep03p4.png", dialogue: "来年は月次データで\n仕入れ量を最適化！", title: "「来年は月次データで仕入れ量を最適化する」", desc: "ESCMSの過去データを使い、来年の夏物仕入れ量を正確に計算。過剰仕入れゼロ・クリアランスセール不要な理想の在庫管理を実現できました。" },
      ],
    },
    {
      id: 4,
      title: "ハロウィン商戦参入",
      subtitle: "意外な商品が爆売れする季節",
      keywords: "ハロウィン,EC季節商戦,10月売上,ハロウィン販促,意外商品,ESCMS",
      available: true,
      panels: [
        { img: "/manga/season/ep04p1.png", dialogue: "ハロウィンって\nEC関係あるの？", title: "「ハロウィンってEC関係あるの？と思っていた」", desc: "数年前まで「うちの商品にハロウィンは関係ない」と思っていたEC担当者の田中さん。でも意外な商品カテゴリで大きなチャンスがあることを知りました。" },
        { img: "/manga/season/ep04p2.png", dialogue: "ペット・パーティーグッズも\nハロウィンで売れる！", title: "「お菓子以外にも、ペット・パーティーグッズが売れる」", desc: "ハロウィン需要はコスチュームだけではない。ペット用グッズ・パーティーフード・インテリア・ラッピング資材…多様なカテゴリで需要が急増します。" },
        { img: "/manga/season/ep04p3.png", dialogue: "ハロウィン向けページを\n全モールに展開！", title: "ハロウィン向け商品ページを全モールに展開！", desc: "ESCMSの一括更新で商品タイトル・説明文・画像にハロウィンキーワードを追加。季節検索に引っかかるよう最適化し、自然流入が急増しました。" },
        { img: "/manga/season/ep04p4.png", dialogue: "ハロウィン期間だけで\n30万円の売上増！", title: "「ハロウィン期間だけで30万円の売上増に」", desc: "2週間のハロウィン期間で30万円の追加売上。広告費はほぼゼロで、商品ページの最適化だけで実現できた費用対効果の高い施策でした。" },
      ],
    },
    {
      id: 5,
      title: "クリスマス大決戦",
      subtitle: "年間最大イベントの3か月前準備",
      keywords: "クリスマス,年末商戦,EC年間最大,ギフト,12月売上,ESCMS",
      available: true,
      panels: [
        { img: "/manga/season/ep05p1.png", dialogue: "クリスマスは9月から\n準備しないと間に合わない！", title: "「クリスマスは9月から準備を始めないと間に合わない」", desc: "EC最大の商戦、クリスマス。商品ページ・ラッピング・仕入れ・広告・在庫計画…全てを揃えるには3か月前から動き出す必要があります。" },
        { img: "/manga/season/ep05p2.png", dialogue: "12月1日に準備を始めたら\n全部遅かった...", title: "「12月1日に準備を始めたら全部遅かった」", desc: "昨年12月1日に慌てて準備を始めたが、仕入れが間に合わず・ラッピング手配が遅れ・広告の審査が通らず。最大のチャンスを半分以上逃しました。" },
        { img: "/manga/season/ep05p3.png", dialogue: "過去3年データで\n在庫数を最適化！", title: "過去3年のクリスマスデータで在庫数を最適化！", desc: "ESCMSで過去3年分のクリスマス期間売上データを分析。商品ごとの売れ行きパターンを把握し、9月の時点で適切な仕入れ数を決定できました。" },
        { img: "/manga/season/ep05p4.png", dialogue: "準備が整ったクリスマス\n商戦は最高だった！", title: "「準備が整ったクリスマス商戦は最高だった」", desc: "9月から準備したクリスマス商戦は、欠品ゼロ・クレームほぼなし・売上は過去最高。データと準備がEC最大イベントを完全攻略する鍵でした。" },
      ],
    },
  ],
};

export default function MangaSeason() {
  const params = useParams<{ id?: string }>();
  const episodeId = parseInt(params.id ?? "1", 10) || 1;
  return <MangaSeriesPage config={config} episodeId={episodeId} />;
}
