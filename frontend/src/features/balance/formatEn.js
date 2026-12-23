// 担当: 山崎（残高機能） 仕様: docs/balance.md

/** 金額を「12,345円」の形にする（残高・チャージ・使いすぎの表示で使う） */
export function formatEn(amount) {
  return `${Number(amount).toLocaleString('ja-JP')}円`
}
