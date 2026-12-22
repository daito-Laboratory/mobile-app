package com.mobileapp.backend.user;

import static org.mockito.Mockito.verifyNoInteractions;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.webmvc.test.autoconfigure.WebMvcTest;
import org.springframework.context.annotation.Import;
import org.springframework.http.MediaType;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.MockMvc;

import com.mobileapp.backend.common.CurrentUser;

// DB なしで動くテスト（UserService をモックに置き換える）
@WebMvcTest(UserController.class)
@Import(CurrentUser.class)
class UserControllerTest {

    @Autowired
    private MockMvc mockMvc;

    @MockitoBean
    private UserService userService;

    @Test
    void 自分のプロフィールを返す_内部IDとパスワードは返さない() throws Exception {
        when(userService.getUser(1L)).thenReturn(TestUsers.user(1L, "alice", "Alice"));

        mockMvc.perform(get("/api/users/me").header(CurrentUser.HEADER, "1"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.userCode").value("alice"))
                .andExpect(jsonPath("$.displayName").value("Alice"))
                .andExpect(jsonPath("$.id").doesNotExist())
                .andExpect(jsonPath("$.passwordHash").doesNotExist());
    }

    @Test
    void ユーザーIDヘッダーがなければ401() throws Exception {
        mockMvc.perform(get("/api/users/me"))
                .andExpect(status().isUnauthorized());
        verifyNoInteractions(userService);
    }

    @Test
    void 表示名を変えて変更後のプロフィールを返す() throws Exception {
        when(userService.changeDisplayName(1L, "アリス")).thenReturn(TestUsers.user(1L, "alice", "アリス"));

        mockMvc.perform(put("/api/users/me/display-name").header(CurrentUser.HEADER, "1")
                .contentType(MediaType.APPLICATION_JSON)
                .content("{\"displayName\":\"アリス\"}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.displayName").value("アリス"));
    }

    @Test
    void 表示名が空なら400とメッセージを返す() throws Exception {
        mockMvc.perform(put("/api/users/me/display-name").header(CurrentUser.HEADER, "1")
                .contentType(MediaType.APPLICATION_JSON)
                .content("{\"displayName\":\"\"}"))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.message").value("表示名を入力してください"));
        verifyNoInteractions(userService);
    }
}
