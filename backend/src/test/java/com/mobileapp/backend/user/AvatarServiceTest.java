package com.mobileapp.backend.user;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyLong;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import java.util.Optional;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.http.HttpStatus;
import org.springframework.web.server.ResponseStatusException;

// DB なしで動くテスト（AvatarRepository をモックに置き換える）
class AvatarServiceTest {

    /** JPEG の始まり（FF D8 FF）を持つ、小さなデータ */
    private static final byte[] JPEG = { (byte) 0xff, (byte) 0xd8, (byte) 0xff, 0x00, (byte) 0xff, (byte) 0xd9 };

    private AvatarRepository repository;
    private AvatarService service;

    @BeforeEach
    void setUp() {
        repository = mock(AvatarRepository.class);
        service = new AvatarService(repository);
    }

    @Test
    void 用意した絵文字と色なら保存する() {
        service.setEmoji(1L, "🐱", "#e60012");

        verify(repository).updateEmoji(1L, "🐱", "#e60012");
    }

    @Test
    void 用意していない絵文字や色は400で保存しない() {
        assertStatus(() -> service.setEmoji(1L, "<script>", "#e60012"), HttpStatus.BAD_REQUEST);
        assertStatus(() -> service.setEmoji(1L, "🐱", "#000000\"/><x"), HttpStatus.BAD_REQUEST);
        verify(repository, never()).updateEmoji(anyLong(), anyString(), anyString());
    }

    @Test
    void JPEGの写真なら保存する() {
        service.setImage(1L, JPEG);

        verify(repository).updateImage(1L, JPEG);
    }

    @Test
    void 空_大きすぎる_JPEGでない写真は400で保存しない() {
        byte[] png = { (byte) 0x89, 0x50, 0x4e, 0x47 };
        byte[] tooLarge = new byte[AvatarService.MAX_IMAGE_BYTES + 1];
        tooLarge[0] = (byte) 0xff;
        tooLarge[1] = (byte) 0xd8;
        tooLarge[2] = (byte) 0xff;

        assertStatus(() -> service.setImage(1L, new byte[0]), HttpStatus.BAD_REQUEST);
        assertStatus(() -> service.setImage(1L, tooLarge), HttpStatus.BAD_REQUEST);
        assertStatus(() -> service.setImage(1L, png), HttpStatus.BAD_REQUEST);
        verify(repository, never()).updateImage(anyLong(), any());
    }

    @Test
    void 頭文字に戻す() {
        service.reset(1L);

        verify(repository).clear(1L);
    }

    @Test
    void いない人のアイコンは404_決めていない人は空() {
        when(repository.findByUserCode("nobody")).thenReturn(Optional.empty());
        when(repository.findByUserCode("bob")).thenReturn(Optional.of(Optional.empty()));

        assertStatus(() -> service.getAvatar("nobody"), HttpStatus.NOT_FOUND);
        assertThat(service.getAvatar("bob")).isEmpty();
    }

    @Test
    void 絵文字のアイコンは色と絵文字を入れたSVGになる() {
        String svg = AvatarService.toSvg(new Avatar("🐱", "#e60012", null, null));

        assertThat(svg).startsWith("<svg").contains("fill=\"#e60012\"").contains(">🐱</text>");
    }

    private static void assertStatus(Runnable action, HttpStatus expected) {
        assertThatThrownBy(action::run)
                .isInstanceOfSatisfying(ResponseStatusException.class,
                        e -> assertThat(e.getStatusCode()).isEqualTo(expected));
    }
}
