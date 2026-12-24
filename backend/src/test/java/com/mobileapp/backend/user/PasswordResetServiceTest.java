package com.mobileapp.backend.user;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.anyLong;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.verifyNoInteractions;
import static org.mockito.Mockito.when;

import java.util.Optional;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.mockito.ArgumentCaptor;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.web.server.ResponseStatusException;

import com.mobileapp.backend.sms.SmsSender;

// DB なしで動くテスト（Repository と SMS をモックに置き換える。BCrypt は本物を使う）
class PasswordResetServiceTest {

    private static final UserAccount ALICE = new UserAccount(1L, "alice", "Alice", "hash", "09000000001");

    private final UserRepository userRepository = mock(UserRepository.class);
    private final PasswordResetRepository resetRepository = mock(PasswordResetRepository.class);
    private final PasswordEncoder passwordEncoder = new BCryptPasswordEncoder();
    private final SmsSender smsSender = mock(SmsSender.class);
    private PasswordResetService service;

    @BeforeEach
    void setUp() {
        service = new PasswordResetService(userRepository, resetRepository, passwordEncoder, smsSender);
    }

    @Test
    void 登録されている番号なら_ハッシュを保存して_合言葉入りのリンクをSMSで送る() {
        when(userRepository.findByPhoneNumber("09000000001")).thenReturn(Optional.of(ALICE));

        service.requestReset("090-0000-0001", "http://localhost:5173");

        ArgumentCaptor<String> text = ArgumentCaptor.forClass(String.class);
        verify(smsSender).send(eq("09000000001"), text.capture());
        String token = text.getValue().replaceAll("(?s).*\\?token=(\\S+).*", "$1");
        assertThat(text.getValue()).contains("http://localhost:5173/password/reset?token=");
        assertThat(token).hasSizeGreaterThanOrEqualTo(40);
        // DB には合言葉そのものではなく、ハッシュを保存する
        verify(resetRepository).revokeAll(1L);
        verify(resetRepository).insert(1L, PasswordResetService.hash(token), PasswordResetService.TOKEN_MINUTES);
        assertThat(PasswordResetService.hash(token)).isNotEqualTo(token).hasSize(64);
    }

    @Test
    void 登録されていない番号なら_エラーにせず何も送らない() {
        when(userRepository.findByPhoneNumber("09099999999")).thenReturn(Optional.empty());

        service.requestReset("09099999999", "http://localhost:5173");

        verifyNoInteractions(smsSender, resetRepository);
    }

    @Test
    void 一分以内に送ったばかりなら_もう一度は送らない() {
        when(userRepository.findByPhoneNumber("09000000001")).thenReturn(Optional.of(ALICE));
        when(resetRepository.createdWithin(1L, PasswordResetService.RESEND_INTERVAL_SECONDS)).thenReturn(true);

        service.requestReset("09000000001", "http://localhost:5173");

        verifyNoInteractions(smsSender);
        verify(resetRepository, never()).insert(anyLong(), anyString(), eq(PasswordResetService.TOKEN_MINUTES));
    }

    @Test
    void 電話番号の形が違えば400() {
        assertThatThrownBy(() -> service.requestReset("12345", "http://localhost:5173"))
                .isInstanceOf(ResponseStatusException.class)
                .hasMessageContaining(AuthService.PHONE_INVALID);
        verifyNoInteractions(smsSender);
    }

    @Test
    void 使える合言葉なら_パスワードを変えて_ほかのリンクも使えなくする() {
        when(resetRepository.consume(PasswordResetService.hash("tok"))).thenReturn(Optional.of(1L));

        service.resetPassword("tok", "newpassword1");

        ArgumentCaptor<String> hash = ArgumentCaptor.forClass(String.class);
        verify(userRepository).updatePasswordHash(eq(1L), hash.capture());
        assertThat(passwordEncoder.matches("newpassword1", hash.getValue())).isTrue();
        verify(resetRepository).revokeAll(1L);
    }

    @Test
    void 期限切れや使用済みの合言葉なら400で_パスワードは変えない() {
        when(resetRepository.consume(anyString())).thenReturn(Optional.empty());

        assertThatThrownBy(() -> service.resetPassword("old", "newpassword1"))
                .isInstanceOf(ResponseStatusException.class)
                .hasMessageContaining(PasswordResetService.TOKEN_INVALID);
        verify(userRepository, never()).updatePasswordHash(anyLong(), anyString());
    }

    @Test
    void 新しいパスワードが決まりに合わなければ400で_合言葉は使わない() {
        assertThatThrownBy(() -> service.resetPassword("tok", "short"))
                .isInstanceOf(ResponseStatusException.class)
                .hasMessageContaining("8文字以上64文字以内");
        assertThatThrownBy(() -> service.resetPassword("tok", "あ".repeat(25)))
                .isInstanceOf(ResponseStatusException.class)
                .hasMessageContaining("長すぎます");
        verifyNoInteractions(resetRepository);
    }

    @Test
    void 合言葉は毎回違う() {
        assertThat(PasswordResetService.newToken()).isNotEqualTo(PasswordResetService.newToken());
    }
}
