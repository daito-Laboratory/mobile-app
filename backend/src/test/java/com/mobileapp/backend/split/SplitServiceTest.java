package com.mobileapp.backend.split;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyLong;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.Mockito.*;

import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.Optional;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.http.HttpStatus;
import org.springframework.web.server.ResponseStatusException;

import com.mobileapp.backend.payment.PaymentService;
import com.mobileapp.backend.split.SplitRepository.ExpenseRow;
import com.mobileapp.backend.split.SplitRepository.GameRow;
import com.mobileapp.backend.split.SplitRepository.Person;
import com.mobileapp.backend.split.SplitRepository.PlayerRow;
import com.mobileapp.backend.split.SplitRepository.SplitInfo;

class SplitServiceTest {
    static final Person ALICE = new Person(1, "alice", "Alice");
    static final Person BOB = new Person(2, "bob", "Bob");
    static final Person CAROL = new Person(3, "carol", "Carol");

    SplitRepository repo = mock(SplitRepository.class);
    PaymentService payments = mock(PaymentService.class);
    SplitService service = new SplitService(repo, payments);
    static final SplitInfo OPEN = new SplitInfo(5, "京都旅行", 9, "旅行メンバー", false);

    @BeforeEach
    void グループ9に3人がいて割り勘5がある() {
        when(repo.find(5)).thenReturn(Optional.of(OPEN));
        when(repo.lock(5)).thenReturn(Optional.of(OPEN));
        when(repo.members(9)).thenReturn(List.of(ALICE, BOB, CAROL));
        when(repo.isMember(eq(9L), anyLong())).thenAnswer(a -> (long) a.getArgument(1) <= 3);
    }

    @Test
    void メンバーでなければ割り勘を見られない() {
        assertThatThrownBy(() -> service.detail(99, 5))
                .isInstanceOfSatisfying(ResponseStatusException.class,
                        e -> assertThat(e.getStatusCode()).isEqualTo(HttpStatus.NOT_FOUND));
    }

    @Test
    void メンバーでなければ割り勘を作れない() {
        assertThatThrownBy(() -> service.create(99, 9, "旅行"))
                .isInstanceOfSatisfying(ResponseStatusException.class,
                        e -> assertThat(e.getStatusCode()).isEqualTo(HttpStatus.NOT_FOUND));
        verify(repo, never()).create(anyLong(), anyString(), anyLong());
    }

    @Test
    void 割り勘の名前は前後の空白を取って保存する() {
        when(repo.create(9, "京都旅行", 1)).thenReturn(5L);
        assertThat(service.create(1, 9, "  京都旅行 ").id()).isEqualTo(5);
    }

    @Test
    void 立て替えた人と割る人をユーザーIDから選んで保存する() {
        when(repo.addExpense(5, 2, 3000, "夕食", 1)).thenReturn(7L);
        service.addExpense(1, 5, " 夕食 ", 3000, "bob", List.of("alice", "carol"));
        verify(repo).addParticipant(7, 1);
        verify(repo).addParticipant(7, 3);
    }

    @Test
    void グループのメンバーでない人は選べない() {
        assertThatThrownBy(() -> service.addExpense(1, 5, "夕食", 3000, "dave", List.of("alice")))
                .isInstanceOfSatisfying(ResponseStatusException.class,
                        e -> assertThat(e.getStatusCode()).isEqualTo(HttpStatus.BAD_REQUEST));
        verify(repo, never()).addExpense(anyLong(), anyLong(), anyLong(), anyString(), anyLong());
    }

    @Test
    void 同じ人を2回割る人に入れられない() {
        assertThatThrownBy(() -> service.addExpense(1, 5, "夕食", 3000, "bob", List.of("alice", "alice")))
                .isInstanceOfSatisfying(ResponseStatusException.class,
                        e -> assertThat(e.getStatusCode()).isEqualTo(HttpStatus.BAD_REQUEST));
    }

    @Test
    void 支払いを直すと割る人を入れ替える() {
        when(repo.updateExpense(5, 7, 3, 1200, "昼食")).thenReturn(true);
        service.updateExpense(1, 5, 7, "昼食", 1200, "carol", List.of("bob", "carol"));
        var order = inOrder(repo);
        order.verify(repo).removeParticipants(7);
        order.verify(repo).addParticipant(7, 2);
        order.verify(repo).addParticipant(7, 3);
    }

