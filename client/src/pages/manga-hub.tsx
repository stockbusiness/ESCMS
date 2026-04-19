import { Link } from "wouter";
import { BookOpen, ChevronRight } from "lucide-react";
import { useSeoMeta } from "@/hooks/use-seo-meta";

const BASE_URL = "https://escms.work";

const seriesList = [
  {
    slug: "1",
    baseUrl: "/manga",
    title: "マンガでわかるESCMS",
    description: "EC運営のあるあるをESCMSが解決。受注・在庫・出荷・分析まで、EC一元管理の全てがわかる全20話の基本シリーズ。",
    episodes: 20,
    accent: "bg-blue-600",
    accentLight: "bg-blue-50",
    accentBorder: "border-blue-200",
    accentText: "text-blue-600",
    badge: "基本シリーズ",
    badgeClass: "bg-blue-100 text-blue-700",
    cover: "/manga/ec01-panel1.png",
  },
  {
    slug: "jitsuwa",
    baseUrl: "/manga/jitsuwa",
    title: "EC担当者のほぼ実話",
    description: "EC担当者のリアルな体験談を4コマ漫画で再現。あるある共感で読む、実話ベースのEC奮闘記。全5話。",
    episodes: 5,
    accent: "bg-amber-600",
    accentLight: "bg-amber-50",
    accentBorder: "border-amber-200",
    accentText: "text-amber-600",
    badge: "実話シリーズ",
    badgeClass: "bg-amber-100 text-amber-700",
    cover: "/manga/jitsuwa/ep01p1.png",
  },
  {
    slug: "platform",
    baseUrl: "/manga/platform",
    title: "プラットフォーム比較",
    description: "Amazon・楽天・Yahoo!・Shopify…各モールの特徴を4コマ漫画で比較。どこで売るべきかがわかる全5話。",
    episodes: 5,
    accent: "bg-purple-600",
    accentLight: "bg-purple-50",
    accentBorder: "border-purple-200",
    accentText: "text-purple-600",
    badge: "比較シリーズ",
    badgeClass: "bg-purple-100 text-purple-700",
    cover: "/manga/platform/ep01p1.png",
  },
  {
    slug: "season",
    baseUrl: "/manga/season",
    title: "季節商戦攻略",
    description: "バレンタイン・母の日・クリスマス…季節イベントの攻略法を4コマ漫画で解説。売上最大化の仕込みのコツ。全5話。",
    episodes: 5,
    accent: "bg-emerald-600",
    accentLight: "bg-emerald-50",
    accentBorder: "border-emerald-200",
    accentText: "text-emerald-600",
    badge: "季節商戦",
    badgeClass: "bg-emerald-100 text-emerald-700",
    cover: "/manga/season/ep01p1.png",
  },
  {
    slug: "newbie",
    baseUrl: "/manga/newbie",
    title: "新人ECスタッフ奮闘記",
    description: "EC未経験の新人スタッフが失敗しながら成長していく物語。EC担当者なら必ず共感できる成長ストーリー。全5話。",
    episodes: 5,
    accent: "bg-rose-600",
    accentLight: "bg-rose-50",
    accentBorder: "border-rose-200",
    accentText: "text-rose-600",
    badge: "成長ストーリー",
    badgeClass: "bg-rose-100 text-rose-700",
    cover: "/manga/newbie/ep01p1.png",
  },
  {
    slug: "terms",
    baseUrl: "/manga/terms",
    title: "EC用語辞典",
    description: "CVR・LTV・ROAS・FBA…EC必須用語を4コマ漫画でわかりやすく解説。EC担当者の教科書として使える用語辞典。全5話。",
    episodes: 5,
    accent: "bg-teal-600",
    accentLight: "bg-teal-50",
    accentBorder: "border-teal-200",
    accentText: "text-teal-600",
    badge: "用語辞典",
    badgeClass: "bg-teal-100 text-teal-700",
    cover: "/manga/terms/ep01p1.png",
  },
  {
    slug: "law",
    baseUrl: "/manga/law",
    title: "EC法律入門",
    description: "特定商取引法・景品表示法・個人情報保護法…EC事業者が必ず知っておくべき法律を4コマ漫画でわかりやすく解説。全5話。",
    episodes: 5,
    accent: "bg-indigo-600",
    accentLight: "bg-indigo-50",
    accentBorder: "border-indigo-200",
    accentText: "text-indigo-600",
    badge: "法律入門",
    badgeClass: "bg-indigo-100 text-indigo-700",
    cover: "/manga/law/ep01p1.png",
  },
];

