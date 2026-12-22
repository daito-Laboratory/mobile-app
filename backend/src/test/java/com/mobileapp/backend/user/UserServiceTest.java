package com.mobileapp.backend.user;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.anyLong;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import java.util.List;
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
        when(repository.findById(1L)).thenReturn(Optional.of(new UserAccount(1L, "alice", "Alice", "hash")));
        when(repository.findByUserCode("bob")).thenReturn(Optional.of(new UserAccount(2L, "bob", "Bob", "hash")));
        when(repository.findByUserCode("nobody")).thenReturn(Optional.empty());
        when(repository.findByUserCode("")).thenReturn(Optional.empty());
    }

    @Test
    void IDでユーザーを取得できる_いなければ404() {
        assertThat(service.getUser(1L)).isEqualTo(new UserProfile(1L, "alice", "Alice"));
        assertStatus(() -> service.getUser(99L), HttpStatus.NOT_FOUND);
    }

    @Test
    void ユーザーIDで探せる_前後の空白は無視_いなければ404() {
        assertThat(service.getUserByCode("  bob ")).isEqualTo(new UserProfile(2L, "bob", "Bob"));
        assertStatus(() -> service.getUserByCode("nobody"), HttpStatus.NOT_FOUND);
        assertStatus(() -> service.getUserByCode(null), HttpStatus.NOT_FOUND);
    }

    @Test
    void ユーザーIDの先頭一致候補を大文字小文字を無視して探す() {
        List<UserProfile> expected = List.of(new UserProfile(2L, "bob", "Bob"));
        when(repository.findByUserCodePrefix("b", 1L)).thenReturn(expected);

        assertThat(service.searchByUserCodePrefix(1L, " B ")).isEqualTo(expected);
        verify(repository).findByUserCodePrefix("b", 1L);
    }

    @Test
    void 不正または空の接頭辞では検索しない() {
        assertThat(service.searchByUserCodePrefix(1L, "")).isEmpty();
        assertThat(service.searchByUserCodePrefix(1L, "b%")).isEmpty();
        assertThat(service.searchByUserCodePrefix(1L, "a".repeat(31))).isEmpty();
        verify(repository, never()).findByUserCodePrefix(anyString(), anyLong());
    }

    private static void assertStatus(Runnable action, HttpStatus expected) {
        assertThatThrownBy(action::run)
                .isInstanceOfSatisfying(ResponseStatusException.class,
                        e -> assertThat(e.getStatusCode()).isEqualTo(expected));
    }
}
