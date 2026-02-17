import { useState, useMemo, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { useAuth } from "@/hooks/use-auth";
import { useUserRole } from "@/hooks/use-user-role";
import {
  Activity,
  AlertTriangle,
  BookOpen,
  Brain,
  CheckCircle,
  ChevronDown,
  ChevronRight,
  ClipboardList,
  FileBarChart,
  FileDown,
  FileText,
  FlaskConical,
  HelpCircle,
  History,
  Info,
  Lightbulb,
  MessageSquareText,
  OctagonX,
  PackageSearch,
  Rocket,
  Search,
  Sparkles,
  Target,
  TrendingDown,
  TrendingUp,
  Users,
  X,
} from "lucide-react";

type Section = {
  id: string;
  title: string;
  icon: typeof Activity;
  badge?: string;
  content: {
    overview: string;
    steps?: string[];
    tips?: string[];
    warnings?: string[];
  };
};

type Category = {
  id: string;
  label: string;
  icon: typeof Activity;
  sections: Section[];
};

type FaqItem = {
  id: string;
  question: string;
  answer: string;
};

const sections: Section[] = [
  {
    id: "consulting-flow",
    title: "コンサルティング全体フロー",
    icon: Target,
    content: {
      overview: "EC判断OSを活用したコンサルティングの全体像です。データ接続→現状分析→課題発見→改善提案→実行→効果測定の6ステップで進めます。",
      steps: [
        "Step1: クライアントの現状ヒアリング — 取扱商品数、月商規模、利用ECモール数、現在の課題をヒアリングします",
        "Step2: ESCMSにクライアントのECプラットフォームを全て接続します。16プラットフォーム対応、接続は無料です",
        "Step3: 初回データ同期を実行し、注文・商品・顧客・在庫・出荷データを取り込みます",
        "Step4: EC判断OSの各エンジンを実行し、機会損失・キャッシュヘルス・撤退判断・トレンド・優先順位を算出します",
        "Step5: 分析結果をもとにクライアントへ改善提案書を作成します（PDFエクスポート活用）",
        "Step6: 提案を実行し、判断実行管理で効果測定を行います。精度スコアで提案の正確性を検証します",
      ],
      tips: [
        "初回ヒアリングでは『何に困っているか』より『何がわからないか』を聞くと本質的な課題が見えます",
        "データ接続後、最低2週間分のデータが蓄積されると分析精度が大幅に向上します",
        "月次レポート自動生成を有効にしておくと、定期コンサルの資料準備が不要になります",
      ],
    },
  },
  {
    id: "client-onboarding",
    title: "クライアント初期設定ガイド",
    icon: Users,
    content: {
      overview: "新規クライアントをESCMSに登録し、EC判断OSが利用可能な状態にするまでの手順です。",
      steps: [
        "クライアント用の組織（テナント）を作成します",
        "クライアントのアカウントを作成し、適切なロールを設定します（通常はmanager）",
        "クライアントの利用中ECプラットフォームを聞き取り、店舗接続を設定します",
        "全プラットフォームの接続テストを実施し、データ取得を確認します",
        "初回の全データ同期（注文・商品・顧客・在庫）を実行します",
        "商品マスタの原価情報を入力し、利益計算の精度を高めます",
        "SKUマッピングを設定し、プラットフォーム横断の商品紐付けを完了します",
        "プランをProに設定し、EC判断OS機能を有効化します",
      ],
      tips: [
        "原価情報が未設定でも売上の30%が推定利益として計算されますが、正確な原価入力で提案の説得力が大幅に向上します",
        "SKUマッピングが正しく設定されると、プラットフォーム横断の在庫分析・依存度分析の精度が高まります",
      ],
      warnings: [
        "クライアントのAPIキー・認証情報は厳重に管理してください。暗号化保存されますが、取り扱いには十分注意してください",
      ],
    },
  },
  {
    id: "opportunity-loss",
    title: "機会損失エンジン",
    icon: TrendingDown,
    badge: "Core",
    content: {
      overview: "在庫保持コスト、不採算SKU、広告費の無駄、依存リスクの4つの観点から機会損失を金額で可視化します。『今いくら損しているか』をクライアントに明示できる最も強力な提案ツールです。",
      steps: [
        "経営判断ダッシュボードを開き、「機会損失」セクションを確認します",
        "総機会損失額を確認し、4つの内訳（在庫保持・不採算SKU・広告無駄・依存リスク）を分析します",
        "在庫保持コスト: 長期滞留している在庫と保持日数を確認します。滞留在庫の処分や値下げを提案します",
        "不採算SKU: 売上があっても原価+広告費で赤字のSKUを特定します。価格改定や取り扱い中止を提案します",
        "広告無駄: 広告費に対して利益貢献が低いキャンペーンを特定します。広告費の再配分を提案します",
        "依存リスク: 特定モールへの売上集中度をHHIで評価し、リスク金額を算出します",
      ],
      tips: [
        "機会損失額は『放置した場合に失い続ける金額』として提案すると、クライアントの行動を促しやすい",
        "不採算SKUの撤退提案は慎重に。集客商品として機能している場合もあるため、単体利益だけで判断しない",
        "クライアントへの報告では、総額よりも個別の改善アクションと期待効果を具体的に示す方が効果的",
      ],
    },
  },
  {
    id: "cash-health",
    title: "キャッシュヘルススコア",
    icon: Activity,
    badge: "Core",
    content: {
      overview: "4つのサブスコアを加重平均し、キャッシュフローの健全性を100点満点でスコアリングします。",
      steps: [
        "経営判断ダッシュボードの「キャッシュヘルス」セクションを確認します",
        "総合スコア（100点満点）を確認し、70点以上なら良好、40-70点は改善余地あり、40点未満は要対策と判断します",
        "在庫DOIスコア（w=0.35）: 在庫が資金を拘束している日数（Days of Inventory）を評価。長いほどスコアが低下します",
        "広告負担スコア（w=0.25）: 広告費の粗利に対する負担率を評価します。負担率が高いほどスコアが低下します",
        "マージントレンドスコア（w=0.25）: 直近7日間と28日間の利益率の変化を評価します。利益率が悪化傾向だとスコアが低下します",
        "売上安定性スコア（w=0.15）: 日次売上の変動係数（CV）を評価します。売上が不安定なほどスコアが低下します",
        "詳細データ（在庫金額、月間売上、月間利益、月間広告費、キャッシュフロー見積）を確認します",
      ],
      tips: [
        "スコアが低いクライアントには、在庫回転率の改善が最も即効性のある提案になります",
        "季節商品を扱うクライアントはスコアが時期によって変動するため、月次推移で判断することが重要",
        "キャッシュヘルスの改善は利益改善より資金ショートリスクの回避として提案すると響きやすい",
      ],
    },
  },
  {
    id: "pullback-decision",
    title: "撤退判断エンジン",
    icon: OctagonX,
    badge: "Core",
    content: {
      overview: "SKU停止・不採算顧客対応・広告停止・モール依存脱却の4タイプの撤退判断を自動生成します。各判断には推奨度（Strong/Moderate/Watch）と信頼スコアが付与されます。",
      steps: [
        "経営判断ダッシュボードの「撤退判断」タブを確認します",
        "各撤退提案のアクションタイプと対象を確認します",
        "推奨度を確認: Strong（即実行推奨）、Moderate（検討推奨）、Watch（経過観察）",
        "信頼スコア（0-100%）を確認し、スコアが高いほどデータに裏付けられた判断です",
        "改善見込額を確認し、撤退による期待効果を定量化します",
        "「実行」ボタンで判断を記録し、効果測定期間を設定します",
        "効果測定期限後に精度スコアが算出され、提案の正確性を検証できます",
      ],
      tips: [
        "Strong推奨でも信頼スコアが50%未満の場合は、データ不足の可能性があるため追加調査を推奨",
        "撤退提案は感情的な反発を受けやすい。データに基づく客観的な説明を心がける",
        "フィードバックボタン（Good/Bad）でクライアントの反応を記録しておくと、提案精度の改善に役立つ",
      ],
      warnings: [
        "撤退判断の「実行」は記録のみで、実際の停止操作は行いません。実行はクライアント自身が判断します",
      ],
    },
  },
  {
    id: "trend-detection",
    title: "トレンド検知エンジン",
    icon: TrendingUp,
    badge: "Core",
    content: {
      overview: "利益率・在庫回転率・依存度HHIの3指標のトレンド（改善/安定/悪化/危機的）を自動検知します。変化の兆候を早期に捉え、先手を打つ提案ができます。",
      steps: [
        "経営判断ダッシュボードの「トレンド検知」タブを確認します",
        "各指標の現在値・前期値・変化率を確認します",
        "トレンド方向を確認: improving（改善中）、stable（安定）、declining（悪化中）、critical（危機的）",
        "critical / declining の指標を優先的にクライアントへ報告します",
        "改善中の指標は成功事例としてレポートに含め、クライアントのモチベーション維持に活用します",
      ],
      tips: [
        "トレンドは短期の変動に惑わされず、3ヶ月以上の推移で判断することを推奨",
        "改善中の指標でも変化率が鈍化している場合は、次の手を打つタイミング",
        "クライアントへの報告では、悪化指標だけでなく改善指標も必ずセットで伝える",
      ],
    },
  },
  {
    id: "priority-ranking",
    title: "優先順位ランキングエンジン",
    icon: Target,
    badge: "Core",
    content: {
      overview: "全ての課題・アクションをインパクト×緊急度×キャッシュ影響の3軸でスコアリングし、優先順位付けします。『何から手をつけるべきか』を明確にします。",
      steps: [
        "経営判断ダッシュボードの「優先順位」タブを確認します",
        "ランキング上位のアクションから順にクライアントに提案します",
        "各アクションのインパクトスコア・緊急度スコア・キャッシュ影響スコアの内訳を説明します",
        "改善見込額を定量的に示し、ROIの高いアクションから着手することを提案します",
        "全アクションを一度に提案せず、上位3〜5件に絞って提案する方が実行率が高まります",
      ],
      tips: [
        "クライアントのリソース（人員・予算・時間）を考慮し、実行可能なアクション数に絞る",
        "優先順位が低くても、クライアントが強い関心を持つ課題がある場合は柔軟に対応",
        "月次コンサルでは前回の優先アクションの進捗確認から始めると効果的",
      ],
    },
  },
  {
    id: "action-management",
    title: "判断実行管理",
    icon: ClipboardList,
    badge: "Core",
    content: {
      overview: "撤退判断で『実行』した各アクションの履歴・効果測定を一元管理します。提案の精度を数値で検証し、コンサルの付加価値を証明します。",
      steps: [
        "経営判断ダッシュボードの「アクション履歴」タブを確認します",
        "各アクションのステータス（pending/executed/measured/cancelled）を確認します",
        "実行済みアクションの効果測定期限を確認し、期限到来後に精度スコアを確認します",
        "精度スコアが高い（70%以上）提案は成功事例としてレポートに活用します",
        "精度スコアが低い提案は原因を分析し、次回の提案精度向上に役立てます",
      ],
      tips: [
        "精度スコアの蓄積は、コンサルタントの提案品質を客観的に示すエビデンスになります",
        "クライアントに精度スコアを公開し、データドリブンな改善サイクルを共有すると信頼性が向上",
        "cancelled状態のアクションも記録として残るため、なぜ中止したかのメモを残すことを推奨",
      ],
    },
  },
  {
    id: "ai-analysis-guide",
    title: "AI分析（GPT-4o）活用ガイド",
    icon: Brain,
    badge: "Pro",
    content: {
      overview: "OpenAI GPT-4oを活用して、売上トレンド・利益最適化・プラットフォーム戦略・商品推奨の4種類のAI分析を実行できます。コンサル提案の根拠として、AIの客観的な分析を活用します。",
      steps: [
        "「AI分析・予測」ページを開きます",
        "分析タイプを選択します: 総合分析 / 売上トレンド分析 / 利益最適化分析 / プラットフォーム戦略 / 商品戦略分析",
        "分析期間を設定します（日付範囲）",
        "必要に応じてカスタムプロンプトで追加の分析観点を指定します",
        "「分析実行」をクリックし、AIの分析結果を確認します",
        "分析結果をコピーして提案書に引用します",
      ],
      tips: [
        "総合分析は初回提案の全体像把握に最適。個別テーマは深掘り分析に使い分ける",
        "カスタムプロンプトで『このクライアントの業種は○○で、主力商品は○○』と指定すると、より的確な分析が得られる",
        "AI分析は定量データに基づくため、クライアントへの説明時に『AIが判断した』ではなく『データ分析の結果』と表現する方が信頼される",
      ],
      warnings: [
        "AI分析にはOpenAI APIキーが必要です。事前に設定されていることを確認してください",
      ],
    },
  },
  {
    id: "inventory-opt-guide",
    title: "在庫最適化（ABC分析）活用ガイド",
    icon: PackageSearch,
    badge: "Pro",
    content: {
      overview: "ABC分析で商品をランク分けし、発注点計算で適切な発注タイミングと数量を算出します。在庫過多・欠品リスクを数値で可視化し、具体的な改善アクションを提案します。",
      steps: [
        "「在庫最適化」ページを開きます",
        "ABC分析タブで商品のA/B/Cランクを確認します（A: 売上上位70% / B: 次の20% / C: 残り10%）",
        "Aランク商品: 欠品させない在庫管理を徹底。発注頻度を高め、安全在庫を多めに確保",
        "Bランク商品: 標準的な発注サイクルで管理。需要変動に注意",
        "Cランク商品: 在庫削減の候補。取り扱い中止や値下げ処分を検討",
        "発注点計算タブで各商品の適正発注点・安全在庫・推奨発注量を確認します",
        "在庫切れまでの日数が短い商品（要発注フラグ）を優先的に対応します",
      ],
      tips: [
        "ABC分析の結果をクライアントに見せると、感覚的に『売れ筋』と思っていた商品と実データのギャップが発見できる",
        "Cランクの在庫処分はキャッシュヘルスの改善に直結するため、キャッシュヘルススコアとセットで提案すると効果的",
        "季節商品は時期によってランクが変動するため、四半期ごとの再分析を推奨",
      ],
    },
  },
  {
    id: "simulation-guide",
    title: "シミュレーション活用ガイド",
    icon: FlaskConical,
    badge: "Pro",
    content: {
      overview: "SKU削減率・広告削減率・値上げ率の3つを入力すると、90日後のキャッシュフロー差分（ΔCF）・粗利差分（Δ粗利）・キャッシュ健全度スコア差分（ΔScore）・推奨度（Strong / Moderate / Watch）の4項目を算出します。決定論モデルによる高速計算で、会議中にリアルタイムで複数シナリオを比較できます。",
      steps: [
        "経営判断ダッシュボードの「シミュレーション」タブを開きます",
        "3つの入力値を設定します（各0〜50%程度を想定）: SKU削減率 / 広告削減率 / 値上げ率",
        "「実行」ボタンをクリックし、90日シナリオを計算します",
        "4つの出力を確認します: ΔCF（キャッシュフロー差分）/ Δ粗利 / ΔScore（健全度差分）/ 推奨度",
        "推奨度がStrongのシナリオを優先的にクライアントへ提案します",
        "複数のシナリオを保存し、現状との比較表を会議用PDFに含めます",
      ],
      tips: [
        "シミュレーション結果は90日後の推計。長期的な効果は別途定性的に説明を加える",
        "ΔCF・Δ粗利の差分が小さい場合は、実行のリスクが低い（やって損しない）提案として活用できる",
        "複数のシナリオを比較し、最もROIの高い組み合わせを推奨するとよい",
      ],
    },
  },
  {
    id: "explanation-guide",
    title: "説明可能AI（Explainable AI）活用ガイド",
    icon: MessageSquareText,
    badge: "Pro",
    content: {
      overview: "EC判断OSの全分析結果について、要因別の判断根拠を日本語で自動生成します。『なぜこの判断になったか』をクライアントに論理的に説明するための強力なツールです。",
      steps: [
        "経営判断ダッシュボードの「判断根拠」ボタンをクリックします",
        "各エンジンの判断根拠が要因別に表示されます",
        "各要因のimpact（positive/negative/neutral）を確認します",
        "negativeな要因を中心にクライアントへ説明し、改善ポイントを明示します",
        "推奨アクション（recommendation）をそのまま提案に活用できます",
      ],
      tips: [
        "クライアントへの説明時は、要因を3つ程度に絞って説明すると理解されやすい",
        "positive要因も伝えることで、クライアントの既存の取り組みを肯定し信頼関係を構築できる",
        "判断根拠の表現はそのままレポートに引用可能。ただし文脈に合わせて補足説明を加えると良い",
      ],
      warnings: [
        "※ 本機能はβ版です。正式リリース時に仕様が変更される場合があります。",
      ],
    },
  },
  {
    id: "meeting-pdf",
    title: "ミーティングPDFエクスポート",
    icon: FileDown,
    badge: "Pro",
    content: {
      overview: "経営判断ダッシュボードの分析結果をPDFとしてエクスポートできます。クライアントとの定例ミーティング資料として、そのまま印刷・共有可能な形式で出力します。",
      steps: [
        "経営判断ダッシュボードの右上にある「PDFエクスポート」ボタンをクリックします",
        "html2canvas + jsPDFにより画面の分析結果がPDF化されます",
        "出力されたPDFにはタイムスタンプと組織名が含まれます",
        "PDFをクライアントにメール共有、または印刷してミーティング資料として使用します",
      ],
      tips: [
        "PDFエクスポート前に、最新のデータで各エンジンを再実行しておくことを推奨",
        "ダークモードよりライトモードの方が印刷に適したPDFが出力されます",
        "定例ミーティングでは前月のPDFと今月のPDFを並べて、改善推移を視覚的に示すと効果的",
      ],
    },
  },
  {
    id: "monthly-report",
    title: "月次自動レポート活用",
    icon: FileBarChart,
    badge: "Pro",
    content: {
      overview: "月次で自動生成されるレポートを活用して、定期コンサルの効率を大幅に向上させます。売上推移・プラットフォーム別実績・前月比較が自動でまとまります。",
      steps: [
        "「月次レポート」ページを開きます",
        "自動生成されたレポートの一覧から対象月を選択します",
        "レポート内容: 月間売上・注文数・平均単価・プラットフォーム別実績・前月比較",
        "レポートをクライアント向けにカスタマイズする場合は、データをCSVエクスポートして加工します",
        "レポート生成が未実行の場合は「レポート生成」ボタンで手動生成できます",
      ],
      tips: [
        "月次レポートは毎月1日に自動生成されます。手動生成も随時可能です",
        "3ヶ月以上のレポートを蓄積すると、季節性の傾向が見えてきます",
        "クライアントごとにレポートの注目ポイントをメモしておくと、次回ミーティングの準備が効率的",
      ],
    },
  },
  {
    id: "first-meeting",
    title: "初回ミーティングの進め方",
    icon: Users,
    content: {
      overview: "EC判断OSを使った初回コンサルティングミーティングの標準的な進行フローです。60分間の構成例を示します。",
      steps: [
        "【0-10分】アイスブレイクとヒアリング: 現状の課題感、月商規模、利用モール数を確認",
        "【10-20分】データ概要の共有: ダッシュボードを見せながら、ESCMSが取り込んだデータの全体像を説明",
        "【20-35分】機会損失の提示: 機会損失エンジンの結果を見せ、『今いくら損しているか』を定量的に提示。最もインパクトの大きい要因を3つに絞って説明",
        "【35-45分】改善提案: 優先順位ランキングに基づき、上位3つのアクションを具体的に提案。シミュレーション結果で期待効果を示す",
        "【45-55分】アクションプランの合意: 実行するアクションとスケジュールを合意。判断実行管理に記録",
        "【55-60分】次回ミーティングの設定: 効果測定のタイミングに合わせて次回日程を調整",
      ],
      tips: [
        "初回は情報量を抑え、最もインパクトの大きい課題に絞る。全てを一度に見せると圧倒してしまう",
        "データを見せる前に『何が見えると嬉しいですか？』と聞くと、クライアントの関心事を把握できる",
        "提案は『やるべき理由』だけでなく『やらない場合のリスク』もセットで伝えると行動を促しやすい",
      ],
    },
  },
  {
    id: "regular-meeting",
    title: "定例ミーティングの進め方",
    icon: History,
    content: {
      overview: "月次定例コンサルティングの標準的な進行フローです。前回の振り返りと新たな分析結果をもとに、継続的な改善を推進します。",
      steps: [
        "【準備】ミーティング前にEC判断OSの全エンジンを再実行し、最新のデータで分析結果を更新",
        "【準備】月次レポートとPDFエクスポートを用意",
        "【0-10分】前回アクションの振り返り: 判断実行管理から実行済みアクションの効果を確認",
        "【10-25分】最新分析結果の共有: トレンド検知で改善/悪化の指標を報告。キャッシュヘルススコアの推移を確認",
        "【25-40分】新たな課題と提案: 優先順位ランキングの上位から新たなアクションを提案",
        "【40-50分】次期アクションプランの決定: 実行するアクションを合意し、判断実行管理に登録",
        "【50-60分】次回日程と宿題の確認",
      ],
      tips: [
        "前回提案の精度スコアが高い場合は積極的にアピールし、コンサルの価値を実感してもらう",
        "悪い結果も隠さず報告する。誠実な報告が長期的な信頼関係を築く",
        "クライアントの理解度に合わせて、徐々にEC判断OSの画面を直接見せる頻度を増やし、自走を促す",
      ],
    },
  },
  {
    id: "proposal-tips",
    title: "提案書作成のポイント",
    icon: FileText,
    content: {
      overview: "EC判断OSのデータを活用した、説得力のある提案書の構成と作成テクニックです。",
      steps: [
        "提案書の基本構成: エグゼクティブサマリー → 現状分析 → 課題 → 改善提案 → 期待効果 → スケジュール",
        "エグゼクティブサマリー: 機会損失総額とキャッシュヘルススコアを冒頭に提示し、インパクトで引きつける",
        "現状分析: AI分析の結果を引用し、データに基づく客観的な現状を記述",
        "課題: 撤退判断とトレンド検知の結果から、優先度の高い課題を3〜5個に絞る",
        "改善提案: シミュレーションのΔCF・Δ粗利・推奨度を添えて、各アクションの期待効果を定量化",
        "スケジュール: 優先順位ランキングに基づき、実行順序とマイルストーンを設定",
      ],
      tips: [
        "数値は丸めて分かりやすく。¥1,234,567より『約120万円』の方が記憶に残る",
        "グラフや図表はEC判断OSのスクリーンショットをそのまま使うと準備時間を短縮できる",
        "提案の結論は最初に書く。忙しい経営者は最初のページしか読まないことも多い",
      ],
    },
  },
];

const categories: Category[] = [
  {
    id: "consulting-basics",
    label: "コンサルティング基本フロー",
    icon: Rocket,
    sections: sections.filter((s) =>
      ["consulting-flow", "client-onboarding"].includes(s.id)
    ),
  },
  {
    id: "core-engines",
    label: "6コアエンジン活用ガイド",
    icon: Brain,
    sections: sections.filter((s) =>
      [
        "opportunity-loss",
        "cash-health",
        "pullback-decision",
        "trend-detection",
        "priority-ranking",
        "action-management",
      ].includes(s.id)
    ),
  },
  {
    id: "advanced-tools",
    label: "高度分析ツール",
    icon: Sparkles,
    sections: sections.filter((s) =>
      [
        "ai-analysis-guide",
        "inventory-opt-guide",
        "simulation-guide",
        "explanation-guide",
      ].includes(s.id)
    ),
  },
  {
    id: "reports",
    label: "レポート・提案書作成",
    icon: FileBarChart,
    sections: sections.filter((s) =>
      ["meeting-pdf", "monthly-report"].includes(s.id)
    ),
  },
  {
    id: "consulting-practice",
    label: "コンサル実践テクニック",
    icon: Lightbulb,
    sections: sections.filter((s) =>
      ["first-meeting", "regular-meeting", "proposal-tips"].includes(s.id)
    ),
  },
];

const faqItems: FaqItem[] = [
  {
    id: "os-faq-1",
    question: "EC判断OSの分析精度を上げるにはどうすればよいですか？",
    answer: "3つのポイントがあります。(1) 原価情報を正確に入力する、(2) SKUマッピングを完了させる、(3) 最低2週間以上のデータを蓄積させる。特に原価情報は利益計算の基礎となるため、最優先で入力してください。",
  },
  {
    id: "os-faq-2",
    question: "クライアントにEC判断OSの画面を直接見せてもよいですか？",
    answer: "コンサルタントの判断次第です。データリテラシーが高いクライアントには画面を共有し、自走を促す方が長期的な満足度が高まります。そうでない場合は、PDFレポートや提案書にまとめて提供する方が効果的です。",
  },
  {
    id: "os-faq-3",
    question: "シミュレーション結果と実際の効果が大きく異なる場合はどうしますか？",
    answer: "判断実行管理の精度スコアで乖離を確認し、原因を分析します。主な原因としては (1) 市場環境の変化、(2) 分析期間のデータ不足、(3) 前提条件の変化が考えられます。クライアントには誠実に報告し、分析の改善点として次回に活かします。",
  },
  {
    id: "os-faq-4",
    question: "無料プランのクライアントにEC判断OSを紹介してもよいですか？",
    answer: "はい、積極的に紹介してください。Growth Alertプレビュー機能（無料）により、ダッシュボード上に推定機会損失額と改善ポイント数が自動表示されます。直近30日間の売上データから算出され、Free/Standardプランの組織管理者に表示されます（Proプランでは非表示）。カードには「詳細を見る」と「Proで分析する」の2つのボタンがあり、EC判断OSページへ遷移できます。推定機会損失額を見せて改善可能性を提示し、Proプランへのアップグレードとコンサルティング契約の提案につなげてください。",
  },
  {
    id: "os-faq-5",
    question: "複数のクライアントのデータを効率的に管理するにはどうしますか？",
    answer: "ESCMSのマルチテナント機能を活用します。クライアントごとに組織（テナント）を作成し、データを完全に分離します。コンサルタントには担当組織の「組織管理者（admin）」ロールを付与するのが推奨です。複数クライアントを担当する場合は、各組織ごとにアカウントを作成するか、システム管理者に権限付与を依頼してください。",
  },
  {
    id: "os-faq-6",
    question: "コンサルティング契約の終了時にクライアントのデータはどうなりますか？",
    answer: "データはクライアントの組織に紐付いているため、コンサルタントのアクセス権限を解除するだけで安全に分離できます。ESCMSの無料機能はクライアントが引き続き利用できます。",
  },
];

function getBadge(badge: string) {
  if (badge === "Core") {
    return (
      <Badge variant="outline" className="border-amber-500 text-amber-600 dark:text-amber-400">
        Core
      </Badge>
    );
  }
  if (badge === "Pro") {
    return (
      <Badge variant="outline" className="border-purple-500 text-purple-600 dark:text-purple-400">
        Pro
      </Badge>
    );
  }
  return <Badge variant="secondary">{badge}</Badge>;
}

export default function OsManualPage() {
  const { isLoading: authLoading, isAuthenticated } = useAuth();
  const { isOrgAdmin, isLoading: roleLoading } = useUserRole();

  const [expandedSection, setExpandedSection] = useState<string | null>(null);
  const [expandedFaq, setExpandedFaq] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState("");
  const [activeCategory, setActiveCategory] = useState<string | null>(null);

  useEffect(() => {
    const hash = window.location.hash.replace("#", "");
    if (hash) {
      const sectionExists = sections.some((s) => s.id === hash);
      if (sectionExists) {
        setExpandedSection(hash);
        setTimeout(() => {
          document.getElementById(`section-${hash}`)?.scrollIntoView({ behavior: "smooth", block: "start" });
        }, 300);
      }
    }
  }, []);

  const filteredCategories = useMemo(() => {
    if (!searchQuery.trim()) {
      if (activeCategory) {
        return categories.filter((c) => c.id === activeCategory);
      }
      return categories;
    }
    const query = searchQuery.toLowerCase();
    return categories
      .map((cat) => ({
        ...cat,
        sections: cat.sections.filter((section) => {
          const searchableText = [
            section.title,
            section.content.overview,
            ...(section.content.steps || []),
            ...(section.content.tips || []),
            ...(section.content.warnings || []),
          ]
            .join(" ")
            .toLowerCase();
          return searchableText.includes(query);
        }),
      }))
      .filter((cat) => cat.sections.length > 0);
  }, [searchQuery, activeCategory]);

  const filteredFaqs = useMemo(() => {
    if (!searchQuery.trim()) return faqItems;
    const query = searchQuery.toLowerCase();
    return faqItems.filter(
      (faq) =>
        faq.question.toLowerCase().includes(query) ||
        faq.answer.toLowerCase().includes(query)
    );
  }, [searchQuery]);

  const totalResults = useMemo(() => {
    const sectionCount = filteredCategories.reduce(
      (sum, cat) => sum + cat.sections.length,
      0
    );
    return sectionCount + filteredFaqs.length;
  }, [filteredCategories, filteredFaqs]);

  const toggleSection = (id: string) => {
    setExpandedSection((prev) => (prev === id ? null : id));
  };

  const scrollToSection = (sectionId: string) => {
    setSearchQuery("");
    setActiveCategory(null);
    setExpandedSection(sectionId);
    setTimeout(() => {
      document.getElementById(`section-${sectionId}`)?.scrollIntoView({ behavior: "smooth", block: "start" });
    }, 100);
  };

  if (authLoading || roleLoading) {
    return (
      <div className="p-6 space-y-6">
        <Skeleton className="h-8 w-64" />
        <Skeleton className="h-4 w-96" />
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {[1, 2, 3, 4].map((i) => (
            <Skeleton key={i} className="h-32" />
          ))}
        </div>
      </div>
    );
  }

  if (!isAuthenticated) {
    return (
      <div className="flex flex-col items-center justify-center h-64 gap-4" data-testid="os-manual-login-required">
        <Activity className="h-12 w-12 text-muted-foreground" />
        <p className="text-lg font-medium text-muted-foreground">ログインが必要です</p>
        <p className="text-sm text-muted-foreground">このページにアクセスするにはログインしてください</p>
      </div>
    );
  }

  if (!isOrgAdmin) {
    return (
      <div className="flex flex-col items-center justify-center h-64 gap-4" data-testid="os-manual-access-denied">
        <Activity className="h-12 w-12 text-muted-foreground" />
        <p className="text-lg font-medium text-muted-foreground">アクセス権限がありません</p>
        <p className="text-sm text-muted-foreground">このページは管理者のみアクセスできます</p>
      </div>
    );
  }

  return (
    <div className="p-6 space-y-6">
      <section className="py-8 md:py-10 bg-amber-500/5 rounded-md border">
        <div className="px-6">
          <div className="max-w-3xl mx-auto text-center">
            <Activity className="h-12 w-12 text-amber-600 dark:text-amber-400 mx-auto mb-4" />
            <h1 className="text-3xl md:text-4xl font-bold mb-4" data-testid="text-os-manual-title">
              EC判断OS コンサルティングマニュアル
            </h1>
            <p className="text-muted-foreground leading-relaxed mb-6">
              コンサルタント向け内部資料 — クライアントへの提案・分析手順を体系化しています
            </p>
            <div className="max-w-md mx-auto relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input
                placeholder="マニュアルを検索..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="pl-10 pr-10"
                data-testid="input-os-manual-search"
              />
              {searchQuery && (
                <button
                  onClick={() => setSearchQuery("")}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
                  data-testid="button-os-manual-clear-search"
                >
                  <X className="h-4 w-4" />
                </button>
              )}
            </div>
            {searchQuery && (
              <p className="text-sm text-muted-foreground mt-3" data-testid="text-os-manual-search-results-count">
                {totalResults}件の結果が見つかりました
              </p>
            )}
          </div>
        </div>
      </section>

      <div className="max-w-5xl mx-auto grid md:grid-cols-[260px_1fr] gap-8">
        <nav className="hidden md:block sticky top-24 self-start max-h-[calc(100vh-8rem)] overflow-y-auto">
          {categories.map((cat) => (
            <div key={cat.id} className="mb-3">
              <button
                onClick={() =>
                  setActiveCategory((prev) =>
                    prev === cat.id ? null : cat.id
                  )
                }
                className={`w-full text-left px-3 py-1.5 rounded-md text-xs font-semibold uppercase tracking-wide flex items-center gap-2 hover-elevate ${
                  activeCategory === cat.id
                    ? "text-amber-600 dark:text-amber-400"
                    : "text-muted-foreground"
                }`}
                data-testid={`nav-os-category-${cat.id}`}
              >
                <cat.icon className="h-3.5 w-3.5 shrink-0" />
                <span className="truncate">{cat.label}</span>
                <ChevronDown
                  className={`h-3 w-3 shrink-0 ml-auto transition-transform ${
                    activeCategory === cat.id ? "" : "-rotate-90"
                  }`}
                />
              </button>
              {(activeCategory === cat.id || !activeCategory) && (
                <ul className="mt-1 space-y-0.5 ml-2">
                  {cat.sections.map((section) => (
                    <li key={section.id}>
                      <button
                        onClick={() => scrollToSection(section.id)}
                        className={`w-full text-left px-3 py-1.5 rounded-md text-sm flex items-center gap-2 hover-elevate ${
                          expandedSection === section.id
                            ? "bg-amber-500/10 text-amber-600 dark:text-amber-400 font-medium"
                            : "text-muted-foreground"
                        }`}
                        data-testid={`nav-os-manual-${section.id}`}
                      >
                        <section.icon className="h-3.5 w-3.5 shrink-0" />
                        <span className="truncate">{section.title}</span>
                      </button>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          ))}

          <div className="border-t my-2" />
          <button
            onClick={() => {
              setActiveCategory(null);
              setExpandedSection(null);
              setTimeout(() => {
                document
                  .getElementById("os-faq-section")
                  ?.scrollIntoView({ behavior: "smooth", block: "start" });
              }, 100);
            }}
            className="w-full text-left px-3 py-2 rounded-md text-sm flex items-center gap-2 font-medium text-muted-foreground hover-elevate"
            data-testid="nav-os-manual-faq"
          >
            <HelpCircle className="h-4 w-4 shrink-0" />
            よくある質問
          </button>
        </nav>

        <div className="space-y-8">
          {filteredCategories.map((cat) => (
            <div key={cat.id}>
              {!searchQuery && (
                <div className="flex items-center gap-2 mb-4">
                  <cat.icon className="h-5 w-5 text-amber-600 dark:text-amber-400" />
                  <h2
                    className="text-lg font-semibold"
                    data-testid={`text-os-category-${cat.id}`}
                  >
                    {cat.label}
                  </h2>
                  <Badge variant="outline" className="text-xs">
                    {cat.sections.length}
                  </Badge>
                </div>
              )}
              <div className="space-y-4">
                {cat.sections.map((section) => {
                  const isExpanded = expandedSection === section.id;
                  return (
                    <Card
                      key={section.id}
                      id={`section-${section.id}`}
                      data-testid={`card-os-manual-${section.id}`}
                    >
                      <button
                        onClick={() => toggleSection(section.id)}
                        className="w-full text-left"
                        data-testid={`button-os-toggle-${section.id}`}
                      >
                        <CardHeader className="flex flex-row items-center justify-between gap-2 cursor-pointer">
                          <div className="flex items-center gap-3 flex-wrap">
                            <div className="flex items-center justify-center w-9 h-9 rounded-md bg-amber-500/10 shrink-0">
                              <section.icon className="h-5 w-5 text-amber-600 dark:text-amber-400" />
                            </div>
                            <div>
                              <CardTitle className="text-base">
                                {section.title}
                              </CardTitle>
                            </div>
                            {section.badge && getBadge(section.badge)}
                          </div>
                          {isExpanded ? (
                            <ChevronDown className="h-5 w-5 text-muted-foreground shrink-0" />
                          ) : (
                            <ChevronRight className="h-5 w-5 text-muted-foreground shrink-0" />
                          )}
                        </CardHeader>
                      </button>

                      {isExpanded && (
                        <CardContent className="pt-0 space-y-6">
                          <p
                            className="text-sm text-muted-foreground leading-relaxed"
                            data-testid={`text-os-manual-overview-${section.id}`}
                          >
                            {section.content.overview}
                          </p>

                          {section.content.steps &&
                            section.content.steps.length > 0 && (
                              <div>
                                <h4 className="text-sm font-semibold mb-3 flex items-center gap-2">
                                  <ClipboardList className="h-4 w-4 text-amber-600 dark:text-amber-400" />
                                  操作手順
                                </h4>
                                <ol className="space-y-2">
                                  {section.content.steps.map((step, i) => (
                                    <li
                                      key={i}
                                      className="flex items-start gap-3 text-sm"
                                    >
                                      <span className="flex items-center justify-center w-6 h-6 rounded-md bg-amber-500/10 text-amber-600 dark:text-amber-400 text-xs font-bold shrink-0 mt-0.5">
                                        {i + 1}
                                      </span>
                                      <span
                                        className="leading-relaxed"
                                        data-testid={`text-os-step-${section.id}-${i}`}
                                      >
                                        {step}
                                      </span>
                                    </li>
                                  ))}
                                </ol>
                              </div>
                            )}

                          {section.content.tips &&
                            section.content.tips.length > 0 && (
                              <div className="bg-muted/50 rounded-md p-4">
                                <h4 className="text-sm font-semibold mb-2 flex items-center gap-2">
                                  <Info className="h-4 w-4 text-amber-600 dark:text-amber-400" />
                                  ヒント
                                </h4>
                                <ul className="space-y-1.5">
                                  {section.content.tips.map((tip, i) => (
                                    <li
                                      key={i}
                                      className="flex items-start gap-2 text-sm text-muted-foreground"
                                    >
                                      <CheckCircle className="h-3.5 w-3.5 shrink-0 mt-0.5 text-amber-600 dark:text-amber-400" />
                                      <span>{tip}</span>
                                    </li>
                                  ))}
                                </ul>
                              </div>
                            )}

                          {section.content.warnings &&
                            section.content.warnings.length > 0 && (
                              <div className="bg-destructive/5 rounded-md p-4">
                                <h4 className="text-sm font-semibold mb-2 flex items-center gap-2">
                                  <AlertTriangle className="h-4 w-4 text-destructive" />
                                  注意事項
                                </h4>
                                <ul className="space-y-1.5">
                                  {section.content.warnings.map(
                                    (warning, i) => (
                                      <li
                                        key={i}
                                        className="flex items-start gap-2 text-sm text-muted-foreground"
                                      >
                                        <AlertTriangle className="h-3.5 w-3.5 shrink-0 mt-0.5 text-destructive" />
                                        <span>{warning}</span>
                                      </li>
                                    )
                                  )}
                                </ul>
                              </div>
                            )}
                        </CardContent>
                      )}
                    </Card>
                  );
                })}
              </div>
            </div>
          ))}

          {(!searchQuery || filteredFaqs.length > 0) && (
            <div id="os-faq-section">
              <div className="flex items-center gap-2 mb-4">
                <HelpCircle className="h-5 w-5 text-amber-600 dark:text-amber-400" />
                <h2
                  className="text-lg font-semibold"
                  data-testid="text-os-faq-title"
                >
                  よくある質問（FAQ）
                </h2>
                <Badge variant="outline" className="text-xs">
                  {filteredFaqs.length}
                </Badge>
              </div>
              <div className="space-y-3">
                {filteredFaqs.map((faq) => {
                  const isOpen = expandedFaq === faq.id;
                  return (
                    <Card key={faq.id} data-testid={`card-os-faq-${faq.id}`}>
                      <button
                        onClick={() =>
                          setExpandedFaq((prev) =>
                            prev === faq.id ? null : faq.id
                          )
                        }
                        className="w-full text-left"
                        data-testid={`button-os-toggle-faq-${faq.id}`}
                      >
                        <CardHeader className="flex flex-row items-center justify-between gap-2 cursor-pointer py-4">
                          <div className="flex items-center gap-3">
                            <HelpCircle className="h-4 w-4 text-amber-600 dark:text-amber-400 shrink-0" />
                            <span className="text-sm font-medium">
                              {faq.question}
                            </span>
                          </div>
                          {isOpen ? (
                            <ChevronDown className="h-4 w-4 text-muted-foreground shrink-0" />
                          ) : (
                            <ChevronRight className="h-4 w-4 text-muted-foreground shrink-0" />
                          )}
                        </CardHeader>
                      </button>
                      {isOpen && (
                        <CardContent className="pt-0 pb-4">
                          <p
                            className="text-sm text-muted-foreground leading-relaxed"
                            data-testid={`text-os-faq-answer-${faq.id}`}
                          >
                            {faq.answer}
                          </p>
                        </CardContent>
                      )}
                    </Card>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
