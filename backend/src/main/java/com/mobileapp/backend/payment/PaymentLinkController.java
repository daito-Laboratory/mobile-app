package com.mobileapp.backend.payment;

import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

import com.mobileapp.backend.common.CurrentUser;

import jakarta.validation.Valid;

/** 請求リンクの API。仕様は docs/payment-link.md を参照。 */
@RestController
@RequestMapping("/api/payment-links")
public class PaymentLinkController {

    private final PaymentLinkService links;
    private final CurrentUser currentUser;

    public PaymentLinkController(PaymentLinkService links, CurrentUser currentUser) {
        this.links = links;
        this.currentUser = currentUser;
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public PaymentLinkResponse create(@Valid @RequestBody PaymentLinkRequest request) {
        return links.create(currentUser.id(), request);
    }

    @GetMapping("/{token}")
    public PaymentLinkResponse get(@PathVariable String token) {
        return links.get(currentUser.id(), token);
    }

    @PostMapping("/{token}/pay")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void pay(@PathVariable String token) {
        links.pay(currentUser.id(), token);
    }
}
