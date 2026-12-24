package com.mobileapp.backend.paymentlink;

import java.util.List;
import java.util.UUID;

import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import com.mobileapp.backend.transfer.TransferService;
import com.mobileapp.backend.transfer.MemoRequest;
import com.mobileapp.backend.user.UserProfile;
import com.mobileapp.backend.user.UserService;

/**
 * 請求リンクの業務ロジック。
 *
 * だれに・いくらかは DB に保存し、URL にはリンクの番号だけを入れる（金額を書き換えられない）。
 * リンクを開いた人ならだれでも、1人1回だけ払える（割り勘用）。払うと普通の送金として記録される。
 * 作った人は自分のリンクを払えない。
 */
@Service
public class PaymentLinkService {

    private final PaymentLinkRepository links;
    private final UserService users;
    private final TransferService transfers;

    public PaymentLinkService(PaymentLinkRepository links, UserService users, TransferService transfers) {
        this.links = links;
        this.users = users;
        this.transfers = transfers;
    }

    /** 請求リンクを作り、その番号を返す。 */
    @Transactional
    public PaymentLinkCreated create(long requesterId, long amount, String memo) {
        return new PaymentLinkCreated(links.create(requesterId, amount, MemoRequest.normalize(memo)));
    }

    /** リンクの内容（だれから・いくら）と、自分が作ったか・もう払ったか。 */
    @Transactional(readOnly = true)
    public PaymentLinkResponse get(long viewerId, String id) {
        var link = links.find(parse(id)).orElseThrow(PaymentLinkService::notFound);
        UserProfile requester = users.getUser(link.requesterId());
        return new PaymentLinkResponse(requester.userCode(), requester.displayName(), link.amount(),
                link.requesterId() == viewerId, links.hasPaid(link.id(), viewerId), link.memo());
    }

    /**
     * リンクの金額を、作った人へ送金する。もう払っていれば何もしない（ボタン連打・再送でも1回だけ）。
     * 残高不足などは送金と同じエラー（422 など）になり、払っていないままになる。
     */
    @Transactional
    public void pay(long payerId, String id, String memo) {
        // リンクの行をロックしてから「もう払ったか」を確かめ、同時に2回払われるのを防ぐ
        var link = links.lock(parse(id)).orElseThrow(PaymentLinkService::notFound);
        if (link.requesterId() == payerId) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "自分が作った請求リンクは払えません");
        }
        if (links.hasPaid(link.id(), payerId)) {
            return;
        }
        String receiver = users.getUser(link.requesterId()).userCode();
        var result = transfers.transfer(payerId, receiver, link.amount(), UUID.randomUUID(), memo);
        links.savePayment(link.id(), payerId, result.transfer().getId());
    }

    /**
     * 自分が作ったリンクを、新しい順に最大 limit 件返す（払った人付き）。
     * 請求の「送った請求」の一覧から呼ぶ。
     */
    @Transactional(readOnly = true)
    public List<SentPaymentLink> sentLinks(long requesterId, int limit) {
        var payers = links.findSentPayers(requesterId, limit);
        return links.findSent(requesterId, limit).stream()
                .map(link -> new SentPaymentLink(link.id(), link.amount(), link.createdAt(), payers.stream()
                        .filter(p -> p.linkId() == link.id())
                        .map(p -> new SentPaymentLink.Payer(p.userCode(), p.displayName()))
                        .toList()))
                .toList();
    }

    /** URL のリンク番号を読む。数字でなければ、ないリンクと同じ 404 にする。 */
    private static long parse(String id) {
        try {
            return Long.parseLong(id);
        } catch (NumberFormatException e) {
            throw notFound();
        }
    }

    private static ResponseStatusException notFound() {
        return new ResponseStatusException(HttpStatus.NOT_FOUND, "請求リンクが見つかりません");
    }
}
