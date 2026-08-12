import { useSeoMeta } from "@/hooks/use-seo-meta";
import { Link } from "wouter";
import { ArrowLeft, ArrowRight, Share2 } from "lucide-react";
import { Button } from "@/components/ui/button";

function SpeechBubble({
  children,
  direction = "left",
  type = "speech",
  className = "",
}: {
  children: React.ReactNode;
  direction?: "left" | "right" | "top" | "bottom";
  type?: "speech" | "thought" | "shout";
  className?: string;
}) {
  const base =
    type === "shout"
      ? "bg-white border-[3px] border-black text-black font-black text-sm leading-tight px-3 py-2 relative"
      : type === "thought"
        ? "bg-white border-[2px] border-black text-black text-sm leading-tight px-3 py-2 rounded-2xl relative italic"
        : "bg-white border-[2px] border-black text-black text-sm leading-tight px-3 py-2 rounded-xl relative";

  const shoutShape =
    type === "shout"
      ? "clip-path: polygon(4% 0%, 96% 0%, 100% 4%, 100% 96%, 96% 100%, 4% 100%, 0% 96%, 0% 4%)"
      : "";

  return (
    <div className={`${base} ${className}`} style={type === "shout" ? { clipPath: "polygon(4% 0%, 96% 0%, 100% 4%, 100% 96%, 96% 100%, 4% 100%, 0% 96%, 0% 4%)" } : {}}>
      {children}
      {type === "speech" && direction === "left" && (
        <div className="absolute -bottom-3 left-5 w-0 h-0"
          style={{ borderLeft: "8px solid transparent", borderRight: "8px solid transparent", borderTop: "12px solid black" }}>
          <div className="absolute -top-[13px] left-[-6px] w-0 h-0"
            style={{ borderLeft: "6px solid transparent", borderRight: "6px solid transparent", borderTop: "10px solid white" }} />
        </div>
      )}
      {type === "speech" && direction === "right" && (
        <div className="absolute -bottom-3 right-5 w-0 h-0"
          style={{ borderLeft: "8px solid transparent", borderRight: "8px solid transparent", borderTop: "12px solid black" }}>
          <div className="absolute -top-[13px] left-[-6px] w-0 h-0"
            style={{ borderLeft: "6px solid transparent", borderRight: "6px solid transparent", borderTop: "10px solid white" }} />
        </div>
      )}
      {type === "thought" && (
        <div className="absolute -bottom-4 left-6 flex flex-col items-start gap-0.5">
          <div className="w-3 h-3 rounded-full bg-white border-2 border-black" />
          <div className="w-2 h-2 rounded-full bg-white border-2 border-black ml-1" />
          <div className="w-1.5 h-1.5 rounded-full bg-white border-2 border-black ml-2" />
        </div>
      )}
    </div>
  );
}

function Character({
  expression,
  sweat = false,
  className = "",
}: {
  expression: "normal" | "worried" | "shocked" | "tired" | "crying" | "phone" | "happy";
  sweat?: boolean;
  className?: string;
}) {
  const faces: Record<string, string> = {
    normal: "😐",
    worried: "😰",
    shocked: "😱",
    tired: "😩",
    crying: "😭",
    phone: "😟",
    happy: "😊",
  };

  return (
    <div className={`relative flex flex-col items-center ${className}`}>
      <div className="relative">
        <div className="text-5xl sm:text-6xl leading-none select-none">{faces[expression]}</div>
        {sweat && (
          <div className="absolute -right-1 top-2 text-blue-400 text-lg font-bold">💦</div>
        )}
      </div>
      <div className="w-10 h-8 bg-gray-200 border-2 border-gray-400 rounded-sm mt-1 relative">
        <div className="absolute inset-x-1 top-1 h-1 bg-gray-400 rounded" />
        <div className="absolute inset-x-1 top-3 h-1 bg-gray-400 rounded w-3/4" />
      </div>
    </div>
  );
}

function MonitorIcon({ tabs = 3 }: { tabs?: number }) {
  return (
    <div className="flex flex-col items-center">
      <div className="bg-gray-800 rounded-sm border-2 border-black p-1.5 relative" style={{ width: 80, minHeight: 56 }}>
        <div className="flex gap-0.5 mb-1">
          {Array.from({ length: tabs }).map((_, i) => (
            <div key={i} className={`h-2 rounded-t text-[5px] font-bold flex items-center justify-center text-white px-0.5 ${i === 0 ? "bg-orange-500 w-9" : i === 1 ? "bg-blue-500 w-8" : i === 2 ? "bg-red-500 w-7" : "bg-green-500 w-6"}`}>
              {i === 0 ? "Amazon" : i === 1 ? "楽天" : i === 2 ? "Yahoo" : "BASE"}
            </div>
          ))}
        </div>
        <div className="bg-white rounded-sm p-1 h-6 flex items-center justify-center">
          <div className="text-[7px] font-bold text-gray-600">注文管理画面</div>
        </div>
      </div>
      <div className="w-8 h-2 bg-gray-600 border border-black" />
      <div className="w-14 h-1.5 bg-gray-700 border border-black rounded-sm" />
    </div>
  );
}

