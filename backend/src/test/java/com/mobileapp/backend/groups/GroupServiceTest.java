package com.mobileapp.backend.groups;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.Mockito.*;

import java.util.List;
import java.util.Optional;
import org.junit.jupiter.api.Test;
import org.springframework.web.server.ResponseStatusException;
import com.mobileapp.backend.notification.NotificationService;
import com.mobileapp.backend.user.UserProfile;
import com.mobileapp.backend.user.UserService;

class GroupServiceTest {
    private final GroupRepository repo = mock(GroupRepository.class);
    private final UserService users = mock(UserService.class);
    private final NotificationService notifications = mock(NotificationService.class);
    private final GroupService service = new GroupService(repo, users, notifications);

    private void member(boolean allowed) {
        when(repo.lockOwner(9)).thenReturn(Optional.of(1L));
        when(repo.permission(9, 2)).thenReturn(Optional.of(allowed));
    }

    @Test
    void 作成者と相手を同時に登録する() {
        when(users.getUserByCode("bob")).thenReturn(new UserProfile(2, "bob", "ボブ"));
        when(repo.create("旅行", 1)).thenReturn(9L);
        when(users.getUserByCode("carol")).thenReturn(new UserProfile(3, "carol", "キャロル"));
        service.create(1, " 旅行 ", List.of("bob", "carol"));
        verify(repo).add(9, 1);
        verify(repo).add(9, 2);
        verify(repo).add(9, 3);
        verify(notifications).notifyGroupAdded(2, 9, 1);
        verify(notifications).notifyGroupAdded(3, 9, 1);
        verifyNoMoreInteractions(notifications); // 作成者には出さない
    }

    @Test
    void 追加したメンバーにお知らせを作る() {
        member(true);
        when(users.getUserByCode("carol")).thenReturn(new UserProfile(3, "carol", "キャロル"));
        when(repo.add(9, 3)).thenReturn(true);
        service.invite(2, 9, "carol");
        verify(notifications).notifyGroupAdded(3, 9, 2);
    }

    @Test
    void 参加済みの人を追加しようとしてもお知らせを作らない() {
        member(true);
        when(users.getUserByCode("carol")).thenReturn(new UserProfile(3, "carol", "キャロル"));
        var error = assertThrows(ResponseStatusException.class, () -> service.invite(2, 9, "carol"));
        assertEquals(409, error.getStatusCode().value());
        verifyNoInteractions(notifications);
    }

    @Test
    void 招待先が重複したらグループを作成しない() {
        when(users.getUserByCode("bob")).thenReturn(new UserProfile(2, "bob", "ボブ"));
        assertThrows(ResponseStatusException.class, () -> service.create(1, "旅行", List.of("bob", "bob")));
        verifyNoInteractions(repo);
    }

    @Test
    void 自分だけのグループを作れない() {
        when(users.getUserByCode("bob")).thenReturn(new UserProfile(2, "bob", "ボブ"));
        assertThrows(ResponseStatusException.class, () -> service.create(2, "旅行", List.of("bob")));
        verifyNoInteractions(repo);
    }

    @Test
    void 権限がなければ相手を検索する前に拒否する() {
        member(false);
        var error = assertThrows(ResponseStatusException.class, () -> service.invite(2, 9, "bob"));
        assertEquals(403, error.getStatusCode().value());
        verifyNoInteractions(users);
    }

    @Test
    void 招待できても他人に権限を付与できない() {
        member(true);
        var error = assertThrows(ResponseStatusException.class,
                () -> service.changePermission(2, 9, "bob", true));
        assertEquals(403, error.getStatusCode().value());
        verifyNoInteractions(users);
    }

    @Test
    void 退会後の招待を拒否する() {
        when(repo.lockOwner(9)).thenReturn(Optional.of(1L));
        var error = assertThrows(ResponseStatusException.class, () -> service.invite(2, 9, "bob"));
        assertEquals(404, error.getStatusCode().value());
    }

    @Test
    void 管理者が退会したら引き継ぐ() {
        when(repo.lockOwner(9)).thenReturn(Optional.of(1L));
        when(repo.permission(9, 1)).thenReturn(Optional.of(false));
        service.leave(1, 9);
        var order = inOrder(repo);
        order.verify(repo).remove(9, 1);
        order.verify(repo).succeedOrDelete(9);
    }
}
