package com.mobileapp.backend.user;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.anyLong;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import java.util.Optional;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.mockito.ArgumentCaptor;
import org.springframework.http.HttpStatus;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.web.server.ResponseStatusException;

// DB なしで動くテスト（UserRepository をモックに置き換える。BCrypt は本物を使う）
class AuthServiceTest {

    private final UserRepository userRepository = mock(UserRepository.class);
    private final UserCodeGenerator codeGenerator = mock(UserCodeGenerator.class);
    private final PasswordEncoder passwordEncoder = new BCryptPasswordEncoder();
    private AuthService service;

    @BeforeEach
    void setUp() {
        service = new AuthService(userRepository, codeGenerator, passwordEncoder);
    }

    private static void assertStatus(Throwable e, HttpStatus status, String message) {
        assertThat(e).isInstanceOf(ResponseStatusException.class);
        ResponseStatusException ex = (ResponseStatusException) e;
        assertThat(ex.getStatusCode().value()).isEqualTo(status.value());
        assertThat(ex.getReason()).isEqualTo(message);
    }

    // ---- 新規登録 ----

    @Test
    void 新規登録するとユーザーIDを自動で発行し_ハッシュ化したパスワードと口座を作る() {
        when(codeGenerator.next()).thenReturn("k9bwjr4y");
        when(userRepository.insertIfAbsent(eq("k9bwjr4y"), anyString(), anyString())).thenReturn(Optional.of(7L));

        UserProfile profile = service.signup("  たろう ", "password123");

        assertThat(profile).isEqualTo(new UserProfile(7L, "k9bwjr4y", "たろう")); // 表示名の前後の空白は除く
        ArgumentCaptor<String> hash = ArgumentCaptor.forClass(String.class);
        verify(userRepository).insertIfAbsent(eq("k9bwjr4y"), eq("たろう"), hash.capture());
        assertThat(hash.getValue()).isNotEqualTo("password123"); // 平文では保存しない
        assertThat(passwordEncoder.matches("password123", hash.getValue())).isTrue();
        verify(userRepository).insertAccount(7L);
    }

    @Test
    void 発行したIDが重複したら作り直す() {
        when(codeGenerator.next()).thenReturn("aaaaaaaa", "bbbbbbbb");
        when(userRepository.insertIfAbsent(eq("aaaaaaaa"), anyString(), anyString())).thenReturn(Optional.empty());
        when(userRepository.insertIfAbsent(eq("bbbbbbbb"), anyString(), anyString())).thenReturn(Optional.of(8L));

        UserProfile profile = service.signup("たろう", "password123");

        assertThat(profile.userCode()).isEqualTo("bbbbbbbb");
        verify(userRepository).insertAccount(8L);
    }

    @Test
    void 何度やっても重複するときは503() {
        when(codeGenerator.next()).thenReturn("aaaaaaaa");
        when(userRepository.insertIfAbsent(anyString(), anyString(), anyString())).thenReturn(Optional.empty());

        assertThatThrownBy(() -> service.signup("たろう", "password123"))
                .satisfies(e -> assertStatus(e, HttpStatus.SERVICE_UNAVAILABLE,
                        "ユーザーIDを発行できませんでした。もう一度お試しください"));
        verify(userRepository, never()).insertAccount(anyLong());
    }

    @Test
    void 新規登録の入力が不正なら400() {
        assertThatThrownBy(() -> service.signup("   ", "password123"))
                .satisfies(e -> assertStatus(e, HttpStatus.BAD_REQUEST, "表示名を入力してください"));
        assertThatThrownBy(() -> service.signup("a".repeat(51), "password123"))
                .satisfies(e -> assertStatus(e, HttpStatus.BAD_REQUEST, "表示名は50文字以内にしてください"));
        assertThatThrownBy(() -> service.signup("たろう", "short"))
                .satisfies(e -> assertStatus(e, HttpStatus.BAD_REQUEST, "パスワードは8文字以上64文字以内にしてください"));
        // 全角30文字 = 90バイト。BCrypt は72バイトまでしか扱えない
        assertThatThrownBy(() -> service.signup("たろう", "あ".repeat(30)))
                .satisfies(e -> assertStatus(e, HttpStatus.BAD_REQUEST,
                        "パスワードが長すぎます（全角文字が多いときは短くしてください）"));
        verify(userRepository, never()).insertIfAbsent(anyString(), anyString(), anyString());
    }

    // ---- ログイン ----

    private UserAccount alice() {
        return new UserAccount(1L, "alice", "Alice", passwordEncoder.encode("password123"));
    }

    @Test
    void IDとパスワードが合っていればログインできる() {
        when(userRepository.findByUserCode("alice")).thenReturn(Optional.of(alice()));

        assertThat(service.login("alice", "password123")).isEqualTo(new UserProfile(1L, "alice", "Alice"));
    }

    @Test
    void IDは前後の空白と大文字小文字を無視する() {
        when(userRepository.findByUserCode("alice")).thenReturn(Optional.of(alice()));

        assertThat(service.login("  ALICE ", "password123").userCode()).isEqualTo("alice");
    }

    @Test
    void パスワードが違えば401() {
        when(userRepository.findByUserCode("alice")).thenReturn(Optional.of(alice()));

        assertThatThrownBy(() -> service.login("alice", "wrong-password"))
                .satisfies(e -> assertStatus(e, HttpStatus.UNAUTHORIZED, AuthService.LOGIN_FAILED));
    }

    @Test
    void IDが存在しなくても同じメッセージの401() {
        when(userRepository.findByUserCode("nobody")).thenReturn(Optional.empty());

        // 「IDが無い」と「パスワードが違う」を見分けられないようにする
        assertThatThrownBy(() -> service.login("nobody", "password123"))
                .satisfies(e -> assertStatus(e, HttpStatus.UNAUTHORIZED, AuthService.LOGIN_FAILED));
    }

    @Test
    void 長すぎるパスワードでもエラーにならず401() {
        when(userRepository.findByUserCode("alice")).thenReturn(Optional.of(alice()));

        assertThatThrownBy(() -> service.login("alice", "あ".repeat(100)))
                .satisfies(e -> assertStatus(e, HttpStatus.UNAUTHORIZED, AuthService.LOGIN_FAILED));
    }

    // ---- プロフィール ----

    @Test
    void 表示名を変更できる() {
        when(userRepository.updateDisplayName(1L, "ありす")).thenReturn(true);
        when(userRepository.findById(1L)).thenReturn(Optional.of(new UserAccount(1L, "alice", "ありす", "x")));

        assertThat(service.updateDisplayName(1L, " ありす ")).isEqualTo(new UserProfile(1L, "alice", "ありす"));
    }

    @Test
    void 表示名が空なら400() {
        assertThatThrownBy(() -> service.updateDisplayName(1L, " "))
                .satisfies(e -> assertStatus(e, HttpStatus.BAD_REQUEST, "表示名を入力してください"));
        verify(userRepository, never()).updateDisplayName(anyLong(), anyString());
    }

    @Test
    void ユーザーが存在しなければ401() {
        when(userRepository.findById(99L)).thenReturn(Optional.empty());

        assertThatThrownBy(() -> service.me(99L))
                .satisfies(e -> assertStatus(e, HttpStatus.UNAUTHORIZED, "ログインしてください"));
    }
}
