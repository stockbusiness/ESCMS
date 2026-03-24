import { useState, useRef, useEffect } from "react";
import { Link } from "wouter";
import { Play, Pause, ChevronLeft, ChevronRight, Volume2, VolumeX } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useSeoMeta } from "@/hooks/use-seo-meta";

const BASE_URL = "https://escms.work";

const chapters = [
  {
    id: 1,
    title: "複数モールを一元管理",
    desc: "Amazon・楽天・Yahoo!・Shopifyなど16モールの受注を、ESCMSひとつで一括管理。バラバラだった作業が劇的にシンプルになります。",
    src: "/videos/escms_intro_platforms.mp4",
    poster: "/manga/jitsuwa/ep01p3.png",
  },
  {
    id: 2,
    title: "統合ダッシュボードで効率化",
    desc: "すべての受注・売上・顧客情報を一画面で確認。複数のタブを行き来する必要はもうありません。",
    src: "/videos/escms_intro_dashboard.mp4",
    poster: "/manga/jitsuwa/ep03p3.png",
  },
  {
    id: 3,
    title: "データ分析で利益を最大化",
    desc: "売上だけでなく、手数料・広告費・送料を差し引いた「本当の利益」をリアルタイムで可視化。データドリブンな経営判断を支援します。",
    src: "/videos/escms_intro_analytics.mp4",
    poster: "/manga/terms/ep04p3.png",
  },
  {
    id: 4,
    title: "在庫アラートで機会損失ゼロ",
    desc: "在庫切れ前に自動アラート。補充タイミングを逃さず、季節商戦の機会損失を防ぎます。",
    src: "/videos/escms_intro_inventory.mp4",
    poster: "/manga/newbie/ep04p3.png",
  },
  {
    id: 5,
    title: "どこでも管理できる",
    desc: "スマートフォンからでもEC運営の全データにアクセス。外出中でも在庫確認・受注対応が可能です。",
    src: "/videos/escms_intro_mobile.mp4",
    poster: "/manga/newbie/ep05p1.png",
  },
];

