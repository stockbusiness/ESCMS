import { useParams, useLocation, Link } from "wouter";
import { BookOpen, ChevronRight, Lock } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useSeoMeta } from "@/hooks/use-seo-meta";

const BASE_URL = "https://escms.work";

const CTA = {
  label: "無料で資料請求する（3分・カード不要）",
  href: "/apply",
};

const episodes = [
  {
    id: 1,
    title: "深夜の注文確認",
    subtitle: "複数モールの管理から抜け出そう",
    keywords: "EC管理,複数モール,受注管理,ESCMS,一元管理",
    available: true,
    panels: [
      { img: "/manga/ec01-panel1.png", title: "「もっとラクに管理できないかなあ...」", desc: "毎日、複数のモール管理画面を手動で確認。見落としや確認漏れが続き、EC担当者の田中さんは深夜まで作業が終わりません。" },
      { img: "/manga/ec01-panel2.png", title: "「モールが増えるたびに画面も増えていく...」", desc: "Amazon・楽天・Yahoo!・Shopify…出店先が増えるたびにチェックする管理画面が増え続ける悪循環。同じ作業を何度も繰り返す毎日。" },
      { img: "/manga/ec01-panel3.png", title: "ESCMSに全モールの情報が集まった！", desc: "接続するだけで、全モールの注文・在庫・顧客が1つの画面にリアルタイムで集約。確認漏れがゼロになり、15分ごとに自動同期されます。" },
      { img: "/manga/ec01-panel4.png", title: "「チームでスムーズに動けるようになった！」", desc: "情報共有がラクになり、チーム全体の動きが加速。本来の業務・商品企画・顧客対応に集中できる環境が整いました。" },
    ],
  },
  {
    id: 2,
    title: "在庫の二重販売事件",
    subtitle: "AmazonとShopifyで在庫がかぶった！",
    keywords: "在庫管理,二重販売,在庫同期,Amazon,Shopify,ESCMS",
    available: true,
    panels: [
      { img: "/manga/ec02-panel1.png", title: "「え、同じ商品が2モールで売れた!?」", desc: "在庫1個しかない商品がAmazonとShopifyで同時に注文が入ってしまった。どちらかのお客様に謝るしかない最悪の事態です。" },
      { img: "/manga/ec02-panel2.png", title: "「大変申し訳ございません...」", desc: "お客様へのお詫び対応、返金処理、評価への影響…二重販売1件で発生するダメージは想像以上。心理的なコストも甚大です。" },
      { img: "/manga/ec02-panel3.png", title: "全モールの在庫がリアルタイムで同期！", desc: "ESCMSが在庫数を一元管理。1モールで売れた瞬間、他の全モールの在庫数が自動で更新されるため、二重販売が構造的に発生しません。" },
      { img: "/manga/ec02-panel4.png", title: "「もう二重販売の心配をしなくていい！」", desc: "在庫連動が自動化されてからは、担当者は新商品の企画や販促に注力できるように。チームの余裕が生まれました。" },
    ],
  },
  {
    id: 3,
    title: "送り状地獄からの脱出",
    subtitle: "100件のコピペ作業がなくなる日",
    keywords: "送り状,出荷管理,コピペ作業,自動化,ヤマト,佐川,ESCMS",
    available: true,
    panels: [
      { img: "/manga/ec03-panel1.png", title: "「また今日も送り状の手入力か...」", desc: "注文が増えるほど増える送り状の手入力作業。1件1件コピペして、ミスが起きれば誤配送。繁忙期は残業が当たり前になっていました。" },
      { img: "/manga/ec03-panel2.png", title: "「コピーして、貼り付けて、また確認して...」", desc: "全モールの注文データを手動でCSVに落とし、送り状ソフトに貼り付け、1件ずつ確認する。単純作業だからこそミスが怖い。" },
      { img: "/manga/ec03-panel3.png", title: "ボタン1つで送り状データが自動出力！", desc: "ESCMSが全モールの注文を取り込み、送り状データを自動生成。ヤマト・佐川・ゆうパックなど主要キャリアの形式で即出力できます。" },
      { img: "/manga/ec03-panel4.png", title: "「定時で帰れる日が来るとは思わなかった」", desc: "送り状作業が自動化されてから、残業ゼロの日が当たり前に。浮いた時間でリピーター施策を考えられるようになりました。" },
    ],
  },
  {
    id: 4,
    title: "売れているのにお金がない",
    subtitle: "利益が見えないと経営は怖い",
    keywords: "利益管理,EC利益計算,手数料,広告費,原価計算,ESCMS",
    available: true,
    panels: [
      { img: "/manga/ec04-panel1.png", title: "「売上は増えてるのに、なんで手元にお金がない？」", desc: "売上グラフは右肩上がりなのに、通帳残高はじりじり減る一方。モール手数料・広告費・送料…どこで利益が消えているのかわからない。" },
      { img: "/manga/ec04-panel2.png", title: "「どの商品が本当に儲かっているんですか？」", desc: "顧問税理士に聞いても「もっと細かいデータが必要」と言われるばかり。SKUごとの原価・手数料・送料をバラバラに集計するのは限界がある。" },
      { img: "/manga/ec04-panel3.png", title: "商品ごとの利益が一目でわかる！", desc: "ESCMSは売上から手数料・広告費・送料・原価を自動で差し引き、SKU単位の実利益をリアルタイムで計算。赤字商品を即座に特定できます。" },
      { img: "/manga/ec04-panel4.png", title: "「利益が見えると、決断が変わる」", desc: "赤字商品を値上げ・終売し、利益率の高い商品に仕入れを集中。数字で経営判断できるようになり、半年で利益率が大幅に改善しました。" },
    ],
  },
  {
    id: 5,
    title: "Amazon一本頼りの恐怖",
    subtitle: "突然のアカウント停止、その時どうする？",
    keywords: "Amazonアカウント停止,EC分散,複数モール出店,リスク管理,ESCMS",
    available: true,
    panels: [
      { img: "/manga/ec05-panel1.png", title: "「アカウントが停止されました」", desc: "突然届いたAmazonからのメール。売上の90%をAmazonに依存していた田中さんは、その瞬間から収入がゼロになりました。理由すらわかりません。" },
      { img: "/manga/ec05-panel2.png", title: "「サポートに何度電話しても...」", desc: "復旧まで数週間。その間も固定費は発生し続ける。Amazonだけに頼った運営の脆さを、最悪の形で思い知ることになりました。" },
      { img: "/manga/ec05-panel3.png", title: "売上を複数モールに分散しておく", desc: "ESCMSで楽天・Yahoo!・Shopifyへの同時出店を効率化。1モールが止まっても他で売上をカバーできるリスク分散体制が整います。" },
      { img: "/manga/ec05-panel4.png", title: "「どこかが止まっても、事業は続く」", desc: "複数モールに分散してからは、Amazonの規約変更にも慌てなくなりました。1つのプラットフォームに依存しない、強い事業体制ができました。" },
    ],
  },
  {
    id: 6,
    title: "返品・返金対応の嵐",
    subtitle: "モールごとに違う返品フローを整理しよう",
    keywords: "返品管理,返金対応,EC返品,顧客対応,ESCMS",
    available: true,
    panels: [
      { img: "/manga/ec06-panel1.png", title: "「また返品申請が10件来た...」", desc: "繁忙期には返品申請が山積みに。Amazonは専用フォーム、楽天はメール対応、Shopifyはアプリ経由と、モールごとに手順が違って対応に追われます。" },
      { img: "/manga/ec06-panel2.png", title: "「モールによってフローが全然違う...」", desc: "返品ポリシーの確認→承認連絡→返金処理→在庫戻し。これをモールごとに繰り返す作業は、担当者の大きな負担になっています。" },
      { img: "/manga/ec06-panel3.png", title: "返品申請が全モール一元管理！", desc: "ESCMSで全モールの返品申請を1か所に集約。ステータス管理・返金処理・在庫戻しまでまとめて対応できるため、処理時間が大幅に短縮します。" },
      { img: "/manga/ec06-panel4.png", title: "「丁寧な対応でリピーターに変わった！」", desc: "スムーズな返品対応はむしろ信頼獲得のチャンス。素早い対応でお客様満足度が上がり、リピート購入につながるケースも増えました。" },
    ],
  },
  {
    id: 7,
    title: "お客様メッセージが埋もれる",
    subtitle: "返信漏れが評価を下げていた",
    keywords: "メッセージ管理,顧客対応,レビュー,返信漏れ,EC運営,ESCMS",
    available: true,
    panels: [
      { img: "/manga/ec07-panel1.png", title: "「また別のモールのメッセージを確認し忘れた」", desc: "Amazon・楽天・Shopify…各モールの受信ボックスをそれぞれ確認する作業が習慣化できず、返信漏れが発生してしまいます。" },
      { img: "/manga/ec07-panel2.png", title: "「未返信でレビューに書かれてしまった...」", desc: "「問い合わせても返事が来ない」というレビューが投稿されると、評価スコアの回復は非常に難しい。対応漏れ1件のダメージは大きいです。" },
      { img: "/manga/ec07-panel3.png", title: "全モールのメッセージが1か所に！", desc: "ESCMSの統合受信ボックスで、全モールのお客様メッセージを1画面で管理。未返信アラートで見落としをゼロにできます。" },
      { img: "/manga/ec07-panel4.png", title: "「素早い対応でリピーターが増えた！」", desc: "返信スピードが上がることで顧客満足度が向上。「対応が丁寧」な評価が増え、自然とリピート率も上がっていきました。" },
    ],
  },
  {
    id: 8,
    title: "季節商戦で在庫切れ",
    subtitle: "繁忙期の機会損失を防ぐ",
    keywords: "在庫切れ,季節商戦,需要予測,繁忙期,仕入れ管理,ESCMS",
    available: true,
    panels: [
      { img: "/manga/ec08-panel1.png", title: "「クリスマス前に在庫が切れた!?」", desc: "年に1度の稼ぎ時。なのに一番売れる時期に限って在庫が切れる。ECあるあるの「繁忙期の欠品」で、何十万円もの機会損失が発生しました。" },
      { img: "/manga/ec08-panel2.png", title: "「急いで仕入れても間に合わない...」", desc: "繁忙期の直前に慌てて追加発注しても、納品まで2週間。ピーク需要には全く間に合わず、指をくわえて見ているしかありません。" },
      { img: "/manga/ec08-panel3.png", title: "過去データから需要を予測して早めに発注！", desc: "ESCMSが昨年の売上データから季節需要を予測。「この時期は3倍売れる」というパターンをグラフで可視化し、2か月前からの仕入れを提案します。" },
      { img: "/manga/ec08-panel4.png", title: "「今年は余裕を持って繁忙期を乗り越えた！」", desc: "データに基づいた仕入れ計画で、過剰在庫も欠品もなく繁忙期を終了。余裕を持った運営で、顧客対応や販促に集中できました。" },
    ],
  },
  {
    id: 9,
    title: "広告費が赤字の原因だった",
    subtitle: "ROIが見えないと広告は怖い",
    keywords: "広告費,ROI,EC広告,Amazon広告,楽天RPP,費用対効果,ESCMS",
    available: true,
    panels: [
      { img: "/manga/ec09-panel1.png", title: "「広告費を増やしたのに利益が減った...？」", desc: "売上は伸びているのに、なぜか利益が出ない。月に50万円の広告費を使っているが、どの広告が効いているのかまったくわかりません。" },
      { img: "/manga/ec09-panel2.png", title: "「どのキャンペーンが儲かっているの？」", desc: "Amazon広告・楽天RPP・Yahoo!プロモーションをそれぞれ別の画面で管理。費用対効果を比較する手段がなく、感覚で運用していました。" },
      { img: "/manga/ec09-panel3.png", title: "広告費別のROIが一目でわかる！", desc: "ESCMSが広告費・売上・原価を紐付けて、キャンペーンごとの実利益を自動計算。ROIがマイナスの広告を即座に発見できます。" },
      { img: "/manga/ec09-panel4.png", title: "「ROIの高い広告だけに絞ったら利益が倍に」", desc: "赤字広告を停止し、効果的なキャンペーンに予算を集中。広告費は半分になったのに、利益は2倍近くに改善しました。" },
    ],
  },
  {
    id: 10,
    title: "ライバルに値下げされた瞬間",
    subtitle: "手動価格変更では追いつかない",
    keywords: "価格競争,自動価格調整,値下げ対応,カート獲得,ESCMS",
    available: true,
    panels: [
      { img: "/manga/ec10-panel1.png", title: "「競合が突然500円値下げしてきた！」", desc: "朝起きたら競合商品が500円値下げされていた。カートを取られ、売上が急落。急いで対応しないと顧客を全部持っていかれます。" },
      { img: "/manga/ec10-panel2.png", title: "「全モールの価格を手動で直している間に...」", desc: "Amazon・楽天・Yahoo!・Shopify全てで価格変更。1モールずつ管理画面を開いて修正していたら、その間に在庫がなくなってしまいました。" },
      { img: "/manga/ec10-panel3.png", title: "自動価格調整ルールを設定！", desc: "ESCMSで「競合より○円安くする」「利益率○%以上を維持する」などのルールを設定。価格変更が全モールに自動で反映されます。" },
      { img: "/manga/ec10-panel4.png", title: "「価格競争に自動で対応できるようになった」", desc: "競合の動きを24時間監視して自動対応。価格戦略を「ルール」に変換することで、人手をかけずに市場シェアを維持できるようになりました。" },
    ],
  },
  {
    id: 11,
    title: "商品ページ更新が終わらない",
    subtitle: "全モールへの一括反映で作業を激減",
    keywords: "商品登録,商品ページ,一括更新,複数モール,ESCMS",
    available: true,
    panels: [
      { img: "/manga/ec11-panel1.png", title: "「商品説明の更新、また全モールやり直し...」", desc: "原材料の変更で商品説明を更新しなければならない。でも出店している7モール全てで個別に更新する作業は、丸1日以上かかります。" },
      { img: "/manga/ec11-panel2.png", title: "「モールごとにフォーマットが違うんだよな...」", desc: "Amazonはテキストのみ、楽天はHTML、ShopifyはリッチテキストE。同じ内容でも、各モールの仕様に合わせて書き直す必要があります。" },
      { img: "/manga/ec11-panel3.png", title: "1か所編集で全モールに自動反映！", desc: "ESCMSのマスター商品ページで内容を更新するだけで、登録している全モールへ自動で反映。各モール形式への変換も自動で行います。" },
      { img: "/manga/ec11-panel4.png", title: "「商品管理の時間が90%削減できた！」", desc: "全モール一括更新により、商品ページ管理にかかる時間が激減。空いた時間で新商品の企画や写真撮影に集中できるようになりました。" },
    ],
  },
  {
    id: 12,
    title: "悪いレビューに気づかなかった",
    subtitle: "放置したら評価が回復しない",
    keywords: "レビュー管理,評価,クチコミ,Amazonレビュー,楽天レビュー,ESCMS",
    available: true,
    panels: [
      { img: "/manga/ec12-panel1.png", title: "「1か月前の悪いレビュー、気づいてなかった...」", desc: "楽天のレビュー欄に「サポートからの返事がない」という投稿が1か月前からあった。気づいた時には既に評価スコアが大幅にダウン。" },
      { img: "/manga/ec12-panel2.png", title: "「全モールのレビューを見回る時間がない」", desc: "Amazon・楽天・Yahoo!…それぞれのレビューページを毎日確認するのは現実的ではない。見落としが積み重なり、評価がじわじわ下がります。" },
      { img: "/manga/ec12-panel3.png", title: "全モールのレビューを一元監視！", desc: "ESCMSが全モールの新着レビューをリアルタイムで収集。低評価レビューには即座にアラートが届くため、放置ゼロで対応できます。" },
      { img: "/manga/ec12-panel4.png", title: "「素早い対応で評価が回復した！」", desc: "低評価レビューへの誠実な返信と問題解決で、評価スコアが改善。迅速な対応姿勢が、新規顧客の購入判断にもプラスに働きました。" },
    ],
  },
  {
    id: 13,
    title: "新人への引き継ぎができない",
    subtitle: "属人化した運営から脱却する",
    keywords: "属人化,引き継ぎ,EC運営,業務効率化,マニュアル不要,ESCMS",
    available: true,
    panels: [
      { img: "/manga/ec13-panel1.png", title: "「EC担当者が辞めることになった...」", desc: "EC運営のノウハウが全て1人の担当者の頭の中に。その人が辞めることになり、引き継ぎを考えると途方に暮れてしまいます。" },
      { img: "/manga/ec13-panel2.png", title: "「マニュアルが多すぎて読めない...」", desc: "各モールの操作手順、在庫管理のルール、顧客対応の基準…。複雑な業務を引き継ぐための分厚いマニュアルを渡しても、新人は途方に暮れます。" },
      { img: "/manga/ec13-panel3.png", title: "直感的なUIで誰でも操作できる！", desc: "ESCMSは複数のモール操作を1つの統一インターフェースに集約。直感的な画面設計で、EC初心者でも短期間で操作を習得できます。" },
      { img: "/manga/ec13-panel4.png", title: "「新人でも1週間で独り立ちできた！」", desc: "引き継ぎにかかる期間が大幅に短縮。業務が「システム」に乗ることで、担当者が変わっても運営品質が落ちない体制が整いました。" },
    ],
  },
  {
    id: 14,
    title: "海外販売で管理が倍になった",
    subtitle: "越境ECを効率よく運営する方法",
    keywords: "越境EC,海外販売,ebay,Etsy,グローバル,多通貨,ESCMS",
    available: true,
    panels: [
      { img: "/manga/ec14-panel1.png", title: "「海外モールに出店したら管理が2倍に...」", desc: "ebay・Etsyへの出店でグローバル展開を始めた途端、管理画面が増加。時差・言語・通貨の違いで、国内モール管理と全く別の負担が生まれました。" },
      { img: "/manga/ec14-panel2.png", title: "「時差でメッセージ対応が深夜になる...」", desc: "海外顧客からのメッセージは夜中に届く。言語翻訳も必要で、国内業務と並行した運営は体力・時間ともに限界が近づいていました。" },
      { img: "/manga/ec14-panel3.png", title: "国内・海外モールを同じ画面で管理！", desc: "ESCMSで国内モールも海外モールも同じダッシュボードに集約。通貨変換・翻訳補助・時差対応機能で、越境ECの複雑さを軽減します。" },
      { img: "/manga/ec14-panel4.png", title: "「海外売上が国内を上回る日が来た！」", desc: "運営の効率化で海外展開に本腰を入れられるように。ニッチ商品が海外で高値で売れるマーケットを発見し、売上が大きく伸びました。" },
    ],
  },
  {
    id: 15,
    title: "倉庫と本社の在庫がずれる",
    subtitle: "リアルタイム連携で在庫を一致させる",
    keywords: "倉庫管理,在庫ズレ,WMS連携,リアルタイム在庫,ESCMS",
    available: true,
    panels: [
      { img: "/manga/ec15-panel1.png", title: "「倉庫の在庫数と管理画面の数字が違う!?」", desc: "ECサイトでは在庫あり表示なのに、倉庫に電話すると「もう残ってない」と言われる。在庫の不一致が注文キャンセルや顧客クレームを生んでいます。" },
      { img: "/manga/ec15-panel2.png", title: "「在庫確認のたびに倉庫に電話して...」", desc: "在庫の正確な数を知るたびに倉庫担当者に電話。リアルタイムの情報が取れず、常に一歩遅れた判断を強いられています。" },
      { img: "/manga/ec15-panel3.png", title: "倉庫システムとリアルタイム連携！", desc: "ESCMSと倉庫管理システムが連携し、入荷・出荷のたびに在庫数が自動更新。EC販売画面の在庫表示も常にリアルタイムで正確になります。" },
      { img: "/manga/ec15-panel4.png", title: "「在庫の不一致がゼロになった！」", desc: "倉庫への確認電話が不要になり、倉庫スタッフの業務も効率化。在庫のズレから生じるトラブルが完全になくなりました。" },
    ],
  },
  {
    id: 16,
    title: "売れ筋商品が欠品していた",
    subtitle: "低在庫アラートで機会損失ゼロへ",
    keywords: "欠品,低在庫アラート,機会損失,在庫管理,売れ筋商品,ESCMS",
    available: true,
    panels: [
      { img: "/manga/ec16-panel1.png", title: "「一番売れる商品が3日間欠品してた...」", desc: "ランキング上位の人気商品がいつの間にか欠品。その間の失注数を計算すると、数十万円の機会損失になっていました。気づくのが遅すぎました。" },
      { img: "/manga/ec16-panel2.png", title: "「欠品中に広告を出し続けていた...」", desc: "欠品に気づかないまま広告キャンペーンが動いており、広告費だけが消えていく状態が数日間続いていました。二重の損失です。" },
      { img: "/manga/ec16-panel3.png", title: "低在庫になったら即アラート通知！", desc: "ESCMSで商品ごとにアラート閾値を設定。在庫が設定数を下回った瞬間、メール・Slack通知が届くため、欠品する前に対処できます。" },
      { img: "/manga/ec16-panel4.png", title: "「欠品ゼロで機会損失がなくなった！」", desc: "アラートから発注まで最短で動ける体制に。欠品期間が事実上ゼロになり、売れる機会を逃さない運営が実現しました。" },
    ],
  },
  {
    id: 17,
    title: "CSVのフォーマットが違う",
    subtitle: "データ変換地獄から抜け出す",
    keywords: "CSV変換,データ変換,フォーマット変換,Excel,EC業務効率化,ESCMS",
    available: true,
    panels: [
      { img: "/manga/ec17-panel1.png", title: "「またフォーマットが違う...」", desc: "Amazonの注文CSVをFBAの倉庫システムに取り込もうとしたら列の順番が違う。楽天は文字コードが違う。モールごとに異なるデータ形式に毎回悩みます。" },
      { img: "/manga/ec17-panel2.png", title: "「Excelでの手動変換に3時間かかった」", desc: "VLOOKUP関数を駆使してデータを変換し、文字コードを直して、列を並べ替えて…。毎月繰り返されるこの作業に、3時間以上費やしています。" },
      { img: "/manga/ec17-panel3.png", title: "データ変換が自動化された！", desc: "ESCMSが各モール・各システムのデータ形式を自動認識し、必要な形式に変換。手動でのCSV加工が完全に不要になります。" },
      { img: "/manga/ec17-panel4.png", title: "「データ作業がなくなって本業に集中できた」", desc: "毎月3時間かけていたデータ変換作業がゼロに。空いた時間で新商品リサーチや販促企画に集中でき、売上アップにつながりました。" },
    ],
  },
  {
    id: 18,
    title: "複数拠点で在庫がバラバラ",
    subtitle: "東京・大阪の倉庫を1画面で管理",
    keywords: "複数拠点,マルチ倉庫,在庫管理,物流最適化,ESCMS",
    available: true,
    panels: [
      { img: "/manga/ec18-panel1.png", title: "「東京と大阪で在庫の数字が全然違う...」", desc: "東京本社と大阪倉庫で、それぞれ別々の在庫管理をしているため、全体の在庫状況を把握するには両方に問い合わせる必要があります。" },
      { img: "/manga/ec18-panel2.png", title: "「在庫確認のたびに移動して...」", desc: "月1回の棚卸しのために倉庫を行き来する作業コストも馬鹿になりません。リアルタイムの在庫情報がなく、常に判断が遅れます。" },
      { img: "/manga/ec18-panel3.png", title: "複数拠点の在庫が1画面に集約！", desc: "ESCMSで全拠点の在庫をリアルタイムで一元管理。「どの倉庫に何がいくつあるか」が、いつでもどこからでも確認できます。" },
      { img: "/manga/ec18-panel4.png", title: "「最短距離の倉庫から出荷できるように！」", desc: "注文の届け先に最も近い倉庫から出荷するルーティングが可能に。送料削減と配送スピード向上を同時に実現できました。" },
    ],
  },
  {
    id: 19,
    title: "仕入れの自動化ができない",
    subtitle: "定番商品の発注を仕組みで回す",
    keywords: "自動発注,仕入れ管理,購買管理,発注業務,在庫補充,ESCMS",
    available: true,
    panels: [
      { img: "/manga/ec19-panel1.png", title: "「毎月同じ商品を手動で発注している...」", desc: "売れ筋商品は毎月ほぼ同じタイミングで在庫が減る。なのに毎回同じ発注書を手作業で作り直す作業が、担当者の大きな負担になっています。" },
      { img: "/manga/ec19-panel2.png", title: "「発注タイミングを忘れてまた品切れ...」", desc: "「そろそろ発注しなければ」と思いながらも他の業務に追われて後回しに。気づいた時には在庫が切れてしまっていました。" },
      { img: "/manga/ec19-panel3.png", title: "在庫閾値を超えたら自動で発注！", desc: "ESCMSで「在庫が○個を下回ったら、仕入れ先に自動発注」というルールを設定。定番商品の発注が完全自動化されます。" },
      { img: "/manga/ec19-panel4.png", title: "「仕入れを考えなくてよくなった！」", desc: "定番商品の発注が自動化されてから、担当者は新商品の開拓・仕入れ交渉・品質管理に専念。仕入れ業務全体の質が上がりました。" },
    ],
  },
  {
    id: 20,
    title: "ECデータが会社の資産になる",
    subtitle: "データ主導の経営判断が競合に差をつける",
    keywords: "データ経営,EC分析,AI分析,売上データ,経営判断,ESCMS",
    available: true,
    panels: [
      { img: "/manga/ec20-panel1.png", title: "「3年分の売上データが眠っている」", desc: "長年のEC運営で蓄積された膨大な売上・顧客・在庫データ。各モールにバラバラに散在しており、経営判断に活用できていませんでした。" },
      { img: "/manga/ec20-panel2.png", title: "「このデータ、銀行への資金調達にも使えた」", desc: "ESCMSに集約されたEC売上データは、金融機関への融資申請・M&A・事業売却の際の価値証明としても活用できる経営資料になります。" },
      { img: "/manga/ec20-panel3.png", title: "AIが売上トレンドを分析・提案！", desc: "ESCMSのAI分析機能が過去データを解析し、「来月売れる商品」「値上げできる商品」「広告を増やすべきタイミング」を自動で提案します。" },
      { img: "/manga/ec20-panel4.png", title: "「データで動く会社が、次のステージへ」", desc: "感覚ではなくデータで経営判断できる会社は、競合より一歩先を行けます。ESCMSはあなたのEC事業を「データ経営」へと進化させます。" },
    ],
  },
];

