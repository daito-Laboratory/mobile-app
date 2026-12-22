package com.mobileapp.backend.groups;

import static org.mockito.Mockito.*;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.webmvc.test.autoconfigure.WebMvcTest;
import org.springframework.context.annotation.Import;
import org.springframework.http.MediaType;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.MockMvc;
import com.mobileapp.backend.common.CurrentUser;

@WebMvcTest(GroupController.class)
@Import(CurrentUser.class)
class GroupControllerTest {
    @Autowired MockMvc mvc;
    @MockitoBean GroupService groups;

    @Test
    void 未ログインでは一覧を取得できない() throws Exception {
        mvc.perform(get("/api/groups")).andExpect(status().isUnauthorized());
        verifyNoInteractions(groups);
    }

    @Test
    void 空白のグループ名を拒否する() throws Exception {
        mvc.perform(post("/api/groups").sessionAttr(CurrentUser.SESSION_KEY, 1L)
                .contentType(MediaType.APPLICATION_JSON).content("""
                        {"name":"  ","userCodes":["bob"]}
                        """)).andExpect(status().isBadRequest());
        verifyNoInteractions(groups);
    }

    @Test
    void 招待先が空の場合は作成できない() throws Exception {
        mvc.perform(post("/api/groups").sessionAttr(CurrentUser.SESSION_KEY, 1L)
                .contentType(MediaType.APPLICATION_JSON).content("""
                        {"name":"旅行","userCodes":[]}
                        """)).andExpect(status().isBadRequest());
        verifyNoInteractions(groups);
    }

    @Test
    void ログイン本人の権限で招待許可を解除する() throws Exception {
        mvc.perform(put("/api/groups/9/permission").sessionAttr(CurrentUser.SESSION_KEY, 1L)
                .contentType(MediaType.APPLICATION_JSON).content("""
                        {"userCode":"bob","canInvite":false}
                        """)).andExpect(status().isNoContent());
        verify(groups).changePermission(1, 9, "bob", false);
    }

    @Test
    void 退会する本人はセッションから取得する() throws Exception {
        mvc.perform(delete("/api/groups/9/membership").sessionAttr(CurrentUser.SESSION_KEY, 2L))
                .andExpect(status().isNoContent());
        verify(groups).leave(2, 9);
    }
}
