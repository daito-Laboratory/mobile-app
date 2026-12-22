package com.mobileapp.backend.budget;

/** 手で記録する支出の種類（expenses.category）。送金は transfers から集計するので、ここには入れない。 */
public enum ExpenseCategory {
    /** 買い物 */
    SHOPPING,
    /** その他 */
    OTHER
}
