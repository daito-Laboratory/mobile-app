package com.mobileapp.backend.user;

import java.util.Optional;

import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

/**
 * 利用者のアイコン。仕様は docs/user-settings.md の「アイコン」。
 * 絵文字と色は AvatarOptions の中からだけ選べる。写真は JPEG で MAX_IMAGE_BYTES まで（画面で小さくしてから送る）。
 */
@Service
public class AvatarService {

    /** 写真の大きさの上限（バイト）。DB の CHECK と同じ */
    public static final int MAX_IMAGE_BYTES = 200_000;

    private final AvatarRepository avatarRepository;

    public AvatarService(AvatarRepository avatarRepository) {
        this.avatarRepository = avatarRepository;
    }

    /** ユーザーIDの人のアイコン。その人がいなければ 404。何も決めていなければ empty。 */
    @Transactional(readOnly = true)
    public Optional<Avatar> getAvatar(String userCode) {
        return avatarRepository.findByUserCode(userCode == null ? "" : userCode.strip())
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "ユーザーが見つかりません"));
    }

    /** 本人のアイコン（設定画面用）。 */
    @Transactional(readOnly = true)
    public Optional<Avatar> getMyAvatar(long userId) {
        return avatarRepository.findById(userId);
    }

    /** 絵文字のアイコンにする。用意した絵文字・色でなければ 400。 */
    @Transactional
    public void setEmoji(long userId, String emoji, String color) {
        if (!AvatarOptions.EMOJIS.contains(emoji)) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "選べない絵文字です");
        }
        if (!AvatarOptions.COLORS.contains(color)) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "選べない色です");
        }
        avatarRepository.updateEmoji(userId, emoji, color);
    }

    /** 写真のアイコンにする。JPEG でない・空・大きすぎるときは 400。 */
    @Transactional
    public void setImage(long userId, byte[] image) {
        if (image == null || image.length == 0) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "写真を選んでください");
        }
        if (image.length > MAX_IMAGE_BYTES) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "写真が大きすぎます（200KBまで）");
        }
        if (!isJpeg(image)) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "写真は JPEG で送ってください");
        }
        avatarRepository.updateImage(userId, image);
    }

    /** 頭文字に戻す。 */
    @Transactional
    public void reset(long userId) {
        avatarRepository.clear(userId);
    }

    /** JPEG は FF D8 FF で始まる（中身を見て確かめる。ファイル名や申告された種類は信じない） */
    static boolean isJpeg(byte[] image) {
        return image.length >= 3
                && (image[0] & 0xff) == 0xff && (image[1] & 0xff) == 0xd8 && (image[2] & 0xff) == 0xff;
    }

    /** 絵文字のアイコンを、丸い背景に絵文字を描いた SVG にする（絵文字と色は用意した中からなので、そのまま入れてよい）。 */
    static String toSvg(Avatar avatar) {
        return """
                <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64" width="64" height="64">\
                <circle cx="32" cy="32" r="32" fill="%s"/>\
                <text x="32" y="34" text-anchor="middle" dominant-baseline="central" font-size="34" \
                font-family="'Apple Color Emoji','Segoe UI Emoji','Noto Color Emoji',sans-serif">%s</text>\
                </svg>""".formatted(avatar.color(), avatar.emoji());
    }
}
