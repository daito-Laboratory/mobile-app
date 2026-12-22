package com.mobileapp.backend.payment;

import java.security.SecureRandom;
import java.util.Base64;
import java.util.UUID;

import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import com.mobileapp.backend.payment.PaymentLinkRepository.PaymentLink;
import com.mobileapp.backend.transfer.TransferService;
import com.mobileapp.backend.user.UserProfile;
import com.mobileapp.backend.user.UserService;

/** 請求リンクの業務ロジック。仕様は docs/payment-link.md を参照。 */
@Service
public class PaymentLinkService {

    private static final int TOKEN_BYTES = 16;

    private final SecureRandom random = new SecureRandom();
    private final PaymentLinkRepository links;
    private final UserService users;
    private final TransferService transfers;

    public PaymentLinkService(PaymentLinkRepository links, UserService users, TransferService transfers) {
        this.links = links;
        this.users = users;
        this.transfers = transfers;
    }

    /** リンクを作る。同じ requestId の再送なら、1回目に作ったリンクを返す。 */
    @Transactional
    public PaymentLinkResponse create(long requester, PaymentLinkRequest request) {
        links.create(newToken(), requester, request.amount().longValueExact(), request.requestId());
        PaymentLink link = links.findByRequestId(requester, request.requestId()).orElseThrow();
        return toResponse(link, requester);
    }

    @Transactional(readOnly = true)
    public PaymentLinkResponse get(long viewer, String token) {
        return toResponse(find(token), viewer);
    }

    /** 支払う。最初に支払った1人だけが送金でき、その人の再送では二重に送金しない。 */
    @Transactional
    public void pay(long payer, String token) {
        // 先にロックし、待っている間にほかの人が支払った場合も最新の状態を読む
        links.lock(token);
        PaymentLink link = find(token);
        if (link.requester() == payer) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "自分の請求は支払えません");
        }
        if (link.payer() != null) {
            if (link.payer() == payer) return;
            throw new ResponseStatusException(HttpStatus.CONFLICT, "この請求は、ほかの人が支払い済みです");
        }

        String receiver = users.getUser(link.requester()).userCode();
        var result = transfers.transfer(payer, receiver, link.amount(), UUID.randomUUID());
        links.markPaid(link.id(), result.transfer().getId());
    }

    private PaymentLink find(String token) {
        return links.findByToken(token).orElseThrow(() ->
                new ResponseStatusException(HttpStatus.NOT_FOUND, "請求が見つかりません。リンクを確認してください"));
    }

    private PaymentLinkResponse toResponse(PaymentLink link, long viewer) {
        UserProfile requester = users.getUser(link.requester());
        return new PaymentLinkResponse(link.token(), requester.userCode(), requester.displayName(),
                link.amount(), link.payer() != null, link.requester() == viewer);
    }

    /** URL にそのまま使える22文字。リンクを知っている人だけが開けるよう、推測できない値にする。 */
    private String newToken() {
        byte[] bytes = new byte[TOKEN_BYTES];
        random.nextBytes(bytes);
        return Base64.getUrlEncoder().withoutPadding().encodeToString(bytes);
    }
}
