import HelpMark from '../../components/HelpMark.jsx'
import PageHeader from '../../components/PageHeader.jsx'
import PaymentLinkCreator from './PaymentLinkCreator.jsx'

export default function CreatePaymentLinkPage() {
  return (
    <section className="page">
      <PageHeader title="リンクで請求" backTo="/payment/method" backLabel="請求方法の選択に戻る">
        <HelpMark topic="請求リンク">
          <ul>
            <li>相手のIDがわからなくても、リンクを送るだけで請求できます。</li>
            <li>アプリを使っていない人は、登録してから払えます。</li>
            <li>割り勘のときは、グループにそのまま送れます。</li>
          </ul>
        </HelpMark>
      </PageHeader>
      <PaymentLinkCreator />
    </section>
  )
}