    @Test
    void ほかの割り勘の支払いは直せない() {
        when(repo.updateExpense(5, 8, 1, 100, "夕食")).thenReturn(false);
        assertThatThrownBy(() -> service.updateExpense(1, 5, 8, "夕食", 100, "alice", List.of("alice")))
                .isInstanceOfSatisfying(ResponseStatusException.class,
                        e -> assertThat(e.getStatusCode()).isEqualTo(HttpStatus.NOT_FOUND));
        verify(repo, never()).removeParticipants(anyLong());
    }

    @Test
    void ない支払いは消せない() {
        when(repo.deleteExpense(5, 8)).thenReturn(false);
        assertThatThrownBy(() -> service.deleteExpense(1, 5, 8))
                .isInstanceOfSatisfying(ResponseStatusException.class,
                        e -> assertThat(e.getStatusCode()).isEqualTo(HttpStatus.NOT_FOUND));
    }

    @Test
    void 割り勘を消してから送った請求を取り消す() {
        when(repo.requestIds(5)).thenReturn(List.of(21L, 22L));
        service.delete(2, 5);
        var order = inOrder(repo, payments);
        order.verify(repo).lock(5);
        order.verify(repo).delete(5);
        order.verify(payments).cancel(List.of(21L, 22L));
    }

    @Test
    void メンバーでなければ割り勘を消せない() {
        assertThatThrownBy(() -> service.delete(99, 5))
                .isInstanceOfSatisfying(ResponseStatusException.class,
                        e -> assertThat(e.getStatusCode()).isEqualTo(HttpStatus.NOT_FOUND));
        verify(repo, never()).delete(anyLong());
        verifyNoInteractions(payments);
    }

    @Test
    void 詳細には合計と1人ずつの結果と精算が入る() {
        // Alice が3人の夕食 3,000円、Bob が Alice と自分のタクシー 1,000円
        when(repo.expenses(5)).thenReturn(List.of(
                new ExpenseRow(1, "夕食", 3000, ALICE, List.of(ALICE, BOB, CAROL)),
                new ExpenseRow(2, "タクシー", 1000, BOB, List.of(ALICE, BOB))));

        var d = service.detail(2, 5);

        assertThat(d.total()).isEqualTo(4000);
        assertThat(d.members()).extracting(SplitResponse.Person::self).containsExactly(false, true, false);
        // Alice +1,500（3,000 − 1,000 − 500）、Bob −500、Carol −1,000
        assertThat(d.shares()).extracting(SplitResponse.Share::balance).containsExactly(1500L, -500L, -1000L);
        assertThat(d.settlements()).extracting(s -> s.from().userCode() + "→" + s.to().userCode() + ":" + s.amount())
                .containsExactly("carol→alice:1000", "bob→alice:500");
    }

    @Test
    void 確定すると受け取る人から払う人へ精算どおりに請求する() {
        // Alice が3人の夕食 3,000円 → Bob と Carol が Alice に 1,000円ずつ
        when(repo.expenses(5)).thenReturn(List.of(new ExpenseRow(1, "夕食", 3000, ALICE, List.of(ALICE, BOB, CAROL))));
        when(payments.request(1, 2, 1000)).thenReturn(11L);
        when(payments.request(1, 3, 1000)).thenReturn(12L);

        service.confirm(2, 5);

        var order = inOrder(repo);
        order.verify(repo).linkRequest(5, 11);
        order.verify(repo).linkRequest(5, 12);
        order.verify(repo).markConfirmed(5);
    }

    @Test
    void 十万円を超える精算は十万円ずつに分けて請求する() {
        // Alice が Bob の分だけ 250,000円 を立て替え → 100,000 + 100,000 + 50,000
        when(repo.expenses(5)).thenReturn(List.of(new ExpenseRow(1, "宿", 250000, ALICE, List.of(BOB))));
        when(payments.request(anyLong(), anyLong(), anyLong())).thenReturn(11L, 12L, 13L);

        service.confirm(1, 5);

        var order = inOrder(payments);
        order.verify(payments, times(2)).request(1, 2, 100000);
        order.verify(payments).request(1, 2, 50000);
        verify(repo, times(3)).linkRequest(eq(5L), anyLong());
    }

