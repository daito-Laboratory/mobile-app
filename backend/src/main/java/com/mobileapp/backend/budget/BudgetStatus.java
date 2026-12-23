package com.mobileapp.backend.budget;

/** 今月の使用金額が、上限に対してどの段階か。画面のアイコンの色と文言はこれで決まる。 */
public enum BudgetStatus {
    /** 上限が未設定（警告を出さない） */
    UNSET,
    /** 上限の80%未満 */
    OK,
    /** 上限の80%以上（注意） */
    CAUTION,
    /** 上限に達した、または超えた（警告） */
    WARNING;

    /** 注意を出し始める割合（%） */
    static final long CAUTION_PERCENT = 80;

    /** monthlyLimit は未設定なら null。 */
    static BudgetStatus of(long spent, Long monthlyLimit) {
        if (monthlyLimit == null) {
            return UNSET;
        }
        if (spent >= monthlyLimit) {
            return WARNING;
        }
        // 割り算の端数で判定がずれないよう、掛け算で比べる
        return spent * 100 >= monthlyLimit * CAUTION_PERCENT ? CAUTION : OK;
    }
}
