package com.mobileapp.backend.balance;

import java.util.List;

import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import com.mobileapp.backend.common.CurrentUser;

import jakarta.validation.Valid;

/** 残高 API。仕様は docs/balance.md を参照。 */
@RestController
@RequestMapping("/api/balance")
public class BalanceController {

    private final BalanceService balanceService;
    private final CurrentUser currentUser;

    public BalanceController(BalanceService balanceService, CurrentUser currentUser) {
        this.balanceService = balanceService;
        this.currentUser = currentUser;
    }

    /** ログイン中ユーザーの残高を返す。 */
    @GetMapping
    public BalanceResponse get() {
        return BalanceResponse.from(balanceService.getAccount(currentUser.id()));
    }

    /** チャージして、チャージ後の残高を返す。 */
    @PostMapping("/charge")
    public BalanceResponse charge(@Valid @RequestBody ChargeRequest request) {
        return BalanceResponse.from(balanceService.charge(currentUser.id(), request.amount()));
    }

    /** ログイン中ユーザーのチャージ履歴を新しい順に返す。 */
    @GetMapping("/charges")
    public List<ChargeHistoryItem> charges() {
        return balanceService.getCharges(currentUser.id());
    }
}
