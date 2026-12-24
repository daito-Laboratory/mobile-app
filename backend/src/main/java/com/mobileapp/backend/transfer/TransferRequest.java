package com.mobileapp.backend.transfer;

import java.util.UUID;

import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;

/**
 * 送金 API のリクエスト。
 * 例: {"receiverUserCode":"bob","amount":1000,"requestId":"6f1c...（UUID）"}
 */
public record TransferRequest(
        @NotBlank(message = "送金先のユーザーIDを入力してください")
        String receiverUserCode,

        @NotNull(message = "金額を入力してください")
        @Min(value = 1, message = "金額は1円以上で入力してください")
        @Max(value = TransferService.MAX_TRANSFER_AMOUNT, message = "1回の送金は100,000円までです")
        Long amount,

        @NotNull(message = "requestId が必要です")
        UUID requestId,

        String memo) {
}
