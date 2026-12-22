// 担当: 加茂（請求リンク） 仕様: docs/payment-link.md
// 請求リンクは「だれに・いくら払うか」を URL に入れる（例：/pay?to=alice&amount=1500）。DB には保存しない
import { MAX_TRANSFER_AMOUNT } from '../transfer/transferApi.js'

/** 相手に送る URL。to は請求する人（自分）のユーザーID、amount は1人あたりの金額 */
export function paymentLinkUrl(to, amount) {
  const params = new URLSearchParams({ to, amount: String(amount) })
  return `${window.location.origin}/pay?${params}`
}

/** URL から「だれに・いくら」を読む。形が正しくなければ null（金額は1円〜上限の整数だけ） */
export function readPaymentLink(searchParams) {
  const to = searchParams.get('to')?.trim()
  const text = searchParams.get('amount') ?? ''
  const amount = Number(text)
  if (!to || !/^\d+$/.test(text) || amount < 1 || amount > MAX_TRANSFER_AMOUNT) return null
  return { to, amount }
}
