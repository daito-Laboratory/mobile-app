package com.mobileapp.backend.split;

import java.util.ArrayList;
import java.util.Comparator;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

/**
 * 割り勘の計算（DB を使わない）。
 *
 * <ul>
 *   <li>1つの支払いは、割る人で均等に割る。1円未満は切り捨て、余った端数は立て替えた人が負担する</li>
 *   <li>1人ずつ「立て替えた額 − 負担する額」を出し、プラスの人が受け取り、マイナスの人が払う</li>
 *   <li>精算は、払う額が大きい人と受け取る額が大きい人から順に組み合わせる（やり取りの回数が人数 − 1 以下になる）</li>
 * </ul>
 */
public final class SplitCalculator {
    private SplitCalculator() {}

    /** 1つの支払い。participants は割る人（1人以上） */
    public record Expense(long payer, long amount, List<Long> participants) {}

    /** 1人分の結果。balance がプラスなら受け取る、マイナスなら払う */
    public record Share(long user, long paid, long owed, long balance) {}

    /** 精算の1回分：from が to に amount 円払う */
    public record Settlement(long from, long to, long amount) {}

    public record Result(List<Share> shares, List<Settlement> settlements) {}

    /** order は結果に並べる順（グループの参加順など）。支払いに出てくるのに order にない人は、後ろに足す */
    public static Result calculate(List<Long> order, List<Expense> expenses) {
        var paid = new LinkedHashMap<Long, Long>();
        var owed = new LinkedHashMap<Long, Long>();
        order.forEach(user -> {
            paid.put(user, 0L);
            owed.put(user, 0L);
        });
        for (var e : expenses) {
            if (e.participants().isEmpty()) {
                throw new IllegalArgumentException("割る人がいない支払いは計算できません");
            }
            long each = e.amount() / e.participants().size();
            long remainder = e.amount() - each * e.participants().size();
            add(paid, owed, e.payer(), e.amount(), remainder);
            for (long user : e.participants()) {
                add(paid, owed, user, 0, each);
            }
        }

        var shares = new ArrayList<Share>();
        paid.forEach((user, p) -> shares.add(new Share(user, p, owed.get(user), p - owed.get(user))));
        return new Result(List.copyOf(shares), settle(shares));
    }

    private static void add(Map<Long, Long> paid, Map<Long, Long> owed, long user, long paidAmount, long owedAmount) {
        paid.merge(user, paidAmount, Long::sum);
        owed.merge(user, owedAmount, Long::sum);
    }

    private static List<Settlement> settle(List<Share> shares) {
        // 残りの額を持つ人の一覧。額が同じなら参加順（shares の並び）を保つ
        var payers = new ArrayList<long[]>();    // {user, 払う残り}
        var receivers = new ArrayList<long[]>(); // {user, 受け取る残り}
        for (var s : shares) {
            if (s.balance() < 0) payers.add(new long[] {s.user(), -s.balance()});
            if (s.balance() > 0) receivers.add(new long[] {s.user(), s.balance()});
        }
        Comparator<long[]> largestFirst = Comparator.comparingLong(a -> -a[1]);

        var settlements = new ArrayList<Settlement>();
        while (!payers.isEmpty() && !receivers.isEmpty()) {
            payers.sort(largestFirst);
            receivers.sort(largestFirst);
            long[] from = payers.getFirst();
            long[] to = receivers.getFirst();
            long amount = Math.min(from[1], to[1]);
            settlements.add(new Settlement(from[0], to[0], amount));
            from[1] -= amount;
            to[1] -= amount;
            if (from[1] == 0) payers.removeFirst();
            if (to[1] == 0) receivers.removeFirst();
        }
        return List.copyOf(settlements);
    }
}
