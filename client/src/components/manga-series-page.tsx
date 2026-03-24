import { useLocation, Link } from "wouter";
import { BookOpen, ChevronRight, Lock } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useSeoMeta } from "@/hooks/use-seo-meta";

const BASE_URL = "https://escms.work";

export type MangaPanel = {
  img: string;
  title: string;
  desc: string;
  dialogue?: string;
};

export type MangaEpisode = {
  id: number;
  title: string;
  subtitle: string;
  keywords: string;
  available: boolean;
  panels: MangaPanel[];
};

export type SeriesConfig = {
  slug: string;
  seriesTitle: string;
  seriesDescription: string;
  accentClass: string;
  accentBg: string;
  accentBorder: string;
  accentText: string;
  accentHover: string;
  episodes: MangaEpisode[];
};

export function MangaSeriesPage({ config, episodeId }: { config: SeriesConfig; episodeId: number }) {
  const [, navigate] = useLocation();

  const safeId = Math.min(Math.max(episodeId || 1, 1), config.episodes.length);
  const current = config.episodes.find((e) => e.id === safeId) ?? config.episodes[0];
  const nextEpisode = config.episodes.find((e) => e.id === safeId + 1);
  const seriesUrl = `${BASE_URL}/manga/${config.slug}`;
  const episodeUrl = `${seriesUrl}/${safeId}`;

  useSeoMeta({
    title: `第${current.id}話「${current.title}」| ${config.seriesTitle}`,
    description: `${current.subtitle}。${config.seriesDescription}`,
    canonical: episodeUrl,
    ogImage: current.panels[0] ? `${BASE_URL}${current.panels[0].img}` : `${BASE_URL}/icon-512.png`,
    ogType: "article",
    keywords: current.keywords,
    jsonLd: [
      {
        "@context": "https://schema.org",
        "@type": "BreadcrumbList",
        itemListElement: [
          { "@type": "ListItem", position: 1, name: "ホーム", item: BASE_URL },
          { "@type": "ListItem", position: 2, name: "マンガシリーズ一覧", item: `${BASE_URL}/manga` },
          { "@type": "ListItem", position: 3, name: config.seriesTitle, item: seriesUrl },
          { "@type": "ListItem", position: 4, name: `第${current.id}話 ${current.title}`, item: episodeUrl },
        ],
      },
      {
        "@context": "https://schema.org",
        "@type": "Article",
        headline: `第${current.id}話「${current.title}」| ${config.seriesTitle}`,
        description: current.subtitle,
        url: episodeUrl,
        image: current.panels[0] ? `${BASE_URL}${current.panels[0].img}` : `${BASE_URL}/icon-512.png`,
        publisher: {
          "@type": "Organization",
          name: "ESCMS",
          logo: { "@type": "ImageObject", url: `${BASE_URL}/icon-512.png` },
        },
        inLanguage: "ja",
        isPartOf: {
          "@type": "CreativeWorkSeries",
          name: config.seriesTitle,
          url: seriesUrl,
        },
      },
    ],
  });

  const goTo = (id: number) => {
    const ep = config.episodes.find((e) => e.id === id);
    if (ep?.available) navigate(`/manga/${config.slug}/${id}`);
  };

  return (
    <div className="min-h-screen bg-[#faf9f5]">
      <header className="bg-white border-b border-gray-200 sticky top-0 z-50 shadow-sm">
        <div className="max-w-lg mx-auto px-4 py-3 flex items-center justify-between">
          <Link href="/manga">
            <span className="text-xs text-gray-400 hover:text-gray-700 cursor-pointer transition-colors">
              ← シリーズ一覧
            </span>
          </Link>
          <div className="flex items-center gap-2">
            <BookOpen size={16} className={config.accentText} aria-hidden />
            <span className="text-sm font-bold text-gray-900">{config.seriesTitle}</span>
          </div>
          <div className="w-16" />
        </div>
      </header>

      <main className="max-w-lg mx-auto px-4 pt-5 pb-16">
        <p className="text-xs text-gray-500 text-center mb-5">{config.seriesDescription}</p>

        <nav aria-label="エピソード一覧" className="mb-6">
          <div className="flex flex-wrap gap-2" role="tablist">
            {config.episodes.map((ep) => (
              <button
                key={ep.id}
                role="tab"
                aria-selected={ep.id === safeId}
                aria-label={`第${ep.id}話 ${ep.title}`}
                data-testid={`tab-episode-${ep.id}`}
                onClick={() => goTo(ep.id)}
                className={`
                  relative flex items-center gap-1 px-3 py-1.5 rounded-full text-xs font-bold border transition-all
                  ${ep.id === safeId
                    ? `${config.accentClass} text-white border-transparent shadow-sm`
                    : ep.available
                      ? `bg-white text-gray-700 border-gray-300 hover:${config.accentBorder} hover:${config.accentText}`
                      : "bg-gray-100 text-gray-400 border-gray-200 cursor-not-allowed"
                  }
                `}
              >
                {!ep.available && <Lock size={9} className="flex-shrink-0" aria-hidden />}
                第{ep.id}話
              </button>
            ))}
          </div>
        </nav>

        <article>
          <div className="mb-5">
            <div className={`inline-block ${config.accentClass} text-white text-[10px] font-black px-2 py-0.5 rounded mb-2`}>
              第{current.id}話
            </div>
            <h1 className="text-xl font-black text-gray-900 leading-tight mb-1" data-testid="text-episode-title">
              {current.title}
            </h1>
            <p className="text-sm text-gray-500">{current.subtitle}</p>
          </div>

          <div className="grid grid-cols-2 gap-4 mb-8" role="list" aria-label="漫画パネル">
            {current.panels.map((panel, i) => (
              <div key={i} role="listitem" className="flex flex-col" data-testid={`panel-episode${current.id}-${i + 1}`}>
                <div className="relative bg-white border-2 border-gray-200 rounded-xl overflow-hidden shadow-sm">
                  <div className={`absolute top-2 left-2 z-20 w-6 h-6 ${config.accentClass} text-white text-xs font-black rounded-full flex items-center justify-center shadow`} aria-hidden>
                    {i + 1}
                  </div>
                  <img
                    src={panel.img}
                    alt={`第${current.id}話 パネル${i + 1}: ${panel.title}`}
                    className="w-full aspect-[3/4] object-cover"
                    loading={i < 2 ? "eager" : "lazy"}
                    width={300}
                    height={400}
                  />
                  {panel.dialogue && (
                    <div className="absolute top-2 right-2 z-10 max-w-[68%]">
                      <div className="bg-white border border-gray-400 rounded-lg px-2 py-1.5 shadow relative">
                        <p className="text-[9px] font-black text-gray-900 leading-snug whitespace-pre-line">{panel.dialogue}</p>
                        <div className="absolute -bottom-[5px] right-4 w-2.5 h-2.5 bg-white border-r border-b border-gray-400 rotate-45" />
                      </div>
                    </div>
                  )}
                </div>
                <div className="mt-2 px-0.5">
                  <p className="text-[11px] font-black text-gray-900 leading-snug mb-1">{panel.title}</p>
                  <p className="text-[10px] text-gray-500 leading-relaxed">{panel.desc}</p>
                </div>
              </div>
            ))}
          </div>

          <aside className={`${config.accentBg} ${config.accentBorder} border rounded-2xl p-5 text-center`}>
            <p className={`text-xs ${config.accentText} font-bold mb-1`}>ESCMSは無料ではじめられます</p>
            <p className="text-[11px] text-gray-500 mb-4">クレジットカード不要・24機能がずっと無料</p>
            <Link href="/apply">
              <Button className={`w-full ${config.accentClass} text-white font-black text-sm py-5 rounded-xl shadow`} data-testid="button-cta-apply">
                無料で資料請求する（3分・カード不要）
              </Button>
            </Link>
            <p className="text-[10px] text-gray-400 mt-2">登録所要時間 約3分・解約はいつでも可能</p>
          </aside>

          {nextEpisode ? (
            <div className="mt-6">
              <p className="text-[10px] font-black tracking-widest text-gray-400 uppercase mb-2">— 次の話 —</p>
              <button
                onClick={() => goTo(nextEpisode.id)}
                className={`w-full bg-white border rounded-xl p-4 flex items-center gap-3 text-left transition-all ${
                  nextEpisode.available
                    ? "border-gray-200 hover:border-gray-300 hover:shadow-sm cursor-pointer"
                    : "border-dashed border-gray-300 cursor-default"
                }`}
                aria-label={`第${nextEpisode.id}話 ${nextEpisode.title}へ進む`}
                data-testid={`button-next-episode-${nextEpisode.id}`}
              >
                <div className="flex-shrink-0 w-8 h-8 bg-gray-100 rounded-full flex items-center justify-center">
                  {nextEpisode.available
                    ? <BookOpen size={14} className={config.accentText} />
                    : <Lock size={14} className="text-gray-400" />}
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-[10px] font-black text-gray-400">第{nextEpisode.id}話{!nextEpisode.available && "（準備中）"}</p>
                  <p className="text-xs font-bold text-gray-700 truncate">{nextEpisode.title}</p>
                  <p className="text-[10px] text-gray-400 truncate">{nextEpisode.subtitle}</p>
                </div>
                <ChevronRight size={14} className="text-gray-300 flex-shrink-0" aria-hidden />
              </button>
            </div>
          ) : (
            <div className="mt-6 text-center">
              <p className="text-xs text-gray-500 font-bold mb-1">このシリーズ、全話読み終わりました！</p>
              <p className="text-[11px] text-gray-400 mb-4">他のシリーズも読んでみませんか？</p>
              <Link href="/manga">
                <Button variant="outline" className={`border-gray-400 text-gray-700 hover:bg-gray-50 font-black text-xs mr-2`} data-testid="button-back-series">
                  ← シリーズ一覧へ
                </Button>
              </Link>
              <Link href="/apply">
                <Button className={`${config.accentClass} text-white font-black text-xs`} data-testid="button-cta-end">
                  無料で資料請求する →
                </Button>
              </Link>
            </div>
          )}
        </article>

        <footer className="mt-10 pt-5 border-t border-gray-200 flex items-center justify-between text-[10px] text-gray-400">
          <Link href="/manga">
            <span className="hover:text-gray-600 cursor-pointer">{config.seriesTitle}</span>
          </Link>
          <Link href="/affiliate">
            <span className="text-blue-500 hover:underline cursor-pointer">紹介パートナー募集中</span>
          </Link>
        </footer>
      </main>
    </div>
  );
}
