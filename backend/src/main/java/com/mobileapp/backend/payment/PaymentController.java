package com.mobileapp.backend.payment;

import java.util.List;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.*;
import com.mobileapp.backend.common.CurrentUser;
import com.mobileapp.backend.transfer.MemoRequest;

@RestController
@RequestMapping("/api/payment-requests")
public class PaymentController {
    private final PaymentService payments;
    private final CurrentUser currentUser;

    public PaymentController(PaymentService payments, CurrentUser currentUser) {
        this.payments = payments;
        this.currentUser = currentUser;
    }

    @PostMapping
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void create(@Valid @RequestBody PaymentRequest request) {
        payments.create(currentUser.id(), request);
    }

    @GetMapping
    public List<PaymentResponse> pending() {
        return payments.pending(currentUser.id());
    }

    /** 自分が送った請求（IDで請求したもの）を新しい順に返す。 */
    @GetMapping("/sent")
    public List<SentPaymentResponse> sent() {
        return payments.sent(currentUser.id());
    }

    @PostMapping("/{id}/pay")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void pay(@PathVariable long id, @RequestBody(required = false) MemoRequest body) {
        payments.pay(currentUser.id(), id, body == null ? null : body.memo());
    }
}
