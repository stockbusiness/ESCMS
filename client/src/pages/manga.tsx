import { useState } from "react";
import { Link } from "wouter";
import { BookOpen, ChevronRight, Lock } from "lucide-react";
import { Button } from "@/components/ui/button";

const CTA = {
  label: "無料で資料請求する（3分・カード不要）",
  href: "/apply",
};

const episodes = [
  {
    id: 1,
    title: "深夜の注文確認",
    subtitle: "複数モールの管理から抜け出そう",
    available: true,
    panels: [
      {
        img: "/manga/ec01-panel1.png",
        title: "「もっとラクに管理できないかなあ...」",
        desc: "毎日、複数のモール管理画面を手動で確認。見落としや確認漏れが続き、EC担当者の田中さんは深夜まで作業が終わりません。",
      },
      {
        img: "/manga/ec01-panel2.png",
        title: "「モールが増えるたびに画面も増えていく...」",
        desc: "Amazon・楽天・Yahoo!・Shopify…出店先が増えるたびにチェックする管理画面が増え続ける悪循環。同じ作業を何度も繰り返す毎日。",
      },
      {
        img: "/manga/ec01-panel3.png",
        title: "ESCMSに全モールの情報が集まった！",
        desc: "接続するだけで、全モールの注文・在庫・顧客が1つの画面にリアルタイムで集約。確認漏れがゼロになり、15分ごとに自動同期されます。",
      },
      {
        img: "/manga/ec01-panel4.png",
        title: "「チームでスムーズに動けるようになった！」",
        desc: "情報共有がラクになり、チーム全体の動きが加速。本来の業務・商品企画・顧客対応に集中できる環境が整いました。",
      },
    ],
  },
  {
    id: 2,
    title: "在庫の二重販売事件",
    subtitle: "AmazonとShopifyで在庫がかぶった！",
    available: true,
    panels: [
      {
        img: "/manga/ec02-panel1.png",
        title: "「え、同じ商品が2モールで売れた!?」",
        desc: "在庫1個しかない商品がAmazonとShopifyで同時に注文が入ってしまった。どちらかのお客様に謝るしかない最悪の事態です。",
      },
      {
        img: "/manga/ec02-panel2.png",
        title: "「大変申し訳ございません...」",
        desc: "お客様へのお詫び対応、返金処理、評価への影響…二重販売1件で発生するダメージは想像以上。心理的なコストも甚大です。",
      },
      {
        img: "/manga/ec02-panel3.png",
        title: "全モールの在庫がリアルタイムで同期！",
        desc: "ESCMSが在庫数を一元管理。1モールで売れた瞬間、他の全モールの在庫数が自動で更新されるため、二重販売が構造的に発生しません。",
      },
      {
        img: "/manga/ec02-panel4.png",
        title: "「もう二重販売の心配をしなくていい！」",
        desc: "在庫連動が自動化されてからは、担当者は新商品の企画や販促に注力できるように。チームの余裕が生まれました。",
      },
    ],
  },
  {
    id: 3,
    title: "送り状地獄からの脱出",
    subtitle: "100件のコピペ作業がなくなる日",
    available: true,
    panels: [
      {
        img: "/manga/ec03-panel1.png",
        title: "「また今日も送り状の手入力か...」",
        desc: "注文が増えるほど増える送り状の手入力作業。1件1件コピペして、ミスが起きれば誤配送。繁忙期は残業が当たり前になっていました。",
      },
      {
        img: "/manga/ec03-panel2.png",
        title: "「コピーして、貼り付けて、また確認して...」",
        desc: "全モールの注文データを手動でCSVに落とし、送り状ソフトに貼り付け、1件ずつ確認する。単純作業だからこそミスが怖い。",
      },
      {
        img: "/manga/ec03-panel3.png",
        title: "ボタン1つで送り状データが自動出力！",
        desc: "ESCMSが全モールの注文を取り込み、送り状データを自動生成。ヤマト・佐川・ゆうパックなど主要キャリアの形式で即出力できます。",
      },
      {
        img: "/manga/ec03-panel4.png",
        title: "「定時で帰れる日が来るとは思わなかった」",
        desc: "送り状作業が自動化されてから、残業ゼロの日が当たり前に。浮いた時間でリピーター施策を考えられるようになりました。",
      },
    ],
  },
  {
    id: 4,
    title: "売れているのにお金がない",
    subtitle: "利益が見えないと経営は怖い",
    available: true,
    panels: [
      {
        img: "/manga/ec04-panel1.png",
        title: "「売上は増えてるのに、なんで手元にお金がない？」",
        desc: "売上グラフは右肩上がりなのに、通帳残高はじりじり減る一方。モール手数料・広告費・送料…どこで利益が消えているのかわからない。",
      },
      {
        img: "/manga/ec04-panel2.png",
        title: "「どの商品が本当に儲かっているんですか？」",
        desc: "顧問税理士に聞いても「もっと細かいデータが必要」と言われるばかり。SKUごとの原価・手数料・送料をバラバラに集計するのは限界がある。",
      },
      {
        img: "/manga/ec04-panel3.png",
        title: "商品ごとの利益が一目でわかる！",
        desc: "ESCMSは売上から手数料・広告費・送料・原価を自動で差し引き、SKU単位の実利益をリアルタイムで計算。赤字商品を即座に特定できます。",
      },
      {
        img: "/manga/ec04-panel4.png",
        title: "「利益が見えると、決断が変わる」",
        desc: "赤字商品を値上げ・終売し、利益率の高い商品に仕入れを集中。数字で経営判断できるようになり、半年で利益率が大幅に改善しました。",
      },
    ],
  },
  {
    id: 5,
    title: "Amazon一本頼りの恐怖",
    subtitle: "突然のアカウント停止、その時どうする？",
    available: true,
    panels: [
      {
        img: "/manga/ec05-panel1.png",
        title: "「アカウントが停止されました」",
        desc: "突然届いたAmazonからのメール。売上の90%をAmazonに依存していた田中さんは、その瞬間から収入がゼロになりました。理由すらわかりません。",
      },
      {
        img: "/manga/ec05-panel2.png",
        title: "「サポートに何度電話しても...」",
        desc: "復旧まで数週間。その間も固定費は発生し続ける。Amazonだけに頼った運営の脆さを、最悪の形で思い知ることになりました。",
      },
      {
        img: "/manga/ec05-panel3.png",
        title: "売上を複数モールに分散しておく",
        desc: "ESCMSで楽天・Yahoo!・Shopifyへの同時出店を効率化。1モールが止まっても他で売上をカバーできるリスク分散体制が整います。",
      },
      {
        img: "/manga/ec05-panel4.png",
        title: "「どこかが止まっても、事業は続く」",
        desc: "複数モールに分散してからは、Amazonの規約変更にも慌てなくなりました。1つのプラットフォームに依存しない、強い事業体制ができました。",
      },
    ],
  },
];

