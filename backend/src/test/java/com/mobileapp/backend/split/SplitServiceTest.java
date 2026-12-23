package com.mobileapp.backend.split;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.anyLong;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.Mockito.*;

import java.util.List;
import java.util.Optional;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.http.HttpStatus;
import org.springframework.web.server.ResponseStatusException;

import com.mobileapp.backend.split.SplitRepository.ExpenseRow;
import com.mobileapp.backend.split.SplitRepository.Person;
import com.mobileapp.backend.split.SplitRepository.SplitInfo;

class SplitServiceTest {
    static final Person ALICE = new Person(1, "alice", "Alice");
    static final Person BOB = new Person(2, "bob", "Bob");
    static final Person CAROL = new Person(3, "carol", "Carol");

    SplitRepository repo = mock(SplitRepository.class);
    SplitService service = new SplitService(repo);

    @BeforeEach
    void グループ9に3人がいて割り勘5がある() {
        when(repo.find(5)).thenReturn(Optional.of(new SplitInfo(5, "京都旅行", 9, "旅行メンバー")));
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
}
