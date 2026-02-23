# Design Guidelines: 受注一元管理システム (Order Management System)

## Design Approach
**Design System: Modern Admin Dashboard Pattern** - Drawing from Linear's clean efficiency, Notion's data organization, and Material Design's information hierarchy. This is a utility-focused productivity tool requiring clarity, efficiency, and data density over visual flair.

## Core Design Principles
1. **Data-First Design**: Information hierarchy optimized for quick scanning and decision-making
2. **Efficient Workflows**: Minimize clicks between order viewing and shipment registration
3. **Japanese Typography Excellence**: Proper rendering and spacing for Japanese text
4. **Professional Restraint**: Clean, uncluttered interface that builds trust

---

## Typography

### Font Families
- **Primary (Japanese)**: 'Noto Sans JP', 'Hiragino Sans', 'Yu Gothic', sans-serif
- **Data/Numbers**: 'Inter', 'SF Mono', monospace (for tracking numbers, order IDs)

### Hierarchy
- **Page Titles**: text-2xl/text-3xl, font-semibold (受注一覧、注文詳細)
- **Section Headers**: text-xl, font-medium (配送情報、注文明細)
- **Data Labels**: text-sm, font-medium, uppercase tracking (ステータス、金額)
- **Body Text**: text-base (standard content)
- **Data Values**: text-base, font-medium (order amounts, customer names)
- **Metadata**: text-sm, text-gray-600 (timestamps, secondary info)
- **Table Headers**: text-xs, font-semibold, uppercase

---

## Layout System

### Spacing Primitives
Use Tailwind units: **2, 4, 6, 8, 12, 16** (p-2, gap-4, mb-6, py-8, space-y-12, p-16)
- Tight spacing: 2-4 (within components)
- Standard spacing: 6-8 (between sections)
- Large spacing: 12-16 (page sections, card padding)

### Container Structure
- **Dashboard Shell**: Full-height sidebar (w-64) + main content area
- **Content Max Width**: max-w-7xl for main content, max-w-4xl for forms
- **Card Padding**: p-6 standard, p-8 for important cards
- **Table Density**: py-3 px-4 for cells (comfortable scanning)

---

## Component Library

### Navigation
**Sidebar Navigation**:
- Fixed left sidebar with logo at top
- Icon + label navigation items
- Active state with subtle background
- Sections: ダッシュボード、受注一覧、出荷管理、EC接続設定、同期ログ

**Top Bar**:
- Store selector dropdown (Amazon JP / Amazon US / Shopify / すべて)
- Sync status indicator
- User profile menu

### Data Display

**Order List Table**:
- Sortable columns: 注文番号、EC、注文日時、顧客名、金額、ステータス
- Row hover state for selection
- Status badges with distinct visual states
- Action buttons (詳細を見る、出荷登録) right-aligned
- Pagination at bottom

**Order Detail Cards**:
- Large card layout with clear sections
- 注文情報 / 顧客情報 / 配送先 / 注文明細 / 支払情報
- Two-column grid for label-value pairs
- Line items as table within card

**Status Badges**:
- 未処理 (gray), 処理中 (blue), 出荷済み (green), キャンセル (red)
- Rounded-full, px-3 py-1, text-xs font-medium

### Forms

**Connection Setup Forms**:
- Step-by-step flow for OAuth (ステップ 1/3)
- Large, prominent "接続する" buttons
- Success/error feedback with icons
- Credentials display with copy buttons

**Shipment Registration**:
- Modal or slide-over panel
- Tracking number input (large, prominent)
- Carrier selection dropdown
- 配送業者 / 追跡番号 / 出荷日 fields
- "出荷を登録" primary button

### Feedback & Status

**Sync Logs Table**:
- Timestamp, API endpoint, status (成功/失敗), duration
- Expandable rows for error details
- Filter by date range and status

**Error States**:
- Toast notifications for API errors
- Inline error messages in Japanese
- Retry buttons where applicable

**Loading States**:
- Skeleton screens for tables
- Spinner for async operations
- Progress indicators for batch operations

### Overlays

**Modals**:
- Order detail quick view
- Shipment registration form
- Confirmation dialogs (出荷登録の確認)
- Max width: max-w-2xl, centered, with backdrop

**Dropdown Menus**:
- Store selector (multi-select with checkboxes)
- User menu
- Table action menus (more options)

---

## Animations
**Minimal & Purposeful Only**:
- Page transitions: Simple fade (150ms)
- Dropdown menus: Slide down (200ms)
- Toast notifications: Slide in from top
- NO scroll animations, NO parallax, NO decorative motion

---

## Images
**No hero images** - This is a dashboard application. Images only where functional:
- **EC Platform Logos**: Amazon, Shopify icons in connection setup (24x24px)
- **Empty States**: Simple illustration for "注文がありません" (max 200px)
- **No decorative imagery** - focus on data and functionality

---

## Japanese UX Considerations
- Proper line height for Japanese characters (leading-relaxed)
- Date format: YYYY年MM月DD日 HH:mm
- Currency: ¥123,456 (comma separators)
- Status text in Japanese katakana where appropriate
- Error messages in polite Japanese (です・ます調)
- Button labels: 登録する、キャンセル、確認する (action-oriented)

---

## Key Differentiators
- **Clean Data Tables**: Optimized for scanning hundreds of orders
- **Quick Actions**: One-click access to shipment registration from any order
- **Multi-Store Clarity**: Clear visual distinction between Amazon JP/US/Shopify orders
- **Professional Japanese UI**: Native-feeling interface for Japanese business users
- **Efficient Workflows**: Minimal steps from login to shipment completion