    @Test
    void 支払いがなければ確定できない() {
        when(repo.expenses(5)).thenReturn(List.of());
        assertThatThrownBy(() -> service.confirm(1, 5))
                .isInstanceOfSatisfying(ResponseStatusException.class,
                        e -> assertThat(e.getStatusCode()).isEqualTo(HttpStatus.UNPROCESSABLE_ENTITY));
        verify(repo, never()).markConfirmed(anyLong());
    }

    @Test
    void 確定した割り勘は二度確定できず支払いも直せない() {
        when(repo.lock(5)).thenReturn(Optional.of(new SplitInfo(5, "京都旅行", 9, "旅行メンバー", true)));
        for (Runnable action : List.<Runnable>of(
                () -> service.confirm(1, 5),
                () -> service.addExpense(1, 5, "夕食", 100, "alice", List.of("alice")),
                () -> service.updateExpense(1, 5, 7, "夕食", 100, "alice", List.of("alice")),
                () -> service.deleteExpense(1, 5, 7))) {
            assertThatThrownBy(action::run)
                    .isInstanceOfSatisfying(ResponseStatusException.class,
                            e -> assertThat(e.getStatusCode()).isEqualTo(HttpStatus.CONFLICT));
        }
        verifyNoInteractions(payments);
        verify(repo, never()).addExpense(anyLong(), anyLong(), anyLong(), anyString(), anyLong());
        verify(repo, never()).deleteExpense(anyLong(), anyLong());
    }

    @Test
    void 確定した割り勘の詳細には送った請求と払われたかが入る() {
        when(repo.find(5)).thenReturn(Optional.of(new SplitInfo(5, "京都旅行", 9, "旅行メンバー", true)));
        when(repo.expenses(5)).thenReturn(List.of(new ExpenseRow(1, "夕食", 2000, ALICE, List.of(ALICE, BOB))));
        when(repo.requests(5)).thenReturn(List.of(new SplitRepository.RequestRow(BOB, ALICE, 1000, true)));

        var d = service.detail(1, 5);

        assertThat(d.confirmed()).isTrue();
        assertThat(d.requests()).singleElement().satisfies(r -> {
            assertThat(r.from().userCode()).isEqualTo("bob");
            assertThat(r.to().self()).isTrue();
            assertThat(r.paid()).isTrue();
        });
    }

    // ---- 勝負（おごる人を決める） ----

    static final List<String> ALL = List.of("alice", "bob", "carol");

    void 支払い7がある(Person... participants) {
        when(repo.expenses(5)).thenReturn(List.of(new ExpenseRow(7, "夕食", 3000, ALICE, List.of(participants))));
    }

    void 勝負できない(long user, long amount, List<String> codes, HttpStatus status) {
        assertThatThrownBy(() -> service.playGame(user, 5, 7, SplitGameKind.RACE, amount, codes))
                .isInstanceOfSatisfying(ResponseStatusException.class,
                        e -> assertThat(e.getStatusCode()).isEqualTo(status));
        verify(repo, never()).addGame(anyLong(), any(), anyLong());
        verify(repo, never()).removeParticipants(anyLong());
    }

    @Test
    void 勝負すると順位が決まり割る人がビリの1人だけになる() {
        支払い7がある(ALICE, BOB, CAROL);
        var game = service.playGame(2, 5, 7, SplitGameKind.RACE, 3000, ALL);

        assertThat(game.players()).extracting(p -> p.person().userCode()).containsExactly("alice", "bob", "carol");
        assertThat(game.players()).extracting(SplitResponse.Player::place).containsExactlyInAnyOrder(1, 2, 3);
        assertThat(game.players()).filteredOn(p -> p.place() == 3)
                .extracting(SplitResponse.Player::person).containsExactly(game.loser());
        int loser = ALL.indexOf(game.loser().userCode()) + 1;
        verify(repo).addGame(7, SplitGameKind.RACE, 2);
        verify(repo).addPlayer(7, loser, loser, 3);
        verify(repo).removeParticipants(7);
        verify(repo).addParticipant(7, loser);
        verify(repo, times(1)).addParticipant(anyLong(), anyLong());
    }

