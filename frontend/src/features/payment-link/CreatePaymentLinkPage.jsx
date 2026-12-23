import PageHeader from '../../components/PageHeader.jsx'
import PaymentLinkCreator from './PaymentLinkCreator.jsx'

export default function CreatePaymentLinkPage() {
  return (
    <section className="page">
      <PageHeader title="リンクで請求" backTo="/payment/method" backLabel="請求方法の選択に戻る" />
      <PaymentLinkCreator />
    </section>
  )
}
