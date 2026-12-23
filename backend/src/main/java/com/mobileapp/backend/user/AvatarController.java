package com.mobileapp.backend.user;

import java.io.IOException;
import java.nio.charset.StandardCharsets;
import java.time.Duration;
import java.util.Optional;

import org.springframework.http.CacheControl;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.multipart.MultipartFile;

import com.mobileapp.backend.common.CurrentUser;

import jakarta.validation.Valid;

/** アイコン API。どれもログインが必要。仕様は docs/user-settings.md の「アイコン」。 */
@RestController
@RequestMapping("/api/users")
public class AvatarController {

    /** アイコンの画像を、ブラウザが少しのあいだ覚えておく時間（同じ画面にたくさん出るので、毎回取らない） */
    private static final CacheControl CACHE = CacheControl.maxAge(Duration.ofSeconds(60)).cachePrivate();

    private final AvatarService avatarService;
    private final CurrentUser currentUser;

    public AvatarController(AvatarService avatarService, CurrentUser currentUser) {
        this.avatarService = avatarService;
        this.currentUser = currentUser;
    }

    /**
     * その人のアイコンの画像。写真なら JPEG、絵文字なら SVG。
     * 何も決めていなければ 404（画面は頭文字を出す）。いない人も 404。
     */
    @GetMapping("/{userCode}/avatar")
    public ResponseEntity<byte[]> avatar(@PathVariable String userCode) {
        currentUser.id(); // ログインしている人だけが見られる
        Optional<Avatar> avatar = avatarService.getAvatar(userCode);
        if (avatar.isEmpty()) {
            return ResponseEntity.status(HttpStatus.NOT_FOUND).cacheControl(CACHE).build();
        }
        Avatar a = avatar.get();
        ResponseEntity.BodyBuilder ok = ResponseEntity.ok()
                .cacheControl(CACHE)
                .header("X-Content-Type-Options", "nosniff");
        return a.isImage()
                ? ok.contentType(MediaType.IMAGE_JPEG).body(a.image())
                : ok.contentType(MediaType.valueOf("image/svg+xml"))
                        .body(AvatarService.toSvg(a).getBytes(StandardCharsets.UTF_8));
    }

    /** 本人のアイコンの設定（設定画面で、今の選び方を出す）。 */
    @GetMapping("/me/avatar-settings")
    public AvatarSettingsResponse settings() {
        return AvatarSettingsResponse.from(avatarService.getMyAvatar(currentUser.id()));
    }

    /** 絵文字のアイコンにする。 */
    @PutMapping("/me/avatar")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void setEmoji(@Valid @RequestBody UpdateAvatarRequest request) {
        avatarService.setEmoji(currentUser.id(), request.emoji(), request.color());
    }

    /** 写真のアイコンにする（multipart/form-data の image に JPEG を入れる）。 */
    @PutMapping(path = "/me/avatar/image", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void setImage(@RequestParam("image") MultipartFile image) throws IOException {
        avatarService.setImage(currentUser.id(), image.getBytes());
    }

    /** 頭文字に戻す。 */
    @DeleteMapping("/me/avatar")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void reset() {
        avatarService.reset(currentUser.id());
    }
}
