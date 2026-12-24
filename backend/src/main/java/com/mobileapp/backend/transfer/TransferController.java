package com.mobileapp.backend.transfer;

import java.util.List;

import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import com.mobileapp.backend.common.CurrentUser;

import jakarta.validation.Valid;

/** 送金 API。仕様は docs/transfer.md を参照。 */
@RestController
@RequestMapping("/api/transfers")
public class TransferController {

    private final TransferService transferService;
    private final CurrentUser currentUser;

    public TransferController(TransferService transferService, CurrentUser currentUser) {
        this.transferService = transferService;
        this.currentUser = currentUser;
    }

    /** 送金相手の確認（送金画面の「次へ」で呼ぶ）。いなければ 404、自分なら 400。 */
    @GetMapping("/recipient")
    public RecipientResponse recipient(@RequestParam String userCode) {
        return RecipientResponse.from(transferService.findRecipient(currentUser.id(), userCode));
    }

    /** 送金先ユーザーIDの入力補完候補を返す（最大10件、本人を除く）。 */
    @GetMapping("/recipients")
    public List<RecipientResponse> recipients(@RequestParam String prefix) {
        return transferService.findRecipientSuggestions(currentUser.id(), prefix)
                .stream()
                .map(RecipientResponse::from)
                .toList();
    }

    /** 送金する。同じ requestId で再送された場合は、送金せずに1回目の結果を返す。 */
    @PostMapping
    public TransferResponse transfer(@Valid @RequestBody TransferRequest request) {
        long senderId = currentUser.id();
        try {
            return TransferResponse.from(transferService.transfer(
                    senderId, request.receiverUserCode(), request.amount(), request.requestId(),
                    request.memo()));
        } catch (DataIntegrityViolationException e) {
            // 同じ requestId の送金が同時に届き、もう一方が先に完了した場合。
            // こちらは取り消されているので、先に完了した送金の結果を返す。
            return transferService.findCompleted(senderId, request.requestId())
                    .map(TransferResponse::from)
                    .orElseThrow(() -> e);
        }
    }
}
