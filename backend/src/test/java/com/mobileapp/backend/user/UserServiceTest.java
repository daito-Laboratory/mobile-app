package com.mobileapp.backend.user;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.when;

import java.util.Optional;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.http.HttpStatus;
import org.springframework.web.server.ResponseStatusException;

// DB なしで動くテスト（UserRepository をモックに置き換える）
class UserServiceTest {

    private UserRepository repository;
    private UserService service;

    @BeforeEach
    void setUp() {
        repository = mock(UserRepository.class);
        service = new UserService(repository);
        when(repository.findById(1L)).thenReturn(Optional.of(TestUsers.user(1L, "alice", "Alice")));
        when(repository.findByUserCode("bob")).thenReturn(Optional.of(TestUsers.user(2L, "bob", "Bob")));
    }

    @Test
    void IDでユーザーを取得できる_いなければ404() {
        assertThat(service.getUser(1L).getUserCode()).isEqualTo("alice");
        assertStatus(() -> service.getUser(99L), HttpStatus.NOT_FOUND);
    }

    @Test
    void ユーザーIDで探せる_前後の空白は無視_いなければ404() {
        assertThat(service.getUserByCode("  bob ").getId()).isEqualTo(2L);
        assertStatus(() -> service.getUserByCode("nobody"), HttpStatus.NOT_FOUND);
        assertStatus(() -> service.getUserByCode(null), HttpStatus.NOT_FOUND);
    }

    @Test
    void 表示名を変えると前後の空白を取って保存する() {
        User changed = service.changeDisplayName(1L, "  アリス ");

        assertThat(changed.getDisplayName()).isEqualTo("アリス");
    }

    @Test
    void 表示名が空や51文字以上なら400() {
        assertStatus(() -> service.changeDisplayName(1L, "   "), HttpStatus.BAD_REQUEST);
        assertStatus(() -> service.changeDisplayName(1L, "あ".repeat(51)), HttpStatus.BAD_REQUEST);
        assertThat(service.changeDisplayName(1L, "あ".repeat(50)).getDisplayName()).hasSize(50);
    }

    private static void assertStatus(Runnable action, HttpStatus expected) {
        assertThatThrownBy(action::run)
                .isInstanceOfSatisfying(ResponseStatusException.class,
                        e -> assertThat(e.getStatusCode()).isEqualTo(expected));
    }
}