function buildJsonLd(ep: typeof episodes[0]) {
  const url = `${BASE_URL}/manga/${ep.id}`;
  const breadcrumb = {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: [
      { "@type": "ListItem", position: 1, name: "ホーム", item: BASE_URL },
      { "@type": "ListItem", position: 2, name: "マンガでわかるESCMS", item: `${BASE_URL}/manga` },
      { "@type": "ListItem", position: 3, name: `第${ep.id}話 ${ep.title}`, item: url },
    ],
  };
  const article = {
    "@context": "https://schema.org",
    "@type": "Article",
    headline: `第${ep.id}話「${ep.title}」| マンガでわかるESCMS`,
    description: `${ep.subtitle}。EC運営の課題をESCMSが解決する4コマ漫画シリーズ。`,
    url,
    image: ep.panels[0] ? `${BASE_URL}${ep.panels[0].img}` : `${BASE_URL}/icon-512.png`,
    publisher: {
      "@type": "Organization",
      name: "ESCMS",
      logo: { "@type": "ImageObject", url: `${BASE_URL}/icon-512.png` },
    },
    inLanguage: "ja",
    isPartOf: {
      "@type": "CreativeWorkSeries",
      name: "マンガでわかるESCMS",
      url: `${BASE_URL}/manga`,
    },
  };
  return [breadcrumb, article];
}

