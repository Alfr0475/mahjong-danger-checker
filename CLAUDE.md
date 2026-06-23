# 麻雀危険度チェッカー

## このリポジトリの役割

対局中に手牌と捨て牌を入力するだけで、各牌の危険度を一目で確認できるモバイルファーストWebツール。
バックエンドなし・状態はセッション内のみの、電卓と同様のシンプルなSPA。

## 設計ドキュメント

`docs/` に設計フェーズの全仕様書が配置されている。
実装前に必ず `docs/` を読み、設計の意図を理解した上で作業すること。

| ドキュメント | 内容 |
|------------|------|
| [product-overview.md](docs/product-overview.md) | プロダクト概要・課題・ターゲット・ソリューション |
| [システム一覧.md](docs/システム一覧.md) | 6システムの全体像とデータフロー |
| [仕様書-ゲーム設定システム.md](docs/仕様書-ゲーム設定システム.md) | 三麻/四麻・喰いタン・あと付けの設定管理 |
| [仕様書-入力システム.md](docs/仕様書-入力システム.md) | 手牌・捨て牌・副露・リーチ・ドラ表示牌の入力 |
| [仕様書-リーチ安全度計算.md](docs/仕様書-リーチ安全度計算.md) | 現物・ノーチャンス・スジ・ワンチャンスの判定ロジック |
| [仕様書-手役推定システム.md](docs/仕様書-手役推定システム.md) | 18手役の検出・否定ロジック |
| [仕様書-総合危険度算出.md](docs/仕様書-総合危険度算出.md) | 複数リーチ相手を統合した最終危険度の算出 |
| [仕様書-表示システム.md](docs/仕様書-表示システム.md) | 危険度の色分け表示・手役推定パネルのUI仕様 |
| [仕様書-UIフロー.md](docs/仕様書-UIフロー.md) | 画面状態・状態遷移・タブ自動切り替えフロー |
| [仕様書-データ構造定義.md](docs/仕様書-データ構造定義.md) | 全型定義の一元管理（Tile・GameState・DangerResult等） |
| [仕様書-技術スタック.md](docs/仕様書-技術スタック.md) | 採用技術と選定理由 |
| [仕様書-レイアウト設計.md](docs/仕様書-レイアウト設計.md) | モバイルファーストのASCIIモックアップ |
| [仕様書-アーキテクチャ.md](docs/仕様書-アーキテクチャ.md) | コンポーネント構成・状態管理・データフロー |

## 技術スタック

| 種別 | 内容 |
|------|------|
| 言語 | TypeScript |
| フレームワーク | React |
| ビルドツール | Vite |
| スタイリング | Tailwind CSS |
| テスト | Vitest |
| ホスティング | Vercel（独自ドメインのサブパス） |
| バックエンド | なし |
| DB | なし |

## ディレクトリ構成

```
src/
├── types/
│   └── index.ts            # 全型定義（docs/仕様書-データ構造定義.md の実装）
├── logic/                  # 純粋関数のみ。React に依存しない
│   ├── tiles.ts            # 牌ユーティリティ（スジ計算・可視牌カウント等）
│   ├── safety.ts           # リーチ安全度計算
│   ├── danger.ts           # 総合危険度算出
│   └── estimation.ts       # 手役推定
├── state/
│   ├── reducer.ts          # AppState の reducer（全アクション定義）
│   └── actions.ts          # アクション型定義
├── components/
│   ├── Header.tsx
│   ├── TabBar.tsx
│   ├── TilePanel.tsx
│   ├── HandDangerArea.tsx
│   ├── OpponentArea.tsx
│   ├── EstimationPanel.tsx
│   └── overlays/
│       ├── TileDetailOverlay.tsx
│       ├── RiichiSelectOverlay.tsx
│       ├── MeldInputOverlay.tsx
│       ├── DoraSelectOverlay.tsx
│       └── ResetConfirmModal.tsx
└── App.tsx
tests/                      # Vitest のテストファイル
docs/                       # 設計ドキュメント一式
```

## よく使うコマンド

```bash
# 開発サーバー起動
npm run dev

# ビルド
npm run build

# テスト
npm run test

# Lint
npm run lint
```

## ブランチ運用

- `main`: リリース済みの安定版
- `develop`: 開発の統合ブランチ。作業ブランチはここから切る
- `feature/*`: 機能開発ブランチ

## コミット規約

- `feat:` 新機能
- `fix:` バグ修正
- `refactor:` リファクタリング
- `test:` テスト追加・修正
- `docs:` ドキュメント変更
- `chore:` ビルド・設定変更

## Claude 向け行動指針

- 実装判断に迷ったら `docs/` の仕様書を参照すること
- 仕様書に定義されていない動作を追加する場合は、先にユーザーに確認すること
- ロジック関数（`src/logic/`）は副作用なしの純粋関数として実装すること
- コンポーネントは表示のみに専念し、計算をコンポーネント内で行わないこと
- 状態変更はすべて `dispatch(action)` を経由すること（`useState` を直接使わない）
- オーバーレイは React Portal を使い `body` 直下にレンダリングすること
