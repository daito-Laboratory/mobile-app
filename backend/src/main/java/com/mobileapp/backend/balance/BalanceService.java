package com.mobileapp.backend.balance;

import java.time.OffsetDateTime;
import java.util.List;

import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

/**
 * 残高の業務ロジック。
 *
 * 送金機能からは、1つの @Transactional メソッドの中で
 * withdraw（送り手の残高を減らす）→ deposit（受け手の残高を増やす）の順に呼ぶ。
 * 途中で例外が出れば両方取り消される。
 */
@Service
public class BalanceService {

    /** 1回のチャージ上限（円） */
    public static final long MAX_CHARGE_AMOUNT = 100_000;
    /** チャージ後の残高上限（円） */
    public static final long MAX_BALANCE = 1_000_000;

    private final AccountRepository accountRepository;
    private final ChargeRepository chargeRepository;

    public BalanceService(AccountRepository accountRepository, ChargeRepository chargeRepository) {
        this.accountRepository = accountRepository;
        this.chargeRepository = chargeRepository;
    }

    /** 残高を取得する。口座がなければ 404。 */
    @Transactional(readOnly = true)
    public Account getAccount(long userId) {
        return accountRepository.findByUserId(userId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "口座が見つかりません"));
    }

    /** チャージ（仮想残高の追加）。残高を増やし、チャージの記録を残して、チャージ後の口座を返す。 */
    @Transactional
    public Account charge(long userId, long amount) {
        requireValidAmount(amount);
        if (amount > MAX_CHARGE_AMOUNT) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "1回のチャージは100,000円までです");
        }
        int updated = accountRepository.addBalance(userId, amount, MAX_BALANCE, OffsetDateTime.now());
        if (updated == 0) {
            getAccount(userId); // 口座がなければここで 404
            throw new ResponseStatusException(HttpStatus.UNPROCESSABLE_CONTENT,
                    "残高の上限（1,000,000円）を超えるためチャージできません");
        }
        // 口座の行は上の UPDATE でロックしているので、同時にチャージや送金があっても、ここで読む残高はこのチャージ直後のもの
        Account account = getAccount(userId);
        chargeRepository.insert(userId, amount, account.getBalance());
        return account;
    }

    /** チャージ履歴（新しい順）。 */
    @Transactional(readOnly = true)
    public List<ChargeHistoryItem> getCharges(long userId) {
        return chargeRepository.findByUserId(userId);
    }

    /** 残高を減らす（送金機能用）。残高不足なら 422。 */
    @Transactional
    public void withdraw(long userId, long amount) {
        requireValidAmount(amount);
        if (accountRepository.subtractBalance(userId, amount, OffsetDateTime.now()) == 0) {
            getAccount(userId);
            throw new ResponseStatusException(HttpStatus.UNPROCESSABLE_CONTENT, "残高が不足しています");
        }
    }

    /** 残高を増やす（送金機能用）。受け取り側には残高上限をかけない。 */
    @Transactional
    public void deposit(long userId, long amount) {
        requireValidAmount(amount);
        if (accountRepository.addBalance(userId, amount, Long.MAX_VALUE - amount, OffsetDateTime.now()) == 0) {
            getAccount(userId);
            throw new ResponseStatusException(HttpStatus.UNPROCESSABLE_CONTENT, "入金できませんでした");
        }
    }

    private static void requireValidAmount(long amount) {
        if (amount <= 0) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "金額は1円以上で指定してください");
        }
    }
}
