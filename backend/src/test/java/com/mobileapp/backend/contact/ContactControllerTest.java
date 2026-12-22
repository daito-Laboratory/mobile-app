package com.mobileapp.backend.contact;

import static org.mockito.Mockito.verifyNoInteractions;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import java.util.List;

import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.webmvc.test.autoconfigure.WebMvcTest;
import org.springframework.context.annotation.Import;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.MockMvc;

import com.mobileapp.backend.common.CurrentUser;

// DB なしで動くテスト（ContactService をモックに置き換える）
@WebMvcTest(ContactController.class)
@Import(CurrentUser.class)
class ContactControllerTest {

    @Autowired
    private MockMvc mockMvc;

    @MockitoBean
    private ContactService contactService;

    @Test
    void ログイン中の本人の相手を順番どおりに返す_内部IDは返さない() throws Exception {
        when(contactService.getContacts(1L))
                .thenReturn(List.of(new Contact("bob", "Bob"), new Contact("carol", "Carol")));

        mockMvc.perform(get("/api/contacts").sessionAttr(CurrentUser.SESSION_KEY, 1L))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.length()").value(2))
                .andExpect(jsonPath("$[0].userCode").value("bob"))
                .andExpect(jsonPath("$[0].displayName").value("Bob"))
                .andExpect(jsonPath("$[0].id").doesNotExist())
                .andExpect(jsonPath("$[1].userCode").value("carol"));
    }

    @Test
    void ログインしていなければ401で相手は探さない() throws Exception {
        mockMvc.perform(get("/api/contacts"))
                .andExpect(status().isUnauthorized());
        verifyNoInteractions(contactService);
    }
}