export default function MangaHub() {
  const [activeEpisode, setActiveEpisode] = useState(1);

  const current = episodes.find((e) => e.id === activeEpisode)!;
  const nextEpisode = episodes.find((e) => e.id === activeEpisode + 1);

  return (
    <div className="min-h-screen bg-[#faf9f5]">
      {/* ヘッダー */}
      <div className="bg-white border-b border-gray-200 sticky top-0 z-50 shadow-sm">
        <div className="max-w-lg mx-auto px-4 py-3 flex items-center justify-between">
          <Link href="/">
            <span className="text-xs text-gray-400 hover:text-gray-700 cursor-pointer transition-colors">
              ← トップへ
            </span>
          </Link>
          <div className="flex items-center gap-2">
            <BookOpen size={16} className="text-blue-600" />
            <span className="text-sm font-bold text-gray-900">まんがでわかる ESCMS</span>
          </div>
          <div className="w-12" />
        </div>
      </div>

      <div className="max-w-lg mx-auto px-4 pt-5 pb-16">
        {/* キャッチコピー */}
        <p className="text-xs text-gray-500 text-center mb-5">
          読むだけで EC 運営の悩みが整理できる！
        </p>

        {/* エピソードタブ */}
        <div className="mb-6">
          <div className="flex flex-wrap gap-2">
            {episodes.map((ep) => (
              <button
                key={ep.id}
                data-testid={`tab-episode-${ep.id}`}
                onClick={() => ep.available && setActiveEpisode(ep.id)}
                className={`
                  relative flex items-center gap-1 px-3 py-1.5 rounded-full text-xs font-bold border transition-all
                  ${ep.id === activeEpisode
                    ? "bg-blue-600 text-white border-blue-600 shadow-sm"
                    : ep.available
                      ? "bg-white text-gray-700 border-gray-300 hover:border-blue-400 hover:text-blue-600"
                      : "bg-gray-100 text-gray-400 border-gray-200 cursor-not-allowed"
                  }
                `}
              >
                {!ep.available && <Lock size={9} className="flex-shrink-0" />}
                第{ep.id}話
              </button>
            ))}
          </div>
        </div>

        {/* エピソード本体 */}
        {current.available ? (
          <div>
            {/* エピソードタイトル */}
            <div className="mb-5">
              <div className="inline-block bg-blue-600 text-white text-[10px] font-black px-2 py-0.5 rounded mb-2">
                第{current.id}話
              </div>
              <h1
                className="text-xl font-black text-gray-900 leading-tight mb-1"
                data-testid="text-episode-title"
              >
                {current.title}
              </h1>
              <p className="text-sm text-gray-500">{current.subtitle}</p>
            </div>

            {/* 4パネルグリッド */}
            <div className="grid grid-cols-2 gap-4 mb-8">
              {current.panels.map((panel, i) => (
                <div
                  key={i}
                  className="flex flex-col"
                  data-testid={`panel-episode${current.id}-${i + 1}`}
                >
                  <div className="relative bg-white border-2 border-gray-200 rounded-xl overflow-hidden shadow-sm">
                    <div className="absolute top-2 left-2 z-10 w-6 h-6 bg-blue-600 text-white text-xs font-black rounded-full flex items-center justify-center shadow">
                      {i + 1}
                    </div>
                    <img
                      src={panel.img}
                      alt={panel.title}
                      className="w-full aspect-[3/4] object-cover"
                      loading="lazy"
                    />
                  </div>
                  <div className="mt-2 px-0.5">
                    <p className="text-[11px] font-black text-gray-900 leading-snug mb-1">
                      {panel.title}
                    </p>
                    <p className="text-[10px] text-gray-500 leading-relaxed">
                      {panel.desc}
                    </p>
                  </div>
                </div>
              ))}
            </div>

            {/* CTA */}
            <div className="bg-blue-50 border border-blue-200 rounded-2xl p-5 text-center">
              <p className="text-xs text-blue-700 font-bold mb-1">
                ESCMSは無料ではじめられます
              </p>
              <p className="text-[11px] text-blue-600 mb-4">
                クレジットカード不要・24機能がずっと無料
              </p>
              <Link href={CTA.href}>
                <Button
                  className="w-full bg-blue-600 hover:bg-blue-700 text-white font-black text-sm py-5 rounded-xl shadow"
                  data-testid="button-cta-apply"
                >
                  {CTA.label}
                </Button>
              </Link>
              <p className="text-[10px] text-gray-400 mt-2">
                登録所要時間 約3分・解約はいつでも可能
              </p>
            </div>

            {/* 次の話 */}
            {nextEpisode && (
              <div className="mt-6">
                <p className="text-[10px] font-black tracking-widest text-gray-400 uppercase mb-2">
                  — 次の話 —
                </p>
                <button
                  onClick={() => nextEpisode.available && setActiveEpisode(nextEpisode.id)}
                  className={`w-full bg-white border rounded-xl p-4 flex items-center gap-3 text-left transition-all ${
                    nextEpisode.available
                      ? "border-gray-200 hover:border-blue-300 hover:shadow-sm cursor-pointer"
                      : "border-dashed border-gray-300 cursor-default"
                  }`}
                  data-testid={`button-next-episode-${nextEpisode.id}`}
                >
                  <div className="flex-shrink-0 w-8 h-8 bg-gray-100 rounded-full flex items-center justify-center">
                    {nextEpisode.available ? (
                      <BookOpen size={14} className="text-blue-500" />
                    ) : (
                      <Lock size={14} className="text-gray-400" />
                    )}
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-[10px] font-black text-gray-400">
                      第{nextEpisode.id}話{!nextEpisode.available && "（準備中）"}
                    </p>
                    <p className="text-xs font-bold text-gray-700 truncate">
                      {nextEpisode.title}
                    </p>
                    <p className="text-[10px] text-gray-400 truncate">
                      {nextEpisode.subtitle}
                    </p>
                  </div>
                  <ChevronRight size={14} className="text-gray-300 flex-shrink-0" />
                </button>
              </div>
            )}

            {/* 最終話後のCTA */}
            {!nextEpisode && (
              <div className="mt-6 text-center">
                <p className="text-xs text-gray-500 font-bold mb-1">全話読み終わりました！</p>
                <p className="text-[11px] text-gray-400 mb-4">
                  EC運営の課題、ESCMSで解決してみませんか？
                </p>
                <Link href={CTA.href}>
                  <Button
                    variant="outline"
                    className="border-blue-600 text-blue-600 hover:bg-blue-50 font-black text-xs"
                    data-testid="button-cta-end"
                  >
                    無料で資料請求する →
                  </Button>
                </Link>
              </div>
            )}
          </div>
        ) : (
          /* 準備中 */
          <div className="text-center py-16">
            <Lock size={32} className="text-gray-300 mx-auto mb-3" />
            <p className="text-sm font-bold text-gray-500 mb-1">
              第{current.id}話は準備中です
            </p>
            <p className="text-[11px] text-gray-400 mb-1">{current.title}</p>
            <p className="text-[10px] text-gray-400">{current.subtitle}</p>
            <button
              onClick={() => setActiveEpisode(1)}
              className="mt-6 text-xs text-blue-600 hover:underline font-bold"
            >
              ← 第1話から読む
            </button>
          </div>
        )}

        {/* フッター */}
        <div className="mt-10 pt-5 border-t border-gray-200 flex items-center justify-between text-[10px] text-gray-400">
          <span>まんがでわかる ESCMS</span>
          <Link href="/affiliate">
            <span className="text-blue-500 hover:underline cursor-pointer">
              紹介パートナー募集中
            </span>
          </Link>
        </div>
      </div>
    </div>
  );
}
