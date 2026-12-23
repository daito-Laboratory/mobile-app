package com.mobileapp.backend.user;

import static org.mockito.Mockito.verifyNoInteractions;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.webmvc.test.autoconfigure.WebMvcTest;
import org.springframework.context.annotation.Import;
import org.springframework.http.HttpStatus;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.web.server.ResponseStatusException;

import com.mobileapp.backend.common.CurrentUser;

// DB なしで動くテスト（UserService をモックに置き換える）
@WebMvcTest(UserLookupController.class)
@Import(CurrentUser.class)
class UserLookupControllerTest {

    @Autowired
    private MockMvc mockMvc;

    @MockitoBean
    private UserService userService;

    @Test
    void 電話番号で相手を探せる_返事に電話番号とidは入らない() throws Exception {
        when(userService.getUserByCodeOrPhone("09000000002")).thenReturn(new UserProfile(2L, "bob", "Bob"));

        mockMvc.perform(get("/api/users/lookup").param("query", "09000000002")
                .sessionAttr(CurrentUser.SESSION_KEY, 1L))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.userCode").value("bob"))
                .andExpect(jsonPath("$.displayName").value("Bob"))
                .andExpect(jsonPath("$.phoneNumber").doesNotExist())
                .andExpect(jsonPath("$.id").doesNotExist());
    }

    @Test
    void いなければ404() throws Exception {
        when(userService.getUserByCodeOrPhone("nobody"))
                .thenThrow(new ResponseStatusException(HttpStatus.NOT_FOUND, "ユーザーIDまたは電話番号が見つかりません"));

        mockMvc.perform(get("/api/users/lookup").param("query", "nobody")
                .sessionAttr(CurrentUser.SESSION_KEY, 1L))
                .andExpect(status().isNotFound());
    }

    @Test
    void ログインしていなければ401() throws Exception {
        mockMvc.perform(get("/api/users/lookup").param("query", "bob"))
                .andExpect(status().isUnauthorized());
        verifyNoInteractions(userService);
    }
}
