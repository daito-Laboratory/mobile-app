package com.mobileapp.backend.split;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

import java.util.List;

import org.junit.jupiter.api.Test;

import com.mobileapp.backend.split.SplitCalculator.Expense;
import com.mobileapp.backend.split.SplitCalculator.Settlement;
import com.mobileapp.backend.split.SplitCalculator.Share;

class SplitCalculatorTest {
    // A=1、B=2、C=3 の3人グループ
    static final List<Long> ABC = List.of(1L, 2L, 3L);

    @Test
    void 支払いがなければ全員0円で精算もない() {
        var r = SplitCalculator.calculate(ABC, List.of());
        assertThat(r.shares()).containsExactly(
                new Share(1, 0, 0, 0), new Share(2, 0, 0, 0), new Share(3, 0, 0, 0));
        assertThat(r.settlements()).isEmpty();
    }

    @Test
    void 割り切れる金額は全員で均等に割る() {
        // A が 3人分の夕食 6,000円 を立て替え
        var r = SplitCalculator.calculate(ABC, List.of(new Expense(1, 6000, ABC)));
        assertThat(r.shares()).containsExactly(
                new Share(1, 6000, 2000, 4000), new Share(2, 0, 2000, -2000), new Share(3, 0, 2000, -2000));
        assertThat(r.settlements()).containsExactly(new Settlement(2, 1, 2000), new Settlement(3, 1, 2000));
    }

    @Test
    void 割り切れない端数は立て替えた人が負担する() {
        // 1,000円 を3人：333円ずつ、余りの1円は立て替えた A
        var r = SplitCalculator.calculate(ABC, List.of(new Expense(1, 1000, ABC)));
        assertThat(r.shares()).containsExactly(
                new Share(1, 1000, 334, 666), new Share(2, 0, 333, -333), new Share(3, 0, 333, -333));
        assertThat(r.settlements()).containsExactly(new Settlement(2, 1, 333), new Settlement(3, 1, 333));
    }

    @Test
    void 割る人に入っていない人は負担しない() {
        // A が B と C の分だけ 1,001円 を立て替え（A は食べていない）。余りの1円は A
        var r = SplitCalculator.calculate(ABC, List.of(new Expense(1, 1001, List.of(2L, 3L))));
        assertThat(r.shares()).containsExactly(
                new Share(1, 1001, 1, 1000), new Share(2, 0, 500, -500), new Share(3, 0, 500, -500));
    }

    @Test
    void 複数の支払いは差し引きしてから精算する() {
        // A が 3人の宿 9,000円、B が 3人の夕食 3,000円 → A +5,000、B -1,000、C -4,000
        var r = SplitCalculator.calculate(ABC, List.of(new Expense(1, 9000, ABC), new Expense(2, 3000, ABC)));
        assertThat(r.shares()).extracting(Share::balance).containsExactly(5000L, -1000L, -4000L);
        // 払う額が大きい C から先に精算する
        assertThat(r.settlements()).containsExactly(new Settlement(3, 1, 4000), new Settlement(2, 1, 1000));
    }

    @Test
    void 精算の回数は人数より少ない() {
        // A と B がそれぞれ立て替え、C と D が払う側（4人で精算は3回以内）
        var abcd = List.of(1L, 2L, 3L, 4L);
        var r = SplitCalculator.calculate(abcd, List.of(new Expense(1, 8000, abcd), new Expense(2, 4000, abcd)));
        assertThat(r.settlements()).hasSizeLessThanOrEqualTo(3);
        // 精算したあとは全員の差額が0になる
        long[] left = r.shares().stream().mapToLong(Share::balance).toArray();
        for (var s : r.settlements()) {
            left[(int) s.from() - 1] += s.amount();
            left[(int) s.to() - 1] -= s.amount();
        }
        assertThat(left).containsOnly(0L);
    }

    @Test
    void 立て替えた額と負担する額の合計は一致する() {
        var r = SplitCalculator.calculate(ABC, List.of(
                new Expense(1, 1000, ABC), new Expense(2, 777, List.of(1L, 3L)), new Expense(3, 10, ABC)));
        long paid = r.shares().stream().mapToLong(Share::paid).sum();
        long owed = r.shares().stream().mapToLong(Share::owed).sum();
        assertThat(paid).isEqualTo(1787).isEqualTo(owed);
    }

    @Test
    void 並び順にない人も支払いに出てくれば結果に入る() {
        // 退会した D（4）が立て替えた支払い
        var r = SplitCalculator.calculate(List.of(1L, 2L), List.of(new Expense(4, 2000, List.of(1L, 2L))));
        assertThat(r.shares()).extracting(Share::user).containsExactly(1L, 2L, 4L);
        assertThat(r.shares().get(2).balance()).isEqualTo(2000);
    }

    @Test
    void 割る人がいない支払いは計算できない() {
        assertThatThrownBy(() -> SplitCalculator.calculate(ABC, List.of(new Expense(1, 100, List.of()))))
                .isInstanceOf(IllegalArgumentException.class);
    }
}