function MangaPanel({
  num,
  children,
  className = "",
  dark = false,
  style,
}: {
  num?: number;
  children: React.ReactNode;
  className?: string;
  dark?: boolean;
  style?: React.CSSProperties;
}) {
  return (
    <div
      className={`relative border-[3px] border-black overflow-hidden flex items-center justify-center p-3 ${dark ? "bg-gray-900" : "bg-white"} ${className}`}
      style={style}
    >
      {num && (
        <div className="absolute top-1.5 left-1.5 w-5 h-5 rounded-full bg-black text-white text-[10px] font-black flex items-center justify-center z-10">
          {num}
        </div>
      )}
      {children}
    </div>
  );
}

export default function MangaEc01() {
  useSeoMeta({
    title: "第1話「深夜の注文確認」| ECあるある劇場 | ESCMS",
    description: "3つのモールを掛け持ちするEC担当者・田中さんの、とある月曜の夜。深夜に複数モールの注文確認に追われるEC担当者のリアルな日常を漫画で描きます。ESCMSで解決できる課題をコミカルに紹介。",
    canonical: "https://escms.work/manga/ec-01",
    ogType: "article",
    keywords: "ESCMS,EC漫画,受注管理,マルチチャネル,ECあるある,EC担当者",
    jsonLd: [
      {
        "@context": "https://schema.org",
        "@type": "Article",
        headline: "第1話「深夜の注文確認」| ECあるある劇場",
        description: "3つのモールを掛け持ちするEC担当者・田中さんの、とある月曜の夜。複数ECモールの注文確認に深夜まで追われる課題をESCMSがどう解決するかを漫画で紹介。",
        url: "https://escms.work/manga/ec-01",
        image: "https://escms.work/icon-512.png",
        publisher: {
          "@type": "Organization",
          name: "ESCMS",
          url: "https://escms.work",
          logo: { "@type": "ImageObject", url: "https://escms.work/icon-512.png" },
        },
        about: {
          "@type": "SoftwareApplication",
          name: "ESCMS",
          description: "16ECプラットフォームの受注を一元管理するSaaS",
        },
      },
      {
        "@context": "https://schema.org",
        "@type": "BreadcrumbList",
        itemListElement: [
          { "@type": "ListItem", position: 1, name: "ホーム", item: "https://escms.work" },
          { "@type": "ListItem", position: 2, name: "マンガ", item: "https://escms.work/manga" },
          { "@type": "ListItem", position: 3, name: "ECあるある劇場", item: "https://escms.work/manga" },
          { "@type": "ListItem", position: 4, name: "第1話 深夜の注文確認", item: "https://escms.work/manga/ec-01" },
        ],
      },
    ],
  });

  return (
    <div className="min-h-screen bg-gray-100">
      {/* ナビバー */}
      <div className="bg-white border-b-2 border-gray-200 sticky top-0 z-50">
        <div className="max-w-2xl mx-auto px-4 py-3 flex items-center justify-between">
          <Link href="/manga">
            <button className="flex items-center gap-1.5 text-sm text-gray-500 hover:text-gray-900 transition-colors">
              <ArrowLeft size={14} />
              ECあるある劇場
            </button>
          </Link>
          <span className="text-xs font-bold text-gray-400 tracking-widest uppercase">Episode 01</span>
          <button className="text-gray-400 hover:text-gray-700 transition-colors">
            <Share2 size={16} />
          </button>
        </div>
      </div>

      <div className="max-w-2xl mx-auto">

        {/* タイトルページ */}
        <div className="bg-black text-white px-6 pt-8 pb-6 relative overflow-hidden">
          <div className="absolute inset-0 opacity-10"
            style={{ backgroundImage: "repeating-linear-gradient(45deg, white 0, white 1px, transparent 0, transparent 50%)", backgroundSize: "8px 8px" }} />
          <div className="relative z-10">
            <div className="text-xs font-black tracking-[0.3em] text-gray-400 mb-3 uppercase">ECあるある劇場 / 第1話</div>
            <h1 className="text-3xl sm:text-4xl font-black leading-tight mb-2" style={{ fontFeatureSettings: '"palt"' }}>
              深夜の<br />
              <span className="text-yellow-300">注文確認</span>
            </h1>
            <p className="text-gray-300 text-sm mt-4 leading-relaxed">
              3つのモールを掛け持ちするEC担当者・田中さんの、<br className="hidden sm:block" />とある月曜の夜。
            </p>
          </div>
        </div>

        {/* 漫画本体 */}
        <div className="bg-white border-x-[3px] border-black">

          {/* コマ1: 夜11時 */}
          <div className="grid grid-cols-[2fr_1fr] border-b-[3px] border-black" style={{ minHeight: 160 }}>
            <MangaPanel num={1} className="border-r-[3px] flex-col gap-3">
              <div className="text-center">
                <div className="text-[10px] font-black tracking-widest text-gray-400 mb-1">— 月曜の夜 23:15 —</div>
                <div className="flex items-end gap-3 justify-center">
                  <MonitorIcon tabs={3} />
                  <Character expression="normal" className="mb-1" />
                </div>
                <SpeechBubble direction="right" className="mt-2 text-center text-xs">
                  さて、今日の<br />注文確認するか
                </SpeechBubble>
              </div>
            </MangaPanel>
            <MangaPanel dark className="flex-col">
              <div className="text-white text-center">
                <div className="text-4xl font-black leading-none">23</div>
                <div className="text-xs text-gray-400">: 15</div>
                <div className="text-[8px] text-gray-500 mt-1">月曜日</div>
              </div>
            </MangaPanel>
          </div>

          {/* コマ2: タブが大量に開いている */}
          <MangaPanel num={2} className="border-b-[3px] flex-col gap-2" style={{ minHeight: 180 }}>
            <div className="w-full max-w-xs mx-auto">
              <div className="bg-gray-800 rounded-t border-2 border-black p-1">
                <div className="flex gap-0.5 overflow-x-auto pb-0.5">
                  {["Amazon", "楽天", "Yahoo!", "BASE", "Shopify", "STORES", "メール", "広告"].map((tab, i) => (
                    <div key={tab} className={`flex-shrink-0 text-[7px] font-bold px-2 py-1 rounded-t border border-b-0 border-black ${i === 0 ? "bg-orange-400 text-white" : "bg-gray-600 text-gray-300"}`}>
                      {tab}
                    </div>
                  ))}
                </div>
                <div className="bg-white p-2 rounded-sm">
                  <div className="text-[7px] font-bold text-gray-500">Amazon 受注管理 – 注文一覧</div>
                  <div className="text-[7px] text-gray-400 mt-1">本日の新規注文: 12件</div>
                  <div className="text-[7px] text-orange-500 font-bold mt-0.5">⚠ 未対応: 3件</div>
                </div>
              </div>
              <div className="flex justify-center mt-2">
                <SpeechBubble direction="left" className="text-xs text-center">
                  まずAmazon確認...次に楽天...
                  <br />
                  <span className="text-[10px] text-gray-500">（毎日この繰り返し）</span>
                </SpeechBubble>
              </div>
              <div className="flex justify-center mt-2">
                <Character expression="tired" sweat />
              </div>
            </div>
          </MangaPanel>

          {/* コマ3・4 横並び */}
          <div className="grid grid-cols-2 border-b-[3px] border-black" style={{ minHeight: 170 }}>
            <MangaPanel num={3} className="border-r-[3px] flex-col gap-2">
              <Character expression="worried" sweat className="mb-1" />
              <SpeechBubble type="thought" direction="left" className="text-[11px] text-center w-full">
                あれ...
                <br />楽天の注文、
                <br /><strong>昨日</strong>見たっけ？
              </SpeechBubble>
            </MangaPanel>
            <MangaPanel num={4} dark className="flex-col gap-2">
              <div className="text-white text-center">
                <div className="text-[9px] font-black tracking-widest text-yellow-400 mb-2">— 翌朝 8:47 —</div>
                <div className="bg-red-600 border-2 border-red-300 rounded p-2 text-[9px] text-white text-left leading-relaxed shadow">
                  <div className="font-black text-yellow-300 mb-1">📧 楽天市場</div>
                  <div className="font-bold">注文から<span className="text-yellow-300">24時間</span>が経過しました</div>
                  <div className="text-red-200 mt-1 text-[8px]">注文番号: 48291-1023<br />早急に対応をお願い...</div>
                </div>
              </div>
            </MangaPanel>
          </div>

          {/* コマ5: 謝罪メールを打つ */}
          <MangaPanel num={5} className="border-b-[3px] flex-col gap-3" style={{ minHeight: 200 }}>
            <div className="flex items-start gap-4 w-full max-w-xs mx-auto">
              <Character expression="crying" sweat className="flex-shrink-0" />
              <div className="flex-1">
                <SpeechBubble direction="left" className="text-xs mb-2">
                  また...やってしまった
                </SpeechBubble>
                <div className="bg-gray-50 border-2 border-gray-400 rounded p-2 text-[9px] text-gray-700 leading-relaxed">
                  <div className="font-black text-[10px] mb-1 text-gray-900">📧 返信メール</div>
                  <div>平素よりご利用いただき<br />ありがとうございます。<br /><br />
                    この度はご注文確認が<br />
                    <span className="font-bold text-red-600">遅れてしまい大変</span><br />
                    <span className="font-bold text-red-600">申し訳ございません。</span><br /><br />
                    ただちに発送手配を...<br />
                    <span className="text-gray-400 text-[8px]">（3度目の謝罪メール）</span>
                  </div>
                </div>
              </div>
            </div>
          </MangaPanel>

          {/* コマ6: オチ */}
          <MangaPanel num={6} className="flex-col gap-2 border-b-[3px]" style={{ minHeight: 130 }}>
            <div className="text-center w-full">
              <SpeechBubble type="thought" className="text-xs text-center mx-auto w-fit mb-3">
                全モール、<strong>一画面</strong>で見れたら<br />どんなに楽だろう...
              </SpeechBubble>
              <Character expression="tired" className="mx-auto" />
              <div className="text-[9px] text-gray-400 mt-2">田中さん、今夜も残業 3 時間目</div>
            </div>
          </MangaPanel>

        </div>

        {/* 解決コマ（広告帯） */}
        <div className="bg-blue-950 border-x-[3px] border-b-[3px] border-black px-5 py-5">
          <div className="flex items-start gap-3 mb-4">
            <div className="text-3xl flex-shrink-0">💡</div>
            <div>
              <div className="text-yellow-400 text-xs font-black tracking-wider mb-1">ESCMSならこうなる</div>
              <p className="text-white text-sm font-bold leading-relaxed">
                Amazon・楽天・Yahoo!・BASE・Shopifyの注文が<br />
                <span className="text-yellow-300">ひとつの画面</span>にリアルタイムで集まる。
              </p>
            </div>
          </div>
          <div className="grid grid-cols-3 gap-2 mb-4">
            {[
              { icon: "🔄", label: "自動同期", desc: "15分ごと" },
              { icon: "📋", label: "未対応ゼロ", desc: "見落とし防止" },
              { icon: "⏰", label: "残業削減", desc: "作業時間-70%" },
            ].map((item) => (
              <div key={item.label} className="bg-blue-900 border border-blue-700 rounded-lg p-2 text-center">
                <div className="text-xl mb-1">{item.icon}</div>
                <div className="text-white text-[10px] font-bold">{item.label}</div>
                <div className="text-blue-300 text-[9px]">{item.desc}</div>
              </div>
            ))}
          </div>
          <Link href="/contact">
            <Button className="w-full bg-yellow-400 hover:bg-yellow-300 text-black font-black text-sm py-5 shadow-lg">
              無料で試してみる（24機能・カード不要）
            </Button>
          </Link>
          <p className="text-blue-400 text-[10px] text-center mt-2">登録所要時間 約3分・クレジットカード不要</p>
        </div>

        {/* フッター */}
        <div className="bg-white border-x-[3px] border-b-[3px] border-black px-5 py-5">
          <div className="text-center mb-4">
            <div className="text-[10px] font-black tracking-widest text-gray-400 mb-2">— つぎの話 —</div>
            <div className="bg-gray-50 border-2 border-dashed border-gray-300 rounded-lg p-4">
              <div className="text-xs font-black text-gray-600 mb-1">第2話（準備中）</div>
              <div className="text-sm font-bold text-gray-900">「在庫の二重販売事件」</div>
              <div className="text-[11px] text-gray-500 mt-1">同じ商品がAmazonとShopifyで同時に売れてしまった、あの恐怖の瞬間。</div>
            </div>
          </div>
          <div className="flex justify-between items-center text-[10px] text-gray-400 pt-3 border-t border-gray-100">
            <span>ECあるある劇場</span>
            <Link href="/partner">
              <span className="text-blue-500 hover:underline cursor-pointer">紹介パートナーはこちら</span>
            </Link>
          </div>
        </div>

      </div>

      {/* 下部余白 */}
      <div className="h-12" />
    </div>
  );
}
