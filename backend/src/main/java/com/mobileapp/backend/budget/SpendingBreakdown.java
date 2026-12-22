package com.mobileapp.backend.budget;

/** 使用金額の内訳（円）。チャージは「使ったお金」ではないので含めない。 */
public record SpendingBreakdown(long shopping, long transfer, long other) {

    long total() {
        return shopping + transfer + other;
    }
}
