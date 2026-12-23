package com.mobileapp.backend.user;

import static org.mockito.Mockito.verifyNoInteractions;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.request;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.webmvc.test.autoconfigure.WebMvcTest;
import org.springframework.context.annotation.Import;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.mock.web.MockHttpSession;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.web.server.ResponseStatusException;

import com.mobileapp.backend.common.CurrentUser;

// DB なしで動くテスト（AuthService をモックに置き換える）
@WebMvcTest({ AuthController.class, UserController.class })
@Import(CurrentUser.class)
class AuthControllerTest {

    @Autowired
    private MockMvc mockMvc;

    @MockitoBean
    private AuthService authService;

    @Test
    void 新規登録するとIDを返し_ログイン済みになる() throws Exception {
        when(authService.signup("たろう", "09012345678", "password123")).thenReturn(new UserProfile(7L, "k9bwjr4y", "たろう"));

        mockMvc.perform(post("/api/auth/signup").contentType(MediaType.APPLICATION_JSON)
                .content("{\"displayName\":\"たろう\",\"phoneNumber\":\"09012345678\",\"password\":\"password123\"}"))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.userCode").value("k9bwjr4y"))
                .andExpect(jsonPath("$.displayName").value("たろう"))
                .andExpect(jsonPath("$.id").doesNotExist())
                .andExpect(jsonPath("$.passwordHash").doesNotExist())
                .andExpect(request().sessionAttribute(CurrentUser.SESSION_KEY, 7L));
    }

    @Test
    void 新規登録の入力が不正なら400とメッセージ() throws Exception {
        mockMvc.perform(post("/api/auth/signup").contentType(MediaType.APPLICATION_JSON)
                .content("{\"displayName\":\"たろう\",\"phoneNumber\":\"09012345678\",\"password\":\"short\"}"))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.message").value("パスワードは8文字以上64文字以内にしてください"));

        mockMvc.perform(post("/api/auth/signup").contentType(MediaType.APPLICATION_JSON)
                .content("{\"phoneNumber\":\"09012345678\",\"password\":\"password123\"}"))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.message").value("表示名を入力してください"));

        mockMvc.perform(post("/api/auth/signup").contentType(MediaType.APPLICATION_JSON)
                .content("{\"displayName\":\"たろう\",\"password\":\"password123\"}"))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.message").value("電話番号を入力してください"));

        verifyNoInteractions(authService);
    }

    @Test
    void ログインに成功するとセッションにユーザーIDが入る() throws Exception {
        when(authService.login("alice", "password123")).thenReturn(new UserProfile(1L, "alice", "Alice"));

        mockMvc.perform(post("/api/auth/login").contentType(MediaType.APPLICATION_JSON)
                .content("{\"userCode\":\"alice\",\"password\":\"password123\"}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.userCode").value("alice"))
                .andExpect(request().sessionAttribute(CurrentUser.SESSION_KEY, 1L));
    }

    @Test
    void ログインに失敗すると401でセッションは作られない() throws Exception {
        when(authService.login("alice", "wrong"))
                .thenThrow(new ResponseStatusException(HttpStatus.UNAUTHORIZED, AuthService.LOGIN_FAILED));

        mockMvc.perform(post("/api/auth/login").contentType(MediaType.APPLICATION_JSON)
                .content("{\"userCode\":\"alice\",\"password\":\"wrong\"}"))
                .andExpect(status().isUnauthorized())
                .andExpect(status().reason("ユーザーID（電話番号）またはパスワードが違います")) // 実際の HTTP では JSON の message になる
                .andExpect(request().sessionAttributeDoesNotExist(CurrentUser.SESSION_KEY));
    }

    @Test
    void ログインの入力が空なら400() throws Exception {
        mockMvc.perform(post("/api/auth/login").contentType(MediaType.APPLICATION_JSON)
                .content("{\"userCode\":\"\",\"password\":\"\"}"))
                .andExpect(status().isBadRequest());
        verifyNoInteractions(authService);
    }

    @Test
    void ログアウトするとセッションが無効になる() throws Exception {
        MockHttpSession session = new MockHttpSession();
        session.setAttribute(CurrentUser.SESSION_KEY, 1L);

        mockMvc.perform(post("/api/auth/logout").session(session))
                .andExpect(status().isNoContent());

        org.junit.jupiter.api.Assertions.assertTrue(session.isInvalid());
    }

    @Test
    void ログインしていなくてもログアウトは204() throws Exception {
        mockMvc.perform(post("/api/auth/logout")).andExpect(status().isNoContent());
    }

    @Test
    void ログイン中のユーザー情報を返す() throws Exception {
        when(authService.me(1L)).thenReturn(new MyProfile(1L, "alice", "Alice", "09000000001"));

        mockMvc.perform(get("/api/users/me").sessionAttr(CurrentUser.SESSION_KEY, 1L))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.userCode").value("alice"))
                .andExpect(jsonPath("$.displayName").value("Alice"))
                .andExpect(jsonPath("$.phoneNumber").value("09000000001")) // 本人にだけ返す
                .andExpect(jsonPath("$.id").doesNotExist());
    }

    @Test
    void ログインしていなければ401() throws Exception {
        mockMvc.perform(get("/api/users/me"))
                .andExpect(status().isUnauthorized())
                .andExpect(status().reason("ログインしてください")); // 実際の HTTP では JSON の message になる
        mockMvc.perform(put("/api/users/me").contentType(MediaType.APPLICATION_JSON)
                .content("{\"displayName\":\"ありす\"}"))
                .andExpect(status().isUnauthorized());
        verifyNoInteractions(authService);
    }

    @Test
    void 表示名を変更できる() throws Exception {
        when(authService.updateDisplayName(1L, "ありす")).thenReturn(new MyProfile(1L, "alice", "ありす", null));

        mockMvc.perform(put("/api/users/me").sessionAttr(CurrentUser.SESSION_KEY, 1L)
                .contentType(MediaType.APPLICATION_JSON)
                .content("{\"displayName\":\"ありす\"}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.displayName").value("ありす"));
    }

    @Test
    void 電話番号を登録できる_ほかの人が使っていれば409() throws Exception {
        when(authService.updatePhoneNumber(1L, "09012345678"))
                .thenReturn(new MyProfile(1L, "alice", "Alice", "09012345678"));
        mockMvc.perform(put("/api/users/me/phone").sessionAttr(CurrentUser.SESSION_KEY, 1L)
                .contentType(MediaType.APPLICATION_JSON)
                .content("{\"phoneNumber\":\"09012345678\"}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.phoneNumber").value("09012345678"));

        when(authService.updatePhoneNumber(1L, "09000000002"))
                .thenThrow(new ResponseStatusException(HttpStatus.CONFLICT, AuthService.PHONE_TAKEN));
        mockMvc.perform(put("/api/users/me/phone").sessionAttr(CurrentUser.SESSION_KEY, 1L)
                .contentType(MediaType.APPLICATION_JSON)
                .content("{\"phoneNumber\":\"09000000002\"}"))
                .andExpect(status().isConflict());
    }

    @Test
    void 表示名が長すぎれば400() throws Exception {
        mockMvc.perform(put("/api/users/me").sessionAttr(CurrentUser.SESSION_KEY, 1L)
                .contentType(MediaType.APPLICATION_JSON)
                .content("{\"displayName\":\"" + "a".repeat(51) + "\"}"))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.message").value("表示名は50文字以内にしてください"));
    }
}
