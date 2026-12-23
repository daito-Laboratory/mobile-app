package com.mobileapp.backend.split;

import java.util.List;

/** 割り勘の API の返事。人は userCode と displayName で表す（users.id は入れない） */
public final class SplitResponse {
    private SplitResponse() {}

    public record Person(String userCode, String displayName, boolean self) {}

    /** 割り勘の一覧の1行 */
    public record Summary(long id, String title, long total, int expenseCount) {}

    public record Created(long id) {}

    public record Expense(long id, String purpose, long amount, Person payer, List<Person> participants) {}

    /** 1人分の結果。balance がプラスなら受け取る、マイナスなら払う */
    public record Share(Person person, long paid, long owed, long balance) {}

    public record Settlement(Person from, Person to, long amount) {}

    /** members は今のグループのメンバー（入力欄で選べる人）。shares には、退会した人も支払いに出てくれば入る */
    public record Detail(long id, String title, long groupId, String groupName, List<Person> members,
            List<Expense> expenses, long total, List<Share> shares, List<Settlement> settlements) {}
}
