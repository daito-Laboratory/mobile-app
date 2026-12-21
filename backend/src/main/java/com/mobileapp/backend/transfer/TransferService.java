package com.mobileapp.backend.transfer;

import java.util.Optional;
import java.util.UUID;

import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import com.mobileapp.backend.balance.BalanceService;
import com.mobileapp.backend.transfer.UserLookup.Recipient;

/**
 * 送金の業務ロジック。仕様は docs/transfer.md を参照。
 *
 * 送金は「出金 → 入金 → transfers に記録」を1つのトランザクションで行う。
 * どこかで失敗すれば全部取り消されるので、「引いたのに足されない」は起きない。
 */
@Service
public class TransferService {

    /** 1回の送金上限（円） */
    public static final long MAX_TRANSFER_AMOUNT = 100_000;

    private final BalanceService balanceService;
    private final TransferRepository transferRepository;
    private final UserLookup userLookup;

    public TransferService(BalanceService balanceService, TransferRepository transferRepository,
            UserLookup userLookup) {
        this.balanceService = balanceService;
        this.transferRepository = transferRepository;
        this.userLookup = userLookup;
    }

    /** 送金結果（画面の完了表示に使う）。balance は送金後の自分の残高。 */
    public record TransferResult(Transfer transfer, Recipient receiver, long balance) {
    }

    /**
     * 送金相手を探す。存在しなければ 404、自分自身なら 400。
     * 送金画面で「次へ」を押したときと、送金実行時の両方で使う。
     */
    @Transactional(readOnly = true)
    public Recipient findRecipient(long senderId, String userCode) {
        String code = userCode == null ? "" : userCode.trim();
        Recipient recipient = userLookup.findByUserCode(code)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "ユーザーIDが見つかりません"));
        if (recipient.id() == senderId) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "自分には送金できません");
        }
        return recipient;
    }

    /**
     * 送金する。
     *
     * requestId は確認画面ごとに1つ発行される値。同じ requestId で2回呼ばれた場合
     * （ボタン連打・通信の再送など）は、2回目は送金せずに1回目の結果を返す。
     */
    @Transactional
    public TransferResult transfer(long senderId, String receiverUserCode, long amount, UUID requestId) {
        Optional<TransferResult> done = findCompleted(senderId, requestId);
        if (done.isPresent()) {
            return done.get();
        }

        if (amount < 1) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "金額は1円以上で指定してください");
        }
        if (amount > MAX_TRANSFER_AMOUNT) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "1回の送金は100,000円までです");
        }
        Recipient receiver = findRecipient(senderId, receiverUserCode);

        // 2人が同時にお互いへ送金してもデッドロックしないよう、口座はユーザーIDの小さい順に更新する。
        // 残高不足なら withdraw が 422 を投げ、先に入金していても全体が取り消される。
        if (senderId < receiver.id()) {
            balanceService.withdraw(senderId, amount);
            balanceService.deposit(receiver.id(), amount);
        } else {
            balanceService.deposit(receiver.id(), amount);
            balanceService.withdraw(senderId, amount);
        }

        // 同じ requestId の送金が同時に来た場合は、ここで UNIQUE 制約違反になり全体が取り消される
        Transfer saved = transferRepository.saveAndFlush(new Transfer(senderId, receiver.id(), amount, requestId));
        return new TransferResult(saved, receiver, balanceService.getAccount(senderId).getBalance());
    }

    /**
     * この requestId の送金がすでに完了していれば、その結果を返す。
     * 他人の requestId だった場合は 409。
     */
    @Transactional(readOnly = true)
    public Optional<TransferResult> findCompleted(long senderId, UUID requestId) {
        Optional<Transfer> existing = transferRepository.findByRequestId(requestId);
        if (existing.isEmpty()) {
            return Optional.empty();
        }
        Transfer transfer = existing.get();
        if (transfer.getSenderId() != senderId) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "この送金リクエストは使用できません");
        }
        Recipient receiver = userLookup.findById(transfer.getReceiverId())
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "ユーザーIDが見つかりません"));
        return Optional.of(new TransferResult(transfer, receiver, balanceService.getAccount(senderId).getBalance()));
    }
}
