package com.mobileapp.backend.user;

import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.verifyNoInteractions;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.multipart;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.content;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.header;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import java.util.Optional;

import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.webmvc.test.autoconfigure.WebMvcTest;
import org.springframework.context.annotation.Import;
import org.springframework.http.HttpMethod;
import org.springframework.http.MediaType;
import org.springframework.mock.web.MockMultipartFile;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.MockMvc;

import com.mobileapp.backend.common.CurrentUser;

// DB なしで動くテスト（AvatarService をモックに置き換える）
@WebMvcTest(AvatarController.class)
@Import(CurrentUser.class)
class AvatarControllerTest {

    private static final byte[] JPEG = { (byte) 0xff, (byte) 0xd8, (byte) 0xff, (byte) 0xd9 };

    @Autowired
    private MockMvc mockMvc;

    @MockitoBean
    private AvatarService avatarService;

    @Test
    void 写真のアイコンはJPEGで返す() throws Exception {
        when(avatarService.getAvatar("bob")).thenReturn(Optional.of(new Avatar(null, null, JPEG, null)));

        mockMvc.perform(get("/api/users/bob/avatar").sessionAttr(CurrentUser.SESSION_KEY, 1L))
                .andExpect(status().isOk())
                .andExpect(content().contentType(MediaType.IMAGE_JPEG))
                .andExpect(header().string("X-Content-Type-Options", "nosniff"))
                .andExpect(content().bytes(JPEG));
    }

    @Test
    void 絵文字のアイコンはSVGで返す() throws Exception {
        when(avatarService.getAvatar("bob")).thenReturn(Optional.of(new Avatar("🐱", "#e60012", null, null)));

        mockMvc.perform(get("/api/users/bob/avatar").sessionAttr(CurrentUser.SESSION_KEY, 1L))
                .andExpect(status().isOk())
                .andExpect(content().contentType("image/svg+xml"));
    }

    @Test
    void 決めていない人は404() throws Exception {
        when(avatarService.getAvatar("bob")).thenReturn(Optional.empty());

        mockMvc.perform(get("/api/users/bob/avatar").sessionAttr(CurrentUser.SESSION_KEY, 1L))
                .andExpect(status().isNotFound());
    }

    @Test
    void 本人の設定を返す() throws Exception {
        when(avatarService.getMyAvatar(1L)).thenReturn(Optional.of(new Avatar("🐱", "#e60012", null, null)));

        mockMvc.perform(get("/api/users/me/avatar-settings").sessionAttr(CurrentUser.SESSION_KEY, 1L))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.type").value("EMOJI"))
                .andExpect(jsonPath("$.emoji").value("🐱"))
                .andExpect(jsonPath("$.color").value("#e60012"));
    }

    @Test
    void 絵文字のアイコンにする() throws Exception {
        mockMvc.perform(put("/api/users/me/avatar").sessionAttr(CurrentUser.SESSION_KEY, 1L)
                .contentType(MediaType.APPLICATION_JSON).content("{\"emoji\":\"🐱\",\"color\":\"#e60012\"}"))
                .andExpect(status().isNoContent());
        verify(avatarService).setEmoji(1L, "🐱", "#e60012");
    }

    @Test
    void 写真のアイコンにする() throws Exception {
        MockMultipartFile file = new MockMultipartFile("image", "avatar.jpg", "image/jpeg", JPEG);

        mockMvc.perform(multipart(HttpMethod.PUT, "/api/users/me/avatar/image").file(file)
                .sessionAttr(CurrentUser.SESSION_KEY, 1L))
                .andExpect(status().isNoContent());
        verify(avatarService).setImage(1L, JPEG);
    }

    @Test
    void 頭文字に戻す() throws Exception {
        mockMvc.perform(delete("/api/users/me/avatar").sessionAttr(CurrentUser.SESSION_KEY, 1L))
                .andExpect(status().isNoContent());
        verify(avatarService).reset(1L);
    }

    @Test
    void ログインしていなければ401() throws Exception {
        mockMvc.perform(get("/api/users/bob/avatar")).andExpect(status().isUnauthorized());
        mockMvc.perform(get("/api/users/me/avatar-settings")).andExpect(status().isUnauthorized());
        mockMvc.perform(delete("/api/users/me/avatar")).andExpect(status().isUnauthorized());
        verifyNoInteractions(avatarService);
    }
}
