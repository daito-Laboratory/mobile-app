package com.mobileapp.backend.home;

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
import com.mobileapp.backend.user.UserProfile;

// DB なしで動くテスト（HomeService をモックに置き換える）
@WebMvcTest(HomeController.class)
@Import(CurrentUser.class)
class HomeControllerTest {

    @Autowired
    private MockMvc mockMvc;

    @MockitoBean
    private HomeService homeService;

    @Test
    void 自分の情報とよく取引する相手を返す_内部IDは返さない() throws Exception {
        when(homeService.getHome(1L)).thenReturn(new HomeService.HomeData(
                new UserProfile(1L, "alice", "Alice"),
                List.of(new FrequentPartner("bob", "Bob", 3), new FrequentPartner("carol", "Carol", 2))));

        mockMvc.perform(get("/api/home").sessionAttr(CurrentUser.SESSION_KEY, 1L))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.user.userCode").value("alice"))
                .andExpect(jsonPath("$.user.displayName").value("Alice"))
                .andExpect(jsonPath("$.user.id").doesNotExist())
                .andExpect(jsonPath("$.frequentPartners[0].userCode").value("bob"))
                .andExpect(jsonPath("$.frequentPartners[0].transferCount").value(3))
                .andExpect(jsonPath("$.frequentPartners[1].displayName").value("Carol"))
                .andExpect(jsonPath("$.frequentPartners[0].userId").doesNotExist());
    }

    @Test
    void ログインしていなければ401() throws Exception {
        mockMvc.perform(get("/api/home"))
                .andExpect(status().isUnauthorized());
    }
}
