package com.mobileapp.backend.paymentlink;

import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

import com.mobileapp.backend.common.CurrentUser;
import com.mobileapp.backend.transfer.MemoRequest;

import jakarta.validation.Valid;

/** 請求リンク API。どれもログインが必要。仕様は docs/payment-link.md を参照。 */
@RestController
@RequestMapping("/api/payment-links")
public class PaymentLinkController {

    private final PaymentLinkService service;
    private final CurrentUser currentUser;

    public PaymentLinkController(PaymentLinkService service, CurrentUser currentUser) {
        this.service = service;
        this.currentUser = currentUser;
    }

    /** 請求リンクを作る。 */
    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public PaymentLinkCreated create(@Valid @RequestBody CreatePaymentLinkRequest request) {
        return service.create(currentUser.id(), request.amount().longValueExact(), request.memo());
    }

    /** リンクの内容を見る（id は URL の /pay/{id} の番号。数字でなければ 404）。 */
    @GetMapping("/{id}")
    public PaymentLinkResponse get(@PathVariable String id) {
        return service.get(currentUser.id(), id);
    }

    /** リンクの金額を払う（作った人へ送金する）。 */
    @PostMapping("/{id}/pay")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void pay(@PathVariable String id, @RequestBody(required = false) MemoRequest body) {
        service.pay(currentUser.id(), id, body == null ? null : body.memo());
    }
}
