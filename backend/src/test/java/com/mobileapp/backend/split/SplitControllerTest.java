package com.mobileapp.backend.split;

import static org.mockito.Mockito.*;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

import java.time.OffsetDateTime;
import java.util.List;

import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.webmvc.test.autoconfigure.WebMvcTest;
import org.springframework.context.annotation.Import;
import org.springframework.http.MediaType;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.MockMvc;

import com.mobileapp.backend.common.CurrentUser;

@WebMvcTest(SplitController.class)
@Import(CurrentUser.class)
class SplitControllerTest {
    @Autowired MockMvc mvc;
    @MockitoBean SplitService splits;

    @Test
    void 未ログインでは割り勘を見られない() throws Exception {
        mvc.perform(get("/api/splits/5")).andExpect(status().isUnauthorized());
        verifyNoInteractions(splits);
    }

    @Test
    void 割り勘を作ると番号を返す() throws Exception {
        when(splits.create(1, 9, "京都旅行")).thenReturn(new SplitResponse.Created(5));
        mvc.perform(post("/api/groups/9/splits").sessionAttr(CurrentUser.SESSION_KEY, 1L)
                .contentType(MediaType.APPLICATION_JSON).content("""
                        {"title":"京都旅行"}
                        """))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.id").value(5));
    }

    @Test
    void 空白の名前では割り勘を作れない() throws Exception {
        mvc.perform(post("/api/groups/9/splits").sessionAttr(CurrentUser.SESSION_KEY, 1L)
                .contentType(MediaType.APPLICATION_JSON).content("""
                        {"title":"  "}
                        """)).andExpect(status().isBadRequest());
        verifyNoInteractions(splits);
    }

    @Test
    void 支払いを足す人はセッションから取る() throws Exception {
        mvc.perform(post("/api/splits/5/expenses").sessionAttr(CurrentUser.SESSION_KEY, 2L)
                .contentType(MediaType.APPLICATION_JSON).content("""
                        {"purpose":"夕食","amount":3000,"payerUserCode":"alice","participantUserCodes":["alice","bob"]}
                        """)).andExpect(status().isNoContent());
        verify(splits).addExpense(2, 5, "夕食", 3000, "alice", List.of("alice", "bob"));
    }

    @Test
    void 金額が0円の支払いは足せない() throws Exception {
        mvc.perform(post("/api/splits/5/expenses").sessionAttr(CurrentUser.SESSION_KEY, 1L)
                .contentType(MediaType.APPLICATION_JSON).content("""
                        {"purpose":"夕食","amount":0,"payerUserCode":"alice","participantUserCodes":["alice"]}
                        """)).andExpect(status().isBadRequest());
        verifyNoInteractions(splits);
    }

    @Test
    void 割る人がいない支払いは足せない() throws Exception {
        mvc.perform(post("/api/splits/5/expenses").sessionAttr(CurrentUser.SESSION_KEY, 1L)
                .contentType(MediaType.APPLICATION_JSON).content("""
                        {"purpose":"夕食","amount":3000,"payerUserCode":"alice","participantUserCodes":[]}
                        """)).andExpect(status().isBadRequest());
        verifyNoInteractions(splits);
    }

    @Test
    void 支払いを直す() throws Exception {
        mvc.perform(put("/api/splits/5/expenses/8").sessionAttr(CurrentUser.SESSION_KEY, 1L)
                .contentType(MediaType.APPLICATION_JSON).content("""
                        {"purpose":"昼食","amount":1200,"payerUserCode":"bob","participantUserCodes":["bob"]}
                        """)).andExpect(status().isNoContent());
        verify(splits).updateExpense(1, 5, 8, "昼食", 1200, "bob", List.of("bob"));
    }

    @Test
    void 自分が関わる割り勘の請求を返す() throws Exception {
        when(splits.requests(1)).thenReturn(List.of(new SplitResponse.MyRequest(7, "SENT", "Bob", "bob", 2000, false,
                "旅行メンバー", "京都旅行", OffsetDateTime.parse("2026-12-20T12:00:00Z"), 5L)));
        mvc.perform(get("/api/splits/requests")).andExpect(status().isUnauthorized());
        mvc.perform(get("/api/splits/requests").sessionAttr(CurrentUser.SESSION_KEY, 1L))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$[0].direction").value("SENT"))
                .andExpect(jsonPath("$[0].paid").value(false))
                .andExpect(jsonPath("$[0].groupName").value("旅行メンバー"))
                .andExpect(jsonPath("$[0].splitId").value(5));
    }

    @Test
    void 確定する人はセッションから取る() throws Exception {
        mvc.perform(post("/api/splits/5/confirm").sessionAttr(CurrentUser.SESSION_KEY, 3L))
                .andExpect(status().isNoContent());
        verify(splits).confirm(3, 5);
    }

    @Test
    void 支払いを消す() throws Exception {
        mvc.perform(delete("/api/splits/5/expenses/8").sessionAttr(CurrentUser.SESSION_KEY, 1L))
                .andExpect(status().isNoContent());
        verify(splits).deleteExpense(1, 5, 8);
    }

    @Test
    void 勝負を始める人はセッションから取る() throws Exception {
        var bob = new SplitResponse.Person("bob", "Bob", false);
        when(splits.playGame(1, 5, 8, SplitGameKind.RACE, 3000, List.of("alice", "bob"))).thenReturn(
                new SplitResponse.Game(SplitGameKind.RACE, List.of(new SplitResponse.Player(bob, 2)), bob));
        mvc.perform(post("/api/splits/5/expenses/8/game").sessionAttr(CurrentUser.SESSION_KEY, 1L)
                .contentType(MediaType.APPLICATION_JSON).content("""
                        {"kind":"RACE","amount":3000,"participantUserCodes":["alice","bob"]}
                        """))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.kind").value("RACE"))
                .andExpect(jsonPath("$.loser.userCode").value("bob"));
    }

    @Test
    void 競馬かルーレットを選ばないと勝負できない() throws Exception {
        mvc.perform(post("/api/splits/5/expenses/8/game").sessionAttr(CurrentUser.SESSION_KEY, 1L)
                .contentType(MediaType.APPLICATION_JSON).content("""
                        {"amount":3000,"participantUserCodes":["alice","bob"]}
                        """)).andExpect(status().isBadRequest());
        verifyNoInteractions(splits);
    }
}
