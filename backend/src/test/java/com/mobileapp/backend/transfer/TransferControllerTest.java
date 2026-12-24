package com.mobileapp.backend.transfer;

import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.verifyNoInteractions;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.webmvc.test.autoconfigure.WebMvcTest;
import org.springframework.context.annotation.Import;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.web.server.ResponseStatusException;

import com.mobileapp.backend.common.CurrentUser;
import com.mobileapp.backend.transfer.TransferService.TransferResult;
import com.mobileapp.backend.user.UserProfile;

// DB なしで動くテスト（TransferService をモックに置き換える）
@WebMvcTest(TransferController.class)
@Import(CurrentUser.class)
class TransferControllerTest {

    private static final UserProfile BOB = new UserProfile(2L, "bob", "Bob");
    private static final UUID REQUEST_ID = UUID.fromString("11111111-2222-3333-4444-555555555555");

    @Autowired
    private MockMvc mockMvc;

    @MockitoBean
    private TransferService transferService;

    @Test
    void 送金相手を返す() throws Exception {
        when(transferService.findRecipient(1L, "bob")).thenReturn(BOB);

        mockMvc.perform(get("/api/transfers/recipient").param("userCode", "bob").sessionAttr(CurrentUser.SESSION_KEY, 1L))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.userCode").value("bob"))
                .andExpect(jsonPath("$.displayName").value("Bob"))
                .andExpect(jsonPath("$.id").doesNotExist());
    }

    @Test
    void ユーザーIDの先頭一致候補を返す() throws Exception {
        when(transferService.findRecipientSuggestions(1L, "b"))
                .thenReturn(List.of(BOB, new UserProfile(3L, "bobby", "Bobby")));

        mockMvc.perform(get("/api/transfers/recipients")
                .param("prefix", "b")
                .sessionAttr(CurrentUser.SESSION_KEY, 1L))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.length()").value(2))
                .andExpect(jsonPath("$[0].userCode").value("bob"))
                .andExpect(jsonPath("$[0].displayName").value("Bob"))
                .andExpect(jsonPath("$[0].id").doesNotExist())
                .andExpect(jsonPath("$[1].userCode").value("bobby"));
    }

    @Test
    void 送金相手がいなければ404とメッセージを返す() throws Exception {
        when(transferService.findRecipient(1L, "nobody"))
                .thenThrow(new ResponseStatusException(HttpStatus.NOT_FOUND, "ユーザーIDが見つかりません"));

        mockMvc.perform(get("/api/transfers/recipient").param("userCode", "nobody").sessionAttr(CurrentUser.SESSION_KEY, 1L))
                .andExpect(status().isNotFound());
    }

    @Test
    void 送金結果を返す() throws Exception {
        when(transferService.transfer(1L, "bob", 3_000L, REQUEST_ID, null))
                .thenReturn(new TransferResult(new Transfer(1L, 2L, 3_000, REQUEST_ID, null), BOB, 7_000));

        mockMvc.perform(post("/api/transfers").sessionAttr(CurrentUser.SESSION_KEY, 1L)
                .contentType(MediaType.APPLICATION_JSON)
                .content(body("bob", "3000")))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.receiver.userCode").value("bob"))
                .andExpect(jsonPath("$.receiver.displayName").value("Bob"))
                .andExpect(jsonPath("$.amount").value(3_000))
                .andExpect(jsonPath("$.balance").value(7_000))
                .andExpect(jsonPath("$.createdAt").exists());
    }

    @Test
    void 内容のメモを渡して送金する() throws Exception {
        when(transferService.transfer(1L, "bob", 3_000L, REQUEST_ID, "昨日のランチ代"))
                .thenReturn(new TransferResult(new Transfer(1L, 2L, 3_000, REQUEST_ID, "昨日のランチ代"), BOB, 7_000));

        mockMvc.perform(post("/api/transfers").sessionAttr(CurrentUser.SESSION_KEY, 1L)
                .contentType(MediaType.APPLICATION_JSON)
                .content(bodyWithMemo("昨日のランチ代")))
                .andExpect(status().isOk());
        verify(transferService).transfer(1L, "bob", 3_000L, REQUEST_ID, "昨日のランチ代");
    }

    @Test
    void 内容のメモが30文字を超えると400() throws Exception {
        mockMvc.perform(post("/api/transfers").sessionAttr(CurrentUser.SESSION_KEY, 1L)
                .contentType(MediaType.APPLICATION_JSON)
                .content(bodyWithMemo("あ".repeat(31))))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.message").value("内容は30文字以内で入力してください"));
        verifyNoInteractions(transferService);
    }

    private static String bodyWithMemo(String memo) {
        return """
                {"receiverUserCode":"bob","amount":3000,"requestId":"%s","memo":"%s"}
                """.formatted(REQUEST_ID, memo);
    }

    @Test
    void 同時に同じrequestIdが届いたら先に完了した結果を返す() throws Exception {
        when(transferService.transfer(1L, "bob", 3_000L, REQUEST_ID, null))
                .thenThrow(new DataIntegrityViolationException("duplicate request_id"));
        when(transferService.findCompleted(1L, REQUEST_ID))
                .thenReturn(Optional.of(new TransferResult(new Transfer(1L, 2L, 3_000, REQUEST_ID, null), BOB, 7_000)));

        mockMvc.perform(post("/api/transfers").sessionAttr(CurrentUser.SESSION_KEY, 1L)
                .contentType(MediaType.APPLICATION_JSON)
                .content(body("bob", "3000")))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.amount").value(3_000));
    }

    @Test
    void 入力が足りなければ400とメッセージを返す() throws Exception {
        mockMvc.perform(post("/api/transfers").sessionAttr(CurrentUser.SESSION_KEY, 1L)
                .contentType(MediaType.APPLICATION_JSON)
                .content(body("", "3000")))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.message").value("送金先のユーザーIDを入力してください"));

        mockMvc.perform(post("/api/transfers").sessionAttr(CurrentUser.SESSION_KEY, 1L)
                .contentType(MediaType.APPLICATION_JSON)
                .content(body("bob", "100001")))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.message").value("1回の送金は100,000円までです"));

        mockMvc.perform(post("/api/transfers").sessionAttr(CurrentUser.SESSION_KEY, 1L)
                .contentType(MediaType.APPLICATION_JSON)
                .content("{\"receiverUserCode\":\"bob\",\"amount\":3000}"))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.message").value("requestId が必要です"));

        verifyNoInteractions(transferService);
    }

    @Test
    void ユーザーIDヘッダーがなければ401() throws Exception {
        mockMvc.perform(post("/api/transfers")
                .contentType(MediaType.APPLICATION_JSON)
                .content(body("bob", "3000")))
                .andExpect(status().isUnauthorized());
        verifyNoInteractions(transferService);
    }

    private static String body(String receiverUserCode, String amount) {
        return "{\"receiverUserCode\":\"" + receiverUserCode + "\",\"amount\":" + amount
                + ",\"requestId\":\"" + REQUEST_ID + "\"}";
    }
}