export default function MangaHubPage() {
  useSeoMeta({
    title: "マンガでわかるEC運営 | ESCMS マンガシリーズ一覧",
    description: "ESCMSのマンガシリーズ一覧。EC運営の基本から季節商戦・プラットフォーム比較・EC法律まで、7シリーズ全50話以上を無料で読めます。",
    canonical: `${BASE_URL}/manga`,
    ogImage: `${BASE_URL}/manga/ec01-panel1.png`,
    keywords: "マンガでわかるEC,EC漫画,EC運営マンガ,ESCMS,EC用語,EC法律",
    jsonLd: [
      {
        "@context": "https://schema.org",
        "@type": "CollectionPage",
        name: "マンガでわかるEC運営 シリーズ一覧",
        description: "ESCMSのEC教育コンテンツ。受注管理・在庫・出荷・プラットフォーム比較・EC法律まで7シリーズ全50話以上を無料公開。",
        url: `${BASE_URL}/manga`,
        breadcrumb: {
          "@type": "BreadcrumbList",
          itemListElement: [
            { "@type": "ListItem", position: 1, name: "ホーム", item: BASE_URL },
            { "@type": "ListItem", position: 2, name: "マンガでわかるEC運営", item: `${BASE_URL}/manga` },
          ],
        },
        hasPart: seriesList.map((s) => ({
          "@type": "CreativeWorkSeries",
          name: `マンガでわかる ${s.title}`,
          description: s.description,
          url: `${BASE_URL}${s.baseUrl}/1`,
          numberOfEpisodes: s.episodes,
          inLanguage: "ja",
          publisher: { "@type": "Organization", name: "ESCMS", url: BASE_URL },
        })),
      },
      {
        "@context": "https://schema.org",
        "@type": "ItemList",
        name: "マンガでわかるEC運営 シリーズ一覧",
        description: "ECの課題をマンガで解決するESCMSのコンテンツシリーズ",
        url: `${BASE_URL}/manga`,
        numberOfItems: seriesList.length,
        itemListElement: seriesList.map((s, i) => ({
          "@type": "ListItem",
          position: i + 1,
          name: `マンガでわかる ${s.title}`,
          url: `${BASE_URL}${s.baseUrl}/1`,
          description: s.description,
        })),
      },
    ],
  });

  return (
    <div className="min-h-screen bg-[#faf9f5]">
      <header className="bg-white border-b border-gray-200 sticky top-0 z-50 shadow-sm">
        <div className="max-w-lg mx-auto px-4 py-3 flex items-center justify-between">
          <Link href="/">
            <span className="text-xs text-gray-400 hover:text-gray-700 cursor-pointer transition-colors">
              ← トップへ
            </span>
          </Link>
          <div className="flex items-center gap-2">
            <BookOpen size={16} className="text-blue-600" aria-hidden />
            <span className="text-sm font-bold text-gray-900">マンガでわかるEC</span>
          </div>
          <div className="w-12" />
        </div>
      </header>

      <main className="max-w-lg mx-auto px-4 pt-6 pb-16">
        <div className="text-center mb-8">
          <h1 className="text-2xl font-black text-gray-900 mb-2">マンガでわかるEC運営</h1>
          <p className="text-sm text-gray-500">
            読むだけでEC運営の悩みが整理できる！<br />
            全{seriesList.length}シリーズ・{seriesList.reduce((a, s) => a + s.episodes, 0)}話以上を無料公開中
          </p>
        </div>

        <div className="space-y-4">
          {seriesList.map((series) => (
            <Link key={series.slug} href={`${series.baseUrl}/1`}>
              <div
                className={`bg-white border ${series.accentBorder} rounded-2xl overflow-hidden hover:shadow-md transition-all cursor-pointer group`}
                data-testid={`card-series-${series.slug}`}
              >
                <div className="flex items-stretch">
                  <div className={`w-24 flex-shrink-0 ${series.accentLight} flex items-center justify-center p-3`}>
                    <img
                      src={series.cover}
                      alt={`${series.title} カバー`}
                      className="w-full aspect-[3/4] object-cover rounded-lg"
                      loading="lazy"
                      width={80}
                      height={107}
                      onError={(e) => {
                        (e.target as HTMLImageElement).src = "/icon-512.png";
                      }}
                    />
                  </div>
                  <div className="flex-1 p-4 min-w-0">
                    <div className="flex items-center gap-2 mb-1 flex-wrap">
                      <span className={`text-[10px] font-black px-2 py-0.5 rounded-full ${series.badgeClass}`}>
                        {series.badge}
                      </span>
                      <span className="text-[10px] text-gray-400">全{series.episodes}話</span>
                    </div>
                    <h2 className={`text-sm font-black text-gray-900 mb-1 group-hover:${series.accentText} transition-colors`}>
                      マンガでわかる {series.title}
                    </h2>
                    <p className="text-[10px] text-gray-500 leading-relaxed line-clamp-2">{series.description}</p>
                  </div>
                  <div className="flex items-center pr-3">
                    <ChevronRight size={16} className="text-gray-300 group-hover:text-gray-500 transition-colors" aria-hidden />
                  </div>
                </div>
              </div>
            </Link>
          ))}
        </div>

        <div className="mt-10 bg-blue-50 border border-blue-200 rounded-2xl p-5 text-center">
          <p className="text-xs text-blue-700 font-bold mb-1">ESCMSは無料ではじめられます</p>
          <p className="text-[11px] text-blue-600 mb-4">クレジットカード不要・24機能がずっと無料</p>
          <Link href="/apply">
            <button
              className="w-full bg-blue-600 hover:bg-blue-700 text-white font-black text-sm py-3 rounded-xl shadow transition-colors"
              data-testid="button-cta-hub"
            >
              無料で資料請求する（3分・カード不要）
            </button>
          </Link>
          <p className="text-[10px] text-gray-400 mt-2">登録所要時間 約3分・解約はいつでも可能</p>
        </div>

        <footer className="mt-8 pt-5 border-t border-gray-200 flex items-center justify-between text-[10px] text-gray-400">
          <span>マンガでわかるEC運営 | ESCMS</span>
          <Link href="/partner">
            <span className="text-blue-500 hover:underline cursor-pointer">紹介パートナー募集中</span>
          </Link>
        </footer>
      </main>
    </div>
  );
}
