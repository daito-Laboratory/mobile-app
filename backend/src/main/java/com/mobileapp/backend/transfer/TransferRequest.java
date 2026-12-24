package com.mobileapp.backend.transfer;

import java.util.UUID;

import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

/**
 * 送金 API のリクエスト。
 * 例: {"receiverUserCode":"bob","amount":1000,"requestId":"6f1c...（UUID）","memo":"昨日のランチ代"}
 * memo（何のお金か）は任意。省くか空にすると、メモなしになる。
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

        @Size(max = TransferService.MAX_MEMO_LENGTH, message = "内容は30文字以内で入力してください")
        String memo) {
}