export default function VideoPage() {
  const [current, setCurrent] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [muted, setMuted] = useState(true);
  const videoRef = useRef<HTMLVideoElement>(null);

  useSeoMeta({
    title: "ESCMS紹介動画 | EC一元管理システム",
    description: "ESCMSの機能を動画でご紹介。Amazon・楽天・Yahoo!など16モールの受注を一元管理。在庫・分析・自動化まで、EC運営のすべてをひとつに。",
    canonical: `${BASE_URL}/video`,
    ogImage: `${BASE_URL}/manga/jitsuwa/ep01p3.png`,
    ogType: "website",
    keywords: "ESCMS,EC一元管理,紹介動画,Amazon楽天Yahoo統合,在庫管理,売上分析",
  });

  const chapter = chapters[current];

  useEffect(() => {
    const video = videoRef.current;
    if (!video) return;
    video.load();
    if (playing) {
      video.play().catch(() => setPlaying(false));
    }
  }, [current]);

  const togglePlay = () => {
    const video = videoRef.current;
    if (!video) return;
    if (playing) {
      video.pause();
      setPlaying(false);
    } else {
      video.play().catch(() => setPlaying(false));
      setPlaying(true);
    }
  };

  const toggleMute = () => {
    const video = videoRef.current;
    if (!video) return;
    video.muted = !muted;
    setMuted(!muted);
  };

  const goTo = (idx: number) => {
    setPlaying(false);
    setCurrent(idx);
  };

  const prev = () => { if (current > 0) goTo(current - 1); };
  const next = () => { if (current < chapters.length - 1) goTo(current + 1); };

  const onEnded = () => {
    setPlaying(false);
    if (current < chapters.length - 1) {
      setTimeout(() => {
        setCurrent((c) => c + 1);
        setTimeout(() => {
          videoRef.current?.play().catch(() => {});
          setPlaying(true);
        }, 300);
      }, 800);
    }
  };

  return (
    <div className="min-h-screen bg-gray-950 text-white">
      <header className="bg-gray-950 border-b border-gray-800 sticky top-0 z-50">
        <div className="max-w-4xl mx-auto px-4 py-3 flex items-center justify-between">
          <Link href="/">
            <span className="text-xs text-gray-400 hover:text-white cursor-pointer transition-colors">← ホームへ戻る</span>
          </Link>
          <span className="text-sm font-bold text-white">ESCMS 紹介動画</span>
          <div className="w-20" />
        </div>
      </header>

      <main className="max-w-4xl mx-auto px-4 py-8">
        <div className="text-center mb-8">
          <h1 className="text-2xl md:text-3xl font-black text-white mb-2">ESCMSの機能を動画でチェック</h1>
          <p className="text-sm text-gray-400">EC一元管理システム「ESCMS」の主要機能を5本の動画でご紹介します</p>
        </div>

        <div className="relative bg-black rounded-2xl overflow-hidden shadow-2xl border border-gray-800 mb-6">
          <video
            ref={videoRef}
            src={chapter.src}
            poster={chapter.poster}
            muted={muted}
            playsInline
            onEnded={onEnded}
            onPlay={() => setPlaying(true)}
            onPause={() => setPlaying(false)}
            className="w-full aspect-video object-cover"
            data-testid="video-player"
          />

          <div className="absolute inset-0 flex items-center justify-center">
            <button
              onClick={togglePlay}
              className="w-16 h-16 rounded-full bg-white/20 backdrop-blur-sm border border-white/30 flex items-center justify-center hover:bg-white/30 transition-all shadow-lg"
              aria-label={playing ? "一時停止" : "再生"}
              data-testid="button-play-pause"
            >
              {playing
                ? <Pause size={24} className="text-white" />
                : <Play size={24} className="text-white ml-1" />
              }
            </button>
          </div>

          <div className="absolute top-3 right-3">
            <button
              onClick={toggleMute}
              className="w-8 h-8 rounded-full bg-black/40 backdrop-blur-sm flex items-center justify-center hover:bg-black/60 transition-all"
              aria-label={muted ? "音声オン" : "音声オフ"}
              data-testid="button-toggle-mute"
            >
              {muted
                ? <VolumeX size={14} className="text-white" />
                : <Volume2 size={14} className="text-white" />
              }
            </button>
          </div>

          <div className="absolute bottom-0 left-0 right-0 bg-gradient-to-t from-black/80 to-transparent px-4 pt-8 pb-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-[10px] text-gray-300 font-bold uppercase tracking-widest mb-0.5">
                  {current + 1} / {chapters.length}
                </p>
                <p className="text-sm font-black text-white">{chapter.title}</p>
              </div>
              <div className="flex gap-2">
                <button
                  onClick={prev}
                  disabled={current === 0}
                  className="w-8 h-8 rounded-full bg-white/20 flex items-center justify-center disabled:opacity-30 hover:bg-white/30 transition-all"
                  aria-label="前の動画"
                  data-testid="button-prev-video"
                >
                  <ChevronLeft size={16} className="text-white" />
                </button>
                <button
                  onClick={next}
                  disabled={current === chapters.length - 1}
                  className="w-8 h-8 rounded-full bg-white/20 flex items-center justify-center disabled:opacity-30 hover:bg-white/30 transition-all"
                  aria-label="次の動画"
                  data-testid="button-next-video"
                >
                  <ChevronRight size={16} className="text-white" />
                </button>
              </div>
            </div>
          </div>
        </div>

        <div className="bg-gray-900 rounded-xl p-5 mb-6 border border-gray-800">
          <h2 className="text-base font-black text-white mb-1">{chapter.title}</h2>
          <p className="text-sm text-gray-400 leading-relaxed">{chapter.desc}</p>
        </div>

        <nav className="grid grid-cols-5 gap-2 mb-10" aria-label="チャプター一覧">
          {chapters.map((ch, i) => (
            <button
              key={ch.id}
              onClick={() => goTo(i)}
              className={`relative rounded-xl overflow-hidden border-2 transition-all ${
                i === current ? "border-blue-500 shadow-lg shadow-blue-500/30" : "border-gray-700 hover:border-gray-500"
              }`}
              aria-label={`チャプター${ch.id}: ${ch.title}`}
              data-testid={`button-chapter-${ch.id}`}
            >
              <img
                src={ch.poster}
                alt={ch.title}
                className="w-full aspect-video object-cover opacity-70"
              />
              <div className="absolute inset-0 flex flex-col items-center justify-center p-1">
                <span className={`text-[9px] font-black ${i === current ? "text-blue-400" : "text-gray-400"}`}>
                  {ch.id}
                </span>
              </div>
              {i === current && (
                <div className="absolute inset-0 border-2 border-blue-500 rounded-xl" aria-hidden />
              )}
            </button>
          ))}
        </nav>

        <div className="bg-gradient-to-br from-blue-900/50 to-blue-800/30 rounded-2xl p-6 text-center border border-blue-700/40">
          <p className="text-xs text-blue-300 font-bold mb-1">クレジットカード不要・24機能がずっと無料</p>
          <h2 className="text-lg font-black text-white mb-1">ESCMSを無料でお試しください</h2>
          <p className="text-sm text-gray-300 mb-5">登録3分・いつでも解約可能</p>
          <div className="flex flex-col sm:flex-row gap-3 justify-center">
            <Link href="/apply">
              <Button className="bg-blue-500 hover:bg-blue-400 text-white font-black text-sm px-8 py-5 rounded-xl shadow" data-testid="button-cta-apply">
                無料で資料請求する
              </Button>
            </Link>
            <Link href="/manga">
              <Button variant="outline" className="border-gray-600 text-gray-300 hover:bg-gray-800 font-black text-sm px-6 py-5 rounded-xl" data-testid="button-cta-manga">
                マンガでも読む →
              </Button>
            </Link>
          </div>
        </div>
      </main>

      <footer className="border-t border-gray-800 mt-10 py-6 text-center text-[11px] text-gray-600">
        <Link href="/"><span className="hover:text-gray-400 cursor-pointer">ESCMS</span></Link>
        <span className="mx-2">|</span>
        <Link href="/privacy"><span className="hover:text-gray-400 cursor-pointer">プライバシーポリシー</span></Link>
        <span className="mx-2">|</span>
        <Link href="/tokusho"><span className="hover:text-gray-400 cursor-pointer">特定商取引法</span></Link>
      </footer>
    </div>
  );
}