export default function MangaHub() {
  const params = useParams<{ id?: string }>();
  const [, navigate] = useLocation();

  const episodeId = Math.min(Math.max(parseInt(params.id ?? "1", 10) || 1, 1), episodes.length);
  const current = episodes.find((e) => e.id === episodeId) ?? episodes[0];
  const nextEpisode = episodes.find((e) => e.id === episodeId + 1);

  useSeoMeta({
    title: `第${current.id}話「${current.title}」| マンガでわかるESCMS`,
    description: `${current.subtitle}。EC運営あるあるをESCMSが解決する4コマ漫画。第${current.id}話では「${current.panels[0]?.title ?? current.title}」を解説。`,
    canonical: `${BASE_URL}/manga/${current.id}`,
    ogImage: current.panels[0] ? `${BASE_URL}${current.panels[0].img}` : `${BASE_URL}/icon-512.png`,
    ogType: "article",
    keywords: current.keywords,
    jsonLd: buildJsonLd(current),
  });

  const goTo = (id: number) => {
    const ep = episodes.find((e) => e.id === id);
    if (ep?.available) navigate(`/manga/${id}`);
  };

  return (
    <div className="min-h-screen bg-[#faf9f5]">
      {/* ヘッダー */}
      <header className="bg-white border-b border-gray-200 sticky top-0 z-50 shadow-sm">
        <div className="max-w-lg mx-auto px-4 py-3 flex items-center justify-between">
          <Link href="/manga">
            <span className="text-xs text-gray-400 hover:text-gray-700 cursor-pointer transition-colors">
              ← シリーズ一覧
            </span>
          </Link>
          <div className="flex items-center gap-2">
            <BookOpen size={16} className="text-blue-600" aria-hidden />
            <span className="text-sm font-bold text-gray-900">マンガでわかる ESCMS</span>
          </div>
          <div className="w-12" />
        </div>
      </header>

      <main className="max-w-lg mx-auto px-4 pt-5 pb-16">
        <p className="text-xs text-gray-500 text-center mb-5">
          読むだけで EC 運営の悩みが整理できる！
        </p>

        {/* エピソードタブ（nav landmark）*/}
        <nav aria-label="エピソード一覧" className="mb-6">
          <div className="flex flex-wrap gap-2" role="tablist">
            {episodes.map((ep) => (
              <button
                key={ep.id}
                role="tab"
                aria-selected={ep.id === episodeId}
                aria-label={`第${ep.id}話 ${ep.title}`}
                data-testid={`tab-episode-${ep.id}`}
                onClick={() => goTo(ep.id)}
                className={`
                  relative flex items-center gap-1 px-3 py-1.5 rounded-full text-xs font-bold border transition-all
                  ${ep.id === episodeId
                    ? "bg-blue-600 text-white border-blue-600 shadow-sm"
                    : ep.available
                      ? "bg-white text-gray-700 border-gray-300 hover:border-blue-400 hover:text-blue-600"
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

        {/* エピソード本体 */}
        <article>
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
          <div className="grid grid-cols-2 gap-4 mb-8" role="list" aria-label="漫画パネル">
            {current.panels.map((panel, i) => (
              <div
                key={i}
                role="listitem"
                className="flex flex-col"
                data-testid={`panel-episode${current.id}-${i + 1}`}
              >
                <div className="relative bg-white border-2 border-gray-200 rounded-xl overflow-hidden shadow-sm">
                  <div
                    className="absolute top-2 left-2 z-10 w-6 h-6 bg-blue-600 text-white text-xs font-black rounded-full flex items-center justify-center shadow"
                    aria-hidden
                  >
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
          <aside className="bg-blue-50 border border-blue-200 rounded-2xl p-5 text-center">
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
          </aside>

          {/* 次の話 */}
          {nextEpisode ? (
            <div className="mt-6">
              <p className="text-[10px] font-black tracking-widest text-gray-400 uppercase mb-2">
                — 次の話 —
              </p>
              <button
                onClick={() => goTo(nextEpisode.id)}
                className={`w-full bg-white border rounded-xl p-4 flex items-center gap-3 text-left transition-all ${
                  nextEpisode.available
                    ? "border-gray-200 hover:border-blue-300 hover:shadow-sm cursor-pointer"
                    : "border-dashed border-gray-300 cursor-default"
                }`}
                aria-label={`第${nextEpisode.id}話 ${nextEpisode.title}へ進む`}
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
                  <p className="text-xs font-bold text-gray-700 truncate">{nextEpisode.title}</p>
                  <p className="text-[10px] text-gray-400 truncate">{nextEpisode.subtitle}</p>
                </div>
                <ChevronRight size={14} className="text-gray-300 flex-shrink-0" aria-hidden />
              </button>
            </div>
          ) : (
            <div className="mt-6 text-center">
              <p className="text-xs text-gray-500 font-bold mb-1">全20話、読み終わりました！</p>
              <p className="text-[11px] text-gray-400 mb-4">
                EC運営の課題、ESCMSで全部解決してみませんか？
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
        </article>

        {/* フッター */}
        <footer className="mt-10 pt-5 border-t border-gray-200 flex items-center justify-between text-[10px] text-gray-400">
          <span>マンガでわかる ESCMS</span>
          <Link href="/affiliate">
            <span className="text-blue-500 hover:underline cursor-pointer">
              紹介パートナー募集中
            </span>
          </Link>
        </footer>
      </main>
    </div>
  );
}
