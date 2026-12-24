package com.mobileapp.backend.payment;

import java.util.List;
import java.util.UUID;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;
import com.mobileapp.backend.notification.NotificationService;
import com.mobileapp.backend.transfer.TransferService;
import com.mobileapp.backend.transfer.MemoRequest;
import com.mobileapp.backend.user.UserService;

@Service
public class PaymentService {
    private final PaymentRepository payments;
    private final UserService users;
    private final TransferService transfers;
    private final NotificationService notifications;

    public PaymentService(PaymentRepository payments, UserService users, TransferService transfers,
            NotificationService notifications) {
        this.payments = payments;
        this.users = users;
        this.transfers = transfers;
        this.notifications = notifications;
    }

    @Transactional
    public void create(long requester, PaymentRequest request) {
        long payer = users.getUserByCodeOrPhone(request.payerUserCode()).id();
        if (payer == requester) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "自分には請求できません");
        }
        // 再送では保存されないので、お知らせも1件だけになる
        payments.create(requester, payer, new PaymentRequest(request.payerUserCode(), request.amount(),
                        request.requestId(), MemoRequest.normalize(request.memo())))
                .ifPresent(id -> notifications.notifyPaymentRequested(payer, id));
    }

    /**
     * ほかの機能（割り勘の確定）から請求を作り、請求の番号を返す。相手には請求のお知らせが届く。
     * 金額は 1〜100,000円（画面からの請求と同じ上限）。呼ぶ側のトランザクションの中で作る。
     */
    @Transactional
    public long request(long requester, long payer, long amount) {
        if (payer == requester) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "自分には請求できません");
        }
        if (amount < 1 || amount > TransferService.MAX_TRANSFER_AMOUNT) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "請求は1円〜100,000円です");
        }
        long id = payments.create(requester, payer, amount, UUID.randomUUID()).orElseThrow();
        notifications.notifyPaymentRequested(payer, id);
        return id;
    }

    public List<PaymentResponse> pending(long payer) {
        return payments.pending(payer);
    }

    @Transactional
    public void pay(long payer, long id, String memo) {
        // 本人宛の請求をロックしてから支払い済みか確認し、同時承認を防ぐ。
        var bill = payments.lock(id, payer).orElseThrow(() ->
                new ResponseStatusException(HttpStatus.NOT_FOUND, "請求が見つかりません"));
        if (bill.paid()) return;

        String receiver = users.getUser(bill.requester()).userCode();
        var result = transfers.transfer(payer, receiver, bill.amount(), UUID.randomUUID(), memo);
        payments.markPaid(id, result.transfer().getId());
    }
}