    @Test
    void 勝負はだれがおごるかがかたよらない() {
        支払い7がある(ALICE, BOB, CAROL);
        var counts = new HashMap<String, Integer>();
        for (int i = 0; i < 3000; i++) {
            counts.merge(service.playGame(1, 5, 7, SplitGameKind.ROULETTE, 3000, ALL).loser().userCode(), 1,
                    Integer::sum);
        }
        // 1人あたり1,000回前後（この幅を外れるのは、かたよりがなければほぼ起きない）
        assertThat(counts).hasSize(3).allSatisfy((code, n) -> assertThat(n).isBetween(800, 1200));
    }

    @Test
    void もう勝負が決まっていればだれが押しても同じ結果を返す() {
        支払い7がある(CAROL); // 決まったあとは、割る人がおごる人だけになっている
        when(repo.hasGame(7)).thenReturn(true);
        when(repo.games(5)).thenReturn(Map.of(7L, new GameRow(SplitGameKind.RACE,
                List.of(new PlayerRow(ALICE, 1), new PlayerRow(BOB, 2), new PlayerRow(CAROL, 3)))));

        for (long user : List.of(1L, 2L, 3L)) {
            var game = service.playGame(user, 5, 7, SplitGameKind.ROULETTE, 3000, ALL);
            assertThat(game.kind()).isEqualTo(SplitGameKind.RACE);
            assertThat(game.players()).extracting(SplitResponse.Player::place).containsExactly(1, 2, 3);
            assertThat(game.loser().userCode()).isEqualTo("carol");
        }
        verify(repo, never()).addGame(anyLong(), any(), anyLong());
        verify(repo, never()).removeParticipants(anyLong());
    }

    @Test
    void 確定した割り勘では勝負できない() {
        支払い7がある(ALICE, BOB, CAROL);
        when(repo.lock(5)).thenReturn(Optional.of(new SplitInfo(5, "京都旅行", 9, "旅行メンバー", true)));
        勝負できない(1, 3000, ALL, HttpStatus.CONFLICT);
    }

    @Test
    void 画面を開いたあとに金額か割る人が変わっていたら勝負を始めない() {
        支払い7がある(ALICE, BOB, CAROL);
        勝負できない(1, 300, ALL, HttpStatus.CONFLICT);
        勝負できない(1, 3000, List.of("alice", "bob"), HttpStatus.CONFLICT);
    }

    @Test
    void 割る人に入っていない人は勝負を始められない() {
        支払い7がある(ALICE, BOB);
        勝負できない(3, 3000, List.of("alice", "bob"), HttpStatus.FORBIDDEN);
    }

    @Test
    void 割る人が1人の支払いでは勝負できない() {
        支払い7がある(ALICE);
        勝負できない(1, 3000, List.of("alice"), HttpStatus.UNPROCESSABLE_ENTITY);
    }

    @Test
    void 退会した人が入っている支払いでは勝負できない() {
        支払い7がある(ALICE, new Person(4, "dave", "Dave"));
        勝負できない(1, 3000, List.of("alice", "dave"), HttpStatus.UNPROCESSABLE_ENTITY);
    }

    @Test
    void 勝負で決めた支払いは編集できない() {
        when(repo.hasGame(7)).thenReturn(true);
        assertThatThrownBy(() -> service.updateExpense(1, 5, 7, "昼食", 1200, "carol", List.of("bob")))
                .isInstanceOfSatisfying(ResponseStatusException.class,
                        e -> assertThat(e.getStatusCode()).isEqualTo(HttpStatus.CONFLICT));
        verify(repo, never()).removeParticipants(anyLong());
    }

    @Test
    void 勝負の結果は詳細に入りおごる人が全額を払う精算になる() {
        支払い7がある(CAROL);
        when(repo.games(5)).thenReturn(Map.of(7L, new GameRow(SplitGameKind.RACE,
                List.of(new PlayerRow(ALICE, 2), new PlayerRow(BOB, 1), new PlayerRow(CAROL, 3)))));
        var d = service.detail(2, 5);
        assertThat(d.expenses().getFirst().game().loser().userCode()).isEqualTo("carol");
        assertThat(d.settlements()).singleElement().satisfies(s -> {
            assertThat(s.from().userCode()).isEqualTo("carol");
            assertThat(s.to().userCode()).isEqualTo("alice");
            assertThat(s.amount()).isEqualTo(3000);
        });
    }
}